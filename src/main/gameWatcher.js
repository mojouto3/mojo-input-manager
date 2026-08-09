const { exec } = require('child_process');
const profiles = require('./profiles');

// Polls running processes on a plain timer and diffs against last poll,
// rather than any push-based OS notification API, this only needs to work
// reliably and simply, a few seconds of latency detecting a game launch is
// completely fine for this use case.
const POLL_INTERVAL_MS = 8000;

let timer = null;
let runningProfileIds = new Set();
let handlers = { onStarted: () => {}, onStopped: () => {} };

// Get-CimInstance is the modern replacement for the older WMI cmdlets, and
// (unlike tasklist) gives a full executable path per process, which is what
// a Device Filtering profile's appPath is already stored as.
function listRunningExecutablePaths() {
  return new Promise((resolve) => {
    exec(
      'powershell -NoProfile -NonInteractive -Command "Get-CimInstance Win32_Process | Select-Object -ExpandProperty ExecutablePath"',
      { windowsHide: true, timeout: 10000 },
      (err, stdout) => {
        if (err) {
          resolve([]);
          return;
        }
        resolve(
          stdout
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
        );
      }
    );
  });
}

let polling = false;

async function poll() {
  // A WMI query can occasionally run long; without this guard, a slow poll
  // plus setInterval's fixed cadence would let the next one start before it
  // finishes, stacking up concurrent PowerShell processes that starve
  // everything else doing I/O on the system, HidHideCLI's own calls included.
  if (polling) return;
  polling = true;
  try {
    await runPoll();
  } finally {
    polling = false;
  }
}

async function runPoll() {
  const targets = profiles.list().filter((p) => p.appPath);
  if (targets.length === 0) return;

  const running = new Set((await listRunningExecutablePaths()).map((p) => p.toLowerCase()));

  for (const profile of targets) {
    const isRunning = running.has(profile.appPath.toLowerCase());
    const wasRunning = runningProfileIds.has(profile.id);
    if (isRunning && !wasRunning) {
      runningProfileIds.add(profile.id);
      try {
        await profiles.apply(profile.id);
      } catch {
        // Applying can fail for reasons unrelated to detection (HidHide not
        // installed, a device unplugged since the profile was saved), that's
        // surfaced elsewhere when the user applies profiles manually, this
        // background pass just skips it rather than throwing.
      }
      handlers.onStarted(profile);
    } else if (!isRunning && wasRunning) {
      runningProfileIds.delete(profile.id);
      try {
        await profiles.revert();
      } catch {
        // Same as above.
      }
      handlers.onStopped(profile);
    }
  }
}

function start({ onStarted, onStopped } = {}) {
  handlers = { onStarted: onStarted ?? handlers.onStarted, onStopped: onStopped ?? handlers.onStopped };
  stop();
  runningProfileIds = new Set();
  polling = false;
  timer = setInterval(poll, POLL_INTERVAL_MS);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { start, stop };

const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const profiles = require('./profiles');
const mappingProfiles = require('./mappingProfiles');
const mappingSetups = require('./mappingSetups');
const axisSettings = require('./axisSettings');

// Same shape backup:export already writes for a manual, user-picked-location
// export, just written automatically to a fixed folder on a timer instead,
// as a safety net against losing a heavily-customized profile (like a large
// Advanced Mapping setup) to something going wrong before a manual backup
// ever gets made.
const KEEP_COUNT = 5;

function dirPath() {
  return path.join(app.getPath('userData'), 'auto-backups');
}

function run() {
  try {
    fs.mkdirSync(dirPath(), { recursive: true });
    const data = {
      exportedAt: new Date().toISOString(),
      version: 1,
      deviceFilteringProfiles: profiles.list(),
      mappingProfiles: mappingProfiles.list(),
      gameProfiles: mappingSetups.list(),
      axisSettings: axisSettings.getAll()
    };
    const fileName = `backup-${data.exportedAt.replace(/[:.]/g, '-')}.json`;
    fs.writeFileSync(path.join(dirPath(), fileName), JSON.stringify(data, null, 2));
    prune();
    return { ok: true, path: path.join(dirPath(), fileName), exportedAt: data.exportedAt };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// Keeps only the newest KEEP_COUNT files, oldest by filename (which sorts
// chronologically since the timestamp is ISO-based) get deleted first.
function prune() {
  const files = fs
    .readdirSync(dirPath())
    .filter((f) => f.endsWith('.json'))
    .sort();
  for (const file of files.slice(0, Math.max(0, files.length - KEEP_COUNT))) {
    fs.unlinkSync(path.join(dirPath(), file));
  }
}

function getInfo() {
  try {
    const files = fs
      .readdirSync(dirPath())
      .filter((f) => f.endsWith('.json'))
      .sort();
    const last = files[files.length - 1];
    // The filename's timestamp has ':' and '.' both flattened to '-' to stay
    // filesystem-safe, which makes it ambiguous to parse back into a real
    // ISO string. The file's own mtime is the actual timestamp and needs no
    // such round-trip.
    const lastBackupAt = last ? fs.statSync(path.join(dirPath(), last)).mtime.toISOString() : null;
    return { folder: dirPath(), lastBackupAt };
  } catch {
    return { folder: dirPath(), lastBackupAt: null };
  }
}

module.exports = { run, getInfo };

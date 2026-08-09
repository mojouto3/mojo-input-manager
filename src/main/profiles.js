const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app } = require('electron');
const hidhide = require('./hidhide');

function storePath() {
  return path.join(app.getPath('userData'), 'profiles.json');
}

function load() {
  try {
    return JSON.parse(fs.readFileSync(storePath(), 'utf8'));
  } catch {
    return [];
  }
}

function save(profiles) {
  fs.writeFileSync(storePath(), JSON.stringify(profiles, null, 2));
}

function list() {
  return load();
}

function create({ name, appPath, hiddenDevicePaths, mappingSetupId }) {
  const profiles = load();
  const profile = {
    id: crypto.randomUUID(),
    name,
    appPath,
    hiddenDevicePaths,
    // Optional link to a saved Advanced Mapping (mappingSetups) profile, so
    // applying this Device Filtering profile can also apply and start that
    // mapping automatically (see gameWatcher.js), null means "just the
    // device filtering side, no mapping change".
    mappingSetupId: mappingSetupId ?? null
  };
  profiles.push(profile);
  save(profiles);
  return profile;
}

function update(id, patch) {
  const profiles = load();
  const index = profiles.findIndex((p) => p.id === id);
  if (index === -1) return null;
  profiles[index] = { ...profiles[index], ...patch, id };
  save(profiles);
  return profiles[index];
}

function remove(id) {
  const profiles = load().filter((p) => p.id !== id);
  save(profiles);
}

function replaceAll(profiles) {
  save(profiles);
}

async function apply(id) {
  const profile = load().find((p) => p.id === id);
  if (!profile) {
    throw new Error('Profile not found.');
  }

  const [currentDevices, currentApps] = [await hidhide.getDevices(), await hidhide.getApps()];
  const shouldBeHidden = new Set(profile.hiddenDevicePaths);

  for (const device of currentDevices) {
    if (shouldBeHidden.has(device.path) && !device.hidden) {
      await hidhide.hideDevice(device.path);
    } else if (!shouldBeHidden.has(device.path) && device.hidden) {
      await hidhide.unhideDevice(device.path);
    }
  }

  if (!currentApps.includes(profile.appPath)) {
    await hidhide.registerApp(profile.appPath);
  }

  await hidhide.setCloak(true);
}

// Undoes what apply() turns on, for when the linked game closes: just the
// master cloak switch, not remembering/restoring per-device prior state,
// matching the same "nothing is hidden until you turn cloaking on" default
// the manual Cloaking toggle already promises elsewhere in the app.
async function revert() {
  await hidhide.setCloak(false);
}

module.exports = { list, create, update, remove, replaceAll, apply, revert };

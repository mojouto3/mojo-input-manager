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

// Hides exactly shouldBeHidden and unhides everything else, then registers
// every given app path. Shared by apply() (one profile, exclusive) and
// applyMany() (a whole active set, additive), the only difference between
// them is which paths they pass in.
async function syncCloakedDevices(shouldBeHiddenPaths, appPaths) {
  const [currentDevices, currentApps] = [await hidhide.getDevices(), await hidhide.getApps()];
  const shouldBeHidden = new Set(shouldBeHiddenPaths);

  for (const device of currentDevices) {
    if (shouldBeHidden.has(device.path) && !device.hidden) {
      await hidhide.hideDevice(device.path);
    } else if (!shouldBeHidden.has(device.path) && device.hidden) {
      await hidhide.unhideDevice(device.path);
    }
  }

  for (const appPath of appPaths) {
    if (!currentApps.includes(appPath)) await hidhide.registerApp(appPath);
  }
}

async function apply(id) {
  const profile = load().find((p) => p.id === id);
  if (!profile) {
    throw new Error('Profile not found.');
  }
  await syncCloakedDevices(profile.hiddenDevicePaths, [profile.appPath]);
  await hidhide.setCloak(true);
}

// For gameWatcher.js, where more than one Device Filtering profile's game
// can be running at once. Unlike apply() (exclusive: this profile's set IS
// the hidden set), this hides the union of every currently-running
// profile's devices, so a second game starting never unhides the first
// one's devices, and cloaking only turns off once ids is empty, not just
// because one of several running games closed.
async function applyMany(ids) {
  const idSet = new Set(ids);
  const activeProfiles = load().filter((p) => idSet.has(p.id));
  if (activeProfiles.length === 0) {
    await hidhide.setCloak(false);
    return;
  }
  const shouldBeHidden = activeProfiles.flatMap((p) => p.hiddenDevicePaths);
  const appPaths = activeProfiles.map((p) => p.appPath);
  await syncCloakedDevices(shouldBeHidden, appPaths);
  await hidhide.setCloak(true);
}

module.exports = { list, create, update, remove, replaceAll, apply, applyMany };

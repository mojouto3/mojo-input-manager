const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// A flat key-value store for app-level toggles that don't belong to any one
// feature's own file (axisSettings.js, profiles.js, etc. each already own
// their specific data). Starts with just auto-profile-switching, but is
// generic enough for whatever comes next.
function storePath() {
  return path.join(app.getPath('userData'), 'app-settings.json');
}

function load() {
  try {
    return JSON.parse(fs.readFileSync(storePath(), 'utf8'));
  } catch {
    return {};
  }
}

function save(data) {
  fs.writeFileSync(storePath(), JSON.stringify(data, null, 2));
}

function get(key, fallback) {
  const data = load();
  return key in data ? data[key] : fallback;
}

function set(key, value) {
  const data = load();
  data[key] = value;
  save(data);
}

module.exports = { get, set };

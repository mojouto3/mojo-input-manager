# Changelog

All notable changes to Mojo Input Manager are documented here.

## [1.5.0] - 2026-08-10

### Added
- **Automatic game detection and profile switching**: when a Device Filtering profile's linked game starts, automatically apply it (and its linked Mapping profile, if any), then revert when the game closes. Toggle in Settings under Background
- **Edit action for Device Filtering profiles**: change an existing profile's name, target app, hidden devices, or linked Mapping profile in place, no more delete and recreate
- **Keyboard and mouse targets for Single Press and Tempo**, matching what Macro already had: a physical button can trigger a real key or mouse click instead of only a vJoy button
- A live **"On" badge** for keyboard/mouse targets in the Rules editor (Single Press, Tempo, and Macro), confirming a synthesized keypress landed without needing to alt-tab anywhere

### Fixed
- MIM now registers itself with HidHide on startup, so enabling cloaking never hides physical devices from MIM's own UI, only from everything else
- A second Device Filtering profile's game starting no longer unhides a still-running first profile's devices, and closing one tracked game no longer turns cloaking off while another is still running

## [1.4.0] - 2026-08-09

### Added
- **Live vJoy output panel** in Live Mapping: see exactly what's being sent to the target vJoy device (axes and buttons) in real time, no need to open Windows' Game Controllers properties panel
- **Copy Hat Buttons calibration** from another already-calibrated axis in the same profile, instead of repeating the hands-free wizard on a matching pair of sticks
- **Automatic profile backups** every 15 minutes while running, kept separately from the manual Export in Settings, with the last 5 retained
- **Second Shift key**: designate up to two modifier buttons per profile instead of just one, each with its own independent "while holding" toggle per input

## [1.3.0] - 2026-08-08

### Added
- **Import from Joystick Gremlin**: bring in an existing Gremlin `.xml` profile's button/axis remaps, Tempo containers, Macros, and Shift-style "while holding" conditions. Anything without a MIM equivalent (custom response curves, mouse-movement output, keyboard steps in a Macro, mode cycling, text-to-speech) is reported after import instead of silently dropped
- **Macro** steps can now target a real keyboard key or mouse button, not just a vJoy button

## [1.2.0] - 2026-08-07

### Added
- **Macro** action: a fixed sequence of press/release/wait steps played on every physical button press, targeting any vJoy button per step
- A live **output indicator** in the Advanced Mapping editor showing which vJoy button a Macro, Tempo, or Hat Buttons pipeline currently has asserted, no need to keep Windows' Game Controllers panel open to check

### Fixed
- Switching between action types (Single Press/Tap-Hold/Macro, and Response Curve/Deadzone/Hat Buttons) no longer wipes the other type's saved configuration
- Smoother, non-abrupt transitions when switching between action types

## [1.1.0] - 2026-08-07

### Added
- **Advanced Mapping**: per-input rules on top of the existing Live Mapping, described in plain sentences ("Normally, it does X", "While holding [button], instead it does Y"), no modes/bindings/sequences jargon exposed
- A single designated **Shift key** per profile: hold it to switch any other input to its alternate behavior, instead of picking a trigger for every condition individually
- Per-axis **invert, deadzone, and curve** shaping
- **Tempo** action: a quick tap and a press held past a threshold press two different vJoy buttons on the same physical button
- **Hat Buttons** action: for hardware that reports a directional hat as a single axis with a handful of fixed values instead of continuous movement, live-calibrated per device with a hands-free wizard, no universal value assumed
- **Named game profiles** for Mapping: save a full mapping setup under a name and switch between games with one click
- **Profile export/import** from Settings, for backing up or moving mappings to a new setup on the same hardware
- **Launch at startup** option, moved into Settings
- **"Test in Windows"** shortcut inside the Advanced Mapping rule editor, opens Windows' native Game Controllers panel to verify live vJoy output without leaving the app

## [1.0.0] - 2026-08-01

Initial release: vJoy virtual device automation, live Mapping (physical device to vJoy forwarding via the Gamepad API), and HidHide-based Device Filtering with save-and-apply profiles per game.

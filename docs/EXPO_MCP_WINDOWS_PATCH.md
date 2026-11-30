# Expo MCP local tunnel on Windows (SDK 58)

The AGENTS.md UI verification loop needs the local Expo MCP tunnel. Setup that worked on this machine:

1. `npx expo install expo-mcp --dev` (resolved to `expo-mcp@0.2.4`).
2. Expo CLI signed in with the same account as the MCP server (`npx expo whoami` → `leonidascba`).
3. Start Metro with `EXPO_UNSTABLE_MCP_SERVER=1` and the Android SDK `platform-tools` on `PATH`, then re-establish `adb reverse tcp:8081 tcp:8081` and `tcp:5005`.
4. Reconnect/restart the MCP connection after every Metro restart (local tools disappear while Metro is down).

## Required local patches to `node_modules/expo-mcp` (Windows)

These are **not** project source changes and will be lost on a fresh `npm install`; reapply after reinstalling. `expo-mcp@0.2.4` assumes a Unix shell:

- `dist/automation/AutomationAndroid.js` — import `usePowerShell` from `zx` and call `usePowerShell()`; without it zx has no quote function.
- `dist/automation/AutomationAndroid.js` — `runAdbCommand()` uses `zx` with a quoted executable path; PowerShell parses it as a string and reports `unknown command shell screencap ...`. Replaced with Node `execFile` and an argument array (absolute adb path, `-s <device>`, `...args`).
- `dist/automation/device.js` — `adb devices` output has CRLF on Windows; `.trim()` the state field before comparing to `'device'`.

`package.json` also pins `react-dom` to `19.3.0` via `overrides` so the Expo UI/Router peer dependency resolves.

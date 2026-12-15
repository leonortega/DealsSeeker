// Maestro-based device E2E runner for the mobile-only client.
// One API setup, one driver session. Auth flows keep isolated state; the
// remaining flows share a single login via a generated parent flow.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:5005';
const APP_ID = 'com.anonymous.dealsseekerreactnative';
const DEVICE_SERIAL = process.env.DEVICE_SERIAL || 'emulator-5554';
const flowsDir = path.join(__dirname, 'flows');

const javaBin = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin') : '';
const maestroBin = path.join(process.env.LOCALAPPDATA || '', 'DealsSeeker', 'Maestro', 'maestro', 'bin');
const adbDir = path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools');
const adbPath = process.env.ADB_PATH || path.join(adbDir, 'adb.exe');

process.env.PATH = [javaBin, maestroBin, adbDir, process.env.PATH].filter(Boolean).join(path.delimiter);
process.env.MAESTRO_CLI_NO_ANALYTICS = '1';
process.env.MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED = 'true';
process.env.MAESTRO_DRIVER_STARTUP_TIMEOUT = process.env.MAESTRO_DRIVER_STARTUP_TIMEOUT || '120000';

const authFlows = ['auth-register.yaml', 'auth-invalid.yaml', 'auth-login-logout.yaml'];
// Per-view group paths: one sign-in, one walkthrough per view, no repeated setup.
const sharedFlows = [
  'offers-view.yaml',
  'add-offer-view.yaml',
  'shell-views.yaml',
];
const allFlows = [...authFlows, ...sharedFlows];
// E2E_ONLY runs one focused flow (standalone, with the session preamble);
// E2E_FLOWS runs a group; E2E_AUTH runs the isolated auth flows.
const only = process.env.E2E_ONLY ? process.env.E2E_ONLY.split(',').filter(Boolean) : null;
const flows = only ?? (process.env.E2E_FLOWS ? process.env.E2E_FLOWS.split(',').filter(Boolean) : allFlows);

const PARENT_PREAMBLE = `appId: ${APP_ID}
---
- launchApp:
    clearState: true
- tapOn: { text: "Fetch development servers", optional: true }
- waitForAnimationToEnd
- openLink: "dealsseeker://expo-development-client/?url=http://localhost:8081"
- waitForAnimationToEnd
- tapOn:
    text: "Continue"
    optional: true
- waitForAnimationToEnd
- runFlow:
    when:
      visible: { text: "Go home" }
    commands:
      - back
- waitForAnimationToEnd
- extendedWaitUntil:
    visible: { id: "login-email" }
    timeout: 30000
- tapOn: { id: "login-email" }
- inputText: \${EMAIL}
- tapOn: { id: "login-password" }
- inputText: "password1"
- hideKeyboard
- waitForAnimationToEnd
- tapOn: { id: "m3e-ac_login:i5_0" }
- extendedWaitUntil:
    visible: "Feed"
    timeout: 25000
- assertVisible: "Feed"
`;

const FLOW_RESET = `- tapOn: { text: "Keep editing", optional: true }
- tapOn: { text: "Close", optional: true }
- tapOn: { text: "Offers", optional: true }
- tapOn: { text: "Feed", optional: true }
- tapOn: { text: "View all", optional: true }
- tapOn: { text: "Clear filters", optional: true }
- setOrientation: PORTRAIT
`;

function buildSharedSession(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dealsseeker-maestro-'));
  const shared = files.filter((file) => sharedFlows.includes(file));
  // Fix-and-continue: an explicit group selection skips the isolated auth flows.
  // An explicit E2E_FLOWS selection runs just those groups; E2E_AUTH runs the
  // isolated auth flows (which the group selection otherwise skips).
  const standalone = only
    ? files.filter((file) => only.includes(file))
    : process.env.E2E_AUTH
      ? files.filter((file) => authFlows.includes(file))
      : process.env.E2E_FLOWS
        ? []
        : files.filter((file) => !sharedFlows.includes(file));
  const preamble = process.env.E2E_FLOWS || only
    ? `appId: ${APP_ID}\n---\n- launchApp: { clearState: true }\n${PARENT_PREAMBLE.split('---\n')[1]}`
    : PARENT_PREAMBLE;

  for (const file of shared) {
    const content = fs.readFileSync(path.join(flowsDir, file), 'utf8');
    const lines = content.split(/\r?\n/);
    const marker = lines.findIndex((line) => line.trim() === '- assertVisible: "Feed"');
    if (marker === -1) {
      throw new Error(`${file}: missing shared-session marker '- assertVisible: "Feed"'`);
    }
    const body = lines.slice(marker + 1).join('\n');
    fs.writeFileSync(path.join(dir, file), `appId: ${APP_ID}\n---\n${FLOW_RESET}${body}\n`);
  }

  const parentPath = path.join(dir, 'suite.yaml');
  const runFlows = shared.map((file) => `- runFlow: ${file}`).join('\n');
  fs.writeFileSync(parentPath, `${preamble}${runFlows}\n`);

  return { dir, parentPath, standalone, shared };
}

async function register(email, displayName) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName, email, password: 'password1' }),
  });
  if (!response.ok) {
    throw new Error(`Could not register ${email}: ${response.status} ${await response.text()}`);
  }
}

async function seedOffer(email) {
  const loginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password1' }),
  });
  if (!loginResponse.ok) {
    throw new Error(`Could not log in ${email} to seed an offer`);
  }
  const { accessToken } = await loginResponse.json();
  const response = await fetch(`${API_BASE_URL}/api/offers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      description: 'Main Street Cafe coffee at 50% off',
      tags: ['coffee', 'cafe'],
      images: [
        {
          source: 'gallery',
          mimeType: 'image/png',
          sizeBytes: 68,
          width: 1,
          height: 1,
          order: 0,
          dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        },
      ],
      location: { source: 'manual', label: 'New York', position: { lat: 40.7128, lng: -74.006 } },
    }),
  });
  if (!response.ok) {
    throw new Error(`Could not seed offer: ${response.status} ${await response.text()}`);
  }
}

async function main() {
  const maestro = spawnSync('maestro', ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' });
  if (maestro.status !== 0) {
    console.error('maestro CLI not found on PATH. See test/e2e/device/README.md.');
    process.exit(2);
  }

  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = `e2e-${stamp}@example.com`;
  const newEmail = `e2e-new-${stamp}@example.com`;

  try {
    await register(email, 'E2E suite');
    await seedOffer(email);
  } catch (error) {
    console.error(`SETUP FAIL: ${error.message}`);
    process.exit(1);
  }

  // The emulator and app are expected to be running already. Only pin the
  // location so seeded offers fall inside the default search radius.
  spawnSync(adbPath, ['-s', DEVICE_SERIAL, 'shell', 'geo', 'fix', '-74.006', '40.7128'], { stdio: 'ignore' });

  // Seed one gallery image (a screencap of whatever the device currently shows,
  // so the Add Offer flow picks a real device image) for the photo picker.
  const screencap = spawnSync(adbPath, ['-s', DEVICE_SERIAL, 'exec-out', 'screencap', '-p']);
  if (screencap.status === 0 && screencap.stdout && screencap.stdout.length > 0) {
    const seedImagePath = path.join(os.tmpdir(), 'dealsseeker-e2e-seed.png');
    fs.writeFileSync(seedImagePath, screencap.stdout);
    spawnSync(adbPath, ['-s', DEVICE_SERIAL, 'push', seedImagePath, '/sdcard/Pictures/e2e-seed.png'], { stdio: 'ignore' });
    spawnSync(
      adbPath,
      ['-s', DEVICE_SERIAL, 'shell', 'am', 'broadcast', '-a', 'android.intent.action.MEDIA_SCANNER_SCAN_FILE', '-d', 'file:///sdcard/Pictures/e2e-seed.png'],
      { stdio: 'ignore' }
    );
  }

  let generated;
  try {
    generated = buildSharedSession(flows);
  } catch (error) {
    console.error(`FLOW GENERATION FAIL: ${error.message}`);
    process.exit(1);
  }

  // A focused run (E2E_ONLY) has no shared flows, so its parent suite would be
  // an empty boot; skip it and let each selected flow boot itself.
  const files = [
    ...generated.standalone.map((file) => path.join(flowsDir, file)),
    ...(generated.shared.length > 0 ? [generated.parentPath] : []),
  ];

  console.log(`Device E2E: ${generated.standalone.length} isolated auth flow(s) + ${generated.shared.length} shared-session flow(s).`);
  const result = spawnSync(
    'maestro',
    [
      'test',
      `--udid=${DEVICE_SERIAL}`,
      '-e',
      `EMAIL=${email}`,
      '-e',
      `NEW_EMAIL=${newEmail}`,
      ...files,
    ],
    { stdio: 'inherit', shell: process.platform === 'win32' }
  );

  fs.rmSync(generated.dir, { recursive: true, force: true });
  console.log(`\nDevice E2E: ${result.status === 0 ? 'PASS' : 'FAIL'} (${flows.length} flows, one session).`);
  process.exit(result.status === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

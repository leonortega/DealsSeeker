import fs from 'fs';
import path from 'path';

const appConfig = require('../../../src/DealsSeeker.ReactNative/app.json');
const sourceRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src');
const readSource = (relativePath: string) => fs.readFileSync(path.join(sourceRoot, relativePath), 'utf8');

describe('predictive Back (APP.SHELL.002-R13)', () => {
  it('enables the Android predictive Back gesture', () => {
    expect(appConfig.expo.android.predictiveBackGestureEnabled).toBe(true);
  });

  it('keeps the exit confirmation on the Offers view (APP.SHELL.001-R18)', () => {
    const handler = readSource('components/BackNavigationHandler.tsx');
    expect(handler).toMatch(/addEventListener\(\s*['"]hardwareBackPress/);
    expect(handler).toMatch(/app\.exitTitle/);
    // The confirmation is the shared Material 3 dialog, and only its exit control leaves the app.
    expect(handler).toMatch(/M3eDialog/);
    expect(handler).toMatch(/app-exit-confirm/);
    expect(handler).toMatch(/BackHandler\.exitApp\(\)/);
    expect(handler).not.toMatch(/Alert\.alert/);
  });
});

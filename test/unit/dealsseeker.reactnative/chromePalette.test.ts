import fs from 'fs';
import path from 'path';

const sourceRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src');

describe('Material 3 component adoption on shell and auth surfaces (APP.PLATFORM.CHROME.001-R18)', () => {
  const read = (file: string) => fs.readFileSync(path.join(sourceRoot, file), 'utf8');

  it('draws My Account with the approved M3E account frames', () => {
    const source = read('screens/AccountScreen.tsx');
    expect(source).not.toMatch(/react-native-paper/);
    expect(source).toMatch(/<AccountView/);
    expect(read('screens/accountView.tsx')).toMatch(/accountFrame\(/);
  });

  it('draws the Create User surface with the approved M3E register frame', () => {
    const source = read('screens/registerView.tsx');
    expect(source).toMatch(/frameId="ac_register"/);
    expect(source).not.toMatch(/react-native-paper/);
  });

  it('draws the sign-in surface with the approved M3E login frame', () => {
    const source = read('screens/loginView.tsx');
    expect(source).toMatch(/frameId="ac_login"/);
    expect(source).not.toMatch(/react-native-paper/);
  });

  it('uses Paper components for the splash surface', () => {
    const splash = read('screens/SplashScreen.tsx');
    expect(splash).toMatch(/\bSurface\b/);
    expect(splash).toMatch(/\bText\b/);
    expect(splash).toMatch(/t\('app\.title'\)/);
  });

  it('uses one Material Community Icons vocabulary for Paper and PlatformTabIcon on Android', () => {
    const source = read('components/PlatformTabIcon.tsx');
    expect(source).toMatch(/MaterialCommunityIcons/);
    expect(source).not.toMatch(/\bMaterialIcons\b/);
    for (const name of ['plus', 'magnify', 'help', 'compass', 'heart', 'flag', 'chat', 'thumb-up', 'calendar-check']) {
      expect(source).toContain(`'${name}'`);
    }
  });

  it('uses Material 3 default fonts from resolvePaperTheme without a serif landmark override', () => {
    const source = read('utils/theme.ts');
    expect(source).toMatch(/resolvePaperTheme/);
    expect(source).not.toMatch(/landmarkFontFamily/);
  });

  it('uses only Material 3 controls and type roles in the owned chrome components', () => {
    const source = read('components/NativeMapPreview.tsx');
    expect(source).not.toMatch(/<Pressable/);
    expect(source).not.toMatch(/android_ripple/);
    expect(source).not.toMatch(/landmarkFontFamily/);
    expect(source).not.toMatch(/from 'react-native'[^\n]*\bText\b/);
    expect(source).toMatch(/from 'react-native-paper'/);
    expect(source).toMatch(/variant=/);
  });
});

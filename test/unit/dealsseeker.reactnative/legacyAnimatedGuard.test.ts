import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const componentPath = join(
  __dirname,
  '../../../src/DealsSeeker.ReactNative/src/components/OfferDetailModal.tsx'
);

describe('M3 Expressive motion guard', () => {
  it('does not use the legacy React Native Animated API', () => {
    const source = readFileSync(componentPath, 'utf8');
    expect(source).not.toMatch(/import\s*\{[^}]*\bAnimated\b[^}]*\}\s*from\s*'react-native'/);
    expect(source).not.toMatch(/\bnew Animated\.Value\b/);
  });
});

module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src', '<rootDir>/../../test/unit/dealsseeker.reactnative'],
  modulePaths: ['<rootDir>/node_modules'],
  moduleNameMapper: {
    '\\.xml$': '<rootDir>/jest.assetStub.js',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/stubs/**',
  ],
};

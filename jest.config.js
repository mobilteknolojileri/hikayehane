/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src'],
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/src/app/'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // Each spy is restored after its test, even when an assertion throws first.
  restoreMocks: true,
  collectCoverageFrom: ['src/shared/lib/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}'],
  coverageThreshold: {
    './src/shared/lib/': { lines: 80, branches: 80 },
  },
};

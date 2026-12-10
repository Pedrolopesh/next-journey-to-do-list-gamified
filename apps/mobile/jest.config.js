/** Component tests (jest-expo + Testing Library). Pure logic runs in Vitest (`*.test.ts`). */
module.exports = {
  preset: 'jest-expo',
  // The first test of each file compiles React Native: on a CI runner that takes more than 5 s
  testTimeout: 30000,
  testMatch: ['<rootDir>/src/**/*.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};

const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Load next.config.js and .env files for tests
  dir: './',
})

const customJestConfig = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.(test|spec).(js|jsx|ts|tsx)'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: ['src/**/*.{js,jsx,ts,tsx}'],
}

module.exports = createJestConfig(customJestConfig)

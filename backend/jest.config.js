module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'utils/**/*.js',
    'routes/**/*.js',
    'middlewares/**/*.js',
    'models/**/*.js'
  ],
  testMatch: ['**/__tests__/**/*.test.js'],
  verbose: true
};

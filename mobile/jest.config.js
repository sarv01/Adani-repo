/** Test harness only. In the app, these tests run under the app's own jest config. */
module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-svg|@reduxjs|immer|redux|react-redux|@testing-library)/)',
  ],
};

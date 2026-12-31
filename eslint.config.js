const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['node_modules/', '.expo/', 'dist/', 'android/', 'ios/', 'src/components/common/ilustraciones.js'] },
  {
    files: ['__tests__/**', '__mocks__/**'],
    languageOptions: { globals: { jest: 'readonly', describe: 'readonly', test: 'readonly', expect: 'readonly', beforeEach: 'readonly' } },
  },
  {
    rules: {
      // Reglas del compilador de React, que esta app no usa
      'react-hooks/immutability': 'off', 'react-hooks/set-state-in-effect': 'off',
      'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true, caughtErrors: 'none' }],
    },
  },
]);

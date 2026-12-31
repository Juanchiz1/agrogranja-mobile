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
    // Las pantallas no consultan la base de datos: piden y guardan por src/datos
    files: ['src/screens/**', 'src/components/**', 'src/hooks/**', 'src/navigation/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['**/database/db', '**/database/respaldo'], message: 'Usa o agrega una función en src/datos.' }] }] },
  },
  {
    rules: {
      // Reglas del compilador de React, que esta app no usa
      'react-hooks/immutability': 'off', 'react-hooks/set-state-in-effect': 'off',
      'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true, caughtErrors: 'none' }],
    },
  },
]);

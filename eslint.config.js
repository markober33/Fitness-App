const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
module.exports = defineConfig([expo, { rules: { '@typescript-eslint/no-explicit-any': 'error' } }]);

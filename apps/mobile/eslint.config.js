const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  { ignores: ['dist/*', '.expo/*'] },
  {
    // Template code predates this rule; screens are replaced in M4.
    rules: { 'react-hooks/set-state-in-effect': 'off' },
  },
  {
    files: ['src/app/**', 'src/ui/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['@supabase/*'] }] },
  },
];

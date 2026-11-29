import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const ignores = ['**/node_modules/**', '**/dist/**', '**/.expo/**', 'app/**', 'web/**', 'apps/**'];

export default [
  { ignores },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Dependency boundaries (docs plan, section 2.2).
    files: ['packages/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['react*', 'expo*', '@supabase/*', '@lt90/*'] },
      ],
    },
  },
  {
    files: ['apps/mobile/src/app/**', 'apps/mobile/src/ui/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['@supabase/*'] }],
    },
  },
];

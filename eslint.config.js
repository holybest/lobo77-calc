// 린트·복잡도·반환 규칙·의존 규칙. 추적: SWR-016, docs/process/quality-gates.md, 아키텍처 5-1
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import local from './tools/eslint-local-rules.js';

const restrict = (patterns) => [
  'error',
  { patterns: patterns.map((group) => ({ group: [group], message: '아키텍처 5-1 의존 규칙 위반' })) },
];

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      complexity: ['error', 10],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', 300],
      'max-params': ['error', 3],
      'max-depth': ['error', 3],
    },
  },
  {
    files: ['src/**/*.ts'],
    plugins: { local },
    rules: {
      'local/single-return': 'error',
      '@typescript-eslint/explicit-function-return-type': 'error',
    },
  },
  { files: ['src/game/**'], rules: { 'no-restricted-imports': restrict(['../*', '../../*']) } },
  {
    files: ['src/store/**'],
    rules: { 'no-restricted-imports': restrict(['../ui/*', '../app/*', '../ui', '../app']) },
  },
  {
    files: ['src/ui/**'],
    rules: { 'no-restricted-imports': restrict(['../store/*', '../app/*', '../store', '../app']) },
  },
  {
    files: ['src/app/**'],
    rules: { 'no-restricted-imports': restrict(['../game/*', '../store/*', '../ui/*']) },
  },
  { files: ['tests/**/*.ts'], rules: { 'max-lines-per-function': 'off', 'max-lines': 'off' } },
);

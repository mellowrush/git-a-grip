import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const CHILD_PROCESS = {
  name: 'node:child_process',
  message: 'Only src/infrastructure/process-runner.ts may start processes (ADR 0002).',
};

export default defineConfig(
  { ignores: ['dist/', 'docs/', 'node_modules/'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/infrastructure/process-runner.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [CHILD_PROCESS] }] },
  },
  {
    // The core stays independent of the CLI, the OS and concrete adapters.
    files: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '^node:', message: 'Core code uses injected ports, not Node APIs.' },
            {
              regex: '^#(cli|infrastructure)/',
              message: 'Core code must not import adapters.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'process'],
    },
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(node:|#(application|cli|infrastructure)/)',
              message: 'The domain depends on nothing outside src/domain.',
            },
          ],
        },
      ],
    },
  },
);

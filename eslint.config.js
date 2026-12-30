import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'docs', 'test-results', 'playwright-report']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked, reactHooks.configs.flat.recommended],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // Nothing about the deck may leak into the console.
      'no-console': 'error',
      // Rolls must use crypto. The sound code may opt out for noise texture.
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use cryptoInt from src/random.ts.' },
      ],
    },
  },
  {
    files: ['src/game/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['react', 'react-dom', 'react/*', 'react-dom/*'], message: 'Game rules must not depend on React.' }] },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'crypto', message: 'Take a RandomInt argument instead.' },
        { name: 'localStorage', message: 'Game rules must stay pure.' },
        { name: 'window', message: 'Game rules must stay pure.' },
      ],
    },
  },
])

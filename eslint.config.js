import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

// Layer rules from docs/09: imports may only point "down" the stack.
// core  <- store <- (scene | ui) <- app
const layer = (patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

export default [
  { ignores: ['dist/**', 'node_modules/**', 'tools/**'] },
  js.configs.recommended,
  prettier,
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  {
    // Pure logic: no DOM, no Three.js, no upper layers. Testable in Node.
    files: ['src/core/**/*.js'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      ...layer([
        { group: ['three', 'three/*'], message: 'core/ must not use Three.js.' },
        {
          group: ['**/store/**', '**/scene/**', '**/ui/**', '**/app/**'],
          message: 'core/ must not import upper layers.',
        },
      ]),
      'no-restricted-globals': ['error', 'document', 'window', 'requestAnimationFrame'],
    },
  },
  {
    files: ['src/store/**/*.js'],
    rules: layer([
      { group: ['three', 'three/*'], message: 'store/ must not use Three.js.' },
      {
        group: ['**/scene/**', '**/ui/**', '**/app/**'],
        message: 'store/ must not import scene, ui or app.',
      },
    ]),
  },
  {
    files: ['src/scene/**/*.js'],
    rules: layer([
      { group: ['**/ui/**', '**/app/**'], message: 'scene/ and ui/ never import each other.' },
    ]),
  },
  {
    files: ['src/ui/**/*.js'],
    rules: layer([
      { group: ['three', 'three/*'], message: 'ui/ must not use Three.js.' },
      { group: ['**/scene/**', '**/app/**'], message: 'scene/ and ui/ never import each other.' },
    ]),
  },
  {
    files: ['tests/**/*.js', '*.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
];

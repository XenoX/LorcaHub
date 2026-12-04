/* ESLint 8 (legacy config) for the React + TypeScript frontend. Run with `npm run lint`. */
module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', 'dev-dist', 'coverage', 'node_modules', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    // Typing debt (~400 occurrences): off for now, to be re-enabled progressively.
    '@typescript-eslint/no-explicit-any': 'off',
    // Allow intentionally unused names (`_foo`) and props stripped with `...rest` destructuring.
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', ignoreRestSiblings: true },
    ],
  },
};

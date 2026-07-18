import tseslint from 'typescript-eslint';
import boundaries from 'eslint-plugin-boundaries';

export default tseslint.config(
  {
    ignores: [
      'node_modules',
      'dist',
      'coverage',
      'drizzle',
      '.claude',
      '*.config.ts',
      'eslint.config.js',
    ],
  },
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  // Architecture boundaries (spec §4, §6.2). Grows as UI/collectors are added.
  {
    plugins: { boundaries },
    settings: {
      // Resolve TS imports so boundaries can classify dependency targets.
      'import/resolver': { typescript: { project: './tsconfig.json' } },
      // Layers (folders). More are added as app/collectors/widgets land.
      'boundaries/elements': [
        { type: 'db', pattern: 'src/db/**' },
        { type: 'metrics', pattern: 'src/metrics/**' },
        { type: 'validation', pattern: 'src/validation/**' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          policies: [
            {
              // The DB layer is the lowest; it must not depend on domain
              // modules. Domain code goes through the repository, never the
              // reverse (spec §4 layering: validation → metrics → db).
              from: { element: { types: 'db' } },
              disallow: {
                to: {
                  element: { types: { anyOf: ['metrics', 'validation'] } },
                },
              },
              message: 'The db layer must not import metrics or validation.',
            },
            {
              // The metric registry stays independent of validation.
              from: { element: { types: 'metrics' } },
              disallow: { to: { element: { types: 'validation' } } },
              message: 'metrics must not import validation.',
            },
          ],
        },
      ],
    },
  },
  // Raw JSON.parse is allowed only inside src/validation/ (spec §6.1).
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.object.name='JSON'][callee.property.name='parse']",
          message:
            'Raw JSON.parse is only allowed inside src/validation/. Parse through a Zod schema.',
        },
      ],
    },
  },
  {
    files: ['src/validation/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
);

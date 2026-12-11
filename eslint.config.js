// @ts-check
// Flat ESLint config (eslint 9 + angular-eslint 22 + typescript-eslint 8).
// Replaces .eslintrc.json; same rules, globs and ignores.
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = tseslint.config(
  {
    ignores: ['projects/**/*'],
  },
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: ['tsconfig.json'],
      },
    },
    extends: [
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-inject': 'off',
      // Warn: new components should default to OnPush. Components that stay Eager on purpose are listed in the override below.
      '@angular-eslint/prefer-on-push-component-change-detection': 'warn',
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
    },
  },
  {
    // Components that stay Eager on purpose (docs/perf/ONPUSH-PLAN.md).
    files: [
      '**/*.spec.ts', // test host components use Eager so specs detect changes without a fixture markForCheck
      'src/app/app.component.ts', // root: must stay a change source; hosts everything
      'src/app/components/combat-display/combat-display.component.ts', // tick-driven parent (DoCheck); plan batch E
      'src/app/components/combat-page/combat-page.component.ts', // parent of combat-display; plan batch E
      'src/app/components/dev-page/dev-page.component.ts', // dev tool reading live state; low value to convert
      'src/app/components/header/header.component.ts', // widest service surface, mixed async and direct reads
      'src/app/components/player-stats/player-stats.component.ts', // tick-driven (DoCheck), reads live state
    ],
    rules: {
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
    rules: {},
  },
);

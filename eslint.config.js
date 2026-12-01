import path from 'node:path';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
  // Ignore rules from .gitignore (node_modules, build output and plan/) apply here too.
  includeIgnoreFile(gitignorePath),
  // plan/ holds private planning material, so it is never linted. The shadcn CLI writes the ui folders.
  globalIgnores(['plan/**', 'apps/*/src/lib/components/ui/**']),
  js.configs.recommended,
  ts.configs.recommendedTypeChecked,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: {
      // Without tsconfigRootDir, a whole-tree run fails, because apps/ has tsconfig files too.
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser, ...globals.node }
    },
    rules: {
      // typescript-eslint advises turning off no-undef in TypeScript projects.
      'no-undef': 'off'
    }
  },
  {
    // Svelte files under apps/ normally pick up apps/*/eslint.config.js first. These rules
    // cover the same files when this root config is the one that applies.
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.svelte'],
        parser: ts.parser
      }
    }
  },
  {
    // The root config files are JavaScript and sit outside every tsconfig, so typed rules
    // would fail on them. Type-aware checks stay on for TypeScript.
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    extends: [ts.configs.disableTypeChecked]
  }
);

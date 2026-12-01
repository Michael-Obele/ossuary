// Two spaces match the root package.json that Bun writes. The apps keep their own tab config.
/** @type {import("prettier").Config} */
const config = {
  useTabs: false,
  tabWidth: 2,
  singleQuote: true,
  trailingComma: 'none',
  printWidth: 100,
  // No Tailwind plugin here: it needs a v4 stylesheet, and the root has none.
  plugins: ['prettier-plugin-svelte'],
  overrides: [{ files: '*.svelte', options: { parser: 'svelte' } }]
};

export default config;

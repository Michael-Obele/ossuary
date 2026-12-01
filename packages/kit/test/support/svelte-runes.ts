import { plugin } from 'bun';
import { compileModule } from 'svelte/compiler';

// Bun does not know runes. This compiles `.svelte.ts` modules the way Vite does, for tests only.
let done = false;
export function registerRunes(): void {
  if (done) return;
  done = true;
  const ts = new Bun.Transpiler({ loader: 'ts' });
  plugin({
    name: 'svelte-runes-modules',
    setup(build) {
      build.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => {
        const js = ts.transformSync(await Bun.file(path).text());
        const out = compileModule(js, { filename: path, generate: 'client' });
        return { contents: out.js.code, loader: 'js' };
      });
    }
  });
}

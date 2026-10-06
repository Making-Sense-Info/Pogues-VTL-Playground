import { createRequire } from "node:module";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const require = createRequire(import.meta.url);

/** antlr-editor is CJS and would otherwise load the AMD build of Monaco. */
function resolveMonacoEsm(): string {
  const requireFromAntlr = createRequire(require.resolve("@making-sense/antlr-editor/package.json"));
  return requireFromAntlr.resolve("monaco-editor").replace(/min[/\\]vs[/\\]index\.js$/, "esm/vs/index.js");
}

/** Préfixe du site sur GitHub Pages. Vide en local (`yarn dev` reste à la racine). */
const base = process.env.BASE_PATH?.trim() || "/";

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: [{ find: /^monaco-editor$/, replacement: resolveMonacoEsm() }]
  },
  server: {
    port: 5174
  },
  optimizeDeps: {
    include: ["@inseefr/trevas", "monaco-editor"]
  }
});

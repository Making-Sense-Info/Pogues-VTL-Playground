import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const require = createRequire(import.meta.url);
const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * monaco-editor maps `require("monaco-editor")` to the AMD min build.
 * antlr-editor is CJS, so alias the exact package id to the ESM main
 * (includes hover / marker contributions; CSS subpaths stay untouched).
 */
function resolveMonacoEsmMain(): string {
  try {
    const requireFromAntlr = createRequire(
      require.resolve("@making-sense/antlr-editor/package.json")
    );
    return requireFromAntlr.resolve("monaco-editor/esm/vs/editor/editor.main.js");
  } catch {
    return path.resolve(rootDir, "node_modules/monaco-editor/esm/vs/editor/editor.main.js");
  }
}

/** Préfixe du site sur GitHub Pages. Vide en local (`yarn dev` reste à la racine). */
const base = process.env.BASE_PATH?.trim() || "/";

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: [{ find: /^monaco-editor$/, replacement: resolveMonacoEsmMain() }]
  },
  server: {
    port: 5174
  },
  optimizeDeps: {
    include: ["@inseefr/trevas", "monaco-editor"]
  }
});

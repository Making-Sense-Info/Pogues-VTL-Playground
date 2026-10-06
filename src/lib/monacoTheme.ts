import { editor } from "monaco-editor";

let defined = false;

/** Couleurs Améthyste, alignées sur les maquettes Pogues ui-next/14. */
export function defineAmethysteThemes() {
  if (defined) return;
  defined = true;

  editor.defineTheme("amethyste-light", {
    base: "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#0a192e",
      "editorCursor.foreground": "#6750a4",
      "editor.selectionBackground": "#f2e4f4",
      "editor.lineHighlightBackground": "#f4f1f8",
      "editorWidget.background": "#ffffff",
      "editorWidget.border": "#e2dcec",
      "editorSuggestWidget.background": "#ffffff",
      "editorSuggestWidget.foreground": "#0a192e",
      "editorSuggestWidget.selectedBackground": "#f2e4f4",
      "editorSuggestWidget.border": "#e2dcec"
    }
  });

  editor.defineTheme("amethyste-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#1a1528",
      "editor.foreground": "#f5f7fa",
      "editorCursor.foreground": "#c4b5fd",
      "editor.selectionBackground": "#2f2650",
      "editor.lineHighlightBackground": "#252038",
      "editorWidget.background": "#252038",
      "editorWidget.border": "#3d3558",
      "editorSuggestWidget.background": "#252038",
      "editorSuggestWidget.foreground": "#f5f7fa",
      "editorSuggestWidget.selectedBackground": "#2f2650",
      "editorSuggestWidget.border": "#3d3558"
    }
  });
}

import { useEffect, useState } from "react";
import type { Error as VtlError } from "@making-sense/antlr-editor/dist/model";
import VtlExpressionEditor from "./components/VtlExpressionEditor";
import { describeValue, parseBindingValue } from "./lib/bindings";
import { formatResult, runSafely, type BindingInput, type RunMode } from "./lib/run";
import { applyTheme, readTheme, type Theme } from "./lib/theme";
import pkg from "../package.json";
import "./App.css";

const TREVAS_VERSION = pkg.dependencies["@inseefr/trevas"];

type Row = BindingInput & { id: string };

const INITIAL_ROWS: Row[] = [{ id: "age", name: "AGE", raw: '["17", "26", "30"]' }];

const SAMPLE_EXPRESSION = 'cast(nvl($AGE$, "0"), integer) >= 18';

let nextId = 1;

function freshRow(): Row {
  nextId += 1;
  return { id: `row-${nextId}`, name: "", raw: "" };
}

function rowHint(raw: string): { text: string; error: boolean } {
  if (!raw.trim()) return { text: "vide → null", error: false };
  try {
    return { text: describeValue(parseBindingValue(raw)), error: false };
  } catch (error) {
    return { text: error instanceof Error ? error.message : String(error), error: true };
  }
}

export default function App() {
  const [expression, setExpression] = useState(SAMPLE_EXPRESSION);
  const [rows, setRows] = useState<Row[]>(INITIAL_ROWS);
  const [mode, setMode] = useState<RunMode>("occurrences");
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syntaxErrors, setSyntaxErrors] = useState<VtlError[]>([]);
  const [ran, setRan] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => readTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function updateRow(id: string, patch: Partial<BindingInput>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function execute() {
    if (syntaxErrors.length > 0) return;
    const result = runSafely(expression, rows, mode);
    setRan(true);
    if (result.ok) {
      setError(null);
      const head =
        result.occurrences === null
          ? null
          : `${result.occurrences} occurrence${result.occurrences > 1 ? "s" : ""}`;
      setOutput(head ? `${head}\n\n${formatResult(result.results)}` : formatResult(result.results));
      return;
    }
    setOutput(null);
    setError(result.message);
  }

  return (
    <div className="shell">
      <header className="masthead">
        <div>
          <h1>Playground VTL</h1>
          <p>
            Tester une expression Pogues avec des bindings scalaires ou des vecteurs, exécutés
            par Trevas TS.
          </p>
        </div>
        <div className="masthead-tools">
          <div className="theme-switch" role="group" aria-label="Thème">
            <button
              type="button"
              aria-pressed={theme === "light"}
              onClick={() => setTheme("light")}
            >
              Clair
            </button>
            <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
              Sombre
            </button>
          </div>
          <div className="engine">@inseefr/trevas {TREVAS_VERSION}</div>
        </div>
      </header>

      <div className="layout">
        <section>
          <div className="card">
            <h2>Expression</h2>
            <VtlExpressionEditor
              value={expression}
              theme={theme}
              bindingNames={rows.map((row) => row.name)}
              onChange={setExpression}
              onErrors={setSyntaxErrors}
            />
            {syntaxErrors.length > 0 && (
              <p className="hint error">
                L{syntaxErrors[0].line}:{syntaxErrors[0].column} {syntaxErrors[0].message}
              </p>
            )}
          </div>

          <div className="card">
            <h2>Bindings</h2>
            <div className="bindings">
              {rows.map((row) => {
                const hint = rowHint(row.raw);
                return (
                  <div className="row" key={row.id}>
                    <input
                      className="name"
                      aria-label="Nom du binding"
                      placeholder="AGE"
                      value={row.name}
                      onChange={(event) => updateRow(row.id, { name: event.target.value })}
                    />
                    <input
                      className="value"
                      aria-label={`Valeur de ${row.name || "binding"}`}
                      placeholder='18, "texte", null ou [1, 3, 30]'
                      value={row.raw}
                      onChange={(event) => updateRow(row.id, { raw: event.target.value })}
                    />
                    <button
                      type="button"
                      className="icon"
                      aria-label={`Retirer ${row.name || "ce binding"}`}
                      onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                    >
                      ×
                    </button>
                    <p className={hint.error ? "row-meta error" : "row-meta"}>{hint.text}</p>
                  </div>
                );
              })}
            </div>
            <button type="button" className="ghost add" onClick={() => setRows((current) => [...current, freshRow()])}>
              Ajouter un binding
            </button>
            <div className="toolbar">
              <div className="mode-switch" role="group" aria-label="Mode d’exécution">
                <button
                  type="button"
                  aria-pressed={mode === "root"}
                  onClick={() => setMode("root")}
                >
                  À la racine
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "occurrences"}
                  onClick={() => setMode("occurrences")}
                >
                  Occurrences
                </button>
              </div>
              <button type="button" className="run" onClick={execute} disabled={syntaxErrors.length > 0}>
                Exécuter
              </button>
            </div>
          </div>
        </section>

        <aside className="card result-card">
          <h2>Résultat</h2>
          {error ? (
            <pre className="result error">{error}</pre>
          ) : output ? (
            <pre className="result">{output}</pre>
          ) : (
            <pre className="result empty">
              {ran
                ? "Aucun résultat."
                : "À la racine, ou avec sum, un vecteur est un dataset. En occurrences, une évaluation par indice."}
            </pre>
          )}
        </aside>
      </div>
    </div>
  );
}

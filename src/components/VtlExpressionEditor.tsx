import { useCallback, useMemo } from "react";
import { AntlrEditor } from "@making-sense/antlr-editor";
import {
  VariableRole,
  VariableType,
  type Error as VtlError,
  type Tools,
  type Variables
} from "@making-sense/antlr-editor/dist/model";
import * as tools from "@making-sense/vtl-2-1-antlr-tools-ts";
import { getSuggestionsFromRange, monarchDefinition } from "@making-sense/vtl-2-1-monaco-tools-ts";
import { isIdentifier, normalizeName } from "../lib/bindings";
import { defineAmethysteThemes } from "../lib/monacoTheme";
import { monacoTheme, type Theme } from "../lib/theme";
import { filterPoguesDollarCompatibilityErrors } from "../lib/vtlDollarCompatibility";

defineAmethysteThemes();

type Props = {
  value: string;
  theme: Theme;
  bindingNames: string[];
  onChange: (value: string) => void;
  onErrors: (errors: VtlError[]) => void;
};

export default function VtlExpressionEditor({
  value,
  theme,
  bindingNames,
  onChange,
  onErrors
}: Props) {
  const customTools: Tools = useMemo(
    () => ({
      ...tools,
      monarchDefinition,
      getSuggestionsFromRange,
      initialRule: "expr"
    }),
    []
  );

  const variables: Variables = useMemo(() => {
    const entries = bindingNames
      .map(normalizeName)
      .filter(isIdentifier)
      .map(
        (name) =>
          [
            name,
            {
              type: VariableType.STRING,
              role: VariableRole.IDENTIFIER,
              name
            }
          ] as const
      );
    return Object.fromEntries(entries);
  }, [bindingNames]);

  const filterErrors = useCallback(
    (errors: VtlError[], script: string) => filterPoguesDollarCompatibilityErrors(errors, script),
    []
  );

  const options = useMemo(
    () => ({
      minimap: { enabled: false },
      lineNumbers: "off" as const,
      glyphMargin: false,
      folding: false,
      lineDecorationsWidth: 8,
      renderLineHighlight: "none" as const,
      fixedOverflowWidgets: true,
      hover: { enabled: true, above: true },
      fontSize: 14,
      scrollBeyondLastLine: false,
      wordWrap: "on" as const,
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true
    }),
    []
  );

  return (
    <div className="expression-editor">
      <AntlrEditor
        script={value}
        setScript={onChange}
        onListErrors={onErrors}
        filterErrors={filterErrors}
        variables={variables}
        tools={customTools}
        theme={monacoTheme(theme)}
        height="160px"
        options={options}
        shortcuts={{}}
        displayFooter={false}
      />
    </div>
  );
}

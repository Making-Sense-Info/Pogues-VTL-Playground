/**
 * Exception Pogues : `$VAR$` est encore exigé par la génération DDI/XSLT,
 * mais ce n’est pas du VTL. On ignore les erreurs qui ne viennent que du `$`.
 */

type VtlErrorLike = {
  line?: number;
  column?: number;
  message?: string;
};

const DOLLAR_ERROR_MESSAGE =
  /(?:token recognition error at|extraneous input|mismatched input)[:\s]+'\$'/i;

function getCharAtError(script: string, line?: number, column?: number): string | undefined {
  if (typeof line !== "number" || typeof column !== "number" || !script) {
    return undefined;
  }
  const lineText = script.split("\n")[line - 1] ?? "";
  return lineText[column - 1];
}

export function isPoguesDollarCompatibilityError(error: VtlErrorLike, script = ""): boolean {
  const message = error.message ?? "";
  if (DOLLAR_ERROR_MESSAGE.test(message)) {
    return true;
  }
  return getCharAtError(script, error.line, error.column) === "$";
}

export function filterPoguesDollarCompatibilityErrors<T extends VtlErrorLike>(
  errors: T[] = [],
  script = ""
): T[] {
  return errors.filter((error) => !isPoguesDollarCompatibilityError(error, script));
}

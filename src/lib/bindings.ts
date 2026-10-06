export type Scalar = string | number | boolean | null;
export type BindingValue = Scalar | Scalar[];

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function normalizeName(name: string): string {
  const trimmed = name.trim();
  const wrapped = trimmed.match(/^\$([A-Za-z_][A-Za-z0-9_]*)\$$/);
  return wrapped ? wrapped[1] : trimmed;
}

export function isIdentifier(name: string): boolean {
  return IDENTIFIER.test(name);
}

/** Pogues entoure encore les variables de `$`. Trevas attend un identifiant nu. */
export function normalizeExpression(expression: string): string {
  return expression.replace(/\$([A-Za-z_][A-Za-z0-9_]*)\$/g, "$1");
}

function parseScalarToken(token: string): Scalar {
  const value = token.trim();
  if (value === "null") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value)) return Number(value);
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    return value.slice(1, -1);
  }
  throw new Error(`Valeur illisible : ${value || "(vide)"}`);
}

function splitList(inner: string): string[] {
  const parts: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;

  for (const char of inner) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === ",") {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }

  if (quote) throw new Error("Guillemet non fermé dans le vecteur.");
  parts.push(current);
  return parts;
}

export function parseBindingValue(raw: string): BindingValue {
  const value = raw.trim();
  if (value === "") return null;
  if (value.startsWith("[")) {
    if (!value.endsWith("]")) throw new Error("Vecteur mal fermé : il manque ].");
    const inner = value.slice(1, -1).trim();
    if (inner === "") return [];
    return splitList(inner).map(parseScalarToken);
  }
  return parseScalarToken(value);
}

export function describeValue(value: BindingValue): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return "vecteur vide";
    return value.length === 1 ? "vecteur · 1 valeur" : `vecteur · ${value.length} valeurs`;
  }
  if (value === null) return "null";
  return `scalaire · ${typeof value === "string" ? "texte" : typeof value}`;
}

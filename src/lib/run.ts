import { Parser as VtlParser } from "@making-sense/vtl-2-1-antlr-tools-ts";
import { interpret } from "@inseefr/trevas";
import {
  describeValue,
  isIdentifier,
  normalizeExpression,
  normalizeName,
  parseBindingValue,
  type BindingValue,
  type Scalar
} from "./bindings";

type CastType = "integer" | "number" | "string" | "boolean";

type Dataset = {
  dataStructure: { name: string; type: number; role: number }[];
  dataPoints: Scalar[][];
};

type EngineValue = Scalar | Dataset;

export type BindingInput = {
  name: string;
  raw: string;
};

export type PreparedBinding = {
  name: string;
  value: BindingValue;
  summary: string;
};

export type RunMode = "root" | "occurrences";

export type RunSuccess = {
  ok: true;
  expression: string;
  results: unknown;
  mode: RunMode;
  occurrences: number | null;
};

export type RunFailure = {
  ok: false;
  message: string;
};

type EngineBindings = Record<string, EngineValue>;

function prepare(rows: BindingInput[]): PreparedBinding[] {
  const prepared: PreparedBinding[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const name = normalizeName(row.name);
    if (!name && !row.raw.trim()) continue;
    if (!name) throw new Error("Un binding n’a pas de nom.");
    if (!isIdentifier(name)) {
      throw new Error(`« ${name} » n’est pas un identifiant VTL.`);
    }
    if (seen.has(name)) throw new Error(`Le binding « ${name} » est en double.`);
    seen.add(name);

    const value = parseBindingValue(row.raw);
    prepared.push({ name, value, summary: describeValue(value) });
  }

  return prepared;
}

function scalarBindings(prepared: PreparedBinding[]): EngineBindings {
  const bindings: EngineBindings = {};
  for (const binding of prepared) {
    if (Array.isArray(binding.value)) {
      throw new Error(`« ${binding.name} » est un vecteur. L’exécution à la racine n’accepte que des scalaires.`);
    }
    bindings[binding.name] = binding.value;
  }
  return bindings;
}

function castScalar(value: Scalar, type: CastType, name: string): Scalar {
  if (value === null) return null;
  if (type === "string") return String(value);
  if (type === "boolean") {
    if (typeof value === "boolean") return value;
    throw new Error(`« ${name} » : ${JSON.stringify(value)} n’est pas un booléen.`);
  }
  const numeric = typeof value === "number" ? value : Number(String(value).trim());
  if (Number.isNaN(numeric)) {
    throw new Error(`« ${name} » : ${JSON.stringify(value)} n’est pas un nombre.`);
  }
  if (type === "integer" && !Number.isInteger(numeric)) {
    throw new Error(`« ${name} » : ${JSON.stringify(value)} n’est pas un entier.`);
  }
  return numeric;
}

function columnType(values: Scalar[], forced?: CastType): number {
  if (forced === "integer") return VtlParser.INTEGER;
  if (forced === "number") return VtlParser.NUMBER;
  if (forced === "boolean") return VtlParser.BOOLEAN;
  if (forced === "string") return VtlParser.STRING;
  const present = values.filter((value) => value !== null);
  if (present.length === 0) return VtlParser.STRING;
  if (present.every((value) => typeof value === "boolean")) return VtlParser.BOOLEAN;
  if (present.every((value) => typeof value === "number" && Number.isInteger(value))) return VtlParser.INTEGER;
  if (present.every((value) => typeof value === "number")) return VtlParser.NUMBER;
  return VtlParser.STRING;
}

/** Une colonne, une ligne par valeur. Trevas agrège une mesure, pas un tableau JS. */
function vectorAsDataset(name: string, values: Scalar[], forced?: CastType): Dataset {
  const data = forced ? values.map((value) => castScalar(value, forced, name)) : values;
  return {
    dataStructure: [{ name, type: columnType(data, forced), role: VtlParser.MEASURE }],
    dataPoints: data.map((value) => [value])
  };
}

/**
 * Trevas ne sait pas caster un dataset. `cast(AGE, integer)` est donc appliqué
 * sur la colonne, et l’appel disparaît de l’expression.
 */
function liftVectorCasts(
  expression: string,
  names: string[]
): { expression: string; casts: Map<string, CastType> } {
  const casts = new Map<string, CastType>();
  let next = expression;
  for (const name of names) {
    const pattern = new RegExp(`\\bcast\\s*\\(\\s*${name}\\s*,\\s*(integer|number|string|boolean)\\s*\\)`, "gi");
    next = next.replace(pattern, (_match, type: string) => {
      const castType = type.toLowerCase() as CastType;
      const previous = casts.get(name);
      if (previous && previous !== castType) {
        throw new Error(`« ${name} » est casté à la fois en ${previous} et en ${castType}.`);
      }
      casts.set(name, castType);
      return name;
    });
  }
  return { expression: next, casts };
}

function bindingsAtRoot(prepared: PreparedBinding[], expression: string): {
  expression: string;
  bindings: EngineBindings;
} {
  const vectorNames = prepared.filter((binding) => Array.isArray(binding.value)).map((binding) => binding.name);
  const lifted = liftVectorCasts(expression, vectorNames);
  const bindings: EngineBindings = {};
  for (const binding of prepared) {
    bindings[binding.name] = Array.isArray(binding.value)
      ? vectorAsDataset(binding.name, binding.value, lifted.casts.get(binding.name))
      : binding.value;
  }
  return { expression: lifted.expression, bindings };
}

function bindingsAt(prepared: PreparedBinding[], index: number): EngineBindings {
  const bindings: EngineBindings = {};
  for (const binding of prepared) {
    bindings[binding.name] = Array.isArray(binding.value) ? binding.value[index] : binding.value;
  }
  return bindings;
}

function vectorLength(prepared: PreparedBinding[]): number | null {
  const vectors = prepared.filter((binding) => Array.isArray(binding.value));
  if (vectors.length === 0) return null;

  const lengths = new Set(vectors.map((binding) => (binding.value as Scalar[]).length));
  if (lengths.size > 1) {
    const detail = vectors
      .map((binding) => `${binding.name} (${(binding.value as Scalar[]).length})`)
      .join(", ");
    throw new Error(`Les vecteurs n’ont pas la même longueur : ${detail}.`);
  }
  return [...lengths][0];
}

/** Trevas n’agrège qu’un dataset. `sum(17)` produit « expected DATASET, got SUM ». */
const AGGREGATE =
  /\b(?:sum|avg|count|median|min|max|stddev_pop|stddev_samp|var_pop|var_samp)\s*\(/i;

function expressionAggregates(expression: string): boolean {
  return AGGREGATE.test(expression);
}

/**
 * À la racine, un vecteur devient un dataset d’une mesure.
 * Un agrégat (`sum`, `avg`, …) aussi : Trevas refuse un scalaire.
 * Sinon, en occurrences, chaque vecteur est lu à l’indice courant.
 * Les scalaires sont repris tels quels. Tous les vecteurs ont la même taille.
 */
export function runExpression(expression: string, rows: BindingInput[], mode: RunMode): RunSuccess {
  const script = normalizeExpression(expression).trim();
  if (!script) throw new Error("L’expression est vide.");

  const prepared = prepare(rows);

  if (mode === "root" || expressionAggregates(script)) {
    const rooted = bindingsAtRoot(prepared, script);
    return {
      ok: true,
      expression: rooted.expression,
      results: interpret(rooted.expression, rooted.bindings),
      mode,
      occurrences: null
    };
  }

  const length = vectorLength(prepared);
  if (length === null) {
    return {
      ok: true,
      expression: script,
      results: interpret(script, scalarBindings(prepared)),
      mode,
      occurrences: null
    };
  }

  const results: unknown[] = [];
  for (let index = 0; index < length; index += 1) {
    results.push(interpret(script, bindingsAt(prepared, index)));
  }

  return { ok: true, expression: script, results, mode, occurrences: length };
}

function isDataset(value: unknown): value is Dataset {
  return (
    value !== null &&
    typeof value === "object" &&
    "dataStructure" in value &&
    "dataPoints" in value &&
    Array.isArray((value as Dataset).dataPoints)
  );
}

export function formatResult(value: unknown): string {
  if (typeof value === "undefined") return "undefined";
  if (isDataset(value)) {
    const points = value.dataPoints;
    if (points.length === 1 && points[0]?.length === 1) return formatResult(points[0][0]);
    if (value.dataStructure.length === 1) {
      return JSON.stringify(
        points.map((row) => row[0]),
        null,
        2
      );
    }
  }
  return JSON.stringify(value, null, 2) ?? String(value);
}

export function runSafely(
  expression: string,
  rows: BindingInput[],
  mode: RunMode
): RunSuccess | RunFailure {
  try {
    return runExpression(expression, rows, mode);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, message };
  }
}

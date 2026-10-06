# Pogues VTL Playground

Try a VTL expression with bindings before pasting it into Pogues.

Demo: [making-sense-info.github.io/Pogues-VTL-Playground](https://making-sense-info.github.io/Pogues-VTL-Playground/)

## Run locally

```bash
yarn
yarn dev
```

Open [http://localhost:5174](http://localhost:5174).

A push on `main` publishes the demo.

## Bindings

A binding is a name and a value.

- scalar: `18`, `3.14`, `"text"`, `true`, `false`, `null` (or an empty field)
- vector: `[1, 3, 30]` or `["17", "26", "30"]`

Two ways to run it:

- At the root: one pass. A vector is a one-column dataset, so `sum(cast($AGE$, integer))` works.
- Occurrences: one evaluation per index. Vectors must be the same length. Scalars stay as they are. `sum`, `avg` and the other aggregates still run once, on the dataset.

`$AGE$` is rewritten to `AGE` before execution, as in Pogues.

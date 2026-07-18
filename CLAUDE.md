# CLAUDE.md — OmniLife

Personal life-tracking app: unified observation journal + auto-collectors (steps, screen time) + daily survey + manual expenses + home-screen widgets. React Native + Expo (dev build), TypeScript, Android-first, local-first (SQLite).

Full specification: `docs/spec.md`. Architecture decisions: `docs/adr/`. Read the relevant ADRs before proposing architectural changes — do not re-litigate accepted decisions; if a decision must change, write a superseding ADR first.

## Commands

- `pnpm check` — typecheck + eslint + knip + vitest. **A task is not done until this is green. Run it yourself before finishing any task.**
- `pnpm dev` — expo start (dev build)
- `pnpm test` — vitest only
- `pnpm android` — build & run on connected device

## Definition of done

1. `pnpm check` is green.
2. New architectural decision → ADR added in `docs/adr/` (MADR short format).
3. No new dependencies without an ADR.
4. Core data logic changes (journal, aggregation, schemas, collectors' checkpoints, export) are covered by vitest tests.

## Architecture rules (enforced by eslint-plugin-boundaries — do not fight the linter)

- All DB access goes through `src/db/repository.ts`. Screens, widgets, and collectors never import `expo-sqlite` or Drizzle tables directly.
- `src/collectors/` never imports UI. Collectors write to the journal via the repository, nothing else.
- Widgets read only the pre-computed snapshot (SharedPreferences), never the DB.
- The observation journal is **append-only**: corrections are new rows + soft delete (`deletedAt`). Never UPDATE a value in place, never hard-DELETE.

## Data rules

- Every data boundary goes through Zod: collector output, user input, `meta` JSON, import/export, metric registry at startup. Raw `JSON.parse` is allowed only inside `src/validation/`.
- Zod schemas derive from Drizzle tables via `drizzle-zod`, then `.extend()`/`.refine()`. Never hand-write a duplicate of a table type.
- Money is stored in kopecks (integer). Timestamps are unix ms. `timestamp` = when the event happened; `createdAt` = when it was recorded — they legitimately differ (evening survey about the day).
- New metric = row in the metric registry, not a schema migration. If you're writing a migration to add a metric, you're doing it wrong.

## Code style

- No `any`. No `as`-casts or non-null `!` without a `// justified:` comment explaining why.
- Do not abstract until the third repetition. Two similar functions are fine.
- Do not add "just in case" exports, options, or config — knip will flag them and the task fails DoD.
- Survey questions are generated from the metric registry. Never hardcode a question in UI.
- Prettier formats; do not argue with it.

## Design rules (direction not final — see spec §7)

- Two candidate mockups exist (`docs/mockups/`): dark "instrument" and light "field journal". Do not invent a third visual style; when building UI, ask which candidate to follow if unclear.
- Invariants regardless of direction: green is the core color; all numbers (metrics, money, time) render in JetBrains Mono with tabular figures; no red anywhere; the recording-dot pulse reflects real collector state; motion is minimal (pulse + value count-up only).
- Colors come only from the active theme's token set. Never introduce ad-hoc hex values. No gradients or decorative shadows.

## Workflow

- Risky/native things first: if a task involves an untested native capability (UsageStats, Health Connect, widgets, background tasks), build the smallest possible proof on a real device before integrating it into the app.
- Prefer editing existing files over creating new ones. Keep the module layout from `docs/spec.md` §4.
- When `pnpm check` fails, fix the cause. Adding `eslint-disable` requires a `// justified:` comment and is a last resort.
- Ask before: changing the DB schema, adding a dependency, touching anything under `android/` natively.

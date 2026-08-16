# Lock-In Ledger — Project Brief (for handoff to Claude Code)

## 1. What this is

A personal, single-user habit tracker for a one-year "lock-in" commitment. It's a
**single self-contained HTML file** (`lock-in-ledger.html`) — no backend, no
accounts, no cloud. It runs entirely in the browser and reads/writes a real
`.xlsx` file that lives on the user's own computer.

The person building this wanted something more capable and better-looking than
free habit-tracker apps, while staying simple enough to actually finish, fully
local, and free forever. It's explicitly a personal project / vibe-coding
exercise, not a product for other users.

## 2. Core architecture decisions (and why)

- **No backend, no database.** Everything lives in one `.html` file the user
  double-clicks open in Chrome or Edge.
- **Persistence = a real Excel file**, not localStorage (which isn't available
  in this environment anyway, and the user specifically wanted an inspectable,
  portable file). Two mechanisms:
  - **Chrome/Edge**: uses the File System Access API (`showOpenFilePicker`,
    `showSaveFilePicker`, `FileSystemFileHandle.createWritable()`) to write
    straight back to the chosen `.xlsx` on every save. This is the primary path.
  - **Any other browser**: manual fallback — "Import .xlsx" (file input +
    FileReader) to load, "Download .xlsx" to save; user has to overwrite the
    file by hand. Feature-detected via `'showOpenFilePicker' in window`.
  - Reading/writing the workbook uses **SheetJS (xlsx.full.min.js)** via CDN.
- **Charts** use **Chart.js** (UMD build via CDN) — line, bar, scatter,
  doughnut, and mixed bar+line charts are all in use.
- **Fonts**: JetBrains Mono everywhere (Google Fonts), reinforcing a
  code/terminal/data-analytics aesthetic (see §6).

## 3. The Excel file structure (3 sheets)

- **`Config`** — one row per habit: `id, name, type, unit, goal, points,
  sourceId, operator, target`. This is the full habit schema (see §4).
- **`Log`** — one row per day. Columns are `Date, <habit 1>, <habit 2>, ...,
  Notes`, in the same order as `Config`. Booleans store `true/false`, numerics
  store numbers, derived habits get a blank column (they're never logged
  directly — they're computed).
- **`Meta`** — key/value settings. Currently just `overallThreshold` (the %
  used to decide whether a day counts as "streak fulfilled" — see §5).

## 4. Habit data model — this is the heart of the project

This evolved directly from a spreadsheet backbone the user designed by hand
(they use the same mental model: a variable list, a target/objective layer,
and a coefficient/points layer). Three habit **types**:

1. **`boolean`** — directly toggled yes/no each day in the UI (e.g. gym, no
   alcohol, bed made, texted family).
2. **`numeric`** — a raw number logged each day (e.g. sleep hours, calories,
   protein, carbs, fats). Can be purely informational (no target, just
   tracked) or have an optional `goal` (a daily threshold used only for that
   habit's own personal streak, e.g. "8+ hrs sleep, N days in a row").
3. **`derived`** — a **computed boolean**, not entered directly. Configured
   with `sourceId` (a numeric habit), `operator` (`gte` or `lte`), and
   `target`. Example: `sleep_requirements` = `sleep_hours >= 7.5`. In the
   daily log UI this renders as a read-only "met / not met" badge that updates
   live as the person types the source number — no duplicate input. This is
   the direct implementation of the user's spreadsheet pattern where
   `calories_obj`, `protein_obj`, `sleep_requirements` etc. are formulas
   comparing a raw tracked number against a settable target.

Every `boolean` and `derived` habit also has:
- **`points`** — its weight/coefficient in the daily score (defaults to `1`
  if unset, for backward compatibility). Not all habits are worth the same —
  e.g. gym might be 5 points, texting family might be 1 point.
- **`goal`** (boolean only) — an optional personal monthly target (e.g. "hit
  the gym 16 days this month"), independent from the points/score system,
  purely for that single habit's own streak/progress bar.

## 5. The scoring engine (points-weighted overall streak)

This is the most important piece of business logic and it directly mirrors
what the user built in their own spreadsheet:

```
day_ratio = (sum of points for every boolean/derived habit completed that day)
            / (sum of points for every boolean/derived habit that exists)

day counts toward "overall_streak" if day_ratio >= overallThreshold%
```

`overallThreshold` is a single global setting (default 70%), user-editable via
an inline input in the hero section. The rationale, in the user's own words:
if you have 10 tracked habits and hit 9 of them, missing one shouldn't zero
out your "I showed up today" streak — so it's a weighted percentage, not an
all-or-nothing check.

Key functions (in the current JS): `isScorable(h)` (true for boolean/derived),
`isHabitDoneOnDate(habit, dateKey)` (resolves both direct and derived
booleans), `dayCompletionRatio(dateKey)` (the formula above),
`computeOverallStreak()` (walks backward from today while the ratio holds).

This same weighted logic powers: the hero's `overall_streak` counter, the
heatmap, the weekly diagnostic, the `daily_goals` donut (see below), and the
`goal_trend` analytics chart.

## 6. Visual design system

Went through several iterations, converging on:

- **Chapter/band layout**: full-bleed alternating black/white horizontal
  sections (originally inspired by a PlayStation marketing site design
  system the user supplied), each edge-to-edge, `max-width:1680px` inner
  container so desktop space isn't wasted.
- **Typography**: JetBrains Mono throughout — display numbers, labels,
  buttons, tables. Section headers are small, lowercase, code-variable-styled
  labels (e.g. `analytics`, `heatmap`, `daily_goals`) in the brand blue —
  NOT literal fake code / fake Jupyter cells (an earlier iteration tried
  "In [4]: df.describe()" style fake notebook chrome; the user liked the data
  vibe but said it was too much / not approachable for non-programmers, so it
  was stripped back to just small code-styled labels).
- **Color**: `#0070d1` (PlayStation Blue) as the single primary accent used
  sparingly; `#1FA971` green reserved specifically for the `daily_goals`
  completion ring (a deliberate departure from all-blue, per the user's own
  mockup); `#c81b3a` red for "below baseline" / destructive actions.
- **Block system**: every "box" (habit-summary card, heatmap card, analytics
  card, goals widget) shares the same treatment — white background, 2px solid
  black border, 8px radius, consistent padding — explicitly requested for a
  clean, symmetric, uniform-block look. Dashboard columns use CSS Grid with
  `align-items:stretch` + flex children so uneven content heights don't break
  the symmetry.
- All UI copy is in **simple English** (an explicit late-stage request — the
  project started with some Spanish default habit names/labels that were all
  translated over).

## 7. Page structure (top to bottom, current version)

1. **Nav** — wordmark, file connection status (dot + filename), file action
   buttons (open/create/import/download).
2. **Hero (dark band)** — two columns: (a) white bordered card with
   `overall_streak = N days`, the editable threshold % input, and a list of
   individual habit streaks; (b) `day_counter` — day X of 365, progress bar.
3. **Primary dashboard (light band, 3 equal-height columns)** — deliberately
   placed right after the hero so analytics is the first substantial thing
   the user sees, not buried under a data-entry form:
   - **heatmap** — month/year toggle, one small calendar per boolean/derived
     habit, stacked.
   - **analytics** — a dropdown-driven module (see §8).
   - **daily_goals** — a donut ring showing *today's* live point-completion
     (see below).
4. **today_log (light band)** — the daily data-entry form: toggles for
   boolean habits, number inputs for numeric habits, read-only status badges
   for derived habits, a notes textarea, and the "log_today" save button.
5. **streaks (dark band)** — one card per boolean/derived habit with its own
   streak + (if it has a `goal`) a monthly progress bar.
6. **weekly_diagnostic (light band)** — splits the current month into weeks
   and shows the average day-score % per week, so the user can spot patterns
   like "week 3 always falls off."
7. **manage_habits (light band)** — add/edit/remove habits, including the
   `derived` type's source/operator/target/points fields; a row of one-click
   presets (Sleep hours, Gym, Protein, Calories, Carbs, Fats, No alcohol,
   Screen time, 10k steps, Water, Bed made, Room tidy, Texted family).
8. **Footer (blue band)** — the only other full-bleed blue moment on the
   page besides the primary CTA color, per the design system's "blue is
   precious" rule.

## 8. The `analytics` module in detail

A single dropdown-driven panel (in dashboard column 2) with these modes:

- **`describe`** (default on load) — pandas-`.describe()`-style table
  (count/mean/std/min/p25/p50/p75/max) for every numeric habit.
- **`corr_matrix`** — pairwise Pearson correlation across *all* habits
  (numeric habits use their raw value; boolean/derived resolve to 0/1),
  rendered as a colored NxN grid (blue = positive, red = negative, white =
  none), like `sns.heatmap(df.corr())`.
- **`goal_trend`** — bar chart of points earned per day (week/month/year
  selectable) with a flat dashed reference line at the threshold-required
  point value; bars are green if at/above the line, red if below; a stat line
  shows the period average vs. the baseline.
- **`trend`** — simple line chart of one numeric habit over time.
- **`dual_axis`** — two habits (any type) plotted on independent y-axes.
- **`stacked_bar`** — up to 3 numeric habits as a stacked bar chart (last 14
  days) — this was explicitly modeled on a "calories + macros" stacked-bar
  idea from a reference doc the user provided.
- **`scatter_corr`** — scatter plot between two habits with an optional
  "t+1" lag toggle (to test things like "did no-alcohol yesterday correlate
  with gym today"), reporting Pearson `r` and `n`.
- **`completion`** — a doughnut of points earned vs. total for a chosen
  period (week/month/year).

## 9. The `daily_goals` donut — today-only, live

Deliberately **not** a weekly/rolling average — it represents *today's*
point-completion only, updates live (no save required) as the person toggles
habits or types numbers in the `today_log` form, and always renders a full
ring (0% = full gray ring, not a blank dash) so it never looks "broken" when
empty. Implemented via `getTodayLiveScore()`, which reads current DOM state
(toggle classes / input values) rather than only committed `state.logs`.

## 10. Known open items / things not yet done

- **No mobile layout yet.** Everything so far has been explicitly built and
  discussed as the desktop version; the user has said a separate mobile
  layout (probably tabs/accordion, bigger touch targets) is a distinct future
  task, not started.
- **Apple Health / iPhone steps integration** — discussed but not built.
  Reality check already given to the user: no true real-time push is
  possible from iOS to a local file. Options discussed, ranked by
  recommendation:
  1. **Apple Shortcuts automation** (free, native) writing a small CSV/JSON
     to iCloud Drive daily → a future "Import Health data" button in the
     ledger reads/merges it on open. *This is the recommended path.*
  2. **Health Auto Export / HealthyApps** (a real third-party iOS app) for
     more robust background automation to iCloud Drive/Dropbox/REST — free
     tier is manual-export only, background automation is paid.
  3. A self-hosted REST endpoint — rejected for now, breaks the
     "everything local, no accounts" architecture.
- **Ambiguity in the user's original spreadsheet** not fully resolved:
  `macro_obj` and `sc_time_respected` were implemented as plain directly-
  toggled booleans (not `derived`) because the sample data didn't show a
  clear source-numeric + formula for them the way `sleep_requirements`,
  `calories_obj`, and `protein_obj` did. Worth confirming with the user
  whether those should become `derived` habits too (and from what source).
- **`manage_habits` form is getting crowded** — now has up to 8 conditional
  fields (name, type, unit, goal, points, source, operator, target) show/hide
  based on type. Works, but could use a visual pass (e.g. splitting into two
  rows, or a small modal) — flagged but not requested yet.
- **No data-visualization skill or docx/pptx involved** — this is a pure
  HTML/JS/Chart.js/SheetJS build; no Python, no server. Worth remembering
  when continuing in Claude Code so effort isn't spent looking for a backend
  that doesn't exist.

## 11. Version history (conceptual, not literal file diffs)

1. Baseline habit tracker: local `.xlsx`, File System Access API, streaks,
   year heatmap, trend chart.
2. Reskinned to a supplied PlayStation-style design system (black/white/blue
   chapters, pill buttons, 8px cards) + added goal-driven monthly targets and
   a weekly diagnostic, inspired by two reference docs the user provided
   (a Google Sheets habit-tracker tutorial transcript, and a "habit matrix"
   doc listing chart types/correlations).
3. Full terminal/data-analytics reskin: JetBrains Mono everywhere, added
   `describe()` and `corr_matrix` analytics modes, Jupyter-style "In/Out"
   cell chrome (later removed for being too much).
4. User-driven layout redesign from a hand-made mockup: wide desktop
   container, 2-col hero (streak summary + day counter), 3-col primary
   dashboard (heatmap/analytics/daily_goals) placed immediately after the
   hero, `daily_goals` as a green live-filling ring, month/year heatmap
   toggle, editable overall-streak threshold %, `goal_trend` chart.
5. Symmetry pass (equal-height dashboard boxes) + `goal_trend` chart with
   red/green bars against a threshold reference line.
6. **Current**: full points-weighted scoring engine + `derived` habit type,
   migrating the entire app's core logic to match a spreadsheet backbone the
   user designed by hand (variables → targets/objectives → coefficients).

## 12. Where the code actually lives

Single file, currently named `lock-in-ledger.html`, self-contained (all CSS/JS
inline, only external dependencies are three CDN scripts: Google Fonts,
SheetJS, Chart.js). No build step, no package.json, no framework — plain
DOM manipulation with template-string HTML generation. This is intentional
(the user wants to understand and modify it directly, and values reliability
over scalability since it's single-user).

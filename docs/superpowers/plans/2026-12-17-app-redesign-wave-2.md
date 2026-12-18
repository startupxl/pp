# App Redesign Wave 2 (Leadership) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the 13 Leadership framework pages onto the Wave 0 frame and design (the catalogue lists 14 entries; `okr` appears twice and is one page), each with an answer-first layout and tests that protect saved work.

**Architecture:** Same as Wave 1. Each page drops its own load/save/header code for `useFrameworkDoc` + `<FrameworkFrame>`. Its existing analysis moves unchanged into a pure `pages/<tool>/model.js` that tests pin. The Wave 1 blocks (`AnswerCard`, `Stat`, `ItemList`, `PlotGrid`, `NumberField`, `EmptyHint`) are reused, and Task 1 adds three inputs these pages repeat: progress, a 1–5 rating and a choice cell. Page AI panels and "AI …" labels on rule-based text are removed. The frame's Coach and "Turn into a pitch" replace them.

**Tech Stack:** React 19, React Router 7, Tailwind 4 tokens, Vitest + React Testing Library, the page kit (`client/src/test/pageKit.jsx`: `standardPageTests`, `renderFrameworkPage`, `lastSavedData`, `expectOriginalFieldsKept`, `frameReady`), the dev gallery, and `scratchpad/reg.py <tool> <Component>` for fixture and gallery registration.

**Spec:** `docs/superpowers/specs/2026-12-17-app-redesign-design.md` (the "Each framework's contents" principles; Waves table row 2). Wave 1 plan and rulings: `docs/superpowers/plans/2026-12-17-app-redesign-wave-1.md`.

## Global Constraints

- Stored data stays compatible. Every field a page saves today keeps its name, type and meaning; new fields are optional. Opening a document never saves.
- Defaults fill data in memory only, through `useFrameworkDoc`'s `defaults`. This includes the sample tasks in Eisenhower, the default quarters in Roadmap, the default skills in Skill Matrix, and the merged `defaultData()` in 360 Feedback and Performance Review.
- Each page's existing computed output keeps its formula and thresholds; only how it's shown changes. Labels become sentence case: "On track", "Exceeds expectations", "In progress". Stored values keep their spelling, e.g. a milestone `status: "In Progress"`.
- No text calls a rule-based result "AI", e.g. "AI Strategy Advisor", "AI Insights Summary", "AI Insight Engine". Free plan has no AI buttons; Coach and "Turn into a pitch" come only from the frame (Pro/Team).
- Coach actions follow the Wave 1 contract:
  - `coachActions=[{type,label,payload}]`, where `payload` is a string describing the exact keys the page reads.
  - `onApplySuggestion(s)` returns `true` when applied and `false` otherwise.
  - It appends and never overwrites the user's text.
- Lists are edited, removed and moved by position, never by `id`, so old items without ids are safe. Values that move a row elsewhere when they change, such as a re-sorting or regrouping value, use `NumberField commitOnBlur`.
- Tokens only (`ink*`, `line*`, `bg*`, `accent*`, `success*`, `flag*`, `warn*`, `glow-*`); small green text uses `success-ink`. No old token names, no hex colours.
- Layout and accessibility:
  - No sideways page scroll at 375 px. Wide grids (RACI, Skill Matrix, Gantt) scroll inside a `relative overflow-x-auto` wrapper.
  - Every control is reachable and named for keyboard and screen readers.
  - No hover-only buttons: remove buttons are always visible.
  - No component is defined inside another component's render.
- Wave 2 ships only when `npm test` (server + client) and `npm run build --prefix client` pass. Pushing `main` deploys: no push until Task 9, and then only with the owner's go-ahead.

## Review Focus

1. **Empty or missing numbers:** capacity 0 in Sprint Planning, `capacityHours: 0`, KR `confidence` missing, a milestone without `progress`, a Workspace task with no or invalid `start`, Critical Path with a dependency cycle. Nothing shows `NaN`, `Infinity` or "Invalid Date". Test: each page's sparse fixture plus a "broken" fixture where listed; `standardPageTests` asserts no NaN/Infinity, and the Workspace test also asserts no "Invalid Date".
2. **Maps keyed by id or name:** RACI `assignments[personId]`, Skill Matrix `levels[skillName]`. Editing one cell changes only that key, and removing a person or skill removes only their keys. Tests: RACI "setting a role saves only that cell", Skill Matrix "setting a level saves only that skill".
3. **Lists of plain strings with duplicates:** the Johari areas in 360 Feedback, the skills list. Removing one removes exactly that position. Test: 360 "removes the second of two identical blind spots".
4. **Rows that move when edited:** Sprint backlog ↔ sprint, Roadmap quarter moves, Eisenhower quadrant toggles. After the move the item keeps every field and lands at the end of its new list, and focus isn't lost while typing. Tests: Sprint "moving a task keeps all its fields"; Roadmap "moving a milestone keeps all its fields".
5. **Dates:** Workspace timeline and today line, Charter milestone dates, OKR target dates. Tests pass `today` in, never read the clock inside the model; dates are shown in the person's locale without throwing on `""`. Test: Workspace model "an empty start date falls back to today without NaN".

---

### Task 1: Inputs and "what good looks like" for Leadership

**Files:**
- Create: `client/src/components/blocks/ProgressField.jsx`, `RatingField.jsx`, `ChoiceCell.jsx`
- Modify: `client/src/components/blocks/index.js`, `client/src/catalog/goodLooksLike.js`
- Test: `client/src/components/blocks/blocks.test.jsx`, `client/src/catalog/catalog.test.js`

**Interfaces (Produces):**
- `ProgressField({ label, value, onChange })`: a 0–100 range (step 5) with the number shown beside it, `aria-label={label}`. Reports a Number, or a string when the stored value is a string.
- `RatingField({ label, value, onChange, max = 5 })`: `role="radiogroup"` `aria-label={label}` of `max` buttons (`role="radio"`, `aria-checked`, named "N of 5"); arrow keys move the value; clicking reports the integer.
- `ChoiceCell({ label, value, options: [{ value, short, long }], onChange })`: a compact `<select aria-label={label}>` showing `short` in the cell (e.g. "R") and `long` in the menu (e.g. "Responsible"); `""` shows "—".

- [ ] **Step 1: Write the failing tests.**
  - `ProgressField` "reports a number from the slider": value 40, change to 65 → `onChange(65)`.
  - `RatingField` "arrow keys change the rating": value 3, ArrowRight on the checked radio → `onChange(4)`; clicking "1 of 5" → `onChange(1)`.
  - `ChoiceCell` "shows the short code and reports the value": options R/A/C/I/"", select "A" → `onChange("A")`; value `""` shows "—".
  - Catalog "every Leadership framework has 3–5 'what good looks like' points" over `eisenhower_matrix okr product_roadmap project_charter raci retrospective sprint_planning critical_path project_workspace capacity_planning skill_matrix three_sixty_feedback performance_review`, each point under 140 characters.
- [ ] **Step 2: Run** `npx vitest run src/components/blocks src/catalog` in `client/`. Expected: FAIL (modules and copy missing).
- [ ] **Step 3: Implement** the three inputs and write the copy: concrete checks in the user's terms, only about fields the page has (Wave 1 minor: two lines named fields that don't exist). Example for RACI: "Every task has exactly one person marked Accountable."
- [ ] **Step 4: Run** the same. Expected: PASS.
- [ ] **Step 5: Commit** `feat(app): progress, rating and choice inputs; what good looks like for leadership`.

---

## Page tasks (2–8)

Every page task follows the same five steps; only the content below differs.

- [ ] **Step 1: Fixture + failing tests.**
  - Add `client/src/fixtures/<tool>.js` exporting `title`, `full` and `sparse` (`{}` unless stated). `full` is a realistic, specific saved document using every field the page stores today.
  - Register it with `reg.py`.
  - Write `client/src/pages/<Page>.test.jsx` with `standardPageTests(...)` plus the listed tests.
  - Write `pages/<tool>/model.test.js` pinning the listed values.
- [ ] **Step 2: Run** the page's tests. Expected: FAIL (old page has no frame, names or model).
- [ ] **Step 3: Rebuild the page** on `useFrameworkDoc({ id, defaults })` + `<FrameworkFrame tool=… coachActions onApplySuggestion steps?>`.
  - Use the layout below.
  - Move the existing analysis into `model.js` unchanged.
  - Remove the page's header, save code and any `AIAssistPanel`.
- [ ] **Step 4: Run** the page's tests and `npm test` at the root. Expected: PASS. Then check `/dev/gallery/<tool>/full` and `/sparse` at 1440 and 375 px: no sideways scroll, nothing clipped.
- [ ] **Step 5: Commit** `feat(app): <framework> in the new design`.

### Task 2: Eisenhower Matrix and OKR

**Eisenhower Matrix** (`{ tasks: [{ id, text, urgent, important }] }`; the four sample tasks are in-memory defaults when `tasks` is missing)
- Layout:
  - AnswerCard "Do first", value "N tasks". Sub: "More to do now than to plan. Move one to Schedule." when `overloaded`, else "Your urgent work is under control."
  - The classic 2×2 below it: Do first / Schedule / Delegate / Drop. Each task has two checkboxes, "Urgent, <text>" and "Important, <text>", that move it between boxes.
  - Add form with text plus the two checkboxes.
- Steps: none.
- Model: `quadrantFor(urgent, important)` and `analyzeEisenhower(data)` unchanged (`overloaded = do > schedule && do >= 3`). The fourth box shows "Drop", not "Delete", so it isn't confused with the remove button; the stored key stays `delete`.
- Tests:
  - `quadrantFor` gives all four keys.
  - `overloaded` is true for 3 do / 2 schedule and false for 3 / 3.
  - Ticking "Important" on task 3 saves only `tasks.2.important`.
  - Opening `{}` shows the samples and saves nothing.
- Coach: `add_task` "Add this task", payload `{"text", "urgent": true|false, "important": true|false}`.

**OKR** (`{ objective, keyResults: [{ id, title, owner, targetDate, progress 0–100, confidence 0–1, tags[] }] }`)
- Layout:
  - The objective as a large editable statement at the top. Empty state: EmptyHint "Write where you want to be in one line. For example: Become the default scheduling tool for UK dental clinics."
  - AnswerCard "Progress", value avg%, with the status badge. Sub is the model's insight, shown as "Where to focus", not "AI Strategy Advisor".
  - Key-result rows: title, owner, target date, `ProgressField`, and confidence as a select (10%–100%, storing 0.1–1.0). Tags are kept and shown as chips.
- Steps: none.
- Model: `statusFor` (70 / 40) and `analyzeKeyResults` unchanged. Labels: "On track", "At risk", "Off track".
- Tests:
  - `statusFor(70)` is "On track", `statusFor(69)` is "At risk", `statusFor(39)` is "Off track".
  - KRs `[{title:"Signups", progress:80, confidence:0.9},{title:"Churn", progress:30, confidence:0.4}]` give avg 55 and an insight naming "Churn".
  - Changing KR 2's progress saves only `keyResults.1.progress`.
- Coach: `add_key_result` "Add this key result", payload `{"title", "owner"}`. It appends with progress 0, confidence 0.7, `tags: []`.

### Task 3: Product Roadmap and Project Charter

**Product Roadmap** (`{ quarters: [{ id, label, milestones: [{ id, category, title, description, progress }] }] }`; `DEFAULT_QUARTERS` in memory when `quarters` is empty or missing)
- Layout:
  - AnswerCard "Average progress", avg%, with sub = the weakest-quarter insight.
  - Four quarter columns at `lg`, stacked on phones. Quarter labels are editable.
  - Milestone cards show the category chip, title, description and `ProgressField`, plus buttons "Move <title> to <previous/next quarter label>" (disabled at the ends).
  - Add-milestone form per quarter.
- Steps: none.
- Model: `analyzeRoadmap` unchanged.
- Tests:
  - Q1 [80, 60] and Q2 [20] give avg 53, with the weakest quarter Q2 at 20.
  - Moving milestone 1 of Q1 to Q2 saves it removed from Q1 and appended to Q2 with every field kept.
  - Milestones without ids move by position.
- Coach: `add_milestone` "Add to the roadmap", payload `{"quarter": one of the document's quarter ids, "title", "category", "description"}`. The payload string is built from the document, not a constant.

**Project Charter** (`{ purpose, objectives: [{ id, label, value, description }], milestones: [{ id, name, date, status }], successCriteria: [{ id, text, done }], risks: [{ id, title, description }], requirements: [{ id, text }] }`)
- Layout: AnswerCard "Charter complete", `computeCompletion`%. Sub names the first empty section ("Next: add success criteria"), or "Every section has something in it." Then the six sections in order.
- Steps: Purpose, Objectives, Milestones, Success criteria, Risks, Requirements. Each is done when it has content, and choosing one scrolls to it.
- Milestone status select shows "Completed / In progress / Pending / Planned" but stores today's values ("In Progress").
- Model: `computeCompletion` unchanged.
- Tests:
  - Purpose only gives 17.
  - All six filled, with 1 of 2 milestones Completed and 1 of 2 criteria done, gives 83.
  - Ticking criterion 2 saves only `successCriteria.1.done`.
  - A milestone stored as "In Progress" shows "In progress" and saves back as "In Progress" when another field changes.
- Coach: `add_risk` "Add this risk", payload `{"title", "description"}`; `add_requirement` "Add this requirement", payload `{"text"}`.

### Task 4: RACI and Skill Matrix

**RACI** (`{ people: [{ id, name, role }], tasks: [{ id, name, assignments: { [personId]: "R"|"A"|"C"|"I"|"" } }] }`)
- Layout:
  - AnswerCard "Tasks without one clear owner", value "N of M". The model gains an additive `ambiguous` count; `ambiguityScore` is unchanged. Sub = the bottleneck message.
  - The matrix: rows are tasks, columns are people, and each cell is a `ChoiceCell` named "<person>'s role in <task>". It replaces click-to-cycle, which screen readers can't use.
  - Legend, and a load row per person (accountable % and active %).
  - Add person and add task forms.
- Steps: none.
- Model: `analyzeRaci` unchanged, plus `ambiguous`.
- Tests:
  - 2 people and 3 tasks, one task with two A's and one with none, give `ambiguous` 2 and `ambiguityScore` 67.
  - A person accountable for 2 of 3 tasks is named with 67%.
  - Setting a cell saves only `tasks.N.assignments.<pid>`.
  - Removing a person drops their key from every task.
- Coach: `add_task` "Add this task", payload `{"name"}`.

**Skill Matrix** (`{ skills: [string], members: [{ id, name, role, levels: { [skill]: 0–4 } }] }`; `DEFAULT_SKILLS` in memory when `skills` is empty)
- Layout:
  - AnswerCard "Skill gaps", value N, sub naming the critical ones.
  - Stat "Team skill level", velocity%, with sub "average across skills, where 100% is everyone expert". This renames "Team Velocity"; the formula is unchanged.
  - Stat "Only one person can do it", listing the single points of failure.
  - The grid: members × skills, each cell a `ChoiceCell` with None/Novice/Competent/Proficient/Expert (0–4), named "<member>'s <skill> level".
  - Add member and add skill forms.
- Steps: none.
- Model: `analyzeSkills` unchanged.
- Tests:
  - Skills [Coding, Design] with m1 {Coding:4, Design:1} and m2 {Coding:1, Design:1} give velocity 44, gaps [Design, Critical] (Coding's 2.5 is not a gap), and singlePoints [Coding].
  - Setting a level saves only `members.N.levels.<skill>`.
  - Removing a skill removes it from `skills` and every member's `levels`.
- Coach: `add_skill` "Add this skill", payload `{"name"}`. It ignores a name already in the list and returns false.

### Task 5: Retrospective and Sprint Planning

**Retrospective** (`{ columns: { start: [{ id, text, votes }], stop: […], continue: […] }, actionItems: [{ id, text, done, priority }] }`)
- Layout:
  - AnswerCard "Most voted": the top note's text, with its column and votes. Sub: "X of Y actions done", or "Turn the top notes into actions."
  - Start / Stop / Continue columns. Each note has buttons "Vote for <text>", "Remove a vote from <text>" and "Make <text> an action". The last one appends `{ id, text, done: false, priority: false }`: a new convenience with the same data shape.
  - Actions list with a done checkbox and a priority toggle.
- Steps: none.
- Model: `analyzeRetro` unchanged.
- Tests:
  - The top note is picked across columns.
  - Votes never go below 0.
  - Voting on Stop note 2 saves only `columns.stop.1.votes`.
  - "Make … an action" appends exactly that item.
- Coach: `add_note` "Add to the board", payload `{"column": one of ["start","stop","continue"], "text"}`; `add_action` "Add as an action", payload `{"text"}`.

**Sprint Planning** (`{ sprintGoal, capacity, backlog: [{ id, key, title, points, assignee, priority: "high"|"low"|"none" }], sprint: [same] }`)
- Layout:
  - Sprint goal textarea first.
  - AnswerCard "Committed", value "X of Y points", with the health label and a utilisation bar capped at 100%.
  - Capacity `NumberField keepString`.
  - Backlog and Sprint columns of task cards. Each card has visible buttons "Move <title> to the sprint" / "Move <title> to the backlog" and "Remove <title>". `TaskCard` is defined at module level.
- Steps: none.
- Model: `healthFor` unchanged. Labels: "No capacity set", "Not started", "Overloaded", "Balanced", "Light", "Underused".
- Tests:
  - `healthFor` gives (0,60) Not started, (61,60) Overloaded, (51,60) Balanced, (30,60) Light, (20,60) Underused and (10,0) No capacity set.
  - Moving backlog task 2 to the sprint keeps all its fields and appends it.
  - Capacity stored as "60" saves back as a string.
- Coach: `add_task` "Add to the backlog", payload `{"title", "points", "priority": one of ["high","low","none"]}`.

### Task 6: Critical Path and Project Workspace

**Critical Path** (`{ tasks: [{ id, name, duration, dependencies: [id] }] }`)
- Layout:
  - AnswerCard "Project length", value "N days". Sub: "Critical path: A → B → D", the critical tasks in start order.
  - Stat "On the critical path", "N of M tasks". It replaces "Critical Path Share" and "bottleneck probability"; the number is the same.
  - Table sorted by start, with columns name, duration (editable `NumberField`), depends on, earliest start, slack and risk ("High" / "Medium" / "Low").
  - A bar per task from earliest start to earliest finish, in a contained scroll.
  - Add form with dependency checkboxes.
- Steps: none.
- Model: `computeCPM` and `riskFor` unchanged.
- Tests:
  - A(3)→B(2), A→C(1), B+C→D(4) give duration 9, critical A, B, D, and C slack 1.
  - A cycle A↔B finishes, with no NaN on screen.
  - Removing a task removes it from others' dependencies.
  - Editing duration saves only `tasks.N.duration`.
- Coach: `add_task` "Add this task", payload `{"name", "duration"}`.

**Project Workspace** (`{ tasks: [{ id, name, start: "YYYY-MM-DD", duration, progress, milestone }] }`)
- Layout:
  - AnswerCard "Finishes", value: the latest end date in the person's locale. Sub: "N tasks, M milestones, X% done on average".
  - The Gantt: rows of bars, a today line and milestone diamonds, in a `relative overflow-x-auto` wrapper.
  - An edit table below: name, start date input, duration, `ProgressField`, milestone checkbox.
- Steps: none.
- Model: `computeTimeline(tasks)` unchanged, plus `finishDate(tasks)` and `todayOffset(range, today)`. `today` is passed in.
- Tests:
  - For fixed tasks, `rangeStart` is the earliest start and `totalDays` is `max(14, span + 3)`.
  - A milestone has width 0.
  - `finishDate` is the latest start + duration.
  - An empty start falls back to today with no NaN or "Invalid Date".
  - Editing progress saves only `tasks.N.progress`.
- Coach: `add_task` "Add to the plan", payload `{"name", "start": "YYYY-MM-DD", "duration"}`.

### Task 7: Capacity Planning and 360 Feedback

**Capacity Planning** (`{ members: [{ id, name, role, capacityHours, allocatedHours }], projects: [{ id, name, totalHours, allocatedHours }] }`)
- Layout:
  - AnswerCard "Team load", avg%, with sub = the model's insight (the reassign suggestion).
  - Member rows: hours bar, tier badge, editable capacity and allocated hours.
  - Projects list with an hours bar each (allocated of total).
- Steps: none.
- Model: `analyzeCapacity` and `tierFor` unchanged (labels Critical / High / Optimal / Available).
- Tests:
  - `tierFor` gives 110 Critical, 100 High, 70 Optimal and 69 Available.
  - Ana 50/40 and Ben 20/40 give the insight "Reassign ~10h from Ana (125%) to Ben (50%)".
  - Editing Ben's allocated hours saves only `members.1.allocatedHours`.
  - A project with `totalHours: 0` shows no NaN.
- Coach: `add_member` "Add to the team", payload `{"name", "role", "capacityHours"}`.

**360 Feedback** (`{ competencies: [{ id, name, score 0–5 }], johari: { open: [string], blind: [string], hidden: [string] }, keepDoing: [{ id, text, source }], startDoing: [{ id, text, priority: "High"|"Medium"|"Low" }] }`; `defaultData()` merged in memory)
- Layout:
  - AnswerCard "Average score", "X / 5", with sub = summary and the balance line beneath. Not labelled "AI Insights Summary".
  - Competency scores as range sliders (0–5, step 0.1, as today), each named.
  - The Johari window as the classic 2×2: Open, Blind spot, Hidden, and a fourth "Unknown" cell that explains itself and stores nothing.
  - Keep doing and Start doing lists.
- Steps: Scores, Johari window, Keep and start.
- Model: `analyzeFeedback` unchanged.
- Tests:
  - 2 blind spots give the blind-spot summary.
  - A weakest score of 3 names it.
  - With more start than keep items, the stretch balance line shows.
  - From blind ["Late to 1:1s","Late to 1:1s"], removing the second keeps the first.
  - Setting score 2 saves only `competencies.1.score`.
- Coach: `add_johari` "Add to the window", payload `{"area": one of ["open","blind","hidden"], "text"}`; `add_start_doing` "Add to start doing", payload `{"text", "priority": one of ["High","Medium","Low"]}`.

### Task 8: Performance Review

**Performance Review** (`{ employeeName, role, reviewCycle, manager, competencies: [{ id, name, rating 1–5, notes }], okrs: [{ id, title, progress }], developmentGoals: [{ id, title, done }], strengths, improvements, managerNotes }`; `defaultData()` merged in memory)
- Layout:
  - AnswerCard "Overall", value the tier, with "X / 5" and the summary as sub. Not labelled "AI Insight Engine".
  - About: name, role, cycle, manager.
  - Ratings: a `RatingField` plus notes per competency.
  - Goals: OKRs with `ProgressField`, and development goals as a checklist.
  - Summary: strengths, improvements and manager notes.
- Steps: About, Ratings, Goals, Summary. Each is done when it has content, and choosing one scrolls to it.
- Model: `analyzeReview` unchanged. Tiers: "Exceptional", "Exceeds expectations", "Meets expectations", "Needs improvement".
- Tests:
  - Averages 4.5, 3.8, 3.0 and 2.9 give the four tiers.
  - The summary includes "OKR progress is tracking at 60%" for OKRs [40, 80].
  - Rating competency 3 as 5 saves only `competencies.2.rating`.
  - Editing manager notes keeps every other field.
- Coach: `add_development_goal` "Add as a development goal", payload `{"title"}`.

### Task 9: Verify and ship Wave 2

- [ ] **Step 1:** `npm test` at the root and `npm run build --prefix client`. Expected: all pass. `grep -c "dev/gallery"` in `client/dist/assets/*.js` gives 0.
- [ ] **Step 2:** Old-token and hex grep over the 13 migrated pages and the new blocks. Expected: none.
- [ ] **Step 3:** Gallery sweep: 13 pages × full/sparse × 375/1440. Each view has no sideways scroll, no NaN, Infinity, undefined or "Invalid Date", and the frame renders.
- [ ] **Step 4:** Screenshots of each page (full data) at 1440 and 375 into `Claude outputs/app-redesign-wave-2/`. Lighthouse accessibility ≥ 95 on RACI (desktop) and Performance Review (mobile).
- [ ] **Step 5:** Final whole-branch review on a fresh reviewer, then one fix pass (TDD) for Critical/Important. Ledger the minors.
- [ ] **Step 6:** Send the owner the screenshots and the Leadership "What good looks like" copy. Merge or push `main` only on the owner's go-ahead, then check `/api/health` and the live bundle.

Every one of those catches is valid—especially `view_data` not being duplicated in `session_graph`, `save_entry_artifact` returning only a filename, and `ChatFeed` vs. `TileGrid`.

Here is the revised **Patch 4.2** spec with all four gaps and six smaller holes closed.

---

### 📋 Patch 4.2 (Revised): Single-Window Workspace, Non-Modal Inspector & Transcript Polish

**Context for AI Assistant:**
Refactor the workspace to a single full-width window (preserving `ChatFeed`'s internal multi-lane grid), move `session_graph` and `view_data` into a non-modal floating dialog, remove `did_not_apply` / `skipped` probes from the UI, and add fixed-width rendering for generated document/email/SMS bodies. Keep zero domain logic, zero `any` types, and no barrel files.

---

#### 1. Contract & Store Updates (`src/types/api-contract.ts`, `src/store/sessionStore.ts`)

* **`src/types/api-contract.ts`:** Add optional `artifact_content?: string | null;` to `ActionResponse` (backward-compatible; currently the backend returns `artifact` filename only, so this prepares the UI for when the backend returns the drafted body).
* **`src/store/sessionStore.ts`:**
* Add non-modal dialog state: `isInspectorOpen: boolean` (default `false`), `openInspector: () => void`, `closeInspector: () => void`, `toggleInspector: () => void`. Reset `isInspectorOpen: false` in `resetSession` and `setPackId`.
* Add `artifactsByLane: Record<string, Array<{ name: string; content: string }>>` (reset in `resetSession` and `setPackId`). In `executeToolAction`, if `response.artifact_content` is a non-empty string, append `{ name: response.artifact || "Document", content: response.artifact_content }` to `artifactsByLane[lane]`.



---

#### 2. Non-Modal Session Graph & Specialist View Dialog (`src/components/layout/SessionGraphDialog.tsx`)

* Reads `isInspectorOpen`, `closeInspector`, `activeContent?.session_graph`, and `activeContent?.view_data` from `useSessionStore`. Returns `null` when `!isInspectorOpen` or `!activeContent`.
* **Non-modal positioning & layering:**
* `fixed top-24 right-4 z-30 w-[34rem] max-w-[92vw] max-h-[75vh] flex flex-col rounded-lg border bg-white shadow-xl` — sits below the intake bar (`top-24`), below `actionToast` (`z-40`), and below `CotDialog` (`z-50`), with **no backdrop** so the user can keep interacting with specialist panes.
* **Do not** bind `Escape` to close this dialog (`Escape` remains exclusive to `CotDialog`).


* **Two Tabs in Header (next to Close button):**
* **Session Graph** (default)
* **Specialist View** (renders `JSON.stringify(activeContent.view_data, null, 2)` in a scrollable `<pre className="font-mono text-xs overflow-x-auto">`, preserving police narratives, fault percents, SMS bodies, and case/injury rows that are not in `session_graph`).


* **Compact Session Graph Rendering:**
* **Deduplicate redundant nested containers (domain-agnostic):** If a top-level entry's value is a non-null plain object (not an array) and *every* key inside it already exists as a top-level key in `session_graph` (e.g., `spine`, `signals`), omit that redundant nested object.
* **Primitives (`string`, `number`, `boolean`, `null`, `undefined`):** Render as a compact **single-line** row (`grid grid-cols-[minmax(11rem,auto)_1fr] gap-x-3 py-0.5 text-xs border-b border-slate-100`). Render values explicitly so types are never conflated: `null` → `"null"`, `false` → `"false"`, `true` → `"true"`, `""` → `"(empty)"`. Never wrap primitives in `<details>` or 2-row blocks.
* **Remaining Objects & Arrays:** Render as a collapsible `<details>` with a formatted `<pre className="font-mono text-xs overflow-x-auto">`.



---

#### 3. Intake Panel Button (`src/components/widgets/IntakePanel.tsx`)

* Place the **Session Graph** button permanently on the main Intake control row (next to **Reset**, independent of whether `intakeSummaryText` / **CoT** is visible).
* Calls `toggleInspector()`, shows an active style when `isInspectorOpen` is `true`, and is disabled when `activeContent === null`.

---

#### 4. Single-Window Layouts & Routing-Split Banner (`SplitPane.tsx`, `TileGrid.tsx`, `ChatFeed.tsx`, `page.tsx`)

* **Leave `ChatFeed.tsx`'s internal 2-column lane grid untouched**, and add one compact `shrink-0` **routing-split banner** (below `laneNotice`, above the lane grid):
* Show it only when `activeContent?.routing_summary.lane` is non-null and does **not** match any `directive.lane` in `activeContent.routing_directives` (e.g., a `PD` turn while `DATA_QUALITY` is blocking).
* Display `routing_summary.lane`, `routing_summary.agent_role`, `routing_summary.next_step`, and `routing_summary.routing_reason`.


* **`src/components/layout/SplitPane.tsx`:**
* Render a single full-width container (`h-screen w-full overflow-hidden flex flex-col`) mounting `ChatFeed` (`widgets[0]`). Remove the right pane.


* **`src/components/layout/TileGrid.tsx`:**
* Filter out `"routing_summary_panel"`, `"graph_explorer"`, `"active_directives"`, and `"rule_probes"`.
* If `"data_entry_panel"` is **present**, render a side-by-side split (`flex h-screen w-full overflow-hidden`): `ChatFeed` in `flex-1 min-w-0 h-full overflow-hidden flex flex-col` and `DataEntryPanel` in `w-[26rem] shrink-0 h-full overflow-y-auto border-l p-4` (keeping the focus ring and `scrollIntoView` on `focus === "data_entry_panel"`).
* If `"data_entry_panel"` is **absent**, render `ChatFeed` full-width (`h-screen w-full overflow-hidden flex flex-col`).


* **`src/app/page.tsx`:** Mount `<SessionGraphDialog/>` alongside `<CotDialog/>` (`z-50`) and `actionToast` (`z-40`).

---

#### 5. Lane Panel Updates (`src/components/widgets/LanePanel.tsx`)

* **Playbook Checks Drawer:**
* Filter checks to `status === "assigned"` only. Remove the `"Show did not apply and skipped"` toggle.
* When 0 assigned checks remain for the lane, display `"No assigned checks for this lane."` in muted text inside the drawer.


* **Assistant Message `Checks:` Filter:**
* In `LaneMessage.text`, locate the `Checks: ...` sentence (`Title (status); Title (status).`), split only that clause on `;`, drop items ending in `(did_not_apply)` or `(skipped)`, and re-join remaining `(assigned)` items. If none remain, delete the `Checks: ...` sentence entirely.


* **Fixed-Width Document / Email / SMS Rendering:**
* Render any fenced code blocks (`````) in `LaneMessage.text` inside `<pre className="font-mono text-xs whitespace-pre-wrap rounded border bg-slate-50 p-3 my-1 overflow-x-auto">`.
* Render any `artifactsByLane[directive.lane]` items (when `ActionResponse.artifact_content` is returned by the backend) in the same fixed-width `<pre>` block inside the lane card.



---

#### 6. Dead Code Cleanup

* Remove unused components: `RoutingSummaryPanel.tsx`, `GraphExplorerPanel.tsx`, `ActiveDirectivesPanel.tsx`, and `RuleProbesPanel.tsx`.
* Update `src/components/widgets/WidgetRegistry.tsx` to map only `"chat_feed"` → `ChatFeed` and `"data_entry_panel"` → `DataEntryPanel`.

---

#### Backend Note (Required for Document / Email / SMS Body Display)

Because `save_entry_artifact` currently returns only the filename (`entry_401_letter.txt`) and `LaneMessage.text` is the routing sentence, the backend must either:

* Return the drafted body in `ActionResponse.artifact_content` (wired above), **or**
* Include the drafted document/email/SMS inside a fenced block in `LaneMessage.text`.

Paste these four final overrides into Cursor right below the Patch 4.2 spec so Grok lands it cleanly:

---

### 📋 Patch 4.2 Final Clarifications (Apply Before Implementing)

1. **Routing-Split Banner (`src/components/widgets/ChatFeed.tsx`):**
* Show the banner when `activeMeta?.active_lane` is non-null **and** does not match any `directive.lane` in `activeContent.routing_directives`.
* Name `activeMeta.active_lane` directly (e.g., `Speaking lane: ${activeMeta.active_lane} (hidden while blocking gate is active)`), and render the latest assistant message from `transcriptsByLane[activeMeta.active_lane]` if present so the off-screen reply is visible. Do **not** repeat `routing_summary`.


2. **Pass `lane` to `executeToolAction` (`src/store/sessionStore.ts` & `src/components/widgets/LanePanel.tsx`):**
* Update the store signature to `executeToolAction(invocation: ToolInvocation, lane: string): Promise<void>`.
* In `LanePanel.tsx`, call `executeToolAction(invocation, directive.lane)`.
* In `sessionStore.ts`, pass `lane` on the `ActionRequest` and append `response.artifact_content` (when non-empty) to `artifactsByLane[lane]`.


3. **Trailing Period in `Checks:` Filter (`src/components/widgets/LanePanel.tsx`):**
* When filtering the `Checks: ...` sentence in `LaneMessage.text`, strip the trailing `.` **before** splitting on `;`, trim each item, drop items ending in `(did_not_apply)` or `(skipped)`, and rebuild with a single trailing period (`Checks: ${kept.join("; ")}.`). Delete the `Checks:` sentence entirely if `kept.length === 0`.


4. **Dead Code Cleanup:**
* Remove only `src/components/widgets/RoutingSummaryPanel.tsx` and `src/components/widgets/GraphExplorerPanel.tsx` (ignore `ActiveDirectivesPanel.tsx` and `RuleProbesPanel.tsx`, as they do not exist).
* Update `src/components/widgets/WidgetRegistry.tsx` to map only `"chat_feed"` and `"data_entry_panel"`.



---

With those four fixes in place, Patch 4.2 is ready for Cursor/Grok to implement.
---

#### Verification Checklist

* [ ] `npx tsc --noEmit` and `npm run build` pass with zero errors and zero unused widget files.
* [ ] Single full-width window renders `ChatFeed`'s multi-lane grid; when `data_entry_panel` is present in `tile_grid`, it opens beside `ChatFeed` without hiding below the fold.
* [ ] **Session Graph** button is always on the Intake control row (disabled until `activeContent` exists), opens the non-modal dialog at `top-24 right-4 z-30`, shows deduplicated single-line primitives (`null` as `null`, `false` as `false`), and includes the **Specialist View** tab for `view_data`.
* [ ] `did_not_apply` and `skipped` probes are stripped from both the Playbook Checks drawer (with empty state) and the `Checks:` sentence in assistant messages.
* [ ] A blocking-gate split (e.g., `PD` speaking while `DATA_QUALITY` blocks) shows the routing-split banner above the lane grid.
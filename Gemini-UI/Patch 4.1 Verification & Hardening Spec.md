Keeping `PendingForm`, `DataEntryPanel`, and `submitFormAction` intact is the right call—because the workspace is driven by `layout.widgets`, forms disappear automatically when `FACT_ASSERTIONS_ENABLED=false` and come back with zero frontend rework when flipped back on.

Only three small things need verification or a quick guard in `copilot_UI`:

1. **`403` error parsing** in `client.ts` so `{"detail": "..."}` surfaces cleanly in `actionToast`.
2. **Transcript keying** in `sessionStore.ts` to confirm `content.lane_messages` is always stored under `meta.active_lane` (not `routing_summary.lane`).
3. **Null `agent_role` rendering** in `LanePanel.tsx` so system messages like `"Direct fact overrides are currently disabled."` don't render an empty separator or `"null"`.

Paste this directly into Cursor for Grok:

---

### 📋 Patch 4.1 Verification & Hardening Spec for Cursor/Grok

**Context for AI Assistant:**
The backend is disabling direct fact overrides by default (`FACT_ASSERTIONS_ENABLED=false`). Do **not** remove `PendingForm`, `DataEntryPanel`, `DynamicFormCard`, or `submitFormAction`—keep them intact for future re-enablement. Audit and apply these four checks:

1. **Parse `detail` on HTTP `403` (`src/lib/api/client.ts` & `src/store/sessionStore.ts`):**
* In `postAction`, when `!res.ok` (including `403`), parse the JSON response body if present and throw `new Error(body.detail ?? \`Action failed (${res.status})`)`.
* In `submitFormAction` (and `executeToolAction`), catch the error and set `actionToast` to `{ status: "error", message: err.message }` so a `403` displays `"Fact assertions are currently disabled."` cleanly without an unhandled rejection.


2. **Key `lane_messages` to `meta.active_lane` (`src/store/sessionStore.ts`):**
* Confirm that `submitIntake`, `submitLaneMessage`, and `submitFormAction` (when hydrating `chat_response`) store `content.lane_messages` under `response.meta.active_lane`—never `content.routing_summary.lane`.


3. **Graceful `agent_role: null` Rendering (`src/components/widgets/LanePanel.tsx`):**
* When rendering each `LaneMessage` header, check `message.agent_role`: if it is `null` or empty, omit the agent badge (or show `"System"` for assistant messages) so there is no stray `"· ·"` separator or `"null"` text.


4. **Dynamic Grid Collapse (`src/components/layout/TileGrid.tsx` & `SplitPane.tsx`):**
* Confirm that when `layout.widgets` omits `"data_entry_panel"`, no empty tile or placeholder is rendered, and `TileGrid` safely ignores `activeLayout.focus` if the focused widget key is not in the rendered list.



#### Verification

* [ ] `npx tsc --noEmit` and `npm run build` pass with zero errors.
* [ ] Sending a fact statement in a lane card appends `"Direct fact overrides are currently disabled."` to that lane's transcript with clean formatting (no `"null"` badge) and no state mutation.
* [ ] Sending a read-only question in the lane card returns the specialist's answer normally.
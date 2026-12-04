# Upstream contribution proposals: query favorites, date-time picker, and operation result table

## Purpose and review status

This document is a starting point for asking the Eclipse BaSyx AAS Web UI maintainers whether three independently reviewable contributions would be welcome. It describes the implementation as it exists, not a promise that every proposed capability is already complete.

Source reviewed: **1 December 2026**, with date-time picker refinements reviewed **4 December 2026**. The original reviewed integration snapshot is `59188a9ca1bfcb973f7109b74de1784135931d6a`. The Date Picker scope was subsequently narrowed to Timespan Range only at `95c5a74`, with matching integration demo changes. It was then refined on the `feat/readrecords-date-time-picker` branch (head `5fbaa3c`): operation inputs are editable only in edit mode, and a complete Timespan selection is mirrored into the read-only Timespan detail view through a session-only store (commits `096af4c`, `5fbaa3c`). The earlier integration snapshot passed 2,611 unit/component tests, type-check, and targeted lint, and the demo service passed eight tests; the date-time picker branch adds further store and detail-view tests. Browser validation listed below remains historical and was not rerun for these changes.

- Upstream: https://github.com/eclipse-basyx/basyx-aas-web-ui
- Contributor fork: https://github.com/michel-sapse/basyx-aas-web-ui
- Proposed delivery: **three separate PRs**, not one PR from the integration branch.
- `integration/hackathon-ui` combines the features for testing and image builds. It also contains an unrelated Spatial Layout feature (delivered separately from branch `feat/spatial-layout-preview`), which is **outside these proposals**.
- Screenshots will be supplied separately. Placeholders identify useful captures.
- No upstream acceptance, review, or Eclipse Contributor Agreement completion is implied by this document.

| Proposal | Source branch | Reviewed feature commit |
| --- | --- | --- |
| Named advanced AAS query favorites | `query_favorites` | `2c5590a` |
| Date-time range picker for operation inputs | `feat/readrecords-date-time-picker` | `5fbaa3c` |
| Read-only operation result table | `feature/operation-result-table` | `ef7f3a7` |

**Packaging caveat:** the integration branch contains combined browser tests and demo fixtures. Changes needed by a standalone feature must be brought into the appropriate feature branch before preparing its upstream PR.

## Suggested initial message to maintainers

> **Subject: Proposal: three independent AAS Web UI usability contributions**
>
> We have implemented and tested three AAS Web UI improvements in a contributor fork and would like to discuss their suitability before opening separate PRs:
>
> 1. Named favorites for advanced AAS search queries, stored locally in the browser.
> 2. A theme-aware, responsive date-time range picker for Timespan Range operation arguments.
> 3. A read-only table for scalar operation records, with metadata-defined columns, search, filters, sorting, pagination, and CSV export.
>
> We intend to submit one PR per feature. The shared integration branch and deployment-specific image configuration would not be submitted as a combined feature PR.
>
> The following sections describe implemented behavior, architecture, tests, and outstanding gaps. We are particularly interested in your guidance on feature scope, time-series semantics, local-storage conventions, localization, and any preferred reusable components.
>
> Would these contributions be useful to the project, and would you prefer an issue or design discussion before each PR? We will address agreed pre-merge requirements and the project's contributor requirements before submission.

---

## 1. Named advanced AAS query favorites

### Suggested proposal title

**Add locally stored, named favorites for advanced AAS queries**

### Motivation

Users repeatedly execute the same structured AAS search queries. Re-entering JSON or copying it from external notes is inconvenient and error-prone. A named favorite provides a reusable search definition directly in the existing AAS search workflow.

**These are saved queries, not bookmarks of individual assets.** A favorite does not store an AAS result set, an asset snapshot, or an operation invocation.

### Implemented features

- Save a valid advanced query with a user-defined name.
- Store the structured query and its target: **AAS Registry** or **AAS Repository**.
- List favorites in the AAS search menu, with target labels.
- Run a favorite through the existing advanced-query execution flow.
- Open a favorite in the existing query editor and edit its name/query.
- Update the existing favorite or save a separate copy using **Save as new favorite**.
- Delete a favorite through a confirmation dialog.
- Persist favorites across page reloads in browser `localStorage`.
- Refresh the favorites list on same-origin browser storage events, including changes made in another tab.
- Validate query schema and target compatibility on save and before execution.
- Keep unavailable favorites visible with an explanation when the selected infrastructure does not support their target or query profile. Editing and deletion remain available.
- Surface browser-storage access, format, and write errors instead of reporting a successful save.
- Re-read storage before each write and reject updating an entry that was deleted while it was being edited.
- Guard asynchronous validation/execution against stale edits and infrastructure changes.

### User flow

1. Open the advanced AAS query editor and enter a query.
2. Enter a favorite name and select **Save as favorite**.
3. Later, choose the favorite from the search menu to run it against the currently configured infrastructure.
4. Use its edit action to modify it; choose **Update favorite** or **Save as new favorite**.

Saving a favorite does not require storing or sharing backend credentials. Executing it uses the existing query client and authentication path.

### Architecture and components

Paths below are relative to `aas-web-ui/src/`.

| Component/module | Responsibility |
| --- | --- |
| `components/AppNavigation/AASList.vue` | Integrates favorites into AAS search; owns selected favorite, query draft, target, and run/edit transitions. |
| `components/QueryLanguage/QuerySearchField.vue` | Provides the search-menu integration point used to display favorites. |
| `components/QueryLanguage/QueryFavoritesMenu.vue` | Lists favorites, computes availability explanations, and implements confirmed deletion. |
| `components/QueryLanguage/AdvancedQueryDialog.vue` | Hosts the existing query editor and optional favorite controls. |
| `components/QueryLanguage/QueryFavoriteActions.vue` | Implements naming, update, and save-as-new actions with loading/error feedback. |
| `store/QueryFavoritesStore.ts` | Pinia store for load/save/delete, storage validation, and cross-tab refresh. |
| `types/QueryLanguage.ts` | Favorite and versioned-storage types. |
| Existing query validators and `composables/Client/QueryLanguageClient.ts` | Validate and execute queries; no new favorites backend is introduced. |

```text
Search menu / advanced query editor
  -> QueryFavoritesStore
     -> localStorage: basyxQueryFavorites
  -> AASList query execution
     -> existing query client -> configured registry or repository
```

Storage format: `{ version: 1, favorites: [{ id, name, target, query }] }`. IDs are UUIDs. Names are trimmed; name uniqueness is not enforced. Load-time validation checks the storage envelope and basic entry shape; full query-schema validation happens during save/run.

### Gaps, limitations, and review topics

| Item | Current limitation / proposed review |
| --- | --- |
| Mobile UI | Favorites menu integration and the advanced AAS query dialog are currently desktop-only in `AASList.vue`. |
| Backend persistence | No server-side storage, account association, cross-device synchronization, or team sharing. |
| Infrastructure scope | Favorites are browser-origin scoped, not partitioned by infrastructure or authenticated user. They retain a target category, not a fixed backend URL. Running uses the current infrastructure. |
| Privacy | Query contents can contain sensitive identifiers or filter values. `localStorage` is not an encrypted store. Logout cleanup and per-user partitioning require a project decision. |
| Concurrent writes | Re-reading storage and storage events reduce stale-update problems but do not provide atomic multi-tab transactions. |
| Portability | No dedicated favorites import/export, backup, migration UI, or ordering/search UI. Copying a favorite creates a new local favorite, not a shareable export. |
| Target scope | Submodel Repository favorites are not supported by this feature. |
| Storage evolution | Version 1 is implemented; unsupported envelope versions are reported as errors rather than migrated. Invalid/duplicate-ID entries are filtered on load. |
| Localization and styling | User-facing favorite labels/messages are currently English strings; align with upstream localization and UI conventions. |

### Validation evidence

- Store tests: persistence, validation, deletion, storage failures, and storage-event behavior.
- Component/transition tests: run/edit/update/copy/delete flows and unavailable targets.
- Integration browser test: editing, copying, deleting, and persistence across reload.
- Relevant test locations: `tests/store/QueryFavoritesStore.test.ts`, `tests/components/QueryLanguage/QueryFavorites.test.ts`, `tests/components/AppNavigation/AASListQueryTransitions.test.ts`.
- Combined integration coverage lives in `tests/integration/plugins/operation-results.pw.ts`; it must be packaged independently for the favorites PR.

### Questions for maintainers

1. Is browser-local saved-query storage appropriate for the initial scope?
2. Should favorites be scoped to a user, an infrastructure, or both?
3. Should mobile support and localization be required in the first PR?
4. Should the favorite controls remain optional in the reusable advanced-query dialog?

### Screenshot placeholders

- **F1:** Favorites section in the AAS search menu.
- **F2:** Advanced query editor with favorite name and save/update/copy actions.
- **F3:** Unavailable-target explanation or delete confirmation.

---

## 2. Date-time range picker for operation inputs

### Suggested proposal title

**Add a theme-aware, responsive date-time picker for Timespan operation inputs**

### Motivation

Selecting operation time bounds through generic scalar inputs is cumbersome. Users need an inline calendar, precise time controls, and common presets without accidentally updating the stored Submodel definition.

The primary proposal is an **Operation input editor**. It does not claim complete support for every time representation allowed by the Time Series specification.

### Implemented features in the Operation view

- A shared inline picker for a `Timespan` **Range** input recognized by `modelType: Range`, `valueType: xs:dateTime`, and the Timespan semantic ID.
- Start/end date fields and a calendar with highlighted endpoints and intervening dates.
- Calendar navigation, keyboard interaction, manual date entry, and explicit endpoint selection.
- **24-hour** start/end controls for hours, minutes, seconds, and milliseconds.
- Quick ranges: **Today**, **Yesterday**, **Last 24 hours**, **Last 7 days**, **Last 30 days**, **This month**, **Last month**, and **Custom range**.
- Preset buttons remain **44 CSS pixels high**; they do not grow with the calendar/panel height.
- A fixed UTC-offset selector from **UTC-12:00 to UTC+14:00** in 15-minute increments, initially based on the browser's current offset unless overridden by a component prop.
- Active UI-theme colors, backgrounds, and contrasting text, including dark mode. No separate picker-specific color palette.
- Responsive arrangement based on **picker container width**, not only viewport width: calendar and time controls sit side by side when space permits; time controls stack below the calendar in a narrower panel; quick ranges use a two-column layout in the smallest panels.
- A summary of the applied start/end timestamps and a **Clear range** action at the top. No duration badge and no visible Apply range/Cancel buttons.
- Automatically copy complete, valid selections into the local invocation arguments. This is **not an automatic backend invocation**.
- Expose the picker and the other operation-input editors **only in edit mode**; in display mode the inputs are read-only, consistent with the rest of the UI.
- Mirror a complete selection into the read-only `Timespan` Range detail view through a session-only store, so navigating to that element shows the same range. The reflection is transient (lost on reload) and is **never written to the repository**.
- Block Execute while an edit is incomplete or invalid.
- Retain original bounds when merely opening the editor; changed selections are emitted as canonical UTC timestamps with millisecond precision.
- Treat supported year-0001/year-9999 default sentinel bounds as unselected and start the calendar at the current month.
- Normalize reversed date-click selections without aggregating or altering measurement data; identical start/end timestamps are allowed.
- Preserve typing/focus when the parent echoes an automatically applied selection.

### Input contracts and persistence boundary

For a Timespan Range, the invocation retains **one argument**:

```json
{
  "value": {
    "idShort": "Timespan",
    "modelType": "Range",
    "valueType": "xs:dateTime",
    "semanticId": {
      "type": "ExternalReference",
      "keys": [{
        "type": "GlobalReference",
        "value": "https://admin-shell.io/idta/TimeSeries/Timespan/1/1"
      }]
    },
    "min": "2026-11-24T09:00:00.000Z",
    "max": "2026-11-24T11:00:00.000Z"
  }
}
```

The date-time picker supports the Timespan Range contract only. It does not group StartTime/EndTime Properties or translate the Range into a legacy pair. Ordinary Properties still use the generic Operation editor. Other operation inputs remain separate. Editing changes the Operation component's local copy; it does not issue a repository PUT to redefine the stored operation. The backend must implement the Timespan Range argument contract.

The selected range is additionally held in a **session-only input store** (`store/OperationInputStore.ts`), keyed by the operation-owned node path `${operationPath}#/inputVariables/<i>/value`. The read-only `Timespan` Range detail view derives the same key and overlays the stored `min/max`, so the ReadRecords picker and the detail view stay consistent without any repository write. The store is in-memory only and is cleared on reload; reopening the picker re-hydrates a prior selection from it. This keeps the input parameters purely a control for a single invocation, as intended.

**Clear range currently clears the editable draft and signals an incomplete edit; it does not erase the last applied parent bounds.** Clearing also removes the matching session-store entry, so the read-only detail view falls back to the stored definition. Execute remains blocked until a complete selection is made. Escape still restores the edit-session snapshot, and Enter confirms/normalizes the selection, although there are no visible Apply/Cancel actions.

### Architecture and components

Paths below are relative to `aas-web-ui/src/`.

| Component/module | Responsibility |
| --- | --- |
| `components/SubmodelElements/Operation.vue` | Detects supported Timespan Range inputs, supplies bounds, maps updates to `min/max`, and gates invocation. |
| `components/Plugins/Submodels/TimeSeries/ReadRecordsRangePicker.vue` | Owns draft/applied state, preset selection, validation, automatic updates, clear, and keyboard rollback. |
| `.../ReadRecordsRangeForm.vue` | Renders quick ranges, date fields, calendar, time rows, and offset selection; defines responsive layout. |
| `.../DateRangeCalendar.vue` | Calendar rendering, range highlighting, and date/keyboard navigation. |
| `.../RangeTimeRow.vue` | Composes one endpoint's time controls and focus progression. |
| `.../RangeTimeControl.vue` | Typed/selected time parts and keyboard interaction. |
| `.../fixedOffsetRange.ts` | Pure date parsing, fixed-offset conversion, validation, defaults, ordering, and preset calculations. |
| `.../timespan.ts` | Timespan recognition, bounds checks, and related Time Series argument helpers. |
| `store/OperationInputStore.ts` | Session-only Pinia store holding the transient Timespan selection per operation-input variable; never persisted. |
| `components/SubmodelElementView.vue` | Overlays the session-stored range onto the read-only `Timespan` Range detail view (`rangeObjectForDisplay`) and gates operation-input editing to edit mode. |

```text
Operation local arguments -> shared range picker -> form/calendar/time controls
  <- update-range { start, end }
  <- editing flag indicating incomplete/invalid edit
Operation maps bounds -> inputArguments -> existing invocation implementation
Operation -> OperationInputStore (session only) -> SubmodelElementView read-only Timespan view
```

The feature branch also contains the older `TimespanRangeInput.vue` and `TimeWheelPicker.vue`/`TimeWheelColumn.vue` path for other Range rendering. Replacing the Operation picker does not unify every date/time control in the application.

### Additional branch scope: chart/backend adapter

The branch modifies `TimeSeries_v1_1.vue` and adds `TimeSeries/readRecords.ts`. This separate visualization path can invoke a referenced ReadRecords operation. It submits **Timespan Range and Fields**, expects Records as a **JSON-encoded array** with a string `time` and numeric metric values, and converts a half-open chart interval into an inclusive `max` bound at millisecond precision.

Its result parser is narrower than the generic Operation view's collection-of-records contract. This adapter should be reviewed separately or split out; sharing the input contract does not mean all result formats are supported.

### Gaps, limitations, and review topics

| Item | Current limitation / proposed review |
| --- | --- |
| Reported Execute lockout | A user reported that Execute stays disabled after a query, even after clearing the result table. This remains **unresolved**; the cause and synchronous/asynchronous conditions have not been established. Treat as a pre-merge investigation item for the combined invocation/picker flow. |
| Time semantics | The picker handles absolute date-time values using JavaScript dates and fixed offsets. It does not distinguish UTC/TAI through semantic metadata, edit relative numeric times/durations, or apply absolute/incremental measurement-model qualifiers. |
| Time zones | Fixed offsets are not IANA time zones. DST rules for the selected date are not calculated; the current browser offset may differ from historical/future local offsets. The selector intentionally says "Fixed offset". |
| Precision | Changed values have millisecond precision. No leap-second handling or general arbitrary-fraction XML Schema date-time support is established. |
| Definition bounds | Non-sentinel `min/max` values are treated as initial argument values, not enforced as a separate allowed-selection interval. The Range's bounds and an input constraint are not interchangeable. |
| Timestamp normalization | The Timespan path normalizes valid initial bounds for display without rewriting the invocation values merely on opening. General date-time precision and timezone validation still need review. |
| Clear/rollback UX | Clear resets the draft, not the applied argument, and drops the session-store entry. Escape can roll back auto-applied edits. Confirm these semantics with maintainers rather than presenting them as settled upstream behavior. |
| Transient input reflection | A complete selection is mirrored into the read-only Timespan detail view through a session-only store and is never persisted. Confirm this transient cross-view reflection is the desired behavior rather than a stored input default, and agree where such transient UI state should live. |
| Multiple range inputs | `Operation.vue` currently uses one shared `rangeEditing` flag. Multiple supported range arguments need explicit validation/testing of independent edit states. |
| Localization | Date labels/parser use English month names and messages. Locale-dependent formats and upstream translation integration remain work items. |
| Scope and reuse | The branch includes chart integration, old wheel-based editors, and generic Range rendering changes. Agree which belong in the first PR and avoid parallel, inconsistent time-input implementations. |
| Accessibility | Keyboard/focus behavior is covered by tests; a complete screen-reader/accessibility audit is not claimed. |

### Validation evidence

- Pure utility tests for parsing, presets, fixed-offset conversion, defaults, and range ordering.
- Picker component tests for auto-apply, incomplete/invalid input blocking, clear, keyboard rollback, focus preservation, and 24-hour time.
- Session-store and detail-view tests: the transient store's set/get/clear behavior, that a complete picker selection writes the correct per-variable key, and that the read-only `Timespan` detail view overlays the stored range.
- Browser tests for light/dark/custom theme tokens, fixed preset height, wide/narrow panel layouts, and Timespan payloads.
- The Timespan browser regression uses a mocked backend response: it proves **UI payload shape and preservation of initial lexical bounds**, not actual production backend support.
- Relevant tests: `tests/components/Plugins/Submodels/TimeSeries/ReadRecordsRangePicker.test.ts`, `fixedOffsetRange.test.ts`, `tests/store/OperationInputStore.test.ts`, `tests/components/SubmodelElements/Operation.test.ts`, `tests/components/SubmodelElementViewOperationUpdate.test.ts`, `tests/integration/plugins/readrecords-theme.pw.ts`, and related Operation tests.

### Questions for maintainers

1. Is absolute `xs:dateTime` Timespan Range editing the appropriate first-PR scope?
2. Is a fixed-offset UI appropriate, or should IANA-zone selection be required?
3. Are automatic local updates with explicit Execute the preferred interaction?
4. Should the chart/backend adapter and older wheel controls be separate contributions?
5. What validation/default conventions should apply to Timespan Range arguments?

### Screenshot placeholders

- **D1:** Wide picker: quick ranges, calendar, and side-by-side time controls.
- **D2:** Narrow panel: time controls stacked below the calendar, fixed-height quick ranges.
- **D3:** Dark theme and active selection.
- **D4:** Incomplete/invalid edit with Execute disabled.

---

## 3. Read-only operation result table

### Suggested proposal title

**Add metadata-driven, read-only tables for scalar operation records**

### Motivation

Operation results are transient data, not changes to stored Submodel definitions. Large record collections are difficult to inspect in a generic element/value view. The proposed renderer offers a usable table while retaining a generic fallback for structures that cannot be represented safely as scalar columns.

### Implemented features

- Render eligible record collections as **one row per returned record**.
- Support sparse records containing different subsets of scalar metrics.
- Use usable `Metadata.Record` definitions for **column order, display names, and datatypes**, including columns absent from every returned row.
- Resolve column units from Concept Descriptions through existing helpers; do not guess units from names or values.
- Display missing cells as **—** and export them as empty CSV cells.
- Never use metadata example values as measurements; do not aggregate, interpolate, or forward-fill rows.
- Append returned fields absent from the schema, mark their headings as **(undeclared)**, and show an explanatory notice.
- Without usable metadata, derive columns from the union of returned scalar fields across the entire result, not only the first record/page.
- Keep a generic **Element / Value / Type** renderer for nested structures, duplicate field names, conflicting returned field types, and conflicting returned semantic definitions.
- Search all columns, including currently hidden ones.
- Add multiple column filters; **all conditions must match**. Text supports contains/equality/inequality; numeric/date-time columns also support ordered comparisons.
- Sort with datatype-aware comparisons; XML Schema integers use `BigInt` to avoid floating-point precision loss. The first date-time column is initially sorted ascending.
- Select visible columns, retain at least one visible column, and reset to all columns.
- Paginate locally with page sizes **10, 25, 50, and 100**; show returned total, filtered count, and page range.
- Export **all rows**, **filtered rows**, or the **current page**, using visible/all columns, optional headers, and a configurable file name.
- Produce comma-separated UTF-8 CSV with a BOM, CRLF line endings, quote escaping, and spreadsheet-formula protection for text cells.
- Retain timestamp strings in their original lexical representation for display/export; no display-time conversion is applied.
- Retain completed results in memory across tree navigation, with no browser or repository persistence.
- Render invocation outputs read-only when navigating to corresponding output nodes; guard against applying a result to a changed definition.

### Data contract and metadata matching

The scalar table accepts a `SubmodelElementCollection` whose children are record collections containing scalar `Property` elements. The metadata lookup is currently specifically enabled for a result named **Records**. Other eligible collections can be table-rendered without that metadata lookup.

The renderer is not a general parser for every operation output format. A JSON string containing records is not automatically equivalent to a collection of typed AAS record elements.

Column/value matching currently uses **exact `idShort` equality**. Semantic IDs are checked for consistency; they do not implement general semantic alias matching. For example, schema `time` and returned `Time00` remain separate columns. A schema datatype conflict with a returned field is not automatically reconciled: unit inference is withheld for the mismatch and a notice is shown.

### Architecture and components

Paths below are relative to `aas-web-ui/src/`.

| Component/module | Responsibility |
| --- | --- |
| `components/SubmodelElements/Operation.vue` | Handles invocation completion, snapshots results, and supplies returned output/inoutput values to the renderer. |
| `components/SubmodelElements/OperationResultValue.vue` | Selects scalar table vs. generic fallback, enriches column labels/units, and displays metadata notices. |
| `components/SubmodelElements/OperationRecordsTable.vue` | Owns search, active filters, visible columns, sort, local pagination, and count display. |
| `components/SubmodelElements/RecordFilterMenu.vue` | Edits/validates a filter draft and explicitly applies it. |
| `components/SubmodelElements/RecordExportMenu.vue` | Chooses CSV row/column scope and downloads the generated file. |
| `utils/AAS/OperationResultUtils.ts` | Pure transformation from typed AAS results to scalar rows/columns or generic element rows. |
| `utils/AAS/RecordTableUtils.ts` | Datatype classification, filtering, sorting, and CSV serialization. |
| `composables/AAS/OperationRecordMetadata.ts` | Fetches sibling Metadata, selects Record schema, resolves CDs/units, and ignores superseded asynchronous responses. |
| `store/OperationResultStore.ts` | In-memory snapshots keyed by operation path, definition matching, infrastructure-change invalidation, and output-node lookup. |
| `components/SubmodelElementView.vue` | Integrates transient result rendering into output-node navigation rather than editing stored definitions. |
| `types/OperationResult.ts` | Minimal types and child-access helpers for transient invocation values. |

```text
OperationResult -> in-memory snapshot -> OperationResultValue
Metadata.Record + Concept Descriptions ------^
  -> scalar record transformation -> OperationRecordsTable
     -> local search/filter/sort/page -> display or CSV
  -> generic element/value/type fallback when scalar pivot is unsafe
```

Although the table uses `v-data-table-server` to render an externally prepared page, **filtering, sorting, and pagination are client-side**. No server-side record pagination protocol is added.

### Persistence and safety boundaries

- Invocation results are not written back to stored Submodels.
- Completed results live only in Pinia memory; browser reload discards them.
- Changing the selected infrastructure clears the result snapshots.
- Changed definitions are not blindly associated with an earlier snapshot.
- A snapshot is the latest remembered completed result for a path, not an invocation history.
- Unit-resolution failure does not invent a unit; a missing unit alone is not considered an error for a potentially unitless metric.
- Exported text may receive a protective apostrophe for spreadsheet safety. "Original values" therefore means no measurement/time conversion, not byte-for-byte output of unsafe spreadsheet text.

### Gaps, limitations, and review topics

| Item | Current limitation / proposed review |
| --- | --- |
| Full time semantics | Time classification is based on `valueType`, not UtcTime/TaiTime/RelativePointInTime/RelativeTimeDuration semantics. Units are resolved, but measurement-model qualifiers and time scales are not interpreted. |
| Time comparisons | Date-time sorting/filtering uses `Date.parse`; TAI-specific ordering, timezone-less values, leap seconds, and arbitrary precision are not safely modeled. Numeric relative values are kept numeric and are not automatically treated as Unix timestamps. |
| Semantic matching | No automatic mapping between differently named fields such as `time` and `Time00`. Define an unambiguous semantic matching policy before adding aliases. |
| Conflicting metadata | The declared schema drives column types even when a returned field disagrees. Unit inference is suppressed, but comparison behavior and conflict presentation need review. |
| Schema cardinality | No full Cardinality-qualifier interpretation or support for repeated/multi-valued Properties as one scalar column. Duplicate returned names cause fallback. |
| Result formats | Scalar pivot is limited to collections of record collections with scalar Properties. Nested/list/other outputs use the generic renderer; they do not automatically receive the table toolbar and CSV behavior. |
| Metadata discovery | Uses the operation's Submodel path and a sibling `Metadata` collection, then a Record semantic ID/name. Arbitrary schema locations and cross-Submodel discovery are not implemented. |
| Large responses | The whole result, derived rows, sorted copies, and CSV are processed in browser memory. No streaming export, server-side filters, worker offloading, or hard scalability guarantee. A test for 8,094 records is not a production benchmark. |
| UI state | Search/filter/column/page settings are component-local. Schema changes reset filters, selection, and sorting; there is no persisted per-operation table configuration. |
| Result lifetime | No history, durable cache, or explicit result-retention policy. Definition changes/reloads can invalidate snapshots. |
| Execute lockout | The unresolved disabled-Execute report affects the surrounding invocation flow. Clearing search/filter state or table results is not a documented workaround. |
| Localization/accessibility | English UI strings and existing Vuetify patterns; no complete translation or assistive-technology audit is claimed. |
| PR scope | The feature branch includes a delegated-operation demo and CI workflow changes. Agree whether these should accompany the renderer PR or be submitted separately. |

### Validation evidence

- Utility tests: sparse-column union, metadata-defined ordering, absent columns, no metadata-value leakage, undeclared fields, unsafe-shape fallback, and an 8,094-record regression.
- Table utility tests: datatype-aware sorting/filtering and CSV serialization.
- Metadata component tests: schema/units, missing metadata, and mismatches.
- Result-store/view tests: transient navigation and protection from repository writes.
- Browser tests: result controls, pagination, filtering, column selection, CSV, sparse cells, and transient navigation/reload behavior.
- Relevant tests: `tests/utils/OperationResultUtils.test.ts`, `tests/utils/RecordTableUtils.test.ts`, `tests/components/SubmodelElements/OperationResultValue.test.ts`, `tests/store/OperationResultStore.test.ts`, and `tests/integration/plugins/operation-results.pw.ts`.

### Questions for maintainers

1. Is a scalar-record table with generic fallback the preferred initial scope?
2. Should Record-schema matching stay exact-name based, or should a defined semantic mapping be required?
3. Is full time-scale/qualifier handling a first-PR requirement or a follow-up contribution?
4. Are in-memory navigation snapshots acceptable, and where should their lifecycle be managed?
5. Should CSV export and the mock-operation/CI changes be included or separated?

### Screenshot placeholders

- **R1:** Metadata-driven record table with toolbar and total count.
- **R2:** Multiple filters and filtered count.
- **R3:** Column chooser and CSV scope options.
- **R4:** Sparse records showing missing cells, plus an undeclared-field notice.
- **R5:** Generic fallback for a nested output.

---

## Cross-feature readiness and proposed PR preparation

### Existing evidence

The combined integration snapshot previously passed **2,610 tests in 246 files**, lint, and type-check in a full checkout. The AMD64 integration image was rebuilt on **4 December 2026** with the quality gate enabled. Because the Docker build context is the `aas-web-ui` package alone, the Spatial Layout example-integrity suites — which import repo-root `examples/SpatialLayout` artifacts that lie outside that context — were decoupled from the package-only gate on the integration branch (a vitest exclusion applied only when `examples/` is absent, plus a type-check scope change); lint, type-check, and all other suites still run during the image build. These figures include other repository features and must **not** be presented as per-feature coverage totals.

Combined browser checks covered favorites, result-table workflows, Timespan invocation payloads, and picker theme/responsiveness. One navigation test failed once and passed on the subsequent individual rerun; mention this when evaluating E2E stability. The reported real-system Execute lockout remains open despite the passing mocked/local workflows.

The local development servers were later stopped by a harness restart. No fresh browser verification is implied by this document.

### Before opening PRs

1. Ask maintainers to agree on scope and any first-PR requirements for each feature.
2. Address the unresolved Execute lockout and add a regression reproducing its actual invocation conditions.
3. Review time semantics and metadata-conflict handling; do not claim a complete Time Series specification implementation.
4. Rebase each feature branch onto the upstream revision agreed for submission and keep the three diffs separate.
5. Move required integration-only adapters/tests into their owning PRs; split ancillary chart/demo/CI changes where requested.
6. Align localization, component naming, accessibility, and styling with project conventions.
7. Run standalone lint, tests, type-check, build, and relevant E2E on each proposed branch; then run combined regression checks.
8. Supply screenshots showing actual branch behavior, with sensitive asset names, URLs, and query contents removed.
9. Check Eclipse contributor requirements/ECA status and submit according to maintainer guidance.

### What should not be included in these PRs

- The unrelated Spatial Layout feature.
- Artifactory/Kyma-specific deployment configuration or infrastructure changes.
- The integration-only build-gate change that decouples the Spatial Layout example-integrity suites from the package-only Docker build (`vitest.config.mts`, `tsconfig.test.json`); it exists for the combined image build and is not needed by any single feature PR.
- Local public configuration overrides or regenerated WASM artifacts.
- A combined integration-only history presented as a single feature PR.
- Claims that mocked backend tests establish compatibility with every production backend.

### Suggested closing request

> We would appreciate feedback on the preferred scope and the outstanding review items above. If the direction is suitable, we can prepare three standalone PRs, attach screenshots, and document remaining limitations explicitly. Please let us know which gaps must be addressed before the initial submissions and which would be appropriate follow-ups.

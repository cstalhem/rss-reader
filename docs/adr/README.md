# Architecture decision records

Each ADR states one current decision. ADRs are living documents, and git holds their history.

| ADR | Title | Status | Notes |
|---|---|---|---|
| [ADR-0001](0001-closed-category-vocabulary.md) | Categories are a closed vocabulary with a single creation channel and alias memory | active | |
| [ADR-0002](0002-azure-only-llm.md) | All LLM tasks go through Azure AI Foundry; the local-first principle is retired | active | |
| [ADR-0003](0003-clean-slate-v2-data.md) | v2 starts with a clean-slate database; no migration path from v1 | active | |
| [ADR-0004](0004-wrapper-owned-rate-limit-state.md) | Rate-limit state is owned by the Azure wrapper and keyed by deployment, not by task | active | |
| [ADR-0005](0005-chat-completions-over-responses.md) | LLM calls stay on Chat Completions, not the Responses API — until a tool-use feature lands | active | |
| [ADR-0006](0006-categorization-response-contract.md) | The categorization response contract is a per-batch schema: display-name enums plus one nullable proposal field | active | |
| [ADR-0007](0007-alias-lifecycle.md) | Alias lifecycle: verbs write alias memory, explicit creation erases it | active | |
| [ADR-0008](0008-no-form-library.md) | Frontend forms use plain controlled state + shadcn Field primitives — no form library | active | |
| [ADR-0009](0009-grouping-endpoint.md) | Category grouping is one endpoint with explicit modes, not field-level parent edits | active | |
| [ADR-0010](0010-weight-change-recompute.md) | Category weight changes recompute affected articles' composite scores synchronously, preserving interest/quality | active | |
| [ADR-0011](0011-fetch-through-architecture.md) | Fetch-through runs as a best-effort, worker-level step with cached results | active | |
| [ADR-0012](0012-trafilatura-html-through-existing-markdown.md) | Fetch-through extracts HTML with trafilatura, then reuses the existing html_to_markdown converter | active | |
| [ADR-0013](0013-feedback-event-log.md) | Feedback capture: mutable rating projection + append-only event log | active | |
| [ADR-0014](0014-read-is-a-filter-not-a-scope.md) | Read is a filter, not a scope | active | |
| [ADR-0015](0015-design-system-owned-vocabulary.md) | The design system is owned code with its own vocabulary, not a stock shadcn preset | active | |

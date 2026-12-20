/** Signed finish metadata. Keep this allowlist identical in HOME and private Ops. */
const routes = ["facts", "mixed", "search", "other"] as const;
const stages = [
  "retrieval", "selection", "generation", "validation", "archive", "finished", "other",
] as const;
const outcomes = [
  "answered", "fact_gap", "no_candidates", "no_evidence", "unsupported", "clarify",
  "sources_only", "retrieval_error", "provider_error", "validation_error", "cancelled", "error",
] as const;
const counts = ["candidates", "selected", "cited", "course_candidates", "course_cited"] as const;
const flags = ["semantic", "course", "selection_fallback"] as const;

export type AskDiagnostics = {
  v: 1;
  route: (typeof routes)[number];
  stage: (typeof stages)[number];
  outcome: (typeof outcomes)[number];
} & Record<(typeof counts)[number], number> & Record<(typeof flags)[number], boolean>;

// No arbitrary labels, snippets, IDs, exception messages, or additional properties.
export function isAskDiagnostics(value: unknown): value is AskDiagnostics {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const d = value as AskDiagnostics;
  return (
    Object.keys(d).length === 4 + counts.length + flags.length &&
    d.v === 1 &&
    routes.includes(d.route) &&
    stages.includes(d.stage) &&
    outcomes.includes(d.outcome) &&
    counts.every((key) => Number.isInteger(d[key]) && d[key] >= 0 && d[key] <= 12) &&
    flags.every((key) => typeof d[key] === "boolean")
  );
}

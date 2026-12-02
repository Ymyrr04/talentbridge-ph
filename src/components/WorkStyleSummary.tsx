import { useQuery } from "@tanstack/react-query";
import { workStyleQuery, type WorkStyleSummary } from "@/lib/workStyle";
import { ARCHETYPES } from "@/lib/pcp";

export function WorkStyleSummaryView({ summary }: { summary: WorkStyleSummary | null | undefined }) {
  if (!summary) return <p className="text-sm text-muted-foreground">No archetypes shared yet.</p>;
  return <div className="space-y-5">
    <p className="font-medium">{summary.clear_match ? `Closest match: ${summary.clear_match}` : summary.blend.length ? `Blend: ${summary.blend.join(" + ")}` : "Closest working styles"}</p>
    <ol className="grid gap-3 sm:grid-cols-2">
      {summary.ranking.map((item, index) => {
        const reference = ARCHETYPES.find((a: { name: string }) => a.name === item.name);
        return <li key={item.name} className="rounded-lg bg-muted/50 p-3">
          <h3 className="mb-2 text-sm font-semibold text-primary">{index + 1}. {item.name}</h3>
          <p className="text-sm leading-relaxed">{reference?.tendencies}</p>
          <p className="mt-2 text-xs text-muted-foreground">Potential environment: {reference?.env}</p>
        </li>;
      })}
    </ol>
    <p className="text-xs text-muted-foreground">Descriptive only. Never infer job competence from an archetype.</p>
  </div>;
}

export function WorkStyleSection({ owner, enabled = true }: { owner: string | null | undefined; enabled?: boolean }) {
  const { data, isPending, isError } = useQuery({ ...workStyleQuery(owner ?? ""), enabled: Boolean(owner) && enabled });
  return <div className="mt-4">
    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Archetypes</p>
    {owner && enabled && isPending ? <p className="text-sm text-muted-foreground">Loading…</p>
      : isError ? <p className="text-sm text-muted-foreground">Could not load the archetypes.</p>
      : <WorkStyleSummaryView summary={owner && enabled ? data : null} />}
  </div>;
}

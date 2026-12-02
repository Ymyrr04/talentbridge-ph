import { useQuery } from "@tanstack/react-query";
import { workStyleQuery, type WorkStyleSummary } from "@/lib/workStyle";

export function WorkStyleSummaryView({ summary }: { summary: WorkStyleSummary | null | undefined }) {
  if (!summary) return <p className="text-sm text-muted-foreground">No work style summary yet.</p>;
  const rows: [string, string | null][] = [
    ["How to manage them", summary.manage],
    ["How to communicate", summary.communicate],
    ["How to onboard", summary.onboard],
    ["Comfort with change", summary.comfort_with_change],
    ["What they're looking for", summary.looking_for.length ? summary.looking_for.join(" ") : null],
    ["Clear or flexible", summary.preferences],
  ];
  return <div className="space-y-5">
    <dl className="grid gap-3 sm:grid-cols-2">
      {rows.filter(([, v]) => v).map(([label, value]) => <div key={label} className="rounded-lg bg-muted/50 p-3">
        <dt className="mb-1 text-xs font-semibold text-primary">{label}</dt>
        <dd className="text-sm leading-relaxed">{value}</dd>
      </div>)}
    </dl>
    {summary.metrics.length > 0 && <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Work style at a glance</p>
      <ul className="divide-y rounded-lg border">
        {summary.metrics.map(m => <li key={m.name} className="grid gap-1 px-3 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
          <span className="min-w-0 text-muted-foreground">{m.left_pole} <span aria-hidden="true">↔</span><span className="sr-only">or</span> {m.right_pole}</span>
          <span className="font-medium">{m.result}</span>
        </li>)}
      </ul>
    </div>}
    <p className="text-xs text-muted-foreground">Describes how this person likes to work. It isn't a measure of skill or performance.</p>
  </div>;
}

export function WorkStyleSection({ owner, enabled = true }: { owner: string | null | undefined; enabled?: boolean }) {
  const { data, isPending, isError } = useQuery({ ...workStyleQuery(owner ?? ""), enabled: Boolean(owner) && enabled });
  return <div className="mt-4">
    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Work style summary</p>
    {owner && enabled && isPending ? <p className="text-sm text-muted-foreground">Loading…</p>
      : isError ? <p className="text-sm text-muted-foreground">Could not load the work style summary.</p>
      : <WorkStyleSummaryView summary={owner && enabled ? data : null} />}
  </div>;
}

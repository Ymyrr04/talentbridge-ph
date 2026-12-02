import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ARCHETYPES } from "@/lib/pcp";
import { calibrationChoices, compatibilityHeadline, metricWarnings, preferencePosition, saveCalibration, type SavedCompatibility } from "@/lib/adminCompatibility";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-t py-7"><h2 className="mb-5 font-display text-xl font-semibold">{title}</h2>{children}</section>;
}
export function AdminCompatibilityResult({ ownerId, result, raw, judgment }: { ownerId: string; result: SavedCompatibility; raw: unknown; judgment: string | null }) {
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: (value: string) => saveCalibration({ ownerId, judgment: value }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["admin-compatibility"] }); toast.success("Your judgment was saved."); },
    onError: () => toast.error("Could not save your judgment. Please try again."),
  });
  const working = result.working_with;
  const summaries = [
    ["Manage", working.manage], ["Communicate", working.communicate], ["Onboard", working.onboard],
    ["Comfort with change", working.comfort_with_change],
    ["What they're looking for", working.looking_for.length ? working.looking_for : "Natural preferences and preferred environment are in line."],
    ["Clear vs flexible", working.preferences],
    ["Self vs scenarios", working.self_vs_scenario.length ? working.self_vs_scenario : "No large differences between self-ratings and scenario responses."],
  ] as const;
  return <div className="max-w-5xl">
    <Section title="Working style archetypes">
      <p className="mb-4 text-lg font-medium">{compatibilityHeadline(result)} {result.archetypes.headline_low_confidence && <Badge variant="outline">Low confidence</Badge>}</p>
      <ol className="space-y-5">{result.archetypes.provisional_ranking.map((a, i) => {
        const reference = ARCHETYPES.find((item: { name: string }) => item.name === a.name);
        return <li key={a.name}>
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium">{i + 1}. {a.name} {i < 3 && a.low_confidence && <Badge variant="outline">Low confidence</Badge>}</span><span>{a.resemblance_pct}%</span></div>
          <div role="meter" aria-label={`${a.name} resemblance`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.resemblance_pct} className="h-2 overflow-hidden rounded-sm bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, a.resemblance_pct))}%` }} /></div>
          {i < 3 && <div className="mt-2 space-y-1 text-sm text-muted-foreground"><p><span className="font-medium text-foreground">Tendencies: </span>{reference?.tendencies ?? a.why.map((w) => w.tendency).join(", ")}</p><p><span className="font-medium text-foreground">Potential environment: </span>{reference?.env ?? "Not available"}</p><p><span className="font-medium text-foreground">Why: </span>{a.why.map((w) => `${w.tendency} — ${w.metric}, ${w.toward_pct ?? "—"}% toward ${w.toward ?? "the preference pole"}${w.mixed_answers ? " (mixed answers)" : ""}`).join("; ")}.</p></div>}
        </li>;
      })}</ol>
      <div className="my-6 max-w-md space-y-2"><Label htmlFor="calibration">Your judgment (for calibration)</Label><Select value={judgment ?? ""} disabled={save.isPending} onValueChange={(value) => save.mutate(value)}><SelectTrigger id="calibration"><SelectValue placeholder="Select your judgment" /></SelectTrigger><SelectContent>{calibrationChoices.map((choice) => <SelectItem key={choice} value={choice}>{choice}</SelectItem>)}</SelectContent></Select>{save.isPending && <p className="text-xs text-muted-foreground" role="status">Saving…</p>}</div>
      <p className="text-sm text-muted-foreground">Descriptive only. Never infer job competence from an archetype.</p>
    </Section>
    <Section title="Working with this person"><dl className="space-y-5">{summaries.map(([label, value]) => <div key={label} className="grid gap-1 sm:grid-cols-[190px_1fr]"><dt className="font-medium">{label}</dt><dd className="text-sm leading-relaxed text-muted-foreground">{Array.isArray(value) ? <ul className="list-disc space-y-1 pl-4">{value.map((line) => <li key={line}>{line}</li>)}</ul> : value ?? "Not available"}</dd></div>)}</dl></Section>
    <Section title="Preference details">
      <div className="mb-6 flex flex-wrap gap-5 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-primary" />Overall preference</span><span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-primary bg-background" />Preferred environment</span></div>
      <div className="space-y-7">{Object.entries(result.metrics).map(([name, m]) => <div key={name}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{name}</h3><span className="text-xs text-muted-foreground">{m.result}</span></div>
        <div className="flex justify-between gap-5 text-xs text-muted-foreground"><span>{m.left_pole}</span><span className="text-right">{m.right_pole}</span></div>
        <div className="mx-2 my-4 h-1 relative bg-muted" role="img" aria-label={`${name}: overall ${m.score_1_to_5 ?? "unavailable"} out of 5; preferred environment ${m.environment ?? "unavailable"} out of 5`}>
          {m.environment != null && <span className="absolute -top-1.5 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-primary bg-background" style={{ left: `${preferencePosition(m.environment)}%` }} />}
          {m.score_1_to_5 != null && <span className="absolute -top-1 h-3 w-3 -translate-x-1/2 rounded-full bg-primary" style={{ left: `${preferencePosition(m.score_1_to_5)}%` }} />}
        </div>
        <div className="flex flex-wrap gap-2">{metricWarnings(m).map((warning) => <Badge key={warning} variant="outline">{warning}</Badge>)}</div>
      </div>)}</div><p className="mt-6 text-sm text-muted-foreground">No total score and no pass or fail.</p>
    </Section>
    <Section title="Response checks">{result.flags.length ? <ul className="list-disc space-y-2 pl-5 text-sm">{result.flags.map((flag) => <li key={flag}>{flag}</li>)}</ul> : <p className="text-sm text-muted-foreground">No issues found.</p>}</Section>
    <section className="border-t py-7"><details><summary className="cursor-pointer font-medium">Raw JSON</summary><pre className="mt-4 max-h-[600px] overflow-auto rounded-md bg-muted p-4 text-xs">{JSON.stringify(raw, null, 2)}</pre></details></section>
  </div>;
}
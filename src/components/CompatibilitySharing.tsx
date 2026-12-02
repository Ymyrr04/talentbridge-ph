import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { WorkStyleSummaryView } from "@/components/WorkStyleSummary";
import { compatibilitySharingQuery, setCompatibilitySharing, workStyleQuery } from "@/lib/workStyle";

function useSharingMutation(owner: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: setCompatibilitySharing,
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["compatibility-sharing", owner] }),
        qc.invalidateQueries({ queryKey: ["work-style"] }),
        qc.invalidateQueries({ queryKey: ["incoming-application-work-style"] }),
      ]);
    },
    onError: () => { toast.error("Could not update sharing. Please try again."); },
  });
}

/** Shown on /applicant/compatibility after completion. */
export function CompatibilitySharing({ owner }: { owner: string }) {
  const { data: sharing } = useQuery(compatibilitySharingQuery(owner));
  const { data: summary, isPending } = useQuery(workStyleQuery(owner));
  const mutation = useSharingMutation(owner);
  const shared = Boolean(sharing?.shared_at);
  return <section className="mx-auto mb-12 max-w-3xl space-y-6" aria-labelledby="employers-see-heading">
    <div className="flex items-start justify-between gap-4 rounded-lg border bg-card p-5">
      <div className="min-w-0">
        <Label htmlFor="share-work-style" className="font-semibold">Share my archetypes</Label>
        <p className="mt-1 text-sm text-muted-foreground">{shared ? "Employers you apply to can see the archetypes below." : "Employers can't see your archetypes right now."} Scores and internal notes are never shared.</p>
      </div>
      <Switch id="share-work-style" checked={shared} disabled={!sharing || mutation.isPending} onCheckedChange={v => mutation.mutate(v)} className="shrink-0" />
    </div>
    <div>
      <h2 id="employers-see-heading" className="mb-4 font-display text-lg font-semibold">What employers see</h2>
      {isPending ? <p className="text-sm text-muted-foreground">Loading…</p> : <WorkStyleSummaryView summary={summary} />}
    </div>
  </section>;
}

/** One-time dashboard prompt for applicants who completed before sharing existed. */
export function CompatibilitySharePrompt({ owner }: { owner: string }) {
  const { data: sharing } = useQuery(compatibilitySharingQuery(owner));
  const mutation = useSharingMutation(owner);
  if (!sharing || sharing.shared_at || sharing.prompt_dismissed_at) return null;
  return <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-primary/40 bg-card p-5">
    <p className="min-w-0 font-semibold">Share your archetypes with employers you apply to?</p>
    <div className="flex gap-2">
      <Button variant="ghost" disabled={mutation.isPending} onClick={() => mutation.mutate(false)}>Not now</Button>
      <Button disabled={mutation.isPending} onClick={() => mutation.mutate(true)}>Share</Button>
    </div>
  </div>;
}

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, X, UserRoundX, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { accountsOf, type AdminData } from "@/lib/admin";
import { reviewIdentityInput } from "@/lib/identityVerification";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminCompatibilityLink } from "@/components/AdminCompatibilityLink";

const reviewKey = ["admin-id-verifications"];
export function AdminIdentityReviews({ data }: { data: AdminData }) {
  const qc = useQueryClient();
  const { data: requests = [], isPending, error } = useQuery({
    queryKey: reviewKey,
    queryFn: async () => {
      const { data: rows, error: readError } = await supabase.from("id_verifications")
        .select("id,owner_id,status,created_at,id_path,selfie_path,submitted_at")
        .not("submitted_at", "is", null).order("created_at", { ascending: false });
      if (readError) throw new Error("Could not load ID reviews.");
      return rows ?? [];
    },
    refetchInterval: 15000,
  });
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [selected, setSelected] = useState<string | null>(null);
  const [photos, setPhotos] = useState<{ id: string; selfie: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checks, setChecks] = useState({ valid: false, selfie: false, name: false });
  const owners = new Map(accountsOf(data).all.map((u) => [u.id, u]));
  const current = requests.find((r) => r.id === selected);
  const shown = filter === "all" ? requests : requests.filter((r) => r.status === "pending");
  async function open(id: string) {
    const request = requests.find((r) => r.id === id);
    if (!request) return;
    setSelected(id); setPhotos(null); setChecks({ valid: false, selfie: false, name: false }); setLoading(true);
    try {
      const [photo, selfie] = await Promise.all([
        supabase.storage.from("identity-uploads").createSignedUrl(request.id_path, 300),
        supabase.storage.from("identity-uploads").createSignedUrl(request.selfie_path, 300),
      ]);
      if (photo.error || selfie.error || !photo.data?.signedUrl || !selfie.data?.signedUrl) throw new Error("Could not open private photos.");
      setPhotos({ id: photo.data.signedUrl, selfie: selfie.data.signedUrl });
    } catch { toast.error("Could not open private photos. Close this review and try again."); }
    finally { setLoading(false); }
  }
  async function review(decision: "verified" | "failed" | "name_mismatch") {
    if (!current || !photos) return;
    if (decision === "verified" && !(checks.valid && checks.selfie && checks.name)) return;
    setBusy(true);
    try {
      const input = reviewIdentityInput.parse({ id: current.id, decision });
      const { error: reviewError } = await supabase.rpc("admin_review_id_verification", { _id: input.id, _decision: input.decision });
      if (reviewError) throw new Error("Could not save the review. Refresh and try again.");
      setSelected(null); setPhotos(null);
      toast.success(decision === "verified" ? "ID and selfie verified." : "Review saved. The applicant can see the result.");
      await Promise.all([reviewKey, ["id-verifications"], ["applicant-score"], ["incoming-application-identity"], ["browse-talent-identity"], ["incoming-applications"], ["browse-talent"]].map((queryKey) => qc.invalidateQueries({ queryKey })));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save the review."); }
    finally { setBusy(false); }
  }
  return <section className="mb-10" aria-label="ID verification reviews">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold">ID verification reviews</h2><div className="flex gap-2"><Button size="sm" variant={filter === "pending" ? "default" : "outline"} onClick={() => setFilter("pending")}>Pending ({requests.filter((r) => r.status === "pending").length})</Button><Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All ({requests.length})</Button></div></div>
    {isPending ? <p className="text-sm text-muted-foreground">Loading reviews…</p> : error ? <p role="alert" className="text-sm text-destructive">Could not load ID reviews. <Button variant="link" size="sm" onClick={() => { void qc.invalidateQueries({ queryKey: reviewKey }); }}>Retry</Button></p> : <div className="divide-y border-y">{shown.map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{owners.get(r.owner_id)?.name || "Applicant"}</p><AdminCompatibilityLink ownerId={r.owner_id} /><p className="text-xs text-muted-foreground">Submitted {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p></div><div className="flex items-center gap-2"><Badge variant="secondary">{r.status === "name_mismatch" ? "Name mismatch" : r.status}</Badge>{r.status === "pending" && <Button variant="outline" size="sm" onClick={() => { void open(r.id); }}>Review photos</Button>}</div></div>)}{shown.length === 0 && <p className="py-4 text-sm text-muted-foreground">No {filter === "pending" ? "pending " : ""}ID reviews.</p>}</div>}
    <Dialog open={selected !== null} onOpenChange={(value) => { if (!value && !busy) { setSelected(null); setPhotos(null); } }}>
      <DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto">
        <DialogHeader><DialogTitle>Review ID and selfie</DialogTitle><DialogDescription>Account name: {current ? owners.get(current.owner_id)?.name || "Applicant" : ""}. Compare first and last names, ignoring case and accents. Do not copy or record document details.</DialogDescription></DialogHeader>
        {loading ? <p className="text-sm text-muted-foreground">Opening private photos…</p> : photos ? <>
          <div className="grid gap-4 sm:grid-cols-2"><figure><figcaption className="mb-2 flex items-center justify-between text-sm font-medium">ID photo<Button variant="ghost" size="icon" asChild><a href={photos.id} target="_blank" rel="noopener noreferrer" aria-label="Open ID photo at full size" title="Open ID photo at full size"><ExternalLink className="h-4 w-4" /></a></Button></figcaption><img src={photos.id} alt="Private applicant ID for admin review" className="aspect-[4/3] w-full rounded-md border bg-muted object-contain" referrerPolicy="no-referrer" onError={() => { setPhotos(null); toast.error("Photos expired or could not load. Reopen the review."); }} /></figure><figure><figcaption className="mb-2 flex items-center justify-between text-sm font-medium">Selfie<Button variant="ghost" size="icon" asChild><a href={photos.selfie} target="_blank" rel="noopener noreferrer" aria-label="Open selfie at full size" title="Open selfie at full size"><ExternalLink className="h-4 w-4" /></a></Button></figcaption><img src={photos.selfie} alt="Private applicant selfie for admin review" className="aspect-[4/3] w-full rounded-md border bg-muted object-contain" referrerPolicy="no-referrer" onError={() => { setPhotos(null); toast.error("Photos expired or could not load. Reopen the review."); }} /></figure></div>
          <div className="space-y-3">{([["valid", "The ID is clear and appears valid."], ["selfie", "The selfie matches the person on the ID."], ["name", "The first and last name match the account name."]] as const).map(([key, label]) => <Label key={key} className="flex items-start gap-2 text-sm"><Checkbox checked={checks[key]} disabled={busy} onCheckedChange={(value) => setChecks((c) => ({ ...c, [key]: value === true }))} />{label}</Label>)}</div>
          <div className="flex flex-wrap gap-2"><Button disabled={busy || !checks.valid || !checks.selfie || !checks.name} onClick={() => { void review("verified"); }}><BadgeCheck className="h-4 w-4" />Approve ID + selfie</Button><Button variant="outline" disabled={busy} onClick={() => { void review("name_mismatch"); }}><UserRoundX className="h-4 w-4" />Name mismatch</Button><Button variant="destructive" disabled={busy} onClick={() => { void review("failed"); }}><X className="h-4 w-4" />Reject photos</Button></div>
        </> : <p role="alert" className="text-sm text-destructive">Photos could not be opened. Close this review and try again.</p>}
      </DialogContent>
    </Dialog>
  </section>;
}
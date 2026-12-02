import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { identityAttemptsRemaining, identityQuery, validateIdentityPhoto } from "@/lib/identityVerification";
import { startIdVerification, submitIdVerification } from "@/lib/identityVerification.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function IdentityVerification({ owner }: { owner: string }) {
  const { data: attempts, isPending, error } = useQuery(identityQuery(owner));
  const qc = useQueryClient();
  const start = useServerFn(startIdVerification);
  const submit = useServerFn(submitIdVerification);
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [idPhoto, setIdPhoto] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const latest = attempts?.[0];
  const remaining = identityAttemptsRemaining((attempts ?? []).map((r) => r.created_at));
  const pending = latest?.status === "pending" && latest.submitted_at !== null;
  const verified = latest?.status === "verified";
  useEffect(() => {
    if (latest?.status === "verified") {
      void qc.invalidateQueries({ queryKey: ["applicant-score", owner] });
    }
  }, [latest?.status, latest?.updated_at, owner, qc]);

  function choose(file: File | undefined, kind: "id" | "selfie") {
    if (!file) return;
    try { validateIdentityPhoto(file); if (kind === "id") setIdPhoto(file); else setSelfie(file); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Choose a valid photo."); }
  }
  async function upload() {
    if (!idPhoto || !selfie || !consent) return;
    setBusy(true);
    try {
      validateIdentityPhoto(idPhoto); validateIdentityPhoto(selfie);
      const request = await start({ data: { consent: true } });
      if (!request || request.submitted_at) throw new Error("Your verification is already awaiting review.");
      for (const [path, file, label] of [[request.id_path, idPhoto, "Uploading ID photo…"], [request.selfie_path, selfie, "Uploading selfie…"]] as const) {
        setProgress(label);
        const { error: uploadError } = await supabase.storage.from("identity-uploads").upload(path, file, { upsert: true, contentType: file.type, cacheControl: "0" });
        if (uploadError) throw new Error("Could not upload your photos. Please try again.");
      }
      setProgress("Submitting for review…");
      await submit({ data: { id: request.id } });
      setOpen(false); setIdPhoto(null); setSelfie(null); setConsent(false);
      toast.success("Your ID and selfie have been submitted for admin review.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not submit verification."); }
    finally { setBusy(false); setProgress(""); await qc.invalidateQueries({ queryKey: ["id-verifications", owner] }); }
  }
  return <div className="mt-3 space-y-3 pl-7">
    {isPending ? <p className="text-xs text-muted-foreground">Loading verification status…</p> : error ? <p role="alert" className="text-sm text-destructive">Could not load verification status. <Button type="button" variant="link" size="sm" onClick={() => { void qc.invalidateQueries({ queryKey: ["id-verifications", owner] }); }}>Retry</Button></p> : <>
      {verified && <p role="status" className="flex items-center gap-2 text-sm text-primary"><BadgeCheck className="h-4 w-4" />Your ID and selfie are verified.</p>}
      {pending && <p role="status" className="text-sm text-muted-foreground">Pending — your ID and selfie are awaiting admin review.</p>}
      {latest?.status === "failed" && <p role="status" className="text-sm text-destructive">Try again with a clear photo.</p>}
      {latest?.status === "name_mismatch" && <p role="status" className="text-sm text-destructive">The name on your ID doesn't match your account name. Update your name in <Link to="/applicant/settings" className="underline">Settings</Link> and try again.</p>}
      {!verified && !pending && <>
        <p className="text-xs leading-relaxed text-muted-foreground">Your ID and selfie are stored privately and checked by authorized TalentHub admins. Clients never see your photos; they only see an “ID verified” badge.</p>
        <Button type="button" variant="outline" size="sm" disabled={remaining === 0 && latest?.status !== "pending"} onClick={() => setOpen(true)}><BadgeCheck className="h-4 w-4" />{latest?.status === "pending" ? "Continue verification" : "Verify my ID"}</Button>
        <p className="text-xs text-muted-foreground">{remaining} of 2 attempts available per 30 days. ID and selfie are reviewed together.</p>
      </>}
    </>}
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogHeader><DialogTitle>Verify your ID and selfie</DialogTitle><DialogDescription>Your photos are stored privately for authorized TalentHub admin review. Clients only see an “ID verified” badge.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Upload a clear government-issued photo ID and a recent selfie. The ID name must match your account name. JPG, PNG or WebP, up to 10 MB each.</p>
          <div className="space-y-2"><Label htmlFor="identity-id">ID photo</Label><Input id="identity-id" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => choose(e.target.files?.[0], "id")} /></div>
          <div className="space-y-2"><Label htmlFor="identity-selfie">Selfie photo</Label><Input id="identity-selfie" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => choose(e.target.files?.[0], "selfie")} /></div>
          <Label className="flex items-start gap-2 text-sm leading-relaxed"><Checkbox checked={consent} disabled={busy} onCheckedChange={(v) => setConsent(v === true)} />I agree to TalentHub storing these photos privately for admin review.</Label>
          <p role="status" className="text-sm text-muted-foreground">{progress}</p>
          <Button type="button" className="w-full" disabled={busy || !idPhoto || !selfie || !consent} onClick={() => { void upload(); }}><Upload className="h-4 w-4" />{busy ? "Submitting…" : "Submit for review"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
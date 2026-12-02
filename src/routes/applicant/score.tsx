import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, Check, Circle, Save } from "lucide-react";
import { toast } from "sonner";
import { applicantScoreQuery, applicantTrustQuery, SCORE_ITEMS, trustPayload, type TrustInputs, type TrustRecord } from "@/lib/applicantScore";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/AppShell";
import { ScoreRing, ScoreBadge } from "@/components/ApplicantScore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { queryOptions } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PHONE_COUNTRIES, scorePhoneValue, splitScorePhone } from "@/lib/scorePhone";
import { InternetSpeedTest } from "@/components/InternetSpeedTest";
import { IdentityVerification } from "@/components/IdentityVerification";
import { compatibilityQuery } from "@/lib/compatibilityQuery";

const scorePhoneQuery = (owner: string) => queryOptions({
  queryKey: ["score-phone", owner],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("phone").eq("id", owner).single();
    if (error) throw error;
    return data.phone;
  },
});
const callingCodes = [...new Set(PHONE_COUNTRIES.map((c) => c.code))];

export const Route = createFileRoute("/applicant/score")({
  head: () => ({ meta: [
    { title: "Raise Your Profile Score — TalentHub" },
    { name: "description", content: "Review your optional TalentHub profile score and complete your profile, links and work setup." },
    { property: "og:title", content: "Raise Your Profile Score — TalentHub" },
    { property: "og:description", content: "Build confidence with optional profile and work setup details on TalentHub." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(applicantScoreQuery(context.user.id)), context.queryClient.ensureQueryData(applicantTrustQuery(context.user.id)), context.queryClient.ensureQueryData(scorePhoneQuery(context.user.id))]);
  },
  component: ScorePage,
});

function ScorePage() {
  const { user } = Route.useRouteContext();
  const { data: score } = useSuspenseQuery(applicantScoreQuery(user.id));
  const { data: trust } = useSuspenseQuery(applicantTrustQuery(user.id));
  const { data: phone } = useSuspenseQuery(scorePhoneQuery(user.id));
  return <ScoreForm key={user.id} owner={user.id} score={score} initial={trust} initialPhone={phone} />;
}

function ScoreForm({ owner, score, initial, initialPhone }: { owner: string; score: { total: number; level: string; breakdown: { item: string; done: boolean }[] }; initial: TrustRecord | null; initialPhone: string | null }) {
  const qc = useQueryClient();
  const { data: compatibility } = useQuery(compatibilityQuery(owner));
  const compatibilityStarted = Boolean(compatibility?.progress?.consent_at);
  const [phone, setPhone] = useState(() => splitScorePhone(initialPhone));
  const [phoneDirty, setPhoneDirty] = useState(false);
  const [values, setValues] = useState<TrustInputs>({
    linkedin_url: initial?.linkedin_url ?? "", portfolio_url: initial?.portfolio_url ?? "",
    backup_internet: initial?.backup_internet ?? false, backup_internet_note: initial?.backup_internet_note ?? "",
    backup_power: initial?.backup_power ?? false, backup_power_note: initial?.backup_power_note ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const set = <K extends keyof TrustInputs>(key: K, value: TrustInputs[K]) => { setValues((v) => ({ ...v, [key]: value })); setDirty(true); };
  async function save() {
    setBusy(true);
    try {
      const payload = trustPayload(values);
      const phoneValue = phoneDirty ? scorePhoneValue(phone.code, phone.number) : initialPhone;
      // Only applicant-editable columns are sent; verification columns never enter this payload.
      const { data: existing, error: readError } = await supabase.from("applicant_trust").select("owner_id").eq("owner_id", owner).maybeSingle();
      if (readError) throw readError;
      const { error } = existing
        ? await supabase.from("applicant_trust").update(payload).eq("owner_id", owner)
        : await supabase.from("applicant_trust").insert({ owner_id: owner, ...payload });
      if (error) throw error;
      if (phoneDirty) {
        const { error: phoneError } = await supabase.from("profiles").update({ phone: phoneValue }).eq("id", owner);
        if (phoneError) throw phoneError;
      }
      await Promise.all([qc.invalidateQueries({ queryKey: ["score-phone", owner] }), qc.invalidateQueries({ queryKey: ["profile-full", owner] })]);
      setPhoneDirty(false);
      await Promise.all([qc.invalidateQueries({ queryKey: ["applicant-score"] }), qc.invalidateQueries({ queryKey: ["applicant-trust", owner] }), qc.invalidateQueries({ queryKey: ["browse-talent"] }), qc.invalidateQueries({ queryKey: ["incoming-applications"] })]);
      setDirty(false);
      toast.success("Your score details have been saved.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your score details."); }
    finally { setBusy(false); }
  }
  return <>
    <PageHeader title="Raise your score" />
    <div className="mb-8 flex flex-col items-start gap-6 border-b pb-8 sm:flex-row sm:items-center">
      <ScoreRing score={score.total} />
      <div className="max-w-xl space-y-3"><ScoreBadge score={score.total} level={score.level} showScore={false} />
        <p className="text-sm leading-relaxed text-muted-foreground">Everything here is optional. The more you complete, the higher your score, and the more likely clients are to choose you.</p>
      </div>
    </div>
    <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <fieldset disabled={busy} className="grid min-w-0 gap-x-10 gap-y-8 lg:grid-cols-2">
        {["Identity", "Profile", "Work setup", "Work style"].map((group) => <section key={group} className="min-w-0" aria-label={group}>
          <h2 className="mb-3 font-display text-lg font-semibold">{group}</h2>
          <div className="divide-y border-y">
            {SCORE_ITEMS.filter((i) => i.group === group).map((item) => {
              const done = score.breakdown.some((i) => i.item === item.item && i.done);
              const soon = "soon" in item && item.soon;
              const linkKey = item.item === "linkedin" ? "linkedin_url" : item.item === "portfolio" ? "portfolio_url" : null;
              const backupKey = item.item === "backup_internet" ? "backup_internet" : item.item === "backup_power" ? "backup_power" : null;
              const noteKey = backupKey === "backup_internet" ? "backup_internet_note" : "backup_power_note";
              return <div key={item.item} className="py-4">
                <div className={`flex items-center gap-3 ${soon ? "text-muted-foreground" : ""}`}>
                  {done ? <Check className="h-4 w-4 shrink-0 text-primary" aria-label="Complete" /> : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Not complete" />}
                  <span className="min-w-0 flex-1 text-sm font-medium">{item.label}{"detail" in item && <span className="font-normal text-muted-foreground"> · {item.detail} · {item.points} points</span>}</span>
                  {!("detail" in item) && <span className="shrink-0 text-xs text-muted-foreground">{item.points} pts</span>}
                  {soon ? <span className="shrink-0 text-xs text-muted-foreground">Coming soon</span> : item.item === "assessment" && done ? null : "to" in item && <Button variant="ghost" size="sm" asChild><Link to={item.to}>{item.item === "assessment" ? compatibilityStarted ? "Continue" : "Start" : done ? "Manage" : "Complete"}<ArrowUpRight className="h-3 w-3" /></Link></Button>}
                </div>
                {item.item === "speed" && <InternetSpeedTest owner={owner} />}
                {item.item === "id" && <IdentityVerification owner={owner} />}
                {item.item === "selfie" && <p className="mt-3 pl-7 text-xs text-muted-foreground">Included in your ID verification. Both are checked together.</p>}
                {item.item === "phone" && <div className="mt-3 space-y-2 pl-7">
                  <div className="flex min-w-0 gap-2">
                    <Select value={phone.code} onValueChange={(code) => { setPhone((v) => ({ ...v, code })); setPhoneDirty(true); setDirty(true); }}>
                      <SelectTrigger aria-label="Country code" className="w-28 shrink-0"><SelectValue>{phone.code}</SelectValue></SelectTrigger>
                      <SelectContent>{callingCodes.map((code) => <SelectItem key={code} value={code}>{code} · {PHONE_COUNTRIES.filter((c) => c.code === code).map((c) => c.label).join(" / ")}</SelectItem>)}</SelectContent>
                    </Select>
                    <Input aria-label="Phone number" type="tel" inputMode="numeric" autoComplete="tel-national" className="min-w-0" placeholder="Phone number" value={phone.number} onChange={(e) => { setPhone((v) => ({ ...v, number: e.target.value })); setPhoneDirty(true); setDirty(true); }} />
                  </div>
                  <p className="text-xs text-muted-foreground">Optional. Only TalentHub can see this. Clients never see your number.</p>
                </div>}
                {linkKey && <div className="mt-3 pl-7"><Label htmlFor={linkKey} className="sr-only">{item.label}</Label><Input id={linkKey} type="url" placeholder="https://" maxLength={300} value={values[linkKey]} onChange={(e) => set(linkKey, e.target.value)} /></div>}
                {backupKey && <div className="mt-3 space-y-3 pl-7">
                  <Label className="flex items-center gap-2"><Checkbox checked={values[backupKey]} onCheckedChange={(v) => set(backupKey, v === true)} />I have {item.label.toLowerCase()}</Label>
                  <Label htmlFor={noteKey} className="sr-only">{item.label} note</Label><Input id={noteKey} placeholder="Optional note" maxLength={120} value={values[noteKey]} onChange={(e) => set(noteKey, e.target.value)} />
                </div>}
              </div>;
            })}
          </div>
        </section>)}
      </fieldset>
      <div className="mt-6 flex items-center gap-3"><Button type="submit" disabled={busy || !dirty}><Save className="h-4 w-4" />{busy ? "Saving…" : "Save details"}</Button>{dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}</div>
    </form>
  </>;
}
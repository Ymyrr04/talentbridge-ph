import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ITEMS, SECTIONS, SCALE } from "@/lib/pcp";
import { answerTiming, AUTO_ADVANCE_MS, canAdvance, optionKeys, resumePosition, type FlowProgress } from "@/lib/compatibilityFlow";
import { startCompatibility, saveCompatibilityProgress, submitCompatibility } from "@/lib/compatibility.functions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export function CompatibilityFlow({ owner, name, initial, completedAt: initialCompletedAt }: {
  owner: string; name: string; initial: FlowProgress | null; completedAt: string | null;
}) {
  const qc = useQueryClient();
  const start = useServerFn(startCompatibility);
  const save = useServerFn(saveCompatibilityProgress);
  const submit = useServerFn(submitCompatibility);
  const [progress, setProgress] = useState(initial ? { ...initial, position: resumePosition(initial) } : null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completedAt, setCompletedAt] = useState(initialCompletedAt);
  const [submitError, setSubmitError] = useState(false);
  const submitting = useRef(false);
  const finishAttempted = useRef(false);
  const actionLock = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const item = progress ? ITEMS[progress.position] : null;
  const sectionKey = (item?.sec ?? "C") as "A" | "B" | "C";
  const section = SECTIONS[sectionKey];
  const intro = Boolean(progress && item && !progress.timing.intros?.includes(sectionKey));
  const firstName = name.trim().split(/\s+/)[0] || "there";

  async function begin() {
    if (!consent || actionLock.current) return;
    actionLock.current = true; setBusy(true);
    try {
      const row = await start({ data: { consent: true } });
      setProgress(row as unknown as FlowProgress);
      void qc.invalidateQueries({ queryKey: ["compatibility", owner] });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not start your profile."); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function persist(next: FlowProgress) {
    await save({ data: { answers: next.answers, option_order: next.option_order, timing: next.timing, position: next.position } });
    setProgress(next);
  }
  async function acknowledgeIntro() {
    if (!progress || actionLock.current) return;
    actionLock.current = true; setBusy(true);
    try { await persist({ ...progress, timing: { ...progress.timing, intros: [...new Set([...(progress.timing.intros ?? []), sectionKey])] } }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your progress."); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function move(direction: -1 | 1) {
    if (!progress || actionLock.current || (direction === 1 && (intro || !canAdvance(progress.answers, progress.position)))) return;
    const position = Math.max(0, Math.min(ITEMS.length, progress.position + direction));
    actionLock.current = true; setBusy(true);
    try { await persist({ ...progress, position }); if (direction === -1) finishAttempted.current = false; }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your progress."); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function pick(value: number | string) {
    if (!progress || !item || intro || actionLock.current) return;
    actionLock.current = true; setBusy(true);
    const pickedAt = Date.now();
    const next = { ...progress, answers: { ...progress.answers, [item.id]: value }, timing: answerTiming(progress.timing, pickedAt), position: progress.position + 1 };
    try {
      await save({ data: { answers: next.answers, option_order: next.option_order, timing: next.timing, position: next.position } });
      await new Promise(resolve => setTimeout(resolve, Math.max(0, AUTO_ADVANCE_MS - (Date.now() - pickedAt))));
      setProgress(next);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your answer. Please try again."); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function finish() {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setSubmitError(false);
    try {
      await submit({ data: {} });
      setCompletedAt(new Date().toISOString());
      await Promise.all([qc.invalidateQueries({ queryKey: ["compatibility", owner] }), qc.invalidateQueries({ queryKey: ["applicant-score"] }), qc.invalidateQueries({ queryKey: ["browse-talent"] }), qc.invalidateQueries({ queryKey: ["incoming-applications"] })]);
    } catch (error) { setSubmitError(true); toast.error(error instanceof Error ? error.message : "Could not submit your profile. Please try again."); }
    finally { submitting.current = false; setBusy(false); }
  }
  useEffect(() => {
    if (progress?.position === ITEMS.length && !completedAt && !busy && !finishAttempted.current) {
      finishAttempted.current = true;
      void finish();
    }
  }, [progress?.position, completedAt, busy]);
  useEffect(() => { heading.current?.focus(); }, [progress?.position, intro, completedAt]);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (busy || !progress || !item || completedAt || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (event.target instanceof HTMLElement && (event.target.matches("input,textarea,select") || event.target.isContentEditable)) return;
      const key = event.key.toUpperCase();
      if (event.key === "ArrowLeft") { event.preventDefault(); void move(-1); }
      else if (intro) return;
      else if (event.key === "ArrowRight") { event.preventDefault(); void move(1); }
      else if (item.sec === "B" && optionKeys.some(option => option === key)) { event.preventDefault(); void pick(key); }
      else if (item.sec !== "B" && /^[1-5]$/.test(key)) { event.preventDefault(); void pick(Number(key)); }
    }
    window.addEventListener("keydown", keydown);
    return () => { window.removeEventListener("keydown", keydown); };
  });

  if (completedAt) return <div className="mx-auto max-w-2xl py-12 text-center">
    <CheckCircle2 className="mx-auto mb-6 h-12 w-12 text-primary" aria-hidden="true" />
    <h1 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold outline-none">Thank you, {firstName}!</h1>
    <p className="mt-5 leading-relaxed text-muted-foreground">You've finished. Our team will use your answers to understand how you like to work and to match you with the right client.</p>
    <p className="mt-4 text-sm text-muted-foreground">Completed on {new Date(completedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
    <Button asChild className="mt-8"><Link to="/applicant/dashboard" search={{ q: undefined }}>Dashboard<ArrowRight /></Link></Button>
  </div>;

  if (!progress?.consent_at) return <div className="mx-auto max-w-2xl py-4 sm:py-8">
    <Badge variant="secondary" className="mb-5 gap-2"><Clock className="h-3.5 w-3.5" />About 20 minutes</Badge>
    <h1 className="font-display text-2xl font-semibold sm:text-3xl">Professional Compatibility Profile</h1>
    <p className="mt-5 leading-relaxed text-muted-foreground">This helps us understand how you naturally like to work and the kind of environment you'd thrive in, so we can match you well with clients. There are no right or wrong answers, just different ways of working.</p>
    <ul className="my-8 space-y-4 border-y py-6 text-sm leading-relaxed">{[
      "Answer with your natural preference, not what you think an employer expects.",
      "You can go back and change an earlier answer.",
      "Your progress is saved, so you can take a break and come back.",
    ].map(tip => <li key={tip} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{tip}</li>)}</ul>
    <Label className="flex items-start gap-3 text-sm leading-relaxed"><Checkbox checked={consent} onCheckedChange={value => setConsent(value === true)} className="mt-1 shrink-0" />I agree that TalentHub may use my answers to understand my work preferences, and share my working style archetypes with employers I apply to. Scores and internal notes are never shared.</Label>
    <Button className="mt-7" disabled={!consent || busy} onClick={() => { void begin(); }}>{busy ? <Loader2 className="animate-spin" /> : null}Start<ArrowRight /></Button>
  </div>;

  return <div className="mx-auto max-w-3xl py-2 sm:py-6">
    <div className="mb-7 border-b pb-5">
      <p className="mb-3 text-xs font-medium text-muted-foreground">Professional Compatibility Profile</p>
      <div className="mb-4 flex items-center justify-between gap-4"><p className="font-display text-lg font-semibold">{section.title}</p><span role="status" className="shrink-0 text-xs text-muted-foreground">{busy ? "Saving…" : "Saved"}</span></div>
      <Progress value={Object.keys(progress.answers).length / ITEMS.length * 100} className="h-1" aria-label="Profile progress" />
    </div>
    <div className="rounded-lg border bg-card p-5 sm:p-8" aria-busy={busy}>
      {!item ? <div className="py-8 text-center"><h1 ref={heading} tabIndex={-1} className="font-display text-xl font-semibold outline-none">{submitError ? "Your answers are saved" : "Finishing your profile…"}</h1>{submitError && <Button className="mt-5" disabled={busy} onClick={() => { void finish(); }}>Try again</Button>}</div>
      : intro ? <>
        <h1 ref={heading} tabIndex={-1} className="mb-5 font-display text-2xl font-semibold outline-none">{section.title}</h1>
        <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">{section.lines.map((line: string) => <p key={line}>{line}</p>)}</div>
        <Button className="mt-7" disabled={busy} onClick={() => { void acknowledgeIntro(); }}>Continue<ArrowRight /></Button>
      </> : <>
        <h1 ref={heading} tabIndex={-1} className="mb-7 font-display text-xl font-semibold leading-relaxed outline-none">{item.q}</h1>
        {item.sec === "B" ? <div className="grid gap-3">{(progress.option_order[item.id] ?? [...optionKeys]).map(key => <Button key={key} variant={progress.answers[item.id] === key ? "default" : "outline"} aria-pressed={progress.answers[item.id] === key} disabled={busy} onClick={() => { void pick(key); }} className="h-auto min-h-16 justify-start gap-4 whitespace-normal px-4 py-4 text-left leading-relaxed"><span className="font-semibold">{key}</span><span>{item.opts?.[key]}</span></Button>)}</div>
        : <>
          <div className="mb-7 grid divide-y border-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">{[["Approach A", item.a], ["Approach B", item.b]].map(([label, text]) => <div key={label} className="py-5 sm:px-5"><h2 className="mb-2 text-xs font-semibold text-primary">{label}</h2><p className="text-sm leading-relaxed">{text}</p></div>)}</div>
          <div className="grid gap-2 sm:grid-cols-5" role="group" aria-label="Work preference">{SCALE.map((label: string, index: number) => <Button key={label} variant={progress.answers[item.id] === index + 1 ? "default" : "outline"} aria-pressed={progress.answers[item.id] === index + 1} disabled={busy} onClick={() => { void pick(index + 1); }} className="h-auto min-h-14 whitespace-normal px-3 py-3 text-xs leading-relaxed sm:min-h-20">{label}</Button>)}</div>
        </>}
      </>}
    </div>
    <div className="mt-5 flex justify-between"><Button variant="ghost" disabled={busy || progress.position === 0} onClick={() => { void move(-1); }}><ArrowLeft />Back</Button>{item && !intro && <Button variant="ghost" disabled={busy || !canAdvance(progress.answers, progress.position)} onClick={() => { void move(1); }}>Next<ArrowRight /></Button>}</div>
  </div>;
}
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type SpeedTestEngine from "@cloudflare/speedtest";
import type { MeasurementConfig } from "@cloudflare/speedtest";
import { Gauge, LoaderCircle, Save, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { saveSpeedTest } from "@/lib/internetSpeed.functions";
import { speedTestInput, SPEED_TESTS_PER_DAY, speedTestDate, speedRetestRecommended } from "@/lib/internetSpeed";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const measurements: MeasurementConfig[] = [
  { type: "latency", numPackets: 1 },
  { type: "download", bytes: 1e5, count: 1, bypassMinDuration: true },
  { type: "latency", numPackets: 5 },
  { type: "download", bytes: 1e6, count: 3 },
  { type: "upload", bytes: 1e5, count: 3 },
  { type: "download", bytes: 1e7, count: 3 },
  { type: "upload", bytes: 1e6, count: 3 },
  { type: "download", bytes: 2.5e7, count: 2 },
  { type: "upload", bytes: 1e7, count: 3 },
];
type Measured = { downloadMbps: number; uploadMbps: number };

export function InternetSpeedTest({ owner }: { owner: string }) {
  const qc = useQueryClient();
  const saveResult = useServerFn(saveSpeedTest);
  const engine = useRef<SpeedTestEngine | null>(null);
  const generation = useRef(0);
  const [state, setState] = useState<"idle" | "testing" | "saving">("idle");
  const [phase, setPhase] = useState("Preparing test…");
  const [progress, setProgress] = useState(0);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const [live, setLive] = useState<{ download?: number; upload?: number }>({});
  const { data: result, isPending: resultLoading, isError: resultError } = useQuery({
    queryKey: ["internet-speed", owner],
    queryFn: async () => {
      const { data, error } = await supabase.from("applicant_trust").select("speed_mbps,speed_upload_mbps,speed_tested_at").eq("owner_id", owner).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const { data: runs = 0, isPending: runsLoading, isError: runsError, refetch: refetchRuns } = useQuery({
    queryKey: ["speed-test-runs", owner],
    queryFn: async () => {
      const day = new Date(); day.setUTCHours(0, 0, 0, 0);
      const { count, error } = await supabase.from("applicant_speed_test_runs").select("id", { count: "exact", head: true }).eq("owner_id", owner).gte("tested_at", day.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  });

  useEffect(() => {
    return () => { generation.current += 1; engine.current?.pause(); engine.current = null; };
  }, [owner]);

  async function persist(value: Measured, run: number) {
    if (generation.current !== run) return;
    setState("saving");
    setMeasured(value);
    try {
      const saved = await saveResult({ data: value });
      qc.setQueryData(["internet-speed", owner], saved);
      await Promise.all([qc.invalidateQueries({ queryKey: ["speed-test-runs", owner] }), qc.invalidateQueries({ queryKey: ["applicant-score"] }), qc.invalidateQueries({ queryKey: ["incoming-application-internet"] }), qc.invalidateQueries({ queryKey: ["incoming-applications"] }), qc.invalidateQueries({ queryKey: ["browse-talent"] })]);
      if (generation.current === run) { setMeasured(null); toast.success("Your speed test has been saved."); }
    } catch (error) {
      if (generation.current === run) toast.error(error instanceof Error ? error.message : "Could not save your speed test.");
    } finally {
      if (generation.current === run) setState("idle");
    }
  }

  async function runTest() {
    if (state !== "idle") return;
    const run = ++generation.current;
    setState("testing"); setPhase("Preparing test…"); setProgress(0); setLive({}); setMeasured(null);
    try {
      const usage = await refetchRuns();
      if (usage.error) throw new Error("Could not check your daily test allowance. Please try again.");
      if ((usage.data ?? 0) >= SPEED_TESTS_PER_DAY) throw new Error("You have reached today's 3-test limit. Try again tomorrow.");
      const { default: SpeedTest } = await import("@cloudflare/speedtest");
      if (generation.current !== run) return;
      const test = new SpeedTest({ autoStart: false, measurements, measureDownloadLoadedLatency: false, measureUploadLoadedLatency: false, abortRequestDuration: 20000, abortTestDuration: 90000, logAimApiUrl: null, logMeasurementApiUrl: null });
      engine.current = test;
      test.onPhaseChange = ({ measurementId, measurement }) => {
        if (generation.current !== run) return;
        setProgress(Math.round(measurementId / measurements.length * 100));
        setPhase(measurement.type === "download" ? "Measuring download…" : measurement.type === "upload" ? "Measuring upload…" : "Checking connection…");
      };
      test.onResultsChange = () => {
        if (generation.current !== run) return;
        const down = test.results.getDownloadBandwidth();
        const up = test.results.getUploadBandwidth();
        setLive({ ...(down === undefined ? {} : { download: down / 1e6 }), ...(up === undefined ? {} : { upload: up / 1e6 }) });
      };
      test.onError = () => {
        if (generation.current !== run) return;
        generation.current += 1; test.pause(); engine.current = null;
        setState("idle"); toast.error("Could not complete the speed test. Check your connection and try again.");
      };
      test.onFinish = (results) => {
        if (generation.current !== run) return;
        engine.current = null;
        const download = results.getDownloadBandwidth();
        const upload = results.getUploadBandwidth();
        const parsed = speedTestInput.safeParse({ downloadMbps: download === undefined ? undefined : download / 1e6, uploadMbps: upload === undefined ? undefined : upload / 1e6 });
        if (!parsed.success) { setState("idle"); toast.error("Could not measure both download and upload. Please try again."); return; }
        setProgress(100); void persist(parsed.data, run);
      };
      test.play();
    } catch (error) {
      if (generation.current === run) { setState("idle"); toast.error(error instanceof Error ? error.message : "Could not start the speed test."); }
    }
  }

  function cancel() {
    generation.current += 1; engine.current?.pause(); engine.current = null; setState("idle"); setLive({});
  }
  const savedResult = result?.speed_mbps != null && result.speed_tested_at != null ? { download: result.speed_mbps, upload: result.speed_upload_mbps, tested: result.speed_tested_at } : null;
  return <div className="mt-3 space-y-3 pl-7">
    <p className="text-xs text-muted-foreground">Run it on the connection you'll work from.</p>
    {state !== "idle" ? <div className="space-y-2" role="status">
      <div className="flex items-center justify-between gap-2 text-xs"><span className="flex items-center gap-2"><LoaderCircle className="h-3 w-3 motion-safe:animate-spin" />{state === "saving" ? "Saving result…" : phase}</span><span>{progress}%</span></div>
      <Progress value={progress} aria-label="Speed test progress" />
      {state === "testing" && <><p className="text-xs text-muted-foreground">Download {live.download === undefined ? "—" : Math.round(live.download)} Mbps · Upload {live.upload === undefined ? "—" : Math.round(live.upload)} Mbps</p><Button type="button" variant="ghost" size="sm" onClick={cancel}><X className="h-3 w-3" />Cancel test</Button></>}
    </div> : <Button type="button" variant="outline" size="sm" disabled={runsLoading || runsError || runs >= SPEED_TESTS_PER_DAY || Boolean(measured)} onClick={() => { void runTest(); }}><Gauge className="h-4 w-4" />Run speed test</Button>}
    {measured ? <div className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">Download {Math.round(measured.downloadMbps)} Mbps · Upload {Math.round(measured.uploadMbps)} Mbps</p>
      <p className="text-xs text-muted-foreground">{state === "saving" ? "Saving…" : "Result not saved"}</p>
      {state === "idle" && <Button type="button" variant="outline" size="sm" onClick={() => { void persist(measured, generation.current); }}><Save className="h-3 w-3" />Retry saving</Button>}
    </div> : savedResult && <div className="space-y-1 rounded-md border p-3">
      <p className="text-sm font-medium">Download {Math.round(savedResult.download)} Mbps · Upload {savedResult.upload == null ? "—" : Math.round(savedResult.upload)} Mbps · tested {speedTestDate(savedResult.tested)}</p>
      {speedRetestRecommended(savedResult.tested) && <p className="text-xs text-accent-foreground">Retest recommended</p>}
    </div>}
    {resultLoading && <p className="text-xs text-muted-foreground">Loading last result…</p>}
    {(resultError || runsError) && <p role="alert" className="text-xs text-destructive">Could not load your speed test details. Please refresh to try again.</p>}
    {runs >= SPEED_TESTS_PER_DAY && <p className="text-xs text-muted-foreground">You have reached today's 3-test limit. Try again tomorrow.</p>}
  </div>;
}
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { AdminCompatibilityResult } from "@/components/AdminCompatibilityResult";
import { adminCompatibilityDetail, compatibilityDate } from "@/lib/adminCompatibility";

export const Route = createFileRoute("/admin/compatibility/$ownerId")({
  head: () => ({ meta: [{ title: "Compatibility Result — TalentHub Admin" }, { name: "description", content: "Private working preferences, response checks and calibration judgment for a TalentHub applicant." }, { property: "og:title", content: "Compatibility Result — TalentHub Admin" }, { property: "og:description", content: "Private working preferences, response checks and calibration judgment for a TalentHub applicant." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(adminCompatibilityDetail(params.ownerId)),
  component: Page, errorComponent: ErrorPage,
  notFoundComponent: () => <p>Compatibility profile not found.</p>,
});
function ErrorPage() { const router = useRouter(); return <div role="alert">Could not load this compatibility profile. <Button variant="outline" onClick={() => { void router.invalidate(); }}>Retry</Button></div>; }
function Page() {
  const { ownerId } = Route.useParams();
  const { data } = useSuspenseQuery(adminCompatibilityDetail(ownerId));
  return <><Button asChild variant="link" className="mb-4 px-0"><Link to="/admin/compatibility">← Compatibility profiles</Link></Button>{data ? <><PageHeader title={data.parsed.candidate_name || "Applicant"} subtitle={`Professional Compatibility Profile · ${compatibilityDate(data.completed_at)} · ${data.minutes_taken ?? "—"} minutes`} /><AdminCompatibilityResult ownerId={ownerId} result={data.parsed} raw={data.result} judgment={data.recruiter_archetype} /></> : <><PageHeader title="Professional Compatibility Profile" /><p className="text-muted-foreground">This applicant has not completed a compatibility profile.</p></>}</>;
}
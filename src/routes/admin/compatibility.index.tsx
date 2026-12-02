import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminCompatibilityList, compatibilityDate, compatibilityHeadline } from "@/lib/adminCompatibility";

export const Route = createFileRoute("/admin/compatibility/")({
  head: () => ({ meta: [{ title: "Compatibility Profiles — TalentHub Admin" }, { name: "description", content: "Private completed Professional Compatibility Profiles for TalentHub administrators." }, { property: "og:title", content: "Compatibility Profiles — TalentHub Admin" }, { property: "og:description", content: "Private completed Professional Compatibility Profiles for TalentHub administrators." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminCompatibilityList),
  component: Page,
  errorComponent: ErrorPage,
  notFoundComponent: () => <p>Compatibility profiles not found.</p>,
});
function ErrorPage() { const router = useRouter(); return <div role="alert">Could not load compatibility profiles. <Button variant="outline" onClick={() => { void router.invalidate(); }}>Retry</Button></div>; }
function Page() {
  const { data: rows } = useSuspenseQuery(adminCompatibilityList);
  return <><PageHeader title="Professional Compatibility Profiles" subtitle={`${rows.length} completed profile${rows.length === 1 ? "" : "s"}`} /><div className="overflow-x-auto border-y"><Table><TableHeader><TableRow><TableHead>Applicant</TableHead><TableHead>Completed</TableHead><TableHead>Minutes taken</TableHead><TableHead>Closest archetype or blend</TableHead><TableHead>Flags</TableHead></TableRow></TableHeader><TableBody>{rows.map((row) => <TableRow key={row.owner_id}><TableCell><Link className="font-medium text-primary hover:underline" to="/admin/compatibility/$ownerId" params={{ ownerId: row.owner_id }}>{row.parsed.candidate_name || "Applicant"}</Link></TableCell><TableCell className="whitespace-nowrap">{compatibilityDate(row.completed_at)}</TableCell><TableCell>{row.minutes_taken ?? "—"}</TableCell><TableCell>{compatibilityHeadline(row.parsed)}</TableCell><TableCell>{row.parsed.flags.length}</TableCell></TableRow>)}{!rows.length && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No completed compatibility profiles yet.</TableCell></TableRow>}</TableBody></Table></div></>;
}
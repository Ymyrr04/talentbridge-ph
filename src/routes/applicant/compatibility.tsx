import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { compatibilityQuery } from "@/lib/compatibilityQuery";
import type { FlowProgress } from "@/lib/compatibilityFlow";
import { CompatibilityFlow } from "@/components/CompatibilityFlow";
import { CompatibilitySharing } from "@/components/CompatibilitySharing";

export const Route = createFileRoute("/applicant/compatibility")({
  head: () => ({ meta: [
    { title: "Professional Compatibility Profile — TalentHub" },
    { name: "description", content: "Complete your confidential TalentHub work preferences profile and resume your saved answers anytime." },
    { property: "og:title", content: "Professional Compatibility Profile — TalentHub" },
    { property: "og:description", content: "Share your natural work preferences confidentially with TalentHub." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(compatibilityQuery(context.user.id)),
  component: CompatibilityPage,
});

function CompatibilityPage() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(compatibilityQuery(user.id));
  return <>
    <CompatibilityFlow key={user.id} owner={user.id} name={data.name} initial={data.progress as unknown as FlowProgress | null} completedAt={data.completedAt} />
    {data.completed && <CompatibilitySharing owner={user.id} />}
  </>;
}
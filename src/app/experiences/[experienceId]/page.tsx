import MilestonePortal from "@/components/MilestonePortal";
import {
  computePortalAnalytics,
  listApprovalEvents,
  listProjects,
} from "@/lib/db";
import { resolveWhopContext } from "@/lib/whop";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ experienceId: string }>;
}

export default async function ExperiencePage({ params }: PageProps) {
  const { experienceId } = await params;
  const ctx = await resolveWhopContext(experienceId);
  const [projects, events] = await Promise.all([
    listProjects(experienceId),
    listApprovalEvents(experienceId),
  ]);
  const analytics = computePortalAnalytics(projects);

  return (
    <MilestonePortal
      initialData={{
        experienceId,
        userId: ctx.userId,
        accessLevel: ctx.accessLevel,
        isPro: ctx.isPro,
        isDemoMode: ctx.isDemoMode,
        proCheckoutUrl: ctx.proCheckoutUrl,
        projects,
        events,
        analytics,
      }}
    />
  );
}

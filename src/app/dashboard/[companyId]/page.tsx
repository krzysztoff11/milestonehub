import MilestonePortal from "@/components/MilestonePortal";
import {
  computePortalAnalytics,
  listApprovalEvents,
  listProjects,
} from "@/lib/db";
import { resolveWhopContext } from "@/lib/whop";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ companyId: string }>;
}

export default async function DashboardPage({ params }: PageProps) {
  const { companyId } = await params;
  const experienceId = `company_${companyId}`;
  const ctx = await resolveWhopContext(companyId);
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
        accessLevel: "admin",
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

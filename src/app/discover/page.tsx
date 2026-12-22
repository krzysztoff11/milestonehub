import MilestonePortal from "@/components/MilestonePortal";
import {
  computePortalAnalytics,
  listApprovalEvents,
  listProjects,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const experienceId = "discover_portal_demo";
  const userId = "demo_client_01";
  const [projects, events] = await Promise.all([
    listProjects(experienceId),
    listApprovalEvents(experienceId),
  ]);
  const analytics = computePortalAnalytics(projects);

  const proProductId =
    process.env.NEXT_PUBLIC_WHOP_PRO_PRODUCT_ID || "prod_milestonehub_agency";

  return (
    <MilestonePortal
      initialData={{
        experienceId,
        userId,
        accessLevel: "admin",
        isPro: false,
        isDemoMode: true,
        proCheckoutUrl: `https://whop.com/checkout/${proProductId}/`,
        projects,
        events,
        analytics,
      }}
    />
  );
}

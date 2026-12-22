export type MilestoneStatus =
  | "pending"
  | "in_progress"
  | "in_review"
  | "changes_requested"
  | "approved";

export type DeliverableKind =
  | "figma"
  | "loom"
  | "staging"
  | "doc"
  | "repo"
  | "other";

export interface DeliverableLink {
  label: string;
  url: string;
  kind: DeliverableKind;
}

export interface Milestone {
  id: string;
  phase: string;
  title: string;
  description: string;
  status: MilestoneStatus;
  dueLabel: string;
  revisionCount: number;
  maxRevisions: number;
  deliverables: DeliverableLink[];
  latestNote?: string;
  approvedBy?: string;
  approvedAt?: string;
  orderIndex: number;
}

export interface ClientProject {
  id: string;
  experienceId: string;
  title: string;
  clientCode: string;
  retainerTier: string;
  summary: string;
  slaHours: number;
  revisionCapEnabled: boolean;
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export type ApprovalAction =
  | "submitted_for_review"
  | "approved"
  | "changes_requested"
  | "status_updated";

export interface ApprovalEvent {
  id: string;
  experienceId: string;
  projectId: string;
  milestoneId: string;
  milestoneTitle: string;
  actorId: string;
  action: ApprovalAction;
  note: string;
  createdAt: string;
}

export interface ProjectSummaryMetric {
  projectId: string;
  title: string;
  clientCode: string;
  approvedCount: number;
  totalCount: number;
  inReviewCount: number;
  changesRequestedCount: number;
  progressPct: number;
}

export interface PortalAnalytics {
  totalProjects: number;
  totalMilestones: number;
  approvedCount: number;
  inReviewCount: number;
  changesRequestedCount: number;
  approvalRate: number;
  totalRevisions: number;
  avgRevisionsPerDeliverable: number;
  projects: ProjectSummaryMetric[];
}

export interface PortalBootstrap {
  experienceId: string;
  userId: string;
  accessLevel: "admin" | "customer";
  isPro: boolean;
  isDemoMode: boolean;
  proCheckoutUrl: string;
  projects: ClientProject[];
  events: ApprovalEvent[];
  analytics: PortalAnalytics;
}

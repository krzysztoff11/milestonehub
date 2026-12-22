import { neon } from "@neondatabase/serverless";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type {
  ApprovalAction,
  ApprovalEvent,
  ClientProject,
  Milestone,
  MilestoneStatus,
  PortalAnalytics,
} from "./types";
import { BUILTIN_TEMPLATES } from "./templates";

const LOCAL_DB_PATH = path.join(process.cwd(), ".milestonehub-local.json");

interface LocalStore {
  projects: ClientProject[];
  events: ApprovalEvent[];
}

let schemaInitialized = false;

function hasPostgres(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getSql() {
  return neon(process.env.DATABASE_URL!);
}

async function ensureSchema() {
  if (!hasPostgres() || schemaInitialized) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS mh_projects (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL,
      title TEXT NOT NULL,
      client_code TEXT NOT NULL DEFAULT 'CLIENT-01',
      retainer_tier TEXT NOT NULL DEFAULT 'Retainer',
      summary TEXT NOT NULL DEFAULT '',
      sla_hours INTEGER NOT NULL DEFAULT 48,
      revision_cap_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      milestones_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_mh_projects_exp ON mh_projects (experience_id);
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS mh_approvals (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL,
      project_id TEXT NOT NULL,
      milestone_id TEXT NOT NULL,
      milestone_title TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_mh_approvals_exp ON mh_approvals (experience_id, created_at DESC);
  `;
  schemaInitialized = true;
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    return { projects: [], events: [] };
  }
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  try {
    await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // Graceful fallback on read-only serverless filesystems without DATABASE_URL
  }
}

function buildStarterProject(experienceId: string): {
  project: ClientProject;
  events: ApprovalEvent[];
} {
  const tpl = BUILTIN_TEMPLATES[0];
  const now = new Date().toISOString();
  const projectId = `prj_${crypto.randomBytes(6).toString("hex")}`;
  const milestones: Milestone[] = tpl.milestones.map((m, idx) => ({
    ...m,
    id: `ms_${crypto.randomBytes(5).toString("hex")}`,
    orderIndex: idx,
  }));

  const project: ClientProject = {
    id: projectId,
    experienceId,
    title: tpl.title,
    clientCode: tpl.clientCode,
    retainerTier: tpl.retainerTier,
    summary: tpl.summary,
    slaHours: tpl.slaHours,
    revisionCapEnabled: tpl.revisionCapEnabled,
    milestones,
    createdAt: now,
    updatedAt: now,
  };

  const approvedMilestone = milestones.find((m) => m.status === "approved");
  const reviewMilestone = milestones.find((m) => m.status === "in_review");
  const events: ApprovalEvent[] = [];

  if (approvedMilestone) {
    events.push({
      id: `evt_${crypto.randomBytes(5).toString("hex")}`,
      experienceId,
      projectId,
      milestoneId: approvedMilestone.id,
      milestoneTitle: approvedMilestone.title,
      actorId: "demo_client_01",
      action: "approved",
      note: "Signed off on Q1 conversion angle.",
      createdAt: approvedMilestone.approvedAt || now,
    });
  }
  if (reviewMilestone) {
    events.push({
      id: `evt_${crypto.randomBytes(5).toString("hex")}`,
      experienceId,
      projectId,
      milestoneId: reviewMilestone.id,
      milestoneTitle: reviewMilestone.title,
      actorId: "agency_lead_01",
      action: "submitted_for_review",
      note: "Updated hero pricing callout per sprint review.",
      createdAt: now,
    });
  }

  return { project, events };
}

export async function listProjects(experienceId: string): Promise<ClientProject[]> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, experience_id, title, client_code, retainer_tier, summary, sla_hours, revision_cap_enabled, milestones_json, created_at, updated_at
      FROM mh_projects
      WHERE experience_id = ${experienceId}
      ORDER BY created_at ASC
    `;
    if (rows.length === 0) {
      const starter = buildStarterProject(experienceId);
      await saveProject(starter.project);
      for (const ev of starter.events) {
        await appendApprovalEvent(ev);
      }
      return [starter.project];
    }
    return rows.map((r) => ({
      id: String(r.id),
      experienceId: String(r.experience_id),
      title: String(r.title),
      clientCode: String(r.client_code ?? "CLIENT-01"),
      retainerTier: String(r.retainer_tier ?? "Retainer"),
      summary: String(r.summary ?? ""),
      slaHours: Number(r.sla_hours ?? 48),
      revisionCapEnabled: Boolean(r.revision_cap_enabled),
      milestones: JSON.parse(String(r.milestones_json || "[]")) as Milestone[],
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    }));
  }

  const store = await readLocalStore();
  let found = store.projects.filter((p) => p.experienceId === experienceId);
  if (found.length === 0) {
    const starter = buildStarterProject(experienceId);
    store.projects.push(starter.project);
    store.events.push(...starter.events);
    await writeLocalStore(store);
    found = [starter.project];
  }
  return found;
}

export async function saveProject(project: ClientProject): Promise<ClientProject> {
  const normalized: ClientProject = {
    ...project,
    updatedAt: new Date().toISOString(),
    milestones: project.milestones.map((m, idx) => ({
      ...m,
      id: m.id || `ms_${crypto.randomBytes(5).toString("hex")}`,
      orderIndex: idx,
      deliverables: Array.isArray(m.deliverables) ? m.deliverables : [],
    })),
  };

  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO mh_projects (id, experience_id, title, client_code, retainer_tier, summary, sla_hours, revision_cap_enabled, milestones_json, created_at, updated_at)
      VALUES (
        ${normalized.id},
        ${normalized.experienceId},
        ${normalized.title},
        ${normalized.clientCode},
        ${normalized.retainerTier},
        ${normalized.summary},
        ${normalized.slaHours},
        ${normalized.revisionCapEnabled},
        ${JSON.stringify(normalized.milestones)},
        ${normalized.createdAt},
        ${normalized.updatedAt}
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        client_code = EXCLUDED.client_code,
        retainer_tier = EXCLUDED.retainer_tier,
        summary = EXCLUDED.summary,
        sla_hours = EXCLUDED.sla_hours,
        revision_cap_enabled = EXCLUDED.revision_cap_enabled,
        milestones_json = EXCLUDED.milestones_json,
        updated_at = EXCLUDED.updated_at
    `;
    return normalized;
  }

  const store = await readLocalStore();
  const idx = store.projects.findIndex((p) => p.id === normalized.id);
  if (idx >= 0) {
    store.projects[idx] = normalized;
  } else {
    store.projects.push(normalized);
  }
  await writeLocalStore(store);
  return normalized;
}

export async function deleteProject(
  experienceId: string,
  projectId: string
): Promise<void> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM mh_approvals WHERE experience_id = ${experienceId} AND project_id = ${projectId}`;
    await sql`DELETE FROM mh_projects WHERE experience_id = ${experienceId} AND id = ${projectId}`;
    return;
  }

  const store = await readLocalStore();
  store.projects = store.projects.filter(
    (p) => !(p.experienceId === experienceId && p.id === projectId)
  );
  store.events = store.events.filter(
    (e) => !(e.experienceId === experienceId && e.projectId === projectId)
  );
  await writeLocalStore(store);
}

export async function listApprovalEvents(
  experienceId: string
): Promise<ApprovalEvent[]> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, experience_id, project_id, milestone_id, milestone_title, actor_id, action, note, created_at
      FROM mh_approvals
      WHERE experience_id = ${experienceId}
      ORDER BY created_at DESC
      LIMIT 60
    `;
    return rows.map((r) => ({
      id: String(r.id),
      experienceId: String(r.experience_id),
      projectId: String(r.project_id),
      milestoneId: String(r.milestone_id),
      milestoneTitle: String(r.milestone_title),
      actorId: String(r.actor_id),
      action: String(r.action) as ApprovalAction,
      note: String(r.note ?? ""),
      createdAt: new Date(String(r.created_at)).toISOString(),
    }));
  }

  const store = await readLocalStore();
  return store.events
    .filter((e) => e.experienceId === experienceId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 60);
}

async function appendApprovalEvent(event: ApprovalEvent): Promise<void> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO mh_approvals (id, experience_id, project_id, milestone_id, milestone_title, actor_id, action, note, created_at)
      VALUES (
        ${event.id},
        ${event.experienceId},
        ${event.projectId},
        ${event.milestoneId},
        ${event.milestoneTitle},
        ${event.actorId},
        ${event.action},
        ${event.note},
        ${event.createdAt}
      )
    `;
    return;
  }

  const store = await readLocalStore();
  store.events.unshift(event);
  await writeLocalStore(store);
}

export async function updateMilestoneDecision(params: {
  experienceId: string;
  projectId: string;
  milestoneId: string;
  actorId: string;
  nextStatus: MilestoneStatus;
  note?: string;
}): Promise<{ projects: ClientProject[]; events: ApprovalEvent[] }> {
  const projects = await listProjects(params.experienceId);
  const target = projects.find((p) => p.id === params.projectId);
  if (!target) {
    throw new Error("Project not found");
  }

  const now = new Date().toISOString();
  let targetMilestoneTitle = "";

  const updatedMilestones = target.milestones.map((m) => {
    if (m.id !== params.milestoneId) return m;
    targetMilestoneTitle = m.title;
    const isRevision = params.nextStatus === "changes_requested";
    const isApproved = params.nextStatus === "approved";

    return {
      ...m,
      status: params.nextStatus,
      revisionCount: isRevision ? m.revisionCount + 1 : m.revisionCount,
      latestNote: params.note !== undefined ? params.note : m.latestNote,
      approvedBy: isApproved ? params.actorId : m.approvedBy,
      approvedAt: isApproved ? now : m.approvedAt,
    };
  });

  if (!targetMilestoneTitle) {
    throw new Error("Milestone not found");
  }

  await saveProject({
    ...target,
    milestones: updatedMilestones,
  });

  const actionMap: Record<MilestoneStatus, ApprovalAction> = {
    in_review: "submitted_for_review",
    approved: "approved",
    changes_requested: "changes_requested",
    in_progress: "status_updated",
    pending: "status_updated",
  };

  await appendApprovalEvent({
    id: `evt_${crypto.randomBytes(5).toString("hex")}`,
    experienceId: params.experienceId,
    projectId: params.projectId,
    milestoneId: params.milestoneId,
    milestoneTitle: targetMilestoneTitle,
    actorId: params.actorId,
    action: actionMap[params.nextStatus],
    note: params.note?.trim() || "",
    createdAt: now,
  });

  const [nextProjects, nextEvents] = await Promise.all([
    listProjects(params.experienceId),
    listApprovalEvents(params.experienceId),
  ]);

  return { projects: nextProjects, events: nextEvents };
}

export function computePortalAnalytics(projects: ClientProject[]): PortalAnalytics {
  let totalMilestones = 0;
  let approvedCount = 0;
  let inReviewCount = 0;
  let changesRequestedCount = 0;
  let totalRevisions = 0;

  const projectMetrics = projects.map((p) => {
    const totalCount = p.milestones.length;
    let pApproved = 0;
    let pReview = 0;
    let pChanges = 0;

    for (const m of p.milestones) {
      totalMilestones++;
      totalRevisions += m.revisionCount || 0;
      if (m.status === "approved") {
        approvedCount++;
        pApproved++;
      } else if (m.status === "in_review") {
        inReviewCount++;
        pReview++;
      } else if (m.status === "changes_requested") {
        changesRequestedCount++;
        pChanges++;
      }
    }

    return {
      projectId: p.id,
      title: p.title,
      clientCode: p.clientCode,
      approvedCount: pApproved,
      totalCount,
      inReviewCount: pReview,
      changesRequestedCount: pChanges,
      progressPct: totalCount > 0 ? Math.round((pApproved / totalCount) * 100) : 0,
    };
  });

  return {
    totalProjects: projects.length,
    totalMilestones,
    approvedCount,
    inReviewCount,
    changesRequestedCount,
    approvalRate:
      totalMilestones > 0 ? Math.round((approvedCount / totalMilestones) * 100) : 0,
    totalRevisions,
    avgRevisionsPerDeliverable:
      totalMilestones > 0
        ? Math.round((totalRevisions / totalMilestones) * 10) / 10
        : 0,
    projects: projectMetrics,
  };
}

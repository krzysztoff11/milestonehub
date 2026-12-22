"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ClipboardCheck,
  Crown,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  GitPullRequest,
  Globe,
  History,
  Layers,
  Lock,
  MessageSquareWarning,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  BarChart3,
  Figma,
} from "lucide-react";
import type {
  ApprovalEvent,
  ClientProject,
  DeliverableKind,
  Milestone,
  MilestoneStatus,
  PortalBootstrap,
} from "@/lib/types";
import { BUILTIN_TEMPLATES, type ProjectTemplate } from "@/lib/templates";

interface Props {
  initialData: PortalBootstrap;
}

const FREE_MAX_PROJECTS = 1;
const FREE_MAX_MILESTONES = 6;

const STATUS_META: Record<
  MilestoneStatus,
  { label: string; badgeClass: string; borderClass: string }
> = {
  pending: {
    label: "Pending",
    badgeClass: "border-slate-700 bg-slate-800/70 text-slate-300",
    borderClass: "border-slate-800",
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
    borderClass: "border-slate-800",
  },
  in_review: {
    label: "Ready for Review",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    borderClass: "border-amber-500/40",
  },
  changes_requested: {
    label: "Changes Requested",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    borderClass: "border-rose-500/30",
  },
  approved: {
    label: "Approved",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    borderClass: "border-emerald-500/30",
  },
};

function DeliverableIcon({ kind }: { kind: DeliverableKind }) {
  switch (kind) {
    case "figma":
      return <Figma className="h-3.5 w-3.5 text-pink-400" />;
    case "loom":
      return <Film className="h-3.5 w-3.5 text-indigo-400" />;
    case "staging":
      return <Globe className="h-3.5 w-3.5 text-cyan-400" />;
    case "repo":
      return <FileCode2 className="h-3.5 w-3.5 text-emerald-400" />;
    default:
      return <FileText className="h-3.5 w-3.5 text-slate-300" />;
  }
}

function safeHref(raw: string): string {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "#";
  } catch {
    return "#";
  }
}

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function MilestonePortal({ initialData }: Props) {
  const [projects, setProjects] = useState<ClientProject[]>(initialData.projects);
  const [selectedId, setSelectedId] = useState<string>(
    initialData.projects[0]?.id ?? ""
  );
  const [events, setEvents] = useState<ApprovalEvent[]>(initialData.events);
  const [analytics, setAnalytics] = useState(initialData.analytics);
  const [mode, setMode] = useState<"portal" | "studio" | "analytics">("portal");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [revisionTargetId, setRevisionTargetId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState("");

  const isAdmin = initialData.accessLevel === "admin";
  const isPro = initialData.isPro;

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedId) ?? projects[0],
    [projects, selectedId]
  );

  const projectEvents = useMemo(
    () =>
      activeProject
        ? events.filter((e) => e.projectId === activeProject.id)
        : [],
    [events, activeProject]
  );

  const portalProgress = useMemo(() => {
    if (!activeProject || activeProject.milestones.length === 0) {
      return { approved: 0, inReview: 0, total: 0, pct: 0 };
    }
    const total = activeProject.milestones.length;
    let approved = 0;
    let inReview = 0;
    for (const m of activeProject.milestones) {
      if (m.status === "approved") approved++;
      if (m.status === "in_review") inReview++;
    }
    return {
      approved,
      inReview,
      total,
      pct: Math.round((approved / total) * 100),
    };
  }, [activeProject]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function applyDecision(
    milestoneId: string,
    nextStatus: MilestoneStatus,
    note?: string
  ) {
    if (!activeProject) return;
    setSaving(true);
    try {
      const res = await fetch("/api/deliverables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceId: initialData.experienceId,
          projectId: activeProject.id,
          milestoneId,
          actorId: initialData.userId,
          nextStatus,
          note,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.projects) setProjects(data.projects);
        if (data.events) setEvents(data.events);
        if (data.analytics) setAnalytics(data.analytics);
        setRevisionTargetId(null);
        setRevisionNote("");
        notify(
          nextStatus === "approved"
            ? "Deliverable approved & logged"
            : nextStatus === "changes_requested"
            ? "Revision request sent to studio"
            : nextStatus === "in_review"
            ? "Deliverable submitted for client review"
            : "Milestone status updated"
        );
      } else {
        notify("Could not update milestone decision");
      }
    } catch {
      notify("Network error updating deliverable");
    } finally {
      setSaving(false);
    }
  }

  async function persistProject(updated: ClientProject, successMsg = "Portal saved") {
    setSaving(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceId: initialData.experienceId,
          project: updated,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
        if (data.events) setEvents(data.events);
        if (data.analytics) setAnalytics(data.analytics);
        setSelectedId(updated.id);
        notify(successMsg);
      } else {
        notify("Failed to save project");
      }
    } catch {
      notify("Network error saving project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProject(projectId: string) {
    if (projects.length <= 1) {
      notify("Keep at least 1 active portal project");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(
        `/api/projects?experienceId=${encodeURIComponent(
          initialData.experienceId
        )}&projectId=${encodeURIComponent(projectId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
        if (data.events) setEvents(data.events);
        if (data.analytics) setAnalytics(data.analytics);
        setSelectedId(data.projects[0]?.id ?? "");
        notify("Portal project deleted");
      }
    } finally {
      setSaving(false);
    }
  }

  function canAddProject(): boolean {
    if (isPro) return true;
    return projects.length < FREE_MAX_PROJECTS;
  }

  async function handleCreateFromTemplate(tpl: ProjectTemplate) {
    if (!canAddProject()) {
      notify("Free plan supports 1 client portal. Upgrade to Agency Pro for unlimited portals.");
      return;
    }
    const now = new Date().toISOString();
    const fresh: ClientProject = {
      id: `prj_${Math.random().toString(36).slice(2, 10)}`,
      experienceId: initialData.experienceId,
      title: tpl.title,
      clientCode: tpl.clientCode,
      retainerTier: tpl.retainerTier,
      summary: tpl.summary,
      slaHours: tpl.slaHours,
      revisionCapEnabled: tpl.revisionCapEnabled,
      milestones: tpl.milestones.map((m, idx) => ({
        ...m,
        id: `ms_${Math.random().toString(36).slice(2, 9)}`,
        orderIndex: idx,
      })),
      createdAt: now,
      updatedAt: now,
    };
    await persistProject(fresh, `Created "${tpl.title}"`);
  }

  async function handleImportJson() {
    if (!canAddProject()) {
      notify("Free plan supports 1 client portal. Upgrade to Agency Pro to import more.");
      return;
    }
    try {
      const parsed = JSON.parse(importJson) as Partial<ProjectTemplate>;
      if (!parsed.title || !Array.isArray(parsed.milestones)) {
        notify("Invalid JSON: expected title and milestones array");
        return;
      }
      const now = new Date().toISOString();
      const milestones: Milestone[] = parsed.milestones.map((m, idx) => ({
        id: `ms_${Math.random().toString(36).slice(2, 9)}`,
        phase: m.phase || "Sprint 1",
        title: m.title || `Milestone ${idx + 1}`,
        description: m.description || "",
        status: m.status || "pending",
        dueLabel: m.dueLabel || `Day ${(idx + 1) * 3}`,
        revisionCount: Number(m.revisionCount || 0),
        maxRevisions: Number(m.maxRevisions || 2),
        deliverables: Array.isArray(m.deliverables) ? m.deliverables : [],
        latestNote: m.latestNote,
        orderIndex: idx,
      }));
      const fresh: ClientProject = {
        id: `prj_${Math.random().toString(36).slice(2, 10)}`,
        experienceId: initialData.experienceId,
        title: parsed.title,
        clientCode: parsed.clientCode || "CLIENT-NEW",
        retainerTier: parsed.retainerTier || "Retainer",
        summary: parsed.summary || "Imported client portal template.",
        slaHours: Number(parsed.slaHours || 48),
        revisionCapEnabled: Boolean(parsed.revisionCapEnabled ?? true),
        milestones,
        createdAt: now,
        updatedAt: now,
      };
      setShowImportModal(false);
      setImportJson("");
      await persistProject(fresh, "Imported JSON portal template");
    } catch {
      notify("Could not parse JSON template");
    }
  }

  function handleExportProjectJson() {
    if (!activeProject) return;
    const payload = {
      title: activeProject.title,
      clientCode: activeProject.clientCode,
      retainerTier: activeProject.retainerTier,
      summary: activeProject.summary,
      slaHours: activeProject.slaHours,
      revisionCapEnabled: activeProject.revisionCapEnabled,
      milestones: activeProject.milestones.map((m) => ({
        phase: m.phase,
        title: m.title,
        description: m.description,
        status: m.status,
        dueLabel: m.dueLabel,
        revisionCount: m.revisionCount,
        maxRevisions: m.maxRevisions,
        deliverables: m.deliverables,
        latestNote: m.latestNote,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProject.clientCode.toLowerCase()}.milestonehub.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported .milestonehub.json");
  }

  function handleExportAuditJson() {
    if (!isPro && !initialData.isDemoMode) {
      notify("Audit Log Export is an Agency Pro feature ($49/mo)");
      return;
    }
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            zeroPiiNotice: "Contains only anonymous platform userIds and milestone sign-off timestamps.",
            experienceId: initialData.experienceId,
            analytics,
            approvalEvents: events,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `milestonehub-audit-${initialData.experienceId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported Zero-PII Sign-Off Audit Log");
  }

  function updateActiveLocal(mutator: (p: ClientProject) => ClientProject) {
    if (!activeProject) return;
    const next = mutator(activeProject);
    setProjects((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  }

  function handleAddMilestone() {
    if (!activeProject) return;
    if (!isPro && activeProject.milestones.length >= FREE_MAX_MILESTONES) {
      notify(`Free plan allows up to ${FREE_MAX_MILESTONES} milestones per portal. Upgrade to Agency Pro.`);
      return;
    }
    const newMs: Milestone = {
      id: `ms_${Math.random().toString(36).slice(2, 9)}`,
      phase:
        activeProject.milestones[activeProject.milestones.length - 1]?.phase ||
        "Phase 1",
      title: "New Deliverable Milestone",
      description: "Describe what the client should review and approve.",
      status: "pending",
      dueLabel: "Next Sprint",
      revisionCount: 0,
      maxRevisions: 2,
      deliverables: [],
      orderIndex: activeProject.milestones.length,
    };
    updateActiveLocal((p) => ({
      ...p,
      milestones: [...p.milestones, newMs],
    }));
  }

  return (
    <div className="min-h-screen bg-[#0a0d12] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0a0d12]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 shadow-md shadow-emerald-500/20">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-white">
                  MilestoneHub
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Zero-PII
                </span>
                {initialData.isDemoMode && (
                  <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                    Interactive Demo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Client deliverables, revision caps &amp; 1-click sign-offs
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/90 p-1">
              <button
                onClick={() => setMode("portal")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  mode === "portal"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" /> Client Portal
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={() => setMode("studio")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      mode === "studio"
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" /> Agency Studio
                  </button>
                  <button
                    onClick={() => setMode("analytics")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      mode === "analytics"
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" /> Delivery Metrics
                  </button>
                </>
              )}
            </div>

            {!isPro ? (
              <a
                href={initialData.proCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-sm hover:opacity-95"
              >
                <Crown className="h-3.5 w-3.5" /> Agency Pro $49/mo
              </a>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                <Crown className="h-3.5 w-3.5" /> Agency Pro
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Project Selector */}
        {projects.length > 0 && mode !== "analytics" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {projects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                    p.id === activeProject?.id
                      ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                      : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-emerald-300">
                    {p.clientCode}
                  </span>
                  <span>{p.title}</span>
                </button>
              ))}
            </div>
            {isAdmin && mode === "portal" && (
              <button
                onClick={() => setMode("studio")}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                Manage milestones in Studio →
              </button>
            )}
          </div>
        )}

        {/* CLIENT PORTAL VIEW */}
        {mode === "portal" && activeProject && (
          <div className="space-y-6">
            {/* Project Hero & Progress */}
            <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/90 to-slate-900/40 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-mono font-medium text-emerald-300">
                      {activeProject.clientCode}
                    </span>
                    <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                      {activeProject.retainerTier}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3 text-cyan-400" /> {activeProject.slaHours}h review SLA
                    </span>
                  </div>
                  <h1 className="mt-2.5 text-xl font-bold text-white sm:text-2xl">
                    {activeProject.title}
                  </h1>
                  <p className="mt-1 text-sm text-slate-400">
                    {activeProject.summary}
                  </p>
                </div>

                <div className="min-w-[170px] rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-right">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Client Sign-Offs
                  </div>
                  <div className="mt-1 text-2xl font-bold text-white">
                    {portalProgress.pct}%
                  </div>
                  <div className="mt-0.5 text-xs text-emerald-400">
                    {portalProgress.approved}/{portalProgress.total} milestones approved
                  </div>
                </div>
              </div>

              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${portalProgress.pct}%` }}
                />
              </div>

              {portalProgress.inReview > 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    <strong>{portalProgress.inReview}</strong> deliverable
                    {portalProgress.inReview > 1 ? "s are" : " is"} waiting for
                    your review below. Approve or request revisions in 1 click.
                  </span>
                </div>
              )}
            </section>

            {/* Milestones List */}
            <section className="space-y-3">
              {activeProject.milestones.map((ms, idx) => {
                const meta = STATUS_META[ms.status];
                const capReached =
                  activeProject.revisionCapEnabled &&
                  ms.revisionCount >= ms.maxRevisions;

                return (
                  <div
                    key={ms.id}
                    className={`rounded-2xl border bg-slate-900/60 p-5 transition ${meta.borderClass}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-500">
                            #{String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="text-xs font-medium text-cyan-400">
                            {ms.phase}
                          </span>
                          <span className="text-xs text-slate-600">•</span>
                          <span className="text-xs text-slate-400">
                            Target: {ms.dueLabel}
                          </span>
                        </div>
                        <h2 className="text-base font-semibold text-white">
                          {ms.title}
                        </h2>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {ms.description}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {activeProject.revisionCapEnabled && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <GitPullRequest className="h-3 w-3 text-slate-500" />
                            Revisions: {ms.revisionCount}/{ms.maxRevisions}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Deliverable Links */}
                    {ms.deliverables.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {ms.deliverables.map((d, dIdx) => (
                          <a
                            key={`${ms.id}-del-${dIdx}`}
                            href={safeHref(d.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
                          >
                            <DeliverableIcon kind={d.kind} />
                            <span>{d.label}</span>
                            <ExternalLink className="h-3 w-3 text-slate-500" />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Latest Note / Approval Timestamp */}
                    {(ms.latestNote || ms.approvedAt) && (
                      <div className="mt-3 rounded-xl border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs text-slate-300">
                        {ms.latestNote && (
                          <div>
                            <span className="font-medium text-slate-400">
                              Note:{" "}
                            </span>
                            {ms.latestNote}
                          </div>
                        )}
                        {ms.status === "approved" && ms.approvedAt && (
                          <div className="mt-0.5 text-[11px] text-emerald-400">
                            Signed off by{" "}
                            <span className="font-mono">{ms.approvedBy}</span>{" "}
                            on {formatShortTime(ms.approvedAt)}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {ms.status !== "approved" && (
                          <button
                            disabled={saving}
                            onClick={() =>
                              applyDecision(
                                ms.id,
                                "approved",
                                "Client approved deliverable."
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve Deliverable
                          </button>
                        )}

                        {ms.status !== "approved" && (
                          <button
                            disabled={saving || capReached}
                            onClick={() => {
                              setRevisionTargetId(
                                revisionTargetId === ms.id ? null : ms.id
                              );
                              setRevisionNote("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-rose-500/50 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {capReached ? (
                              <>
                                <Lock className="h-3.5 w-3.5 text-amber-400" /> Revision Cap Reached
                              </>
                            ) : (
                              <>
                                <MessageSquareWarning className="h-3.5 w-3.5 text-rose-400" /> Request Revision
                              </>
                            )}
                          </button>
                        )}

                        {isAdmin && ms.status !== "in_review" && ms.status !== "approved" && (
                          <button
                            disabled={saving}
                            onClick={() =>
                              applyDecision(
                                ms.id,
                                "in_review",
                                "Ready for client inspection."
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
                          >
                            <Send className="h-3.5 w-3.5" /> Mark Ready for Review
                          </button>
                        )}
                      </div>

                      {isAdmin && ms.status === "approved" && (
                        <button
                          disabled={saving}
                          onClick={() =>
                            applyDecision(
                              ms.id,
                              "in_review",
                              "Re-opened by agency studio."
                            )
                          }
                          className="text-[11px] text-slate-400 hover:text-slate-200"
                        >
                          Re-open for review
                        </button>
                      )}
                    </div>

                    {/* Inline Revision Box */}
                    {revisionTargetId === ms.id && (
                      <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
                        <label className="block text-[11px] font-medium text-rose-200">
                          Describe requested deliverable changes (do not enter personal/PII data):
                        </label>
                        <textarea
                          rows={2}
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="e.g. Swap hero CTA button contrast and update pricing table copy."
                          className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                        />
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <button
                            onClick={() => setRevisionTargetId(null)}
                            className="rounded-lg px-3 py-1 text-xs text-slate-400 hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            disabled={saving || !revisionNote.trim()}
                            onClick={() =>
                              applyDecision(
                                ms.id,
                                "changes_requested",
                                revisionNote.trim()
                              )
                            }
                            className="rounded-lg bg-rose-500 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                          >
                            Submit Revision Request
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>

            {/* Sign-Off Audit Trail */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">
                    Zero-PII Approval &amp; Revision Audit Log
                  </h3>
                </div>
                <span className="text-[11px] text-slate-500">
                  Immutable timestamp trail per anonymous userId
                </span>
              </div>

              {projectEvents.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No sign-off events recorded yet for this portal.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {projectEvents.slice(0, 8).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-cyan-300">
                          {ev.actorId}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200">
                          {ev.action.replace(/_/g, " ")}
                        </span>
                        <span className="font-medium text-white">
                          {ev.milestoneTitle}
                        </span>
                        {ev.note && (
                          <span className="text-slate-400">— {ev.note}</span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatShortTime(ev.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* AGENCY STUDIO VIEW */}
        {mode === "studio" && isAdmin && activeProject && (
          <div className="space-y-6">
            {/* Template Launcher & Import/Export */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Agency Retainer Kits &amp; JSON Portability
                  </h2>
                  <p className="text-xs text-slate-400">
                    Free tier: {projects.length}/{FREE_MAX_PROJECTS} client
                    portal · {FREE_MAX_MILESTONES} milestones max.{" "}
                    {!isPro && (
                      <a
                        href={initialData.proCheckoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-300 underline"
                      >
                        Upgrade to Agency Pro ($49/mo)
                      </a>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600"
                  >
                    <Upload className="h-3.5 w-3.5" /> Import JSON
                  </button>
                  <button
                    onClick={handleExportProjectJson}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600"
                  >
                    <Download className="h-3.5 w-3.5" /> Export JSON
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {BUILTIN_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.slug}
                    disabled={saving}
                    onClick={() => handleCreateFromTemplate(tpl)}
                    className="flex flex-col items-start rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-left transition hover:border-emerald-500/50"
                  >
                    <span className="text-[10px] font-mono text-emerald-400">
                      {tpl.retainerTier}
                    </span>
                    <span className="mt-1 text-xs font-semibold text-white">
                      {tpl.title}
                    </span>
                    <span className="mt-1 text-[11px] text-slate-500">
                      {tpl.milestones.length} milestones · {tpl.slaHours}h SLA
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Active Project Editor */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <h2 className="text-base font-semibold text-white">
                  Editing Portal: {activeProject.title}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    disabled={saving}
                    onClick={() => handleDeleteProject(activeProject.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => persistProject(activeProject)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] text-slate-400">
                    Portal Title
                  </label>
                  <input
                    value={activeProject.title}
                    onChange={(e) =>
                      updateActiveLocal((p) => ({ ...p, title: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400">
                      Zero-PII Client Code
                    </label>
                    <input
                      value={activeProject.clientCode}
                      onChange={(e) =>
                        updateActiveLocal((p) => ({
                          ...p,
                          clientCode: e.target.value.toUpperCase(),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400">
                      Review SLA (hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={activeProject.slaHours}
                      onChange={(e) =>
                        updateActiveLocal((p) => ({
                          ...p,
                          slaHours: Number(e.target.value || 24),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-400">
                    Portal Summary
                  </label>
                  <input
                    value={activeProject.summary}
                    onChange={(e) =>
                      updateActiveLocal((p) => ({
                        ...p,
                        summary: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Milestones Editor */}
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Milestones ({activeProject.milestones.length})
                  </h3>
                  <button
                    onClick={handleAddMilestone}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Milestone
                  </button>
                </div>

                {activeProject.milestones.map((ms, mIdx) => (
                  <div
                    key={ms.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input
                        value={ms.phase}
                        onChange={(e) =>
                          updateActiveLocal((p) => ({
                            ...p,
                            milestones: p.milestones.map((x, i) =>
                              i === mIdx ? { ...x, phase: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Phase"
                        className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-cyan-300"
                      />
                      <input
                        value={ms.title}
                        onChange={(e) =>
                          updateActiveLocal((p) => ({
                            ...p,
                            milestones: p.milestones.map((x, i) =>
                              i === mIdx ? { ...x, title: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Milestone title"
                        className="sm:col-span-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                      <select
                        value={ms.status}
                        onChange={(e) =>
                          updateActiveLocal((p) => ({
                            ...p,
                            milestones: p.milestones.map((x, i) =>
                              i === mIdx
                                ? {
                                    ...x,
                                    status: e.target.value as MilestoneStatus,
                                  }
                                : x
                            ),
                          }))
                        }
                        className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="in_review">Ready for Review</option>
                        <option value="changes_requested">Changes Requested</option>
                        <option value="approved">Approved</option>
                      </select>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        value={ms.description}
                        onChange={(e) =>
                          updateActiveLocal((p) => ({
                            ...p,
                            milestones: p.milestones.map((x, i) =>
                              i === mIdx
                                ? { ...x, description: e.target.value }
                                : x
                            ),
                          }))
                        }
                        placeholder="Deliverable description"
                        className="sm:col-span-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          value={ms.dueLabel}
                          onChange={(e) =>
                            updateActiveLocal((p) => ({
                              ...p,
                              milestones: p.milestones.map((x, i) =>
                                i === mIdx
                                  ? { ...x, dueLabel: e.target.value }
                                  : x
                              ),
                            }))
                          }
                          placeholder="Due (e.g. Day 5)"
                          className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300"
                        />
                        <button
                          onClick={() =>
                            updateActiveLocal((p) => ({
                              ...p,
                              milestones: p.milestones.filter(
                                (_, i) => i !== mIdx
                              ),
                            }))
                          }
                          className="rounded-lg border border-slate-800 p-1.5 text-slate-500 hover:border-rose-500/40 hover:text-rose-400"
                          title="Remove milestone"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Deliverable Link Editor */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {ms.deliverables.map((del, dIdx) => (
                        <div
                          key={`${ms.id}-edit-del-${dIdx}`}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px]"
                        >
                          <input
                            value={del.label}
                            onChange={(e) =>
                              updateActiveLocal((p) => ({
                                ...p,
                                milestones: p.milestones.map((x, i) =>
                                  i === mIdx
                                    ? {
                                        ...x,
                                        deliverables: x.deliverables.map(
                                          (d, di) =>
                                            di === dIdx
                                              ? { ...d, label: e.target.value }
                                              : d
                                        ),
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="w-28 bg-transparent text-slate-200 focus:outline-none"
                            placeholder="Label"
                          />
                          <input
                            value={del.url}
                            onChange={(e) =>
                              updateActiveLocal((p) => ({
                                ...p,
                                milestones: p.milestones.map((x, i) =>
                                  i === mIdx
                                    ? {
                                        ...x,
                                        deliverables: x.deliverables.map(
                                          (d, di) =>
                                            di === dIdx
                                              ? { ...d, url: e.target.value }
                                              : d
                                        ),
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="w-40 bg-transparent font-mono text-cyan-300 focus:outline-none"
                            placeholder="https://..."
                          />
                          <button
                            onClick={() =>
                              updateActiveLocal((p) => ({
                                ...p,
                                milestones: p.milestones.map((x, i) =>
                                  i === mIdx
                                    ? {
                                        ...x,
                                        deliverables: x.deliverables.filter(
                                          (_, di) => di !== dIdx
                                        ),
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="text-slate-500 hover:text-rose-400"
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      <button
                        onClick={() =>
                          updateActiveLocal((p) => ({
                            ...p,
                            milestones: p.milestones.map((x, i) =>
                              i === mIdx
                                ? {
                                    ...x,
                                    deliverables: [
                                      ...x.deliverables,
                                      {
                                        label: "Deliverable Link",
                                        url: "https://example.com/deliverable",
                                        kind: "staging",
                                      },
                                    ],
                                  }
                                : x
                            ),
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-700 px-2.5 py-1 text-[11px] text-slate-400 hover:border-cyan-500/50 hover:text-cyan-300"
                      >
                        <Plus className="h-3 w-3" /> Add Deliverable Link
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* DELIVERY METRICS VIEW */}
        {mode === "analytics" && isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Delivery Velocity &amp; Approval Metrics (Zero-PII)
                </h2>
                <p className="text-xs text-slate-400">
                  Track sign-off progress, pending client approvals, and revision
                  pressure across all active portals.
                </p>
              </div>
              <button
                onClick={handleExportAuditJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                <Download className="h-3.5 w-3.5" /> Export Sign-Off Audit JSON
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="text-xs text-slate-400">Approval Rate</div>
                <div className="mt-1 text-2xl font-bold text-emerald-400">
                  {analytics.approvalRate}%
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {analytics.approvedCount} of {analytics.totalMilestones} approved
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="text-xs text-slate-400">Awaiting Client</div>
                <div className="mt-1 text-2xl font-bold text-amber-400">
                  {analytics.inReviewCount}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Ready for sign-off
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="text-xs text-slate-400">Active Revisions</div>
                <div className="mt-1 text-2xl font-bold text-rose-400">
                  {analytics.changesRequestedCount}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  In revision queue
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="text-xs text-slate-400">Avg Revisions / Item</div>
                <div className="mt-1 text-2xl font-bold text-cyan-400">
                  {analytics.avgRevisionsPerDeliverable}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {analytics.totalRevisions} total revisions logged
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                Portal Breakdown
              </h3>
              {analytics.projects.map((pm) => (
                <div
                  key={pm.projectId}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                        {pm.clientCode}
                      </span>
                      <span className="font-semibold text-white">
                        {pm.title}
                      </span>
                    </div>
                    <span className="text-slate-400">
                      {pm.approvedCount}/{pm.totalCount} approved ·{" "}
                      {pm.inReviewCount} awaiting review
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                      style={{ width: `${pm.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* JSON Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-white">
              Import .milestonehub.json Template
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Paste any JSON template from the open-source Agency Retainer
              Milestone Kit.
            </p>
            <textarea
              rows={8}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder='{"title": "Monthly Retainer", "clientCode": "CLIENT-01", "milestones": [...]}'
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="rounded-xl px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleImportJson}
                className="rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Import Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-emerald-500/40 bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-emerald-300 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

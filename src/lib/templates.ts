import type { Milestone } from "./types";

export interface ProjectTemplate {
  slug: string;
  title: string;
  clientCode: string;
  retainerTier: string;
  summary: string;
  slaHours: number;
  revisionCapEnabled: boolean;
  milestones: Array<Omit<Milestone, "id" | "orderIndex">>;
}

export const BUILTIN_TEMPLATES: ProjectTemplate[] = [
  {
    slug: "agency-retainer-monthly",
    title: "Monthly Growth Retainer — Sprint Cycle",
    clientCode: "CLIENT-ALPHA",
    retainerTier: "Growth Retainer",
    summary:
      "Structured 4-milestone monthly delivery cycle with transparent sign-offs, asset links, and revision tracking.",
    slaHours: 48,
    revisionCapEnabled: true,
    milestones: [
      {
        phase: "Week 1: Alignment",
        title: "Campaign Angle Brief & KPI Targets",
        description:
          "Review approved offer positioning, funnel targets, and creative angles before production begins.",
        status: "approved",
        dueLabel: "Day 3",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Strategy Brief (Read-Only)",
            url: "https://example.com/strategy-brief",
            kind: "doc",
          },
          {
            label: "Kickoff Walkthrough (4m)",
            url: "https://example.com/kickoff-loom",
            kind: "loom",
          },
        ],
        latestNote: "Signed off on Q1 conversion angle.",
        approvedBy: "demo_client_01",
        approvedAt: "2026-12-20T14:30:00.000Z",
      },
      {
        phase: "Week 2: Production",
        title: "Landing Page Wireframe & Copy Deck",
        description:
          "Inspect hero hierarchy, social proof placement, and mobile above-the-fold layout in Figma.",
        status: "in_review",
        dueLabel: "Day 10",
        revisionCount: 1,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Figma Prototype v2",
            url: "https://example.com/figma-v2",
            kind: "figma",
          },
          {
            label: "Design Walkthrough",
            url: "https://example.com/design-loom",
            kind: "loom",
          },
        ],
        latestNote: "Updated hero pricing callout per sprint review.",
      },
      {
        phase: "Week 3: Build & QA",
        title: "Staging Funnel & Tracking Verification",
        description:
          "Test checkout redirect, pixel events, and mobile speed on the live staging environment.",
        status: "in_progress",
        dueLabel: "Day 18",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Staging Preview URL",
            url: "https://example.com/staging",
            kind: "staging",
          },
        ],
      },
      {
        phase: "Week 4: Launch Handoff",
        title: "Production Release & Monthly Performance Deck",
        description:
          "Final client sign-off for production deployment and archived sprint deliverables.",
        status: "pending",
        dueLabel: "Day 26",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [],
      },
    ],
  },
  {
    slug: "web-design-launch-portal",
    title: "Web Design & Conversion Launch Portal",
    clientCode: "DESIGN-02",
    retainerTier: "Fixed-Scope Sprint",
    summary:
      "End-to-end client sign-off portal for high-converting websites and product landing pages.",
    slaHours: 24,
    revisionCapEnabled: true,
    milestones: [
      {
        phase: "Phase 1: Architecture",
        title: "Sitemap & Wireframe Sign-Off",
        description:
          "Approve section flow, conversion CTAs, and responsive grid structure.",
        status: "approved",
        dueLabel: "Day 4",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Wireframe Board",
            url: "https://example.com/wireframes",
            kind: "figma",
          },
        ],
        approvedBy: "demo_client_01",
        approvedAt: "2026-12-19T10:15:00.000Z",
      },
      {
        phase: "Phase 2: Visual Design",
        title: "High-Fidelity Desktop & Mobile UI",
        description:
          "Review final typography, color contrast, interactive states, and asset polish.",
        status: "in_review",
        dueLabel: "Day 9",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Figma UI System",
            url: "https://example.com/ui-system",
            kind: "figma",
          },
        ],
      },
      {
        phase: "Phase 3: Development",
        title: "Staging Build & Core Web Vitals QA",
        description:
          "Verify responsive breakpoints, form/checkout flows, and Lighthouse scores.",
        status: "pending",
        dueLabel: "Day 14",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [],
      },
    ],
  },
  {
    slug: "video-editing-content-pod",
    title: "Short-Form Content Pod — Batch #04",
    clientCode: "POD-04",
    retainerTier: "Content Retainer",
    summary:
      "Approve hooks, rough cuts, and final captioned reels without digging through Slack or email threads.",
    slaHours: 24,
    revisionCapEnabled: true,
    milestones: [
      {
        phase: "Batch Prep",
        title: "12 Hook Scripts & Angle Matrix",
        description:
          "Confirm talking points and CTA scripts prior to studio recording.",
        status: "approved",
        dueLabel: "Monday",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Script Matrix",
            url: "https://example.com/scripts",
            kind: "doc",
          },
        ],
        approvedBy: "demo_client_01",
        approvedAt: "2026-12-18T16:00:00.000Z",
      },
      {
        phase: "Editing Pass",
        title: "Rough Cuts (Clips 01–06)",
        description:
          "Review pacing, b-roll selects, and sound design before final captions.",
        status: "in_review",
        dueLabel: "Wednesday",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Review Folder",
            url: "https://example.com/rough-cuts",
            kind: "loom",
          },
        ],
      },
      {
        phase: "Final Delivery",
        title: "Captioned 4K Exports & Thumbnails",
        description:
          "Final sign-off on ready-to-publish vertical video exports.",
        status: "pending",
        dueLabel: "Friday",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [],
      },
    ],
  },
  {
    slug: "saas-mvp-build-sprint",
    title: "Productized SaaS & Automation Build Sprint",
    clientCode: "BUILD-07",
    retainerTier: "Technical Retainer",
    summary:
      "Milestone sign-off hub for technical agencies shipping automations, dashboards, and MVP builds.",
    slaHours: 48,
    revisionCapEnabled: true,
    milestones: [
      {
        phase: "Milestone 1",
        title: "Data Schema & Integration Spec",
        description:
          "Approve API boundaries, webhook triggers, and privacy-first data retention rules.",
        status: "approved",
        dueLabel: "Day 3",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "Architecture Spec",
            url: "https://example.com/arch-spec",
            kind: "doc",
          },
        ],
        approvedBy: "demo_client_01",
        approvedAt: "2026-12-17T11:20:00.000Z",
      },
      {
        phase: "Milestone 2",
        title: "Core Backend & Admin Dashboard PR",
        description:
          "Inspect live staging dashboard and verify core automated workflows.",
        status: "in_review",
        dueLabel: "Day 10",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [
          {
            label: "GitHub PR #42",
            url: "https://example.com/pr-42",
            kind: "repo",
          },
          {
            label: "Staging Environment",
            url: "https://example.com/staging-app",
            kind: "staging",
          },
        ],
      },
      {
        phase: "Milestone 3",
        title: "Production Deployment & Runbook Handoff",
        description:
          "Confirm UAT checklist passes and approve production release.",
        status: "pending",
        dueLabel: "Day 15",
        revisionCount: 0,
        maxRevisions: 2,
        deliverables: [],
      },
    ],
  },
];

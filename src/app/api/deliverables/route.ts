import { NextRequest, NextResponse } from "next/server";
import {
  computePortalAnalytics,
  updateMilestoneDecision,
} from "@/lib/db";
import type { MilestoneStatus } from "@/lib/types";

const ALLOWED_STATUSES: MilestoneStatus[] = [
  "pending",
  "in_progress",
  "in_review",
  "changes_requested",
  "approved",
];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      experienceId?: string;
      projectId?: string;
      milestoneId?: string;
      actorId?: string;
      nextStatus?: MilestoneStatus;
      note?: string;
    };

    if (
      !body.experienceId ||
      !body.projectId ||
      !body.milestoneId ||
      !body.actorId ||
      !body.nextStatus ||
      !ALLOWED_STATUSES.includes(body.nextStatus)
    ) {
      return NextResponse.json(
        { error: "Invalid deliverable decision payload" },
        { status: 400 }
      );
    }

    const { projects, events } = await updateMilestoneDecision({
      experienceId: body.experienceId,
      projectId: body.projectId,
      milestoneId: body.milestoneId,
      actorId: body.actorId,
      nextStatus: body.nextStatus,
      note: body.note,
    });

    const analytics = computePortalAnalytics(projects);
    return NextResponse.json({ projects, events, analytics });
  } catch (err) {
    console.error("POST /api/deliverables error:", err);
    return NextResponse.json(
      { error: "Failed to update deliverable decision" },
      { status: 500 }
    );
  }
}

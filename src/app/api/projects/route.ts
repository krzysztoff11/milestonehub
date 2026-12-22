import { NextRequest, NextResponse } from "next/server";
import {
  computePortalAnalytics,
  deleteProject,
  listApprovalEvents,
  listProjects,
  saveProject,
} from "@/lib/db";
import type { ClientProject } from "@/lib/types";

export async function GET(req: NextRequest) {
  const experienceId = req.nextUrl.searchParams.get("experienceId");
  if (!experienceId) {
    return NextResponse.json(
      { error: "experienceId is required" },
      { status: 400 }
    );
  }
  const [projects, events] = await Promise.all([
    listProjects(experienceId),
    listApprovalEvents(experienceId),
  ]);
  const analytics = computePortalAnalytics(projects);
  return NextResponse.json({ projects, events, analytics });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      experienceId?: string;
      project?: ClientProject;
    };
    if (!body.experienceId || !body.project?.id || !body.project?.title) {
      return NextResponse.json(
        { error: "experienceId and project with id & title are required" },
        { status: 400 }
      );
    }

    await saveProject({
      ...body.project,
      experienceId: body.experienceId,
    });

    const [projects, events] = await Promise.all([
      listProjects(body.experienceId),
      listApprovalEvents(body.experienceId),
    ]);
    const analytics = computePortalAnalytics(projects);
    return NextResponse.json({ projects, events, analytics });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json(
      { error: "Failed to save project" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const experienceId = req.nextUrl.searchParams.get("experienceId");
  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!experienceId || !projectId) {
    return NextResponse.json(
      { error: "experienceId and projectId are required" },
      { status: 400 }
    );
  }

  await deleteProject(experienceId, projectId);
  const [projects, events] = await Promise.all([
    listProjects(experienceId),
    listApprovalEvents(experienceId),
  ]);
  const analytics = computePortalAnalytics(projects);
  return NextResponse.json({ projects, events, analytics });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEventBreakdown } from "@/lib/eventData";
import { parseTeamScoreSettings } from "@/lib/scoring";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = await getEventBreakdown(id);
  if (!data) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  return NextResponse.json(data);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => null);

  const event = await prisma.event.findUnique({
    where: { id },
    include: { _count: { select: { teams: true } } },
  });
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (event.status === "closed") {
    return NextResponse.json(
      { error: "Team scoring settings can no longer be changed after voting has closed." },
      { status: 409 }
    );
  }

  const settings = parseTeamScoreSettings(
    {
      teamScoreBudget: body?.teamScoreBudget,
      teamScoreMaxPerTeam: body?.teamScoreMaxPerTeam,
      juryWeight: body?.juryWeight,
    },
    {
      teamScoreBudget: event.teamScoreBudget,
      teamScoreMaxPerTeam: event.teamScoreMaxPerTeam,
      juryWeight: event.juryWeight,
    }
  );
  if (!settings.ok) {
    return NextResponse.json({ error: settings.error }, { status: 400 });
  }

  // Once voting is underway the team roster is fixed, so reject settings the
  // full-budget rule makes impossible to satisfy (draft events get the same
  // check at start time, when the roster is final).
  if (event.status === "active") {
    const { teamScoreBudget, teamScoreMaxPerTeam } = settings.settings;
    const maxSpendable = teamScoreMaxPerTeam * (event._count.teams - 1);
    if (teamScoreBudget > maxSpendable) {
      return NextResponse.json(
        {
          error: `Teams must spend their full ${teamScoreBudget}-point budget, but with ${
            event._count.teams - 1
          } other team(s) at max ${teamScoreMaxPerTeam} points each they can only spend ${maxSpendable}.`,
        },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.event.update({
    where: { id },
    data: settings.settings,
  });
  return NextResponse.json({ event: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await prisma.event.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

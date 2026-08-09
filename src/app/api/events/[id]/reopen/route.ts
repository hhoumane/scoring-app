import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (event.status !== "closed") {
    return NextResponse.json(
      { error: "Only a closed event can be reopened." },
      { status: 409 }
    );
  }

  // Tie-break ranks were decisions about the final standing at close time;
  // once voting reopens the scores can change, so they must not carry over.
  const [updated] = await prisma.$transaction([
    prisma.event.update({
      where: { id: eventId },
      data: { status: "active", closedAt: null },
    }),
    prisma.team.updateMany({
      where: { eventId },
      data: { manualRank: null },
    }),
  ]);

  return NextResponse.json({ event: updated });
}

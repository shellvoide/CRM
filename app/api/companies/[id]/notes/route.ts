import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NoteSchema = z.object({
  body: z.string().min(1).max(4000),
  author: z.string().max(60).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = NoteSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Note body required" }, { status: 400 });
  }
  try {
    const note = await prisma.note.create({
      data: {
        companyId: id,
        body: parsed.data.body,
        author: parsed.data.author || "you",
      },
    });
    return NextResponse.json({ note });
  } catch {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const matieres = await prisma.matiere.findMany({
    include: {
      notes: { include: { etudiant: true } },
    },
    orderBy: { id: "asc" },
  });
  return NextResponse.json(matieres);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const design = (body.design || "").toString().trim();
  const coef = Number(body.coef);
  if (!design) {
    return NextResponse.json({ error: "Design requis." }, { status: 400 });
  }
  if (isNaN(coef) || coef <= 0) {
    return NextResponse.json({ error: "Coef doit être > 0." }, { status: 400 });
  }

  const matiere = await prisma.matiere.create({ data: { design, coef } });
  return NextResponse.json(matiere);
}

export async function PUT(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Id requis" }, { status: 400 });

  const body = await req.json();
  const design = (body.design || "").toString().trim();
  const coef = Number(body.coef);
  if (!design) {
    return NextResponse.json({ error: "Design requis." }, { status: 400 });
  }
  if (isNaN(coef) || coef <= 0) {
    return NextResponse.json({ error: "Coef doit être > 0." }, { status: 400 });
  }

  const matiere = await prisma.matiere.update({ where: { id }, data: { design, coef } });
  return NextResponse.json(matiere);
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Id requis" }, { status: 400 });

  await prisma.note.deleteMany({ where: { matiereId: id } });
  await prisma.matiere.delete({ where: { id } });

  return NextResponse.json({ success: true });
}

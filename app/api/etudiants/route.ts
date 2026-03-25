import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const etudiants = await prisma.etudiant.findMany({
    include: {
      notes: { include: { matiere: true } },
    },
    orderBy: { id: "asc" },
  });
  return NextResponse.json(etudiants);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const nom = (body.nom || "").toString().trim();
  if (!nom) {
    return NextResponse.json({ error: "Nom requis." }, { status: 400 });
  }

  const etudiant = await prisma.etudiant.create({
    data: { nom, moyenne: 0 },
  });

  return NextResponse.json(etudiant);
}

export async function PUT(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Id requis" }, { status: 400 });

  const body = await req.json();
  const nom = (body.nom || "").toString().trim();
  if (!nom) {
    return NextResponse.json({ error: "Nom requis." }, { status: 400 });
  }

  const etudiant = await prisma.etudiant.update({ where: { id }, data: { nom } });
  return NextResponse.json(etudiant);
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Id requis" }, { status: 400 });

  await prisma.note.deleteMany({ where: { etudiantId: id } });
  await prisma.etudiant.delete({ where: { id } });

  return NextResponse.json({ success: true });
}

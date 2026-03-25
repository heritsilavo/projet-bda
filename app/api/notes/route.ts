import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type NoteCreateBody = {
  etudiantId: number;
  matiereId: number;
  note: number;
  utilisateur?: string;
};

async function recalcMoyenne(etudiantId: number) {
  const notes = await prisma.note.findMany({
    where: { etudiantId },
    include: { matiere: true },
  });

  const totalCoef = notes.reduce((acc: number, item) => acc + item.matiere.coef, 0);
  const totalPoints = notes.reduce((acc: number, item) => acc + item.note * item.matiere.coef, 0);

  const moyenne = totalCoef > 0 ? totalPoints / totalCoef : 0;
  await prisma.etudiant.update({ where: { id: etudiantId }, data: { moyenne } });
  return moyenne;
}

export async function GET(req: NextRequest) {
  const etudiantId = Number(req.nextUrl.searchParams.get("etudiantId"));
  const matiereId = Number(req.nextUrl.searchParams.get("matiereId"));

  const where: any = {};
  if (!Number.isNaN(etudiantId) && etudiantId > 0) where.etudiantId = etudiantId;
  if (!Number.isNaN(matiereId) && matiereId > 0) where.matiereId = matiereId;

  const notes = await prisma.note.findMany({
    where,
    include: { etudiant: true, matiere: true },
    orderBy: { id: "asc" },
  });

  return NextResponse.json(notes);
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as NoteCreateBody;
  const etudiantId = Number(body.etudiantId);
  const matiereId = Number(body.matiereId);
  const noteValue = Number(body.note);
  const utilisateur = (body.utilisateur || "simple user").toString();

  if (isNaN(etudiantId) || etudiantId <= 0) return NextResponse.json({ error: "Etudiant invalide" }, { status: 400 });
  if (isNaN(matiereId) || matiereId <= 0) return NextResponse.json({ error: "Matiere invalide" }, { status: 400 });
  if (isNaN(noteValue) || noteValue < 0 || noteValue > 20) return NextResponse.json({ error: "Note doit être entre 0 et 20" }, { status: 400 });

  const existing = await prisma.note.findUnique({ where: { etudiantId_matiereId: { etudiantId, matiereId } } });
  if (existing) {
    return NextResponse.json({ error: "La note existe déjà. Utilisez PUT pour modifier." }, { status: 409 });
  }

  const etudiant = await prisma.etudiant.findUnique({ where: { id: etudiantId } });
  const matiere = await prisma.matiere.findUnique({ where: { id: matiereId } });
  if (!etudiant || !matiere) return NextResponse.json({ error: "Étudiant ou matière introuvable." }, { status: 404 });

  const note = await prisma.note.create({ data: { etudiantId, matiereId, note: noteValue } });

  await prisma.auditNote.create({
    data: {
      operation: "ajout",
      etudiantId,
      nom: etudiant.nom,
      matiere: matiere.design,
      noteAncien: null,
      noteNouveau: noteValue,
      utilisateur,
    },
  });

  await recalcMoyenne(etudiantId);

  return NextResponse.json(note);
}

export async function PUT(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (isNaN(id) || id <= 0) return NextResponse.json({ error: "ID de note invalide" }, { status: 400 });

  const body = (await req.json()) as { note: number; utilisateur?: string };
  const noteValue = Number(body.note);
  const utilisateur = (body.utilisateur || "simple user").toString();

  if (isNaN(noteValue) || noteValue < 0 || noteValue > 20) return NextResponse.json({ error: "Note doit être entre 0 et 20" }, { status: 400 });

  const existing = await prisma.note.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Note introuvable" }, { status: 404 });

  const etudiant = await prisma.etudiant.findUnique({ where: { id: existing.etudiantId } });
  const matiere = await prisma.matiere.findUnique({ where: { id: existing.matiereId } });

  const updated = await prisma.note.update({ where: { id }, data: { note: noteValue } });

  await prisma.auditNote.create({
    data: {
      operation: "modification",
      etudiantId: existing.etudiantId,
      nom: etudiant?.nom ?? "?",
      matiere: matiere?.design ?? "?",
      noteAncien: existing.note,
      noteNouveau: noteValue,
      utilisateur,
    },
  });

  await recalcMoyenne(existing.etudiantId);

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (isNaN(id) || id <= 0) return NextResponse.json({ error: "ID de note invalide" }, { status: 400 });

  const existing = await prisma.note.findUnique({ where: { id }, include: { etudiant: true, matiere: true } });
  if (!existing) return NextResponse.json({ error: "Note introuvable" }, { status: 404 });

  await prisma.note.delete({ where: { id } });

  await prisma.auditNote.create({
    data: {
      operation: "suppression",
      etudiantId: existing.etudiantId,
      nom: existing.etudiant?.nom ?? "?",
      matiere: existing.matiere?.design ?? "?",
      noteAncien: existing.note,
      noteNouveau: null,
      utilisateur: "simple user",
    },
  });

  await recalcMoyenne(existing.etudiantId);

  return NextResponse.json({ success: true });
}

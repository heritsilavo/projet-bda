import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const audit = await prisma.auditNote.findMany({ orderBy: { date: "desc" } });
  return NextResponse.json(audit);
}

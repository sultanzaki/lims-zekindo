import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { pdfUrl, r2Configured } from "@/lib/r2";
import { canManageSds } from "@/lib/roles";
import { revealsComposition } from "@/lib/sds";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !user.active) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const document = await prisma.sdsDocument.findUnique({ where: { id }, select: { kind: true, storageKey: true } });
  if (!document?.storageKey || !r2Configured()) return new NextResponse("Not found", { status: 404 });
  if (revealsComposition(document.kind) && !canManageSds(user.accessRole)) return new NextResponse("Forbidden", { status: 403 });
  return NextResponse.redirect(await pdfUrl(document.storageKey));
}

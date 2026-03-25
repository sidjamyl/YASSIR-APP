import { NextRequest, NextResponse } from "next/server";
import validator from "validator";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import {
  canPreviewTrainingDocument,
  sanitizeDocumentFileName,
} from "@/lib/training-documents";
import { canViewSessionSupportDocument, getCurrentDocumentUser } from "@/lib/training-document-access";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; supportId: string }> }
) {
  const { id, supportId } = await params;

  if (!validator.isInt(id, { min: 1 }) || !validator.isInt(supportId, { min: 1 })) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const sessionId = parseInt(id, 10);
  const parsedSupportId = parseInt(supportId, 10);
  const currentUser = await getCurrentDocumentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }

  const allowed = await canViewSessionSupportDocument(sessionId, currentUser.userId, currentUser.roleId);

  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé à ce support" }, { status: 403 });
  }

  const document = await prisma.sessionSupportDocument.findFirst({
    where: {
      id: parsedSupportId,
      session_id: sessionId,
    },
  });

  if (!document) {
    return NextResponse.json({ error: "Support introuvable" }, { status: 404 });
  }

  const wantsInline = request.nextUrl.searchParams.get("disposition") === "inline";
  const disposition = wantsInline && canPreviewTrainingDocument(document.mime_type) ? "inline" : "attachment";

  return new NextResponse(document.content, {
    headers: {
      "Content-Type": document.mime_type || "application/octet-stream",
      "Content-Length": String(document.file_size),
      "Content-Disposition": `${disposition}; filename="${sanitizeDocumentFileName(document.file_name)}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; supportId: string }> }
) {
  const authError = await requireAdmin(request);
  if (authError) {
    return authError;
  }

  const { id, supportId } = await params;

  if (!validator.isInt(id, { min: 1 }) || !validator.isInt(supportId, { min: 1 })) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const sessionId = parseInt(id, 10);
  const parsedSupportId = parseInt(supportId, 10);

  const document = await prisma.sessionSupportDocument.findFirst({
    where: {
      id: parsedSupportId,
      session_id: sessionId,
    },
    select: { id: true },
  });

  if (!document) {
    return NextResponse.json({ error: "Support introuvable" }, { status: 404 });
  }

  await prisma.sessionSupportDocument.delete({
    where: { id: parsedSupportId },
  });

  return new NextResponse(null, { status: 204 });
}

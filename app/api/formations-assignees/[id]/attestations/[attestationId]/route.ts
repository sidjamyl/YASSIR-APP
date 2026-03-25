import { NextRequest, NextResponse } from "next/server";
import validator from "validator";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import {
  canPreviewTrainingDocument,
  sanitizeDocumentFileName,
} from "@/lib/training-documents";
import {
  canViewFormationAttestationDocument,
  getCurrentDocumentUser,
} from "@/lib/training-document-access";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attestationId: string }> }
) {
  const { id, attestationId } = await params;

  if (!validator.isInt(id, { min: 1 }) || !validator.isInt(attestationId, { min: 1 })) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const formationAssigneeId = parseInt(id, 10);
  const parsedAttestationId = parseInt(attestationId, 10);
  const currentUser = await getCurrentDocumentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }

  const allowed = await canViewFormationAttestationDocument(
    formationAssigneeId,
    currentUser.userId,
    currentUser.roleId
  );

  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé à cette attestation" }, { status: 403 });
  }

  const document = await prisma.formationAttestationDocument.findFirst({
    where: {
      id: parsedAttestationId,
      formation_assignee_id: formationAssigneeId,
    },
  });

  if (!document) {
    return NextResponse.json({ error: "Attestation introuvable" }, { status: 404 });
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
  { params }: { params: Promise<{ id: string; attestationId: string }> }
) {
  const authError = await requireAdmin(request);
  if (authError) {
    return authError;
  }

  const { id, attestationId } = await params;

  if (!validator.isInt(id, { min: 1 }) || !validator.isInt(attestationId, { min: 1 })) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const formationAssigneeId = parseInt(id, 10);
  const parsedAttestationId = parseInt(attestationId, 10);

  const document = await prisma.formationAttestationDocument.findFirst({
    where: {
      id: parsedAttestationId,
      formation_assignee_id: formationAssigneeId,
    },
    select: { id: true },
  });

  if (!document) {
    return NextResponse.json({ error: "Attestation introuvable" }, { status: 404 });
  }

  await prisma.formationAttestationDocument.delete({
    where: { id: parsedAttestationId },
  });

  return new NextResponse(null, { status: 204 });
}

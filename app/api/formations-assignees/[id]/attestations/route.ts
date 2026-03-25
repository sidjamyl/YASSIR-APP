import { NextRequest, NextResponse } from "next/server";
import validator from "validator";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import {
  MAX_TRAINING_DOCUMENT_SIZE_BYTES,
  MAX_TRAINING_DOCUMENT_SIZE_LABEL,
  formationAttestationDocumentMetadataSelect,
} from "@/lib/training-documents";
import {
  canViewFormationAttestationDocument,
  getCurrentDocumentUser,
} from "@/lib/training-document-access";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "ID de formation assignée invalide" }, { status: 400 });
  }

  const formationAssigneeId = parseInt(id, 10);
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
    return NextResponse.json({ error: "Accès refusé aux attestations de cette formation" }, { status: 403 });
  }

  const documents = await prisma.formationAttestationDocument.findMany({
    where: { formation_assignee_id: formationAssigneeId },
    select: formationAttestationDocumentMetadataSelect,
    orderBy: { uploaded_at: "desc" },
  });

  return NextResponse.json(documents);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request);
  if (authError) {
    return authError;
  }

  const { id } = await params;

  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "ID de formation assignée invalide" }, { status: 400 });
  }

  const formationAssigneeId = parseInt(id, 10);
  const formationAssignee = await prisma.formationAssignee.findUnique({
    where: { id: formationAssigneeId },
    select: { id: true },
  });

  if (!formationAssignee) {
    return NextResponse.json({ error: "Formation assignée introuvable" }, { status: 404 });
  }

  const formData = await request.formData();
  const files = formData
    .getAll("files")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
  }

  for (const file of files) {
    if (file.size > MAX_TRAINING_DOCUMENT_SIZE_BYTES) {
      return NextResponse.json(
        { error: `Le fichier "${file.name}" dépasse la limite autorisée de ${MAX_TRAINING_DOCUMENT_SIZE_LABEL}` },
        { status: 400 }
      );
    }
  }

  for (const file of files) {
    await prisma.formationAttestationDocument.create({
      data: {
        formation_assignee_id: formationAssigneeId,
        file_name: file.name,
        mime_type: file.type || "application/octet-stream",
        file_size: file.size,
        content: Buffer.from(await file.arrayBuffer()),
      },
    });
  }

  const documents = await prisma.formationAttestationDocument.findMany({
    where: { formation_assignee_id: formationAssigneeId },
    select: formationAttestationDocumentMetadataSelect,
    orderBy: { uploaded_at: "desc" },
  });

  return NextResponse.json(documents, { status: 201 });
}

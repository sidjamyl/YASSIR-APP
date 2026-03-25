import { NextRequest, NextResponse } from "next/server";
import validator from "validator";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import {
  MAX_TRAINING_DOCUMENT_SIZE_BYTES,
  MAX_TRAINING_DOCUMENT_SIZE_LABEL,
  sessionSupportDocumentMetadataSelect,
} from "@/lib/training-documents";
import { canViewSessionSupportDocument, getCurrentDocumentUser } from "@/lib/training-document-access";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
  }

  const sessionId = parseInt(id, 10);
  const currentUser = await getCurrentDocumentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }

  const allowed = await canViewSessionSupportDocument(sessionId, currentUser.userId, currentUser.roleId);

  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé aux supports de cette session" }, { status: 403 });
  }

  const documents = await prisma.sessionSupportDocument.findMany({
    where: { session_id: sessionId },
    select: sessionSupportDocumentMetadataSelect,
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
    return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
  }

  const sessionId = parseInt(id, 10);
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { id: true },
  });

  if (!session) {
    return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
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
    await prisma.sessionSupportDocument.create({
      data: {
        session_id: sessionId,
        file_name: file.name,
        mime_type: file.type || "application/octet-stream",
        file_size: file.size,
        content: Buffer.from(await file.arrayBuffer()),
      },
    });
  }

  const documents = await prisma.sessionSupportDocument.findMany({
    where: { session_id: sessionId },
    select: sessionSupportDocumentMetadataSelect,
    orderBy: { uploaded_at: "desc" },
  });

  return NextResponse.json(documents, { status: 201 });
}

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";

export async function getCurrentDocumentUser() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return null;
  }

  const userId = Number(session.user.id);
  const roleId = Number(session.user.droits_id);

  if (!userId || Number.isNaN(userId) || !roleId || Number.isNaN(roleId)) {
    return null;
  }

  return {
    session,
    userId,
    roleId,
  };
}

export async function canViewSessionSupportDocument(sessionId: number, userId: number, roleId: number) {
  if (roleId === 1) {
    return true;
  }

  if (roleId === 2) {
    const [validatedInscription, assignedFormation] = await Promise.all([
      prisma.sessionInscription.findFirst({
        where: {
          session_id: sessionId,
          utilisateur_id: userId,
          validee: true,
          rejetee: false,
        },
        select: { id: true },
      }),
      prisma.formationAssignee.findFirst({
        where: {
          session_id: sessionId,
          utilisateur_id: userId,
        },
        select: { id: true },
      }),
    ]);

    return Boolean(validatedInscription || assignedFormation);
  }

  if (roleId === 3) {
    const [managedInscription, managedFormation] = await Promise.all([
      prisma.sessionInscription.findFirst({
        where: {
          session_id: sessionId,
          rejetee: false,
          utilisateur: {
            manager_id: userId,
          },
        },
        select: { id: true },
      }),
      prisma.formationAssignee.findFirst({
        where: {
          session_id: sessionId,
          utilisateur: {
            manager_id: userId,
          },
        },
        select: { id: true },
      }),
    ]);

    return Boolean(managedInscription || managedFormation);
  }

  return false;
}

export async function canViewFormationAttestationDocument(
  formationAssigneeId: number,
  userId: number,
  roleId: number
) {
  if (roleId === 1) {
    return true;
  }

  const formationAssignee = await prisma.formationAssignee.findUnique({
    where: { id: formationAssigneeId },
    select: {
      utilisateur_id: true,
      utilisateur: {
        select: {
          manager_id: true,
        },
      },
    },
  });

  if (!formationAssignee) {
    return false;
  }

  if (roleId === 2) {
    return formationAssignee.utilisateur_id === userId;
  }

  if (roleId === 3) {
    return formationAssignee.utilisateur?.manager_id === userId;
  }

  return false;
}

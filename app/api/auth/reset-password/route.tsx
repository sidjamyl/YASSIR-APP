import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import bcrypt from "bcryptjs";

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(6),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (session) {
      return NextResponse.json({ error: "Vous êtes déjà connecté" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.errors }, { status: 400 });
    }

    const { token, password } = parsed.data;
    const vt = await prisma.verificationToken.findUnique({ where: { token } });
    if (!vt || new Date(vt.expires) < new Date()) {
      if (vt) await prisma.verificationToken.delete({ where: { token } });
      return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 400 });
    }

    const user = await prisma.utilisateur.findUnique({ where: { email: vt.identifier } });
    if (!user) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    // Hash le mot de passe avant de le sauvegarder
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.utilisateur.update({ where: { id: user.id }, data: { mot_de_passe: hashedPassword } });
    await prisma.verificationToken.delete({ where: { token } });

    return NextResponse.json({ success: true, message: "Mot de passe réinitialisé avec succès" });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

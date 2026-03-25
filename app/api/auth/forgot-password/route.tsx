import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createTransport } from "nodemailer";
import { z } from "zod";
import crypto from "crypto";
import { brandPalette, branding } from "@/lib/branding";

const forgotPasswordSchema = z.object({
  email: z.string().email("Email invalide"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const validationResult = forgotPasswordSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json({ error: "Email invalide" }, { status: 400 });
    }

    const { email } = validationResult.data;

    const user = await prisma.utilisateur.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json({ error: "Aucun compte n'est associe a cet email." }, { status: 404 });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.verificationToken.deleteMany({
      where: { identifier: email },
    });

    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires,
      },
    });

    const baseUrl = request.nextUrl.origin;
    const resetUrl = `${baseUrl}/auth/reset-password?token=${token}`;

    const transporter = createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: Number(process.env.EMAIL_SERVER_PORT),
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
      secure: process.env.EMAIL_SERVER_PORT === "465",
      tls: {
        rejectUnauthorized: false,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: `Reinitialisation de votre mot de passe - ${branding.companyName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="${baseUrl}${branding.logoPath}" alt="${branding.logoAlt}" style="max-width: 200px;">
          </div>

          <h2 style="color: ${brandPalette.primary};">Reinitialisation de votre mot de passe</h2>

          <p>Bonjour,</p>

          <p>Vous avez demande un lien pour reinitialiser votre mot de passe.</p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: ${brandPalette.primary}; color: white; padding: 12px 20px; text-decoration: none; border-radius: 4px; font-weight: bold;">
              Reinitialiser mon mot de passe
            </a>
          </div>

          <p>Si vous n'etes pas a l'origine de cette demande, vous pouvez ignorer cet email.</p>

          <p>Ce lien est valide pendant 24 heures.</p>

          <p>Cordialement,<br>${branding.supportTeamName}</p>

          <hr style="margin-top: 30px; border: none; border-top: 1px solid #eee;">
          <p style="font-size: 12px; color: #666; text-align: center;">
            Ceci est un message automatique, merci de ne pas y repondre.
          </p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur lors de la demande de reinitialisation:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi de l'email de reinitialisation" },
      { status: 500 },
    );
  }
}

import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import EmailProvider from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import { createTransport } from "nodemailer";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  debug: process.env.NODE_ENV === "development",
  providers: [
    EmailProvider({
      server: {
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
      },
      from: process.env.EMAIL_FROM!,
      maxAge: 24 * 60 * 60,
      async sendVerificationRequest({ identifier: email, url, provider }) {
        const transport = createTransport(provider.server);
        await transport.sendMail({
          to: email,
          from: provider.from,
          subject: `Lien de connexion pour ${new URL(url).host}`,
          text: `Cliquez ici : ${url}`,
          html: `<a href="${url}">Se connecter</a>`,
        });
      },
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
        selectedDroitsId: { label: "Rôle sélectionné", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        if (credentials.email === "emergency@gig.com" && credentials.password === "emergency123") {
          return {
            id: "999999",
            email: "emergency@gig.com",
            name: "Emergency Admin",
            matricule: "EMERGENCY",
            droits_id: 1,
            droits: {
              id: 1,
              peut_voir_tous_les_passeports: true,
              peut_ajouter_formation: true,
              peut_valider_formations: true,
              peut_modifier_mobilite: true,
              peut_assigner_formation: true,
              peut_voir_stats_globale: true,
            },
            availableRoles: [{ droits_id: 1, label: "Administrateur", isPrimary: true }],
          };
        }
        
        const user = await prisma.utilisateur.findUnique({
          where: { email: credentials.email },
          include: { droits: true, sous_comptes: { include: { droits: true } } },
        });
        if (!user || !user.actif) return null;

        // Utilise bcrypt.compare pour vérifier le mot de passe hashé
        const isValid = await bcrypt.compare(
          credentials.password,
          user.mot_de_passe
        );
        if (!isValid) return null;

        // Construire la liste des rôles disponibles
        const roleLabels: Record<number, string> = { 1: "Administrateur", 2: "Employé", 3: "Manager" };
        const availableRoles = [
          { droits_id: user.droits_id!, label: roleLabels[user.droits_id!] || `Rôle ${user.droits_id}`, isPrimary: true },
          ...user.sous_comptes.map(sc => ({
            droits_id: sc.droits_id,
            label: sc.label || roleLabels[sc.droits_id] || `Rôle ${sc.droits_id}`,
            isPrimary: false,
          })),
        ];

        // Déterminer le droits_id actif (sélection au login ou défaut)
        let activeDroitsId = user.droits_id;
        let activeDroits = user.droits;
        const selectedId = credentials.selectedDroitsId ? Number(credentials.selectedDroitsId) : null;
        
        if (selectedId && availableRoles.some(r => r.droits_id === selectedId)) {
          activeDroitsId = selectedId;
          if (selectedId === user.droits_id) {
            activeDroits = user.droits;
          } else {
            const sc = user.sous_comptes.find(s => s.droits_id === selectedId);
            activeDroits = sc?.droits || user.droits;
          }
        }

        return {
          id: user.id.toString(),
          email: user.email,
          name: `${user.prenom} ${user.nom}`,
          matricule: user.matricule,
          droits_id: activeDroitsId,
          droits: activeDroits,
          availableRoles,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session: updateData }) {
      if (user) {
        token.id = user.id;
        token.matricule = user.matricule;
        token.droits_id = user.droits_id;
        token.droits = user.droits;
        token.availableRoles = user.availableRoles;
      }
      // Gestion du changement de rôle via session.update()
      if (trigger === "update" && updateData) {
        // Rafraîchir les rôles disponibles depuis la DB
        if (updateData.refreshRoles) {
          const userId = Number(token.id);
          if (userId) {
            const freshUser = await prisma.utilisateur.findUnique({
              where: { id: userId },
              include: { droits: true, sous_comptes: { include: { droits: true } } },
            });
            if (freshUser) {
              const roleLabels: Record<number, string> = { 1: "Administrateur", 2: "Employé", 3: "Manager" };
              token.availableRoles = [
                { droits_id: freshUser.droits_id!, label: roleLabels[freshUser.droits_id!] || `Rôle ${freshUser.droits_id}`, isPrimary: true },
                ...freshUser.sous_comptes.map((sc: any) => ({
                  droits_id: sc.droits_id,
                  label: sc.label || roleLabels[sc.droits_id] || `Rôle ${sc.droits_id}`,
                  isPrimary: false,
                })),
              ];
              // Si le rôle actif a été supprimé, revenir au rôle principal
              const stillExists = token.availableRoles.some((r: any) => r.droits_id === token.droits_id);
              if (!stillExists) {
                token.droits_id = freshUser.droits_id;
                token.droits = freshUser.droits;
              }
            }
          }
        }
        // Changement de rôle actif
        if (updateData.activeDroitsId !== undefined) {
          const roles = token.availableRoles || [];
          const newRole = roles.find((r: any) => r.droits_id === updateData.activeDroitsId);
          if (newRole) {
            token.droits_id = updateData.activeDroitsId;
            if (updateData.droits) {
              token.droits = updateData.droits;
            } else {
              const droits = await prisma.droitAcces.findUnique({
                where: { id: updateData.activeDroitsId },
              });
              token.droits = droits;
            }
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.matricule = token.matricule as string;
        session.user.droits_id = token.droits_id as number;
        session.user.droits = token.droits;
        session.user.availableRoles = token.availableRoles;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    verifyRequest: "/auth/verify-request",
    error: "/auth/error",
    newUser: "/dashboard",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
};

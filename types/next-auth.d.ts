import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      matricule: string;
      droits_id: number | null;
      droits: any | null;
      availableRoles?: Array<{ droits_id: number; label: string; isPrimary: boolean }>;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    matricule: string;
    droits_id: number | null;
    droits: any | null;
    availableRoles?: Array<{ droits_id: number; label: string; isPrimary: boolean }>;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    matricule: string;
    droits_id: number | null;
    droits: any | null;
    availableRoles?: Array<{ droits_id: number; label: string; isPrimary: boolean }>;
  }
}

// Add token type for password reset
interface Token {
  email?: string;
  passwordResetToken?: string;
}

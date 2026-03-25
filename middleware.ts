import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;
    
    // VÉRIFICATION PRÉALABLE: Rediriger vers l'initialisation si nécessaire
    // Sauf si on est déjà sur la page d'initialisation ou sur l'API d'init
    if (!pathname.startsWith("/admin/init") && !pathname.startsWith("/api/admin/init")) {
      // Cette vérification sera faite côté client dans le layout principal
    }
    
    // SÉCURITÉ 1: Dashboard - Seuls admins (droits_id=1) et managers (droits_id=3) peuvent accéder
    if (pathname.startsWith("/dashboard")) {
      if (!token || ![1, 3].includes(Number(token.droits_id))) {
        console.log(`❌ Accès dashboard refusé - User role: ${token?.droits_id}`);
        return NextResponse.redirect(new URL("/login", req.url));
      }
    }

    // SÉCURITÉ 2: Passeport - Seul l'utilisateur avec le même ID peut accéder à son passeport
    const passeportMatch = pathname.match(/^\/passeport\/(\d+)/);
    if (passeportMatch) {
      const passeportId = Number(passeportMatch[1]);
      const userId = token?.id ? Number(token.id) : null;

      // Vérifier que l'utilisateur connecté a le même ID que celui dans l'URL
      if (!token || userId !== passeportId) {
        console.log(`❌ Accès passeport refusé - User ID: ${userId}, Passeport ID: ${passeportId}`);
        return NextResponse.redirect(new URL("/login", req.url));
      }
      
      console.log(`✅ Accès passeport autorisé pour l'utilisateur ${userId}`);
    }

    // Redirections spécifiques pour managers (droits_id = 3)
    if (token && Number(token.droits_id) === 3) {
      // Interdire accès au dashboard principal, postes, budget, partenaires (réservés aux admins)
      if (
        pathname === "/dashboard" ||
        pathname.startsWith("/dashboard/postes") ||
        pathname.startsWith("/dashboard/budget") ||
        pathname.startsWith("/dashboard/partenaires")
      ) {
        return NextResponse.redirect(new URL("/dashboard/employees", req.url));
      }
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: ["/dashboard/:path*", "/passeport/:id*"],
};


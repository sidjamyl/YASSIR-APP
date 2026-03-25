"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar } from "lucide-react";
import { 
  Users, 
  GraduationCap, 
  BarChart3, 
  UserCheck, 
  LogOut, 
  Menu, 
  X,
  Briefcase,
  Handshake,
  ChevronsUpDown,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import TrainingRegisterExportButton from "./components/training-register-export-button";
import { BrandLogo } from "@/components/branding/brand-logo";
import { branding } from "@/lib/branding";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, update } = useSession();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const ROLE_LABELS: Record<number, string> = {
    1: "Administrateur",
    2: "Employé",
    3: "Manager",
  };

  // Résoudre le problème d'hydratation
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Fonction pour déterminer si un lien est actif
  const isActive = (path: string) => {
    if (path === '/dashboard' && pathname === '/dashboard') {
      return true;
    }
    if (path !== '/dashboard' && pathname.startsWith(path)) {
      return true;
    }
    return false;
  };

  // Style pour les éléments de navigation
  const navItemBaseClass = "flex items-center gap-2 px-3 py-2 rounded-md transition-colors";
  
  // Style pour les éléments actifs et inactifs
  const navItemActiveClass = `${navItemBaseClass} bg-primary text-primary-foreground font-medium`;
  const navItemInactiveClass = `${navItemBaseClass} text-muted-foreground hover:text-foreground hover:bg-muted`;

  const handleLogout = async () => {
    await signOut({ redirect: false }); // supprime le token sans redirection automatique
    router.push(`${window.location.origin}/login`); // redirige vers /login sur le bon domaine
  };

  if (!isMounted) {
    return null; // Ne rien afficher pendant l'hydratation
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Mobile header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b bg-background">
        <Link href="/dashboard" className="font-semibold text-xl">
          {branding.appName}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X /> : <Menu />}
        </Button>
      </div>

      {/* Sidebar */}
      <aside 
        className={`
          ${isMobileMenuOpen ? 'flex' : 'hidden'} 
          md:flex flex-col w-full md:w-64 p-4 border-r bg-background fixed top-0 left-0 z-30 h-screen
        `}
      >
        <div>
        <BrandLogo
          width={150}
          height={50}
          className="mb-4"
        />
        </div>
        <nav className="space-y-1.5 flex-1">
          {/* Dashboard principal visible seulement pour admin */}
          {session?.user?.droits_id !== 3 && (
            <Link 
              href="/dashboard" 
              className={isActive('/dashboard') && pathname === '/dashboard' ? navItemActiveClass : navItemInactiveClass}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <BarChart3 className="w-5 h-5" />
              Tableau de bord
            </Link>
          )}
          <Link 
            href="/dashboard/employees" 
            className={isActive('/dashboard/employees') ? navItemActiveClass : navItemInactiveClass}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Users className="w-5 h-5" />
            Employés
          </Link>
          {/* Formations : managers n'ont accès qu'au sous-onglet validation */}
          <Link 
            href="/dashboard/formations" 
            className={isActive('/dashboard/formations') ? navItemActiveClass : navItemInactiveClass}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <GraduationCap className="w-5 h-5" />
            Formations
          </Link>
          {/* Postes, Budget, Partenaires : cachés pour managers */}
          {session?.user?.droits_id !== 3 && (
            <>
              <Link 
                href="/dashboard/postes" 
                className={isActive('/dashboard/postes') ? navItemActiveClass : navItemInactiveClass}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Briefcase className="w-5 h-5" />
                Postes
              </Link>
              <Link 
                href="/dashboard/partenaires" 
                className={isActive('/dashboard/partenaires') ? navItemActiveClass : navItemInactiveClass}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Handshake className="w-5 h-5" />
                Partenaires
              </Link>
              <Link 
                href="/dashboard/budget" 
                className={isActive('/dashboard/budget') ? navItemActiveClass : navItemInactiveClass}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <BarChart3 className="w-5 h-5" />
                Budget
              </Link>
            </>
          )}
          <Link 
            href="/dashboard/sessions" 
            className={isActive('/dashboard/sessions') ? navItemActiveClass : navItemInactiveClass}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Calendar className="w-5 h-5" />
            Sessions
          </Link>
        </nav>
        
        <div className="pt-4 border-t space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
              {session?.user?.name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm">{session?.user?.name}</div>
              <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                {session?.user?.email}
              </div>
            </div>
          </div>

          {/* Rôle actif + Switcher */}
          {(() => {
            const roles = session?.user?.availableRoles || [];
            const activeDroitsId = session?.user?.droits_id;
            const activeLabel = ROLE_LABELS[activeDroitsId || 0] || "Inconnu";
            const hasMultiple = roles.length > 1;

            const handleSwitchRole = async (newDroitsId: number) => {
              if (newDroitsId === activeDroitsId || isSwitching) return;
              setIsSwitching(true);
              try {
                await update({ activeDroitsId: newDroitsId });
                if (newDroitsId === 2) {
                  router.push(`/passeport/${session?.user?.id}`);
                } else {
                  router.push("/dashboard");
                }
                router.refresh();
              } catch {
                console.error("Erreur lors du changement de rôle");
              } finally {
                setIsSwitching(false);
              }
            };

            return hasMultiple ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full justify-between gap-1 h-8 text-xs" disabled={isSwitching}>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {isSwitching ? "Changement..." : activeLabel}
                    </div>
                    <ChevronsUpDown className="h-3 w-3 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[200px]">
                  <DropdownMenuLabel className="text-xs">Changer de rôle</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {roles.map((role: any) => (
                    <DropdownMenuItem
                      key={role.droits_id}
                      onClick={() => handleSwitchRole(role.droits_id)}
                      className={`text-sm ${role.droits_id === activeDroitsId ? "bg-accent font-medium" : ""}`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 mr-2" />
                      {role.label}
                      {role.droits_id === activeDroitsId && (
                        <Badge variant="secondary" className="ml-auto text-[10px] h-4 px-1">Actif</Badge>
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-1.5 px-2">
                <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium">{activeLabel}</span>
              </div>
            );
          })()}

          {session?.user?.droits_id === 1 && <TrainingRegisterExportButton />}

          <Button 
            variant="outline" 
            className="w-full flex items-center gap-2" 
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Déconnexion
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto md:ml-64">
        {children}
      </main>
    </div>
  );
}

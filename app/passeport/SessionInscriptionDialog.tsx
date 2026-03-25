"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { usersApi } from "@/lib/api-utils";

export default function SessionInscriptionDialog({ utilisateurId, open, onOpenChange }: { utilisateurId: number, open: boolean, onOpenChange: (o: boolean) => void }) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [inscribing, setInscribing] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    usersApi.getEligibleSessions(utilisateurId)
      .then(setSessions)
      .catch(() => toast.error("Impossible de charger les sessions de formation disponibles. Veuillez actualiser la page."))
      .finally(() => setLoading(false));
  }, [open, utilisateurId]);

  const handleInscription = async (sessionId: number) => {
    setInscribing(sessionId);
    try {
      await usersApi.inscribeToSession(utilisateurId, sessionId);
      toast.success("Inscription envoyée !");
      setSessions(sessions.filter(s => s.id !== sessionId));
    } catch (error: any) {
      toast.error(error.data?.error || "L'inscription à la session a échoué. Veuillez réessayer.");
    } finally {
      setInscribing(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>S'inscrire à une session</DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="flex justify-center items-center py-8"><Loader2 className="animate-spin" /></div>
        ) : sessions.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">Aucune session disponible pour votre poste.</div>
        ) : (
          <div className="space-y-4">
            {sessions.map(session => (
              <div key={session.id} className="border rounded p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div>
                  {/* Nom de la session */}
                  <div className="font-semibold">{session.nom || "Session sans nom"}</div>
                  {/* Nom de la formation */}
                  <div className="text-sm text-[var(--brand-primary)]">{session.formation?.nom}</div>
                  <div className="text-xs text-muted-foreground">{session.formation?.description}</div>
                  <div className="text-xs mt-1">
                    <span className="font-mono">Du {new Date(session.date_debut).toLocaleDateString()} au {new Date(session.date_fin).toLocaleDateString()}</span>
                    {session.lieu && <> — <span>{session.lieu}</span></>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {session.formation?.postes?.map((fp: any) => fp.poste?.nom).filter(Boolean).join(", ")}
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={!!inscribing}
                  onClick={() => handleInscription(session.id)}
                >
                  {inscribing === session.id ? <Loader2 className="animate-spin h-4 w-4" /> : "S'inscrire"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { useState } from "react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CardContent } from "@/components/ui/card";
import {
  PenSquare,
  Trash2,
  Calendar,
  Users,
  Info,
  Clock,
  Lock,
  Play,
  CheckCircle,
  Eye,
  UserPlus,
  Edit,
  Trash
} from "lucide-react";
import { Session } from "@/lib/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Link from "next/link";
import { useSession } from "next-auth/react";


{"ce componenent n'est pas utilisé "}

// Ajouter un nouveau type SessionStatus pour décrire l'état de la session
type SessionStatus = {
  isInscriptionOpen: boolean; // Inscriptions en cours
  isInscriptionClosed: boolean; // Inscriptions fermées
  isSessionInProgress: boolean; // Session en cours
  isSessionFinished: boolean; // Session terminée
};

// Mise à jour de l'interface SessionListProps pour ajouter onManageInscriptions
interface SessionListProps {
  sessions: Session[];
  loading: boolean;
  onEditSession: (session: Session) => void;
  onDeleteSession: (session: Session) => void;
  onManageInscriptions: (session: Session) => void; // Ajouter cette prop
}

export default function SessionList({
  sessions,
  loading,
  onEditSession,
  onDeleteSession,
  onManageInscriptions // Ajouter ce paramètre
}: SessionListProps) {
  const [sessionToDelete, setSessionToDelete] = useState<Session | null>(null);
  const { data: sessionData } = useSession(); // Renomme pour éviter le conflit

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "planifiee":
        return <Badge variant="outline">Planifiée</Badge>;
      case "en_cours":
        return <Badge variant="secondary">En cours</Badge>;
      case "terminee":
        return <Badge variant="default">Terminée</Badge>;
      case "annulee":
        return <Badge variant="destructive">Annulée</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const confirmDelete = (session: Session) => {
    setSessionToDelete(session);
  };

  const handleDeleteConfirm = () => {
    if (sessionToDelete) {
      onDeleteSession(sessionToDelete);
      setSessionToDelete(null);
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Fonction pour déterminer le statut complet d'une session
  const getSessionStatus = (session: Session): SessionStatus => {
    const now = new Date();
    const inscriptionStartDate = new Date(session.date_ouverture_inscription);
    const inscriptionEndDate = new Date(session.date_fermeture_inscription);
    const sessionStartDate = new Date(session.date_debut);
    const sessionEndDate = new Date(session.date_fin);
    
    return {
      isInscriptionOpen: now >= inscriptionStartDate && now <= inscriptionEndDate,
      isInscriptionClosed: now > inscriptionEndDate,
      isSessionInProgress: now >= sessionStartDate && now <= sessionEndDate,
      isSessionFinished: now > sessionEndDate
    };
  };
  
  // Filtrer les inscriptions pour managers : ne voir que leurs employés
  const filterInscriptionsForManager = (inscriptions: any[] = []) => {
    if (sessionData?.user?.droits_id === 3) {
      return inscriptions?.filter((i: any) => i.utilisateur?.manager_id === sessionData.user.id) || [];
    }
    return inscriptions;
  };

  if (loading) {
    return (
      <CardContent>
        <div className="flex justify-center p-4">Chargement...</div>
      </CardContent>
    );
  }

  return (
    <CardContent>
      {sessions.length === 0 ? (
        <div className="text-center p-6 border rounded-lg">
          <p className="text-muted-foreground">Aucune session trouvée</p>
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Formationsss</TableHead>
                <TableHead>Nom de la session</TableHead>
                <TableHead>Partenaire</TableHead> {/* Ajouté ici */}
                <TableHead>Dates</TableHead>
                <TableHead>Lieu</TableHead>
                <TableHead>Inscriptions</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Siège</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => {
                const status = getSessionStatus(session);

                // Calcul coût par personne formée si session terminée
                let coutParPersonne = null;
                if (session.statut === "terminee" && session.budget_ttc) {
                  const nbCompletes = session.inscriptions
                    ? session.inscriptions.filter((i: any) => i.convertie_en_formation).length
                    : 0;
                  coutParPersonne = nbCompletes > 0
                    ? `${Math.round(session.budget_ttc / nbCompletes).toLocaleString()} DZD`
                    : "N/A";
                }

                const inscriptions = filterInscriptionsForManager(session.inscriptions);

                return (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">
                      {session.formation?.nom || `Formation #${session.formation_id}`}
                    </TableCell>
                    <TableCell>{session.nom}</TableCell>
                    <TableCell>
                      {session.partenaire ? (
                        <span className="font-semibold text-blue-700">{session.partenaire.nom}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm">
                          Début : {formatDate(session.date_debut)}
                        </span>
                        <span className="text-sm">
                          Fin : {formatDate(session.date_fin)}
                        </span>
                        <span className="text-xs text-muted-foreground mt-1">
                          Inscriptions : {formatDate(session.date_ouverture_inscription)} - {formatDate(session.date_fermeture_inscription)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{session.lieu || "Non spécifié"}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                          <span>
                            {inscriptions ? inscriptions.length : 0} / {session.quota}
                          </span>
                        </div>
                        <div className="flex items-center mt-1">
                          {status.isInscriptionOpen && (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              Inscriptions ouvertes
                            </Badge>
                          )}
                          {status.isInscriptionClosed && (
                            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                              <Lock className="h-3 w-3 mr-1" />
                              Inscriptions fermées
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        {getStatusBadge(session.statut)}
                        {status.isSessionInProgress && (
                          <Badge variant="secondary" className="text-xs">
                            <Play className="h-3 w-3 mr-1" />
                            En cours
                          </Badge>
                        )}
                        {status.isSessionFinished && (
                          <Badge variant="outline" className="text-xs">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Terminée
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{session.siege?.nom || "-"}</TableCell>
                    <TableCell>
                      <div>
                        {session.budget_ttc
                          ? <span>{session.budget_ttc.toLocaleString()} DZD</span>
                          : <span className="text-muted-foreground">-</span>
                        }
                        <div className="text-xs text-muted-foreground">
                          Coût/participant :{" "}
                          {session.budget_ttc && inscriptions
                            ? (() => {
                                const nbCompletes = inscriptions.filter((i: any) => i.convertie_en_formation).length;
                                return nbCompletes > 0
                                  ? `${Math.round((session.budget_ttc || 0) / nbCompletes).toLocaleString()} DZD`
                                  : "N/A";
                              })()
                            : "N/A"}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`/dashboard/sessions/${session.id}`}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Voir les détails"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        
                        {/* Nouveau bouton pour gérer les inscriptions */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Gérer les inscriptions"
                          onClick={() => onManageInscriptions(session)}
                        >
                          <UserPlus className="h-4 w-4" />
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Modifier la session"
                          onClick={() => onEditSession(session)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          title="Supprimer la session"
                          onClick={() => confirmDelete(session)}
                          disabled={session.inscriptions && session.inscriptions.length > 0}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )})}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={!!sessionToDelete} onOpenChange={(open) => !open && setSessionToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action va supprimer définitivement la session
              {sessionToDelete?.nom ? ` "${sessionToDelete.nom}"` : ""}.
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CardContent>
  );
}
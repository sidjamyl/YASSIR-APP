import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Session, SessionInscription } from "@/lib/types";
import {
  CalendarDays,
  Calendar,
  CalendarClock,
  PenSquare,
  Users,
  MapPin,
  CheckSquare,
  UserCheck,
  UserX,
  Clock,
  Info
} from "lucide-react";
import { StatusSession } from "@/prisma/generated/client";

interface SessionDetailsProps {
  session: Session;
  onEdit: () => void;
}

export default function SessionDetails({ session, onEdit }: SessionDetailsProps) {
  const [showMore, setShowMore] = useState(false);

  // Format dates for display
  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    return d.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };
  
  // Get session status badge
  const getStatusBadge = (statut: StatusSession) => {
    switch (statut) {
      case "planifiee":
        return <Badge variant="outline" className="mb-2">Planifiée</Badge>;
      case "en_cours":
        return <Badge variant="secondary" className="mb-2">En cours</Badge>;
      case "terminee":
        return <Badge variant="default" className="mb-2">Terminée</Badge>;
      case "annulee":
        return <Badge variant="destructive" className="mb-2">Annulée</Badge>;
      default:
        return <Badge variant="outline" className="mb-2">{statut}</Badge>;
    }
  };
  
  // Calculate time remaining for inscriptions
  const now = new Date();
  const inscriptionStartDate = new Date(session.date_ouverture_inscription);
  const inscriptionEndDate = new Date(session.date_fermeture_inscription);
  const sessionStartDate = new Date(session.date_debut);
  const sessionEndDate = new Date(session.date_fin);
  
  const inscriptionsOpen = now >= inscriptionStartDate && now <= inscriptionEndDate;
  const inscriptionsNotStartedYet = now < inscriptionStartDate;
  const inscriptionsClosed = now > inscriptionEndDate;
  const sessionInProgress = now >= sessionStartDate && now <= sessionEndDate;
  const sessionCompleted = now > sessionEndDate;
  
  // Calculate registration progress as a percentage of time elapsed
  const inscriptionPeriodDuration = inscriptionEndDate.getTime() - inscriptionStartDate.getTime();
  const timeElapsed = now.getTime() - inscriptionStartDate.getTime();
  const registrationProgress = Math.max(0, Math.min(100, (timeElapsed / inscriptionPeriodDuration) * 100));
  
  // Calculate enrollment percentage
  const enrollmentCount = session.inscriptions?.length || 0;
  const enrollmentPercentage = session.quota ? Math.round((enrollmentCount / session.quota) * 100) : 0;
  
  // Count validated and converted inscriptions
  const validatedCount = session.inscriptions?.filter(inscription => inscription.validee).length || 0;
  const convertedCount = session.inscriptions?.filter(inscription => inscription.convertie_en_formation).length || 0;
  
  // Calculer la période totale en jours
  const periodeJours = Math.ceil((new Date(session.date_fin).getTime() - new Date(session.date_debut).getTime()) / (1000 * 60 * 60 * 24));
  
  // Utiliser la durée effective de la session ou 1 comme valeur par défaut
  const dureeEffective = session.duree || 1;
  
  // Calculer la date limite d'inscription basée sur la durée effective
  const dateLimiteInscription = new Date(session.date_fin);
  dateLimiteInscription.setDate(dateLimiteInscription.getDate() - dureeEffective);
  
  return (
    <Card className="mb-6">
      <CardHeader>
        {/* Affichage du partenaire en haut, grand et évident */}
        {session.partenaire && (
          <div className="flex items-center gap-4 mb-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg shadow-sm">
           
            <div>
              <div className="text-2xl font-bold text-blue-900">{session.partenaire.nom}</div>
              <div className="mt-1">
                <Badge variant="outline" className="text-base border-blue-700 text-blue-700 px-3 py-1">
                  {session.partenaire.type}
                </Badge>
              </div>
            </div>
          </div>
        )}
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-2xl mb-2">{session.nom}</CardTitle>
            {/* Nom de la formation mis en avant */}
            <div className="font-extrabold text-primary text-3xl mb-2">
              {session.formation?.nom || `Formation #${session.formation_id}`}
            </div>
            {/* Correction du statut */}
            {getStatusBadge(session.statut)}
            {/* Ajout du siège social */}
            <div className="text-sm text-muted-foreground mt-1">
              Siège social : {session.siege?.nom || "-"}
            </div>
          </div>
          <Button variant="outline" onClick={onEdit}>
            <PenSquare className="mr-2 h-4 w-4" />
            Modifier
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="grid gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold flex items-center mb-2">
                <Calendar className="mr-2 h-5 w-5 text-primary" />
                Dates de la session
              </h3>
              <div className="pl-7 space-y-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Début:</span> {formatDate(session.date_debut)}
                </p>
                <p>
                  <span className="text-muted-foreground">Fin:</span> {formatDate(session.date_fin)}
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {sessionInProgress 
                    ? "La session est actuellement en cours." 
                    : sessionCompleted 
                      ? "La session est terminée."
                      : `La session commence dans ${Math.ceil((sessionStartDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))} jours.`
                  }
                </p>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold flex items-center mb-2">
                <CalendarClock className="mr-2 h-5 w-5 text-primary" />
                Période d'inscription
              </h3>
              <div className="pl-7 space-y-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Ouverture:</span> {formatDate(session.date_ouverture_inscription)}
                </p>
                <p>
                  <span className="text-muted-foreground">Fermeture:</span> {formatDate(session.date_fermeture_inscription)}
                </p>
                
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Progression</span>
                    <span>{Math.min(100, Math.max(0, Math.round(registrationProgress)))}%</span>
                  </div>
                  <Progress value={registrationProgress} className="h-2" />
                </div>
                
                <p className="text-xs mt-2">
                  {inscriptionsOpen && (
                    <Badge variant="secondary" className="mr-1">
                      <Clock className="mr-1 h-3 w-3" />
                      Inscriptions ouvertes
                    </Badge>
                  )}
                  {inscriptionsNotStartedYet && (
                    <Badge variant="outline" className="mr-1">
                      Inscriptions à venir
                    </Badge>
                  )}
                  {inscriptionsClosed && (
                    <Badge variant="outline" className="mr-1">
                      Inscriptions fermées
                    </Badge>
                  )}
                </p>
              </div>
            </div>
            
            {session.lieu && (
              <div>
                <h3 className="font-semibold flex items-center mb-2">
                  <MapPin className="mr-2 h-5 w-5 text-primary" />
                  Lieu
                </h3>
                <div className="pl-7">
                  <p className="text-sm">{session.lieu}</p>
                </div>
              </div>
            )}
            
          </div>
          
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold flex items-center mb-2">
                <Users className="mr-2 h-5 w-5 text-primary" />
                Inscriptions
              </h3>
              <div className="pl-7 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total des inscriptions:</span>
                  <span className="font-medium">{enrollmentCount} / {session.quota || "∞"}</span>
                </div>
                
                {session.quota && (
                  <div>
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Places occupées</span>
                      <span>{enrollmentPercentage}%</span>
                    </div>
                    <Progress value={enrollmentPercentage} className="h-2" />
                  </div>
                )}
                
                <div className="pt-2 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <UserCheck className="mr-2 h-4 w-4 text-green-500" />
                      <span>Inscriptions validées</span>
                    </div>
                    <Badge variant="outline">{validatedCount}</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <CheckSquare className="mr-2 h-4 w-4 text-blue-500" />
                      <span>Converties en formation</span>
                    </div>
                    <Badge variant="outline">{convertedCount}</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <UserX className="mr-2 h-4 w-4 text-muted-foreground" />
                      <span>En attente de validation</span>
                    </div>
                    <Badge variant="outline">{enrollmentCount - validatedCount}</Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Informations de durée améliorées */}
          <div>
            <h3 className="flex items-center font-medium mb-2">
              <Clock className="mr-2 h-5 w-5 text-primary" />
              Durée et dates clés
            </h3>
            <div className="pl-7 space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Durée effective de formation:</span> {dureeEffective} jour(s)
              </p>
              <p>
                <span className="text-muted-foreground">Période totale de la session:</span> {periodeJours} jour(s)
              </p>
              <p>
                <span className="text-muted-foreground">Date limite d'inscription:</span> {formatDate(dateLimiteInscription)}
              </p>
              <div className="mt-2">
                <div className="p-3 border border-amber-200 bg-amber-50 rounded-md text-amber-800 text-xs">
                  <Info className="h-4 w-4 inline mr-1" />
                  Les inscriptions doivent se terminer au moins {dureeEffective} jours avant la fin de la session pour permettre aux participants de suivre la formation complète.
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {session.description && (
          <div>
            <h3 className="font-semibold mb-2">Description</h3>
            <p className="text-sm whitespace-pre-line">{session.description}</p>
          </div>
        )}
      </CardContent>
      
      <CardFooter>
        <div className="flex gap-2">
          <Button>
            <Users className="mr-2 h-4 w-4" />
            Gérer les inscriptions
          </Button>
          {sessionInProgress && (
            <Button variant="outline">
              <CheckSquare className="mr-2 h-4 w-4" />
              Marquer les présences
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
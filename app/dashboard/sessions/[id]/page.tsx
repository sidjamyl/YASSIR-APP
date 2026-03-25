"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { Calendar, Users, MapPin, ChevronLeft, PenSquare, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { UserPlus, Loader2, ArrowLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import SessionDetails from "./components/session-details";
import SessionForm from "../../sessions/components/session-form";

import { Session, Formation, SessionInscription as SessionInscriptionType } from "@/lib/types";
import { sessionsApi } from "@/lib/api-utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import SessionInscription from "../../sessions/components/session-inscription";
import ManageInscriptions from "./components/manage-inscriptions";
import ManageSeances from "./components/manage-seances";
import { useSession as useAuthSession } from "next-auth/react";
import TrainingDocumentsList from "@/components/training-documents/training-documents-list";

function getStatusBadge(status?: string) {
  if (!status) return null;
  switch (status) {
    case "non_faite":
      return <Badge variant="outline">Non faite</Badge>;
    case "en_cours":
      return <Badge variant="secondary">En cours</Badge>;
    case "completee":
      return <Badge variant="default">Complétée</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function formatDate(date: string | Date | null | undefined) {
  if (!date) return "Non définie";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export default function SessionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { data: authSession } = useAuthSession();
  const isManager = authSession?.user?.droits_id === 3;
  const [session, setSession] = useState<Session | null>(null);
  const [formation, setFormation] = useState<Formation | null>(null);
  const [inscriptions, setInscriptions] = useState<SessionInscriptionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditSessionDialogOpen, setIsEditSessionDialogOpen] = useState(false);
  const [isInscriptionDialogOpen, setIsInscriptionDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("details");

  useEffect(() => {
    fetchSessionDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const fetchSessionDetails = async () => {
    try {
      setLoading(true);
      const data = await sessionsApi.getById(params.id as string);
      setSession(data);
      setInscriptions(data.inscriptions || []);
      if (data.formation) {
        setFormation(data.formation);
      }
    } catch (error) {
      toast.error("Impossible de charger les détails de la session. Vérifiez votre connexion et actualisez la page.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditSession = () => {
    setIsEditSessionDialogOpen(true);
  };

  const handleManageInscriptions = () => {
    setIsInscriptionDialogOpen(true);
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      await fetchSessionDetails();
    } catch (error) {
      toast.error("L'actualisation des détails de la session a échoué. Veuillez recharger la page.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !session) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement des détails de la session...</span>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <h2 className="text-xl font-semibold mb-4">Session non trouvée</h2>
        <Button onClick={() => router.push("/dashboard/sessions")}>
          Retour à la liste des sessions
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/dashboard/sessions">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Retour aux sessions
          </Link>
        </Button>
        
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{session.nom}</h1>
            <div className="flex items-center gap-2 mt-2">
              <Link href={`/dashboard/formations/${session.formation_id}`}>
                <Badge variant="outline" className="cursor-pointer">
                  {session.formation?.nom || `Formation #${session.formation_id}`}
                </Badge>
              </Link>
              {getStatusBadge(session.statut)}
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                <Calendar className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Période</h3>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(session.date_debut)} - {formatDate(session.date_fin)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Durée effective: {session.duree || 1} jour(s)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                <Users className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Inscriptions</h3>
                  <p className="text-sm text-muted-foreground">
                    {session.inscriptions?.length || 0} / {session.quota} participants
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Inscriptions: {formatDate(session.date_ouverture_inscription)} - {formatDate(session.date_fermeture_inscription)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                {/* Icône partenaire */}
                <Users className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Partenaire</h3>
                  {session.partenaire ? (
                    <div>
                      <span className="font-bold text-blue-700">{session.partenaire.nom}</span>
                      <span className="ml-2">
                        <Badge variant="outline">{session.partenaire.type}</Badge>
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Aucun</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                <Info className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Budget pédagogique</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>HT: {session.budget_ht ? `${session.budget_ht.toLocaleString()} DZD` : "Non défini"}</p>
                    <p>TTC: {session.budget_ttc ? `${session.budget_ttc.toLocaleString()} DZD` : "Non défini"}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                <Info className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Formateur</h3>
                  <p className="text-sm text-muted-foreground">
                    {session.nom_formateur || "Non défini"}
                  </p>
                  <h3 className="font-medium mt-2">Imputable à la taxe</h3>
                  <p className="text-sm text-muted-foreground">
                    {session.imputable_taxe ? "Oui" : "Non"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                <MapPin className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Siège</h3>
                  <p className="text-sm text-muted-foreground">
                    {session.siege?.nom || "Non défini"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Nouvelle card pour le coût par personne formée */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start">
                <Info className="h-5 w-5 mr-2 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Coût par personne formée</h3>
                  <p className="text-sm text-muted-foreground">
                    {(() => {
                      const assignees = session.formation_assignees?.filter(
                        fa =>
                          fa.session_id === session.id &&
                          (fa.statut === "en_cours" || fa.statut === "completee")
                      ) || [];
                      const nbFormees = assignees.length;
                      return session.budget_ttc && nbFormees > 0
                        ? `${Math.round(session.budget_ttc / nbFormees).toLocaleString()} DZD`
                        : "N/A";
                    })()}
                  </p>
                  
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="inscriptions" className="w-full">
          <TabsList className={`w-full grid ${isManager ? 'grid-cols-2' : 'grid-cols-3'}`}>
            <TabsTrigger value="inscriptions">Gestion des inscriptions</TabsTrigger>
            {!isManager && <TabsTrigger value="seances">Séances & Présences</TabsTrigger>}
            <TabsTrigger value="details">Détails de la session</TabsTrigger>
          </TabsList>
          
          <TabsContent value="inscriptions" className="mt-4">
            <ManageInscriptions sessionId={Number(params.id)} />
          </TabsContent>

          {!isManager && (
          <TabsContent value="seances" className="mt-4">
            <ManageSeances sessionId={Number(params.id)} />
          </TabsContent>
          )}
          
          <TabsContent value="details" className="mt-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl mb-2">{session.nom}</CardTitle>
                    <CardDescription className="text-lg">
                      <span className="font-medium">{session.formation?.nom || `Formation #${session.formation_id}`}</span>
                    </CardDescription>
                    {getStatusBadge(session.statut)}
                  </div>
                  {!isManager && (
                  <Button variant="outline" onClick={handleEditSession}>
                    <PenSquare className="mr-2 h-4 w-4" />
                    Modifier
                  </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {session.description ? (
                  <div>
                    <h3 className="font-medium mb-1">Description</h3>
                    <p className="text-sm whitespace-pre-wrap">{session.description}</p>
                  </div>
                ) : (
                  <div>
                    <h3 className="font-medium mb-1">Description</h3>
                    <p className="text-sm text-muted-foreground">Aucune description disponible.</p>
                  </div>
                )}
                
                <div>
                  <h3 className="font-medium mb-1">Formation associée</h3>
                  <div className="flex items-center gap-2">
                    <Link href={`/dashboard/formations/${session.formation_id}`}>
                      <Button variant="outline" size="sm">
                        {session.formation?.nom || `Formation #${session.formation_id}`}
                      </Button>
                    </Link>
                    {session.formation?.generique ? (
                      <Badge variant="outline">Formation générique</Badge>
                    ) : (
                      <Badge variant="outline">Formation spécifique à certains postes</Badge>
                    )}
                  </div>
                </div>

                <TrainingDocumentsList
                  title="Supports de session"
                  documents={session.support_documents || []}
                  emptyLabel="Aucun support déposé pour cette session."
                  buildDocumentUrl={(documentId) => `/api/sessions/${session.id}/supports/${documentId}`}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

    </div>
  );
}

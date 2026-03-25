"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  CalendarPlus,
  Search,
  Users,
  Info,
  PenSquare,
  Trash2,
  RefreshCw,
  Plus,
  Upload
} from "lucide-react";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import SessionForm from "./components/session-form";
import SessionInscription from "./components/session-inscription";
import SessionImport from "./components/session-import";
import { Formation, Session } from "@/lib/types";
import { sessionsApi, formationsApi } from "@/lib/api-utils";

function SessionList({
  sessions,
  loading,
  onEditSession,
  onDeleteSession,
  onManageInscriptions,
  isManager = false
}: {
  sessions: Session[];
  loading: boolean;
  onEditSession: (session: Session) => void;
  onDeleteSession: (session: Session) => void;
  onManageInscriptions: (session: Session) => void;
  isManager?: boolean;
}) {
  const [sessionToDelete, setSessionToDelete] = useState<Session | null>(null);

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

  if (loading) {
    return (
      <div className="p-6 text-center">
        <p>Chargement des sessions...</p>
      </div>
    );
  }

  return (
    <>
      {sessions.length === 0 ? (
        <div className="text-center p-6 border rounded-lg m-6">
          <p className="text-muted-foreground">Aucune session trouvée</p>
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden m-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Formation</TableHead>
                <TableHead>Nom de la session</TableHead>
                <TableHead>Partenaire</TableHead>
                <TableHead>Siège</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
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
                    {session.siege?.nom || "-"}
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
                  <TableCell>{getStatusBadge(session.statut)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link href={`/dashboard/sessions/${session.id}`}>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Voir les détails"
                        >
                          <Info className="h-4 w-4" />
                        </Button>
                      </Link>
                      {!isManager && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEditSession(session)}
                        title="Modifier"
                      >
                        <PenSquare className="h-4 w-4" />
                      </Button>
                      )}
                      {!isManager && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => confirmDelete(session)}
                        title="Supprimer"
                        disabled={session.inscriptions && session.inscriptions.length > 0}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                      )}
                     
                    </div>
                  </TableCell>
                </TableRow>
              ))}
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
    </>
  );
}

export default function SessionsPage() {
  const { data: authSession } = useSession();
  const isManager = authSession?.user?.droits_id === 3;
  const [sessions, setSessions] = useState<Session[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("planned");
  
  // State for dialog management
  const [isCreateSessionDialogOpen, setIsCreateSessionDialogOpen] = useState(false);
  const [isEditSessionDialogOpen, setIsEditSessionDialogOpen] = useState(false);
  const [isInscriptionDialogOpen, setIsInscriptionDialogOpen] = useState(false);
  const [selectedFormation, setSelectedFormation] = useState<Formation | null>(null);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch sessions
      try {
        const sessionsData = await sessionsApi.getAll();
        setSessions(sessionsData);
      } catch (sessionsError) {
        toast.error("Impossible de charger la liste des sessions. Veuillez actualiser la page.");
      }

      // Fetch formations séparément pour éviter qu'une erreur n'affecte l'autre
      try {
        const formationsData = await formationsApi.getAll();
        setFormations(formationsData);
      } catch (formationsError) {
        toast.error("Impossible de charger la liste des formations. Veuillez actualiser la page.");
      }

    } catch (error) {
      toast.error("Le chargement des données a échoué. Vérifiez votre connexion et actualisez la page.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = () => {
    // Vérifions d'abord si nous avons des formations disponibles
    if (formations.length === 0) {
      toast.error("Vous devez d'abord créer une formation avant de pouvoir créer des sessions.");
      return;
    }
    setIsCreateSessionDialogOpen(true);
  };
  
  const handleEditSession = (session: Session) => {
    setEditingSession(session);
    // Find the formation
    const formation = formations.find(f => f.id === session.formation_id);
    setSelectedFormation(formation || null);
    setIsEditSessionDialogOpen(true);
  };
  
  const handleDeleteSession = async (session: Session) => {
    try {
      await sessionsApi.delete(session.id);

      // Remove the deleted session from the state
      setSessions(sessions.filter(s => s.id !== session.id));
      toast.success("Session supprimée avec succès");
    } catch (error) {
      toast.error("La suppression de la session a échoué. Veuillez réessayer.");
    }
  };

  // Current date for comparing with session dates
  const now = new Date();
  
  // Filter sessions based on tab and search term
  const filteredSessions = sessions.filter(session => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      session.nom.toLowerCase().includes(searchLower) ||
      (session.lieu && session.lieu.toLowerCase().includes(searchLower)) ||
      (session.description && session.description.toLowerCase().includes(searchLower)) ||
      (session.formation?.nom && session.formation.nom.toLowerCase().includes(searchLower));
    
    const sessionStart = new Date(session.date_debut);
    const sessionEnd = new Date(session.date_fin);
    
    switch (activeTab) {
      case "planned":
        return matchesSearch && sessionStart > now;
      case "ongoing":
        return matchesSearch && sessionStart <= now && sessionEnd >= now;
      case "completed":
        return matchesSearch && sessionEnd < now;
      case "all":
      default:
        return matchesSearch;
    }
  });

  const handleManageInscriptions = (session: Session) => {
    setSelectedSession(session);
    setIsInscriptionDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-primary">Sessions de formations</h1>

        {!isManager && (
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsImportDialogOpen(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Importer
          </Button>
          <Button onClick={handleCreateSession}>
            <CalendarPlus className="mr-2 h-4 w-4" />
            Créer une session
          </Button>
        </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Gestion des sessions</CardTitle>
        </CardHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-6 border-b">
            <TabsList>
              <TabsTrigger value="planned">Planifiées</TabsTrigger>
              <TabsTrigger value="ongoing">En cours</TabsTrigger>
              <TabsTrigger value="completed">Terminées</TabsTrigger>
              <TabsTrigger value="all">Toutes</TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6 flex items-center justify-between border-b">
            <div className="relative w-[300px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher une session..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <div>
              <span className="text-sm text-muted-foreground">
                {filteredSessions.length} session(s)
              </span>
            </div>
          </div>
          
          <TabsContent value="planned">
            <SessionList 
              sessions={filteredSessions}
              loading={loading}
              onEditSession={handleEditSession}
              onDeleteSession={handleDeleteSession}
              onManageInscriptions={handleManageInscriptions}
              isManager={isManager}
            />
          </TabsContent>
          
          <TabsContent value="ongoing">
            <SessionList 
              sessions={filteredSessions}
              loading={loading}
              onEditSession={handleEditSession}
              onDeleteSession={handleDeleteSession}
              onManageInscriptions={handleManageInscriptions}
              isManager={isManager}
            />
          </TabsContent>
          
          <TabsContent value="completed">
            <SessionList 
              sessions={filteredSessions}
              loading={loading}
              onEditSession={handleEditSession}
              onDeleteSession={handleDeleteSession}
              onManageInscriptions={handleManageInscriptions}
              isManager={isManager}
            />
          </TabsContent>
          
          <TabsContent value="all">
            <SessionList 
              sessions={filteredSessions}
              loading={loading}
              onEditSession={handleEditSession}
              onDeleteSession={handleDeleteSession}
              onManageInscriptions={handleManageInscriptions}
              isManager={isManager}
            />
          </TabsContent>
        </Tabs>
      </Card>
      
      {/* Dialog forms */}
      <SessionForm
        open={isCreateSessionDialogOpen}
        onOpenChange={setIsCreateSessionDialogOpen}
        onSuccess={fetchData}
        allFormations={formations}
      />
      
      <SessionForm
        open={isEditSessionDialogOpen}
        onOpenChange={setIsEditSessionDialogOpen}
        onSuccess={fetchData}
        formation={selectedFormation}
        editingSession={editingSession}
        allFormations={formations}
      />
      
      {/* Nouveau composant pour gérer les inscriptions */}
      {selectedSession &&  (
        <Dialog open={isInscriptionDialogOpen} onOpenChange={setIsInscriptionDialogOpen}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Gestion des inscriptions</DialogTitle>
              <DialogDescription>
                Session: {selectedSession.nom}
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-[80vh] overflow-y-auto">
              <SessionInscription session={selectedSession} />
            </div>
          </DialogContent>
        </Dialog>
      )}

      <SessionImport
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportSuccess={fetchData}
      />
    </div>
  );
}
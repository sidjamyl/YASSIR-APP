"use client";

import { useState, useEffect, use } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Loader2, Info, CheckCircle, Clock, UserCheck, BadgeCheck, XCircle, Upload, Pencil, Files } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { sessionsApi, formationsApi, fetchData } from "@/lib/api-utils";
import UpdateFormationStatus from "@/app/dashboard/employees/[id]/formations/components/update-formation-status";
import InscriptionImport from "./inscription-import";
import { SessionInscription, FormationAssignee } from "@/lib/types";
import { useSession } from "next-auth/react";
import ServiceDialog, { ServiceData } from "./service-dialog";
import AttestationManagerDialog from "@/components/training-documents/attestation-manager-dialog";

interface ManageInscriptionsProps {
  sessionId: number;
}

export default function ManageInscriptions({ sessionId }: ManageInscriptionsProps) {
  // États
  const [sessionData, setSessionData] = useState<any>(null);
  const [compatibleUsers, setCompatibleUsers] = useState<any[]>([]);
  const [inscriptions, setInscriptions] = useState<any[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingAction, setProcessingAction] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [searchUsersTerm, setSearchUsersTerm] = useState<string>("");
  const [searchInscriptionsTerm, setSearchInscriptionsTerm] = useState<string>("");
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [filteredInscriptions, setFilteredInscriptions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>("inscriptions");
  const [acceptedCount, setAcceptedCount] = useState<number>(0);
  const [formationDialogOpen, setFormationDialogOpen] = useState(false);
  const [selectedFormationAssignee, setSelectedFormationAssignee] = useState<FormationAssignee | null>(null);
  const [documentsDialogOpen, setDocumentsDialogOpen] = useState(false);
  const [selectedFormationAssigneeForDocuments, setSelectedFormationAssigneeForDocuments] = useState<FormationAssignee | null>(null);
  const [allCompatibleUsers, setAllCompatibleUsers] = useState<any[]>([]);
  const [formationStatusByInscription, setFormationStatusByInscription] = useState<Record<number, string | null>>({});
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { data: authSession } = useSession();
  const isManager = authSession?.user?.droits_id === 3;
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [selectedInscriptionForService, setSelectedInscriptionForService] = useState<any | null>(null);

  const fetchFormationAssigneeForInscription = async (inscription: SessionInscription) =>
    await fetchData<FormationAssignee>(
      `/api/sessions/${inscription.session_id}/inscriptions/${inscription.id}/formation-assignees`
    );

  const handleOpenFormationDialog = async (inscription: SessionInscription) => {
    try {
      const formationAssignee = await fetchFormationAssigneeForInscription(inscription);
      setSelectedFormationAssignee(formationAssignee);
      setFormationDialogOpen(true);
    } catch (error: any) {
      console.error("Error fetching formation assignee:", error);
      toast.error(error.data?.error || "Impossible de récupérer la formation assignée");
    }
  };

  // Calculer si la session est terminée
  const handleOpenDocumentsDialog = async (inscription: SessionInscription) => {
    try {
      const formationAssignee = await fetchFormationAssigneeForInscription(inscription);
      setSelectedFormationAssigneeForDocuments(formationAssignee);
      setDocumentsDialogOpen(true);
    } catch (error: any) {
      console.error("Error fetching formation assignee for documents:", error);
      toast.error(error.data?.error || "Impossible de rÃ©cupÃ©rer la formation liÃ©e aux attestations");
    }
  };

  const isSessionCompleted = sessionData ? new Date(sessionData.date_fin) < new Date() : false;

  // Vérifier si les inscriptions sont ouvertes
  const now = new Date();
  const inscriptionsNotYetOpen = sessionData
    ? new Date(sessionData.date_ouverture_inscription) > now
    : false;
  const inscriptionsClosed = sessionData
    ? new Date(sessionData.date_fermeture_inscription) < now
    : false;

  // Les inscriptions sont toujours modifiables (pas de restriction sur session terminée)
  const canManageInscriptions = true;

  // Fonction pour charger le statut formation assignée pour une inscription
  const fetchFormationStatus = async (inscription: any) => {
    if (!inscription.convertie_en_formation) return null;
    try {
      const formationAssignee = await fetchData<FormationAssignee>(
        `/api/sessions/${inscription.session_id}/inscriptions/${inscription.id}/formation-assignees`
      );
      return formationAssignee?.statut || null;
    } catch (e) {
      console.error("Error fetching formation status:", e);
      return null;
    }
  };

  // Chargement initial des données
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        const sessionData = await sessionsApi.getById(sessionId);

        if (sessionData.formation && !sessionData.formation.generique) {
          const postesData = await formationsApi.getPostes(sessionData.formation.id);
          sessionData.formation.postes = postesData;
        }

        setSessionData(sessionData);

        const inscriptionsData = await sessionsApi.getInscriptions(sessionId);
        setInscriptions(inscriptionsData);
        setFilteredInscriptions(inscriptionsData);

        const validatedCount = inscriptionsData.filter((inscription: any) => inscription.validee).length;
        setAcceptedCount(validatedCount);

        // Si manager, appeler la API qui retourne TOUS les employés (inscrits ou non)
        let allManagerEmployees: any[] = [];
        if (isManager && authSession?.user?.id) {
          const managerId = parseInt(authSession.user.id);

          // Appeler la API qui ne filtre PAS les utilisateurs inscrits
          const allUsersData = await sessionsApi.getAllCompatibleUsers(sessionId);

          // Filtrer par manager_id
          allManagerEmployees = allUsersData.filter(user => user.manager_id === managerId);

          // Stocker TOUS les employés du manager (pour filtrer les inscriptions)
          setAllCompatibleUsers(allManagerEmployees);
        } else {
          // Si admin, utiliser l'ancienne API (qui filtre les inscrits)
          const usersData = await sessionsApi.getCompatibleUsers(sessionId);
          setAllCompatibleUsers(usersData);
        }

        // Pour l'onglet "Gérer les inscriptions", on a toujours besoin des utilisateurs NON INSCRITS
        const usersData = await sessionsApi.getCompatibleUsers(sessionId);

        // Filtrer les utilisateurs compatibles NON INSCRITS (pour l'onglet "Gérer les inscriptions")
        const inscribedUserIds = inscriptionsData
          .filter((insc: any) => !insc.rejetee)
          .map((insc: any) => insc.utilisateur_id);

        // Filtrer par manager_id si nécessaire
        const usersToFilter = isManager && authSession?.user?.id
          ? usersData.filter(user => user.manager_id === parseInt(authSession.user.id))
          : usersData;

        const filteredUsersData = usersToFilter.filter(user => !inscribedUserIds.includes(user.id));

        setCompatibleUsers(filteredUsersData);
        setFilteredUsers(filteredUsersData);

        setSelectedUsers([]);
      } catch (error) {
        console.error("Error loading data:", error);
        toast.error("Impossible de charger les données des inscriptions. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [sessionId, isManager, authSession?.user?.id, reloadKey]);

  // Charger les statuts formation assignée pour toutes les inscriptions converties
  useEffect(() => {
    const loadFormationStatuses = async () => {
      const updates: Record<number, string | null> = {};
      await Promise.all(
        inscriptions
          .filter((insc) => insc.convertie_en_formation)
          .map(async (insc) => {
            const statut = await fetchFormationStatus(insc);
            updates[insc.id] = statut;
          })
      );
      setFormationStatusByInscription(updates);
    };
    if (inscriptions.length > 0) {
      loadFormationStatuses();
    }
  }, [inscriptions]);

  // Filtrer les utilisateurs en fonction du terme de recherche
  useEffect(() => {
    if (!compatibleUsers?.length) return;

    let filtered = [...compatibleUsers];

    if (searchUsersTerm.trim() !== "") {
      const term = searchUsersTerm.toLowerCase();
      filtered = filtered.filter(
        (user) =>
          user.nom.toLowerCase().includes(term) ||
          user.prenom.toLowerCase().includes(term) ||
          user.email?.toLowerCase().includes(term) ||
          user.matricule?.toLowerCase().includes(term)
      );
    }

    setFilteredUsers(filtered);
  }, [searchUsersTerm, compatibleUsers]);

  // Filtrer les inscriptions en fonction des utilisateurs filtrés dans l'onglet "Gérer les inscriptions"
 useEffect(() => {
    if (!inscriptions?.length) {
      setFilteredInscriptions([]);
      return;
    }

    // Si l'utilisateur est un manager, filtrer par TOUS ses employés (allCompatibleUsers)
    if (isManager && allCompatibleUsers.length > 0) {
      const allEmployeeIds = allCompatibleUsers.map(u => u.id);

      let filtered = inscriptions.filter(insc => {
        return !insc.rejetee && allEmployeeIds.includes(insc.utilisateur_id);
      });

      // Appliquer la recherche textuelle si nécessaire
      if (searchInscriptionsTerm.trim() !== "") {
        const term = searchInscriptionsTerm.toLowerCase();
        filtered = filtered.filter(
          (inscription) => {
            const utilisateur = inscription.utilisateur;
            if (!utilisateur) return false;

            return utilisateur.nom.toLowerCase().includes(term) ||
                   utilisateur.prenom.toLowerCase().includes(term) ||
                   utilisateur.email?.toLowerCase().includes(term) ||
                   utilisateur.matricule?.toLowerCase().includes(term);
          }
        );
      }

      setFilteredInscriptions(filtered);
    } else {
      // Mode ADMIN : Filtrer les inscriptions rejetées et par terme de recherche
      let filtered = inscriptions.filter(insc => !insc.rejetee);

      if (searchInscriptionsTerm.trim() !== "") {
        const term = searchInscriptionsTerm.toLowerCase();
        filtered = filtered.filter(
          (inscription) => {
            const utilisateur = inscription.utilisateur;
            if (!utilisateur) return false;

            return utilisateur.nom.toLowerCase().includes(term) ||
                   utilisateur.prenom.toLowerCase().includes(term) ||
                   utilisateur.email?.toLowerCase().includes(term) ||
                   utilisateur.matricule?.toLowerCase().includes(term);
          }
        );
      }

      setFilteredInscriptions(filtered);
    }
  }, [searchInscriptionsTerm, inscriptions, allCompatibleUsers, isManager]);


  // Gérer la sélection/désélection d'un utilisateur
  const handleToggleUser = (userId: number): void => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  // Mettre à jour les inscriptions
  const handleUpdateInscriptions = async (): Promise<void> => {
    try {
      setSubmitting(true);

      const newUsersToAdd = selectedUsers;
      const result = await sessionsApi.updateInscriptions(sessionId, newUsersToAdd);

      setInscriptions(result);
      const nonRejectedInscriptions = result.filter((insc: any) => !insc.rejetee);
      setFilteredInscriptions(nonRejectedInscriptions);

      const inscribedUserIds = nonRejectedInscriptions
        .map((insc: any) => insc.utilisateur_id);

      const updatedCompatibleUsers = allCompatibleUsers.filter(
        (user: any) => !inscribedUserIds.includes(user.id)
      );
      setCompatibleUsers(updatedCompatibleUsers);
      setFilteredUsers(updatedCompatibleUsers);

      setSelectedUsers([]);
      toast.success(`${newUsersToAdd.length} inscription${newUsersToAdd.length > 1 ? 's' : ''} ajoutée${newUsersToAdd.length > 1 ? 's' : ''} avec succès`);
    } catch (error: any) {
      console.error("Error updating inscriptions:", error);
      if (error.data?.incompatibleUsers) {
        const incompatibleUsers = error.data.incompatibleUsers;
        const userNames = incompatibleUsers
          .map((u: any) => `${u.prenom} ${u.nom} (${u.poste || "Aucun poste"})`)
          .join(", ");
        toast.error(`Certains utilisateurs n'ont pas de poste compatible: ${userNames}`);
      } else {
        toast.error(error.data?.error || "La mise à jour des inscriptions a échoué. Veuillez réessayer.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Accepter une inscription (ouvrir le dialog de services)
  const handleAcceptInscription = async (inscriptionId: number): Promise<void> => {
    if (acceptedCount >= (sessionData?.quota || 0) && !inscriptions.find(i => i.id === inscriptionId)?.validee) {
      toast.error(`Le quota de ${sessionData?.quota} participants est déjà atteint`);
      return;
    }

    const inscription = inscriptions.find(i => i.id === inscriptionId);
    if (!inscription) return;

    setSelectedInscriptionForService(inscription);
    setServiceDialogOpen(true);
  };

  // Confirmer l'acceptation avec les services
  const handleConfirmWithServices = async (services: ServiceData): Promise<void> => {
    if (!selectedInscriptionForService) return;

    try {
      setProcessingAction(selectedInscriptionForService.id);

      await sessionsApi.validateInscription(sessionId, selectedInscriptionForService.id, {
        validee: true,
        convertie_en_formation: true,
        services,
      });

      setInscriptions(prev =>
        prev.map(inscription =>
          inscription.id === selectedInscriptionForService.id
            ? { ...inscription, validee: true, convertie_en_formation: true }
            : inscription
        )
      );

      setFilteredInscriptions(prev =>
        prev.map(inscription =>
          inscription.id === selectedInscriptionForService.id
            ? { ...inscription, validee: true, convertie_en_formation: true }
            : inscription
        )
      );

      if (!inscriptions.find(i => i.id === selectedInscriptionForService.id)?.validee) {
        setAcceptedCount(prev => prev + 1);
      }

      toast.success("Inscription acceptée et formation assignée avec succès");
      setServiceDialogOpen(false);
      setSelectedInscriptionForService(null);
    } catch (error: any) {
      console.error("Error accepting inscription:", error);
      const msg = error?.data?.error || "Erreur lors de l'acceptation de l'inscription";
      toast.error(msg);
      throw error; // Re-throw pour que le dialog puisse gérer le loading
    } finally {
      setProcessingAction(null);
    }
  };

  // Rejeter une inscription
  const handleRejectInscription = async (inscriptionId: number): Promise<void> => {
    try {
      setProcessingAction(inscriptionId);
      const rejectedInscription = inscriptions.find(insc => insc.id === inscriptionId);
      const rejectedUser = rejectedInscription?.utilisateur;

      await sessionsApi.rejectInscription(sessionId, inscriptionId);

      // Décrémenter le compteur si l'inscription était validée
      if (rejectedInscription?.validee) {
        setAcceptedCount(prev => Math.max(0, prev - 1));
      }

      // Mettre à jour inscriptions, le useEffect se chargera de mettre à jour filteredInscriptions
      setInscriptions(prev => prev.filter(insc => insc.id !== inscriptionId));

      // Ajouter l'utilisateur rejeté à la liste des utilisateurs compatibles
      if (rejectedUser) {
        setCompatibleUsers(prev => [...prev, rejectedUser]);
        setFilteredUsers(prev => [...prev, rejectedUser]);
      }

      toast.success("Inscription rejetée avec succès");
    } catch (error: any) {
      console.error("Erreur lors du rejet de l'inscription:", error);
      const msg = error?.data?.error || "Erreur lors du rejet de l'inscription";
      toast.error(msg);
    } finally {
      setProcessingAction(null);
    }
  };

  // States for editing services on validated inscriptions
  const [editServiceDialogOpen, setEditServiceDialogOpen] = useState(false);
  const [editingServiceInscription, setEditingServiceInscription] = useState<any | null>(null);
  const [editServiceInitial, setEditServiceInitial] = useState<Partial<ServiceData> | undefined>(undefined);

  // Edit services for a validated inscription
  const handleEditServices = (inscription: any) => {
    const svc = inscription.services;
    setEditingServiceInscription(inscription);
    setEditServiceInitial(svc ? {
      hebergement: !!svc.hebergement,
      hebergement_montant_ht: svc.hebergement_montant_ht ?? null,
      hebergement_montant: svc.hebergement_montant ?? null,
      transport: !!svc.transport,
      transport_montant_ht: svc.transport_montant_ht ?? null,
      transport_montant: svc.transport_montant ?? null,
      restauration: !!svc.restauration,
      restauration_montant_ht: svc.restauration_montant_ht ?? null,
      restauration_montant: svc.restauration_montant ?? null,
    } : undefined);
    setEditServiceDialogOpen(true);
  };

  const handleUpdateServices = async (services: ServiceData): Promise<void> => {
    if (!editingServiceInscription) return;
    try {
      await sessionsApi.updateInscriptionServices(sessionId, editingServiceInscription.id, {
        hebergement: services.hebergement,
        hebergement_montant_ht: services.hebergement_montant_ht,
        hebergement_montant: services.hebergement_montant,
        transport: services.transport,
        transport_montant_ht: services.transport_montant_ht,
        transport_montant: services.transport_montant,
        restauration: services.restauration,
        restauration_montant_ht: services.restauration_montant_ht,
        restauration_montant: services.restauration_montant,
      });
      toast.success("Services mis à jour avec succès");
      setEditServiceDialogOpen(false);
      setEditingServiceInscription(null);
      // Refresh data
      setReloadKey(prev => prev + 1);
    } catch (error: any) {
      toast.error(error?.data?.error || "Erreur lors de la mise à jour des services");
      throw error;
    }
  };

  if (loading || !sessionData) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isFormationGeneric = sessionData.formation?.generique || false;

  const renderPostesCompatibles = () => {
    if (sessionData?.formation?.postes?.length > 0) {
      const postesNoms = sessionData.formation.postes.map((p: any) => p.poste.nom).join(", ");
      return `Cette formation est spécifique aux postes suivants : ${postesNoms}.`;
    }
    return "Seuls les employés ayant un poste compatible avec cette formation peuvent s'inscrire.";
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Gestion des inscriptions</CardTitle>
          {!isManager && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportDialogOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" />
              Importer
            </Button>
          )}
        </div>
        <CardDescription>
          {isFormationGeneric
            ? "Cette formation est générique et accepte tous les employés, peu importe leur poste."
            : renderPostesCompatibles()}
        </CardDescription>
        <div className="flex items-center space-x-2 mt-1">
          <Badge variant={acceptedCount >= sessionData.quota ? "destructive" : "outline"}>
            {acceptedCount}/{sessionData.quota} places validées
          </Badge>

          {isSessionCompleted && (
            <Badge variant="secondary" className="bg-gray-100 text-gray-600">
              Session terminée
            </Badge>
          )}

          {inscriptionsNotYetOpen && (
            <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
              Inscriptions pas encore ouvertes
            </Badge>
          )}

          {inscriptionsClosed && !isSessionCompleted && (
            <Badge variant="outline" className="bg-orange-100 text-orange-800">
              Inscriptions fermées
            </Badge>
          )}
        </div>

        {!canManageInscriptions && (
          <Alert className="mt-4">
            <Info className="h-4 w-4" />
            <AlertTitle>Modifications non autorisées</AlertTitle>
            <AlertDescription>
              {inscriptionsNotYetOpen && (
                <>
                  Les inscriptions ouvriront le{" "}
                  <strong>{new Date(sessionData.date_ouverture_inscription).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  })}</strong>
                </>
              )}
              {inscriptionsClosed && !isSessionCompleted && (
                <>
                  Les inscriptions ont fermé le{" "}
                  <strong>{new Date(sessionData.date_fermeture_inscription).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  })}</strong>
                </>
              )}
              {isSessionCompleted && (
                <>
                  Cette session est terminée depuis le{" "}
                  <strong>{new Date(sessionData.date_fin).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  })}</strong>
                </>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardHeader>

      <CardContent>
        <Tabs
          defaultValue="inscriptions"
          value={activeTab}
          onValueChange={setActiveTab}
          className="mt-4"
        >

          <TabsList className={isSessionCompleted ? "grid w-full grid-cols-1" : "grid w-full grid-cols-2"}>
            <TabsTrigger value="inscriptions">
              Liste des inscriptions
              {filteredInscriptions.length > 0 && (
                <Badge variant="secondary" className="ml-2">{filteredInscriptions.length}</Badge>
              )}
            </TabsTrigger>
            {/* Onglet "Gérer les inscriptions" toujours accessible */}
            <TabsTrigger value="manage">
              Gérer les inscriptions
            </TabsTrigger>
          </TabsList>

          {/* Tab: Liste des inscriptions */}
          {true && (
          <TabsContent value="inscriptions" className="mt-4">
            <div className="flex items-center mb-4">
              <Search className="h-4 w-4 mr-2 text-muted-foreground" />
              <Input
                placeholder="Rechercher un inscrit..."
                value={searchInscriptionsTerm}
                onChange={(e) => setSearchInscriptionsTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>

            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Matricule</TableHead>
                    <TableHead>Poste actuel</TableHead>
                    <TableHead>Date d'inscription</TableHead>
                    <TableHead>Statut inscription</TableHead>
                    <TableHead>Statut formation</TableHead>
                    <TableHead>Présences</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInscriptions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-4">
                        {searchInscriptionsTerm
                          ? "Aucun résultat trouvé"
                          : "Aucune inscription pour cette session"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInscriptions
                      .filter(inscription => !inscription.rejetee)
                      .map((inscription) => {
                        const currentPoste = inscription.utilisateur?.mobilites?.[0]?.poste;
                        const statutFormation = formationStatusByInscription[inscription.id];

                        // Badge statut inscription
                        const badgeInscription = !inscription.validee ? (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                            <Clock className="h-3 w-3 mr-1" /> En attente
                          </Badge>
                        ) : (
                          <Badge variant="default" className="bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" /> Validée
                          </Badge>
                        );

                        // Badge statut formation assignée
                        let badgeFormation = null;
                        if (inscription.convertie_en_formation) {
                          if (!statutFormation) {
                            badgeFormation = (
                              <Badge className="bg-gray-100 text-gray-400">
                                Chargement...
                              </Badge>
                            );
                          } else {
                            switch (statutFormation) {
                              case "non_faite":
                                badgeFormation = (
                                  <Badge className="bg-gray-100 text-gray-800">
                                    Non commencée
                                  </Badge>
                                );
                                break;
                              case "en_cours":
                                badgeFormation = (
                                  <Badge className="bg-blue-100 text-blue-800">
                                    En cours
                                  </Badge>
                                );
                                break;
                              case "completee":
                                badgeFormation = (
                                  <Badge className="bg-green-100 text-green-800">
                                    Complétée
                                  </Badge>
                                );
                                break;
                              default:
                                badgeFormation = (
                                  <Badge className="bg-gray-100 text-gray-800">
                                    {statutFormation}
                                  </Badge>
                                );
                            }
                          }
                        } else {
                          badgeFormation = (
                            <Badge variant="outline" className="bg-gray-50 text-gray-500">
                              Non assignée
                            </Badge>
                          );
                        }

                        return (
                          <TableRow key={inscription.id}>
                            <TableCell>
                              {inscription.utilisateur && (
                                <>{inscription.utilisateur.prenom} {inscription.utilisateur.nom}</>
                              )}
                            </TableCell>
                            <TableCell>{inscription.utilisateur?.matricule}</TableCell>
                            <TableCell>
                              {currentPoste?.nom || "Aucun poste assigné"}
                            </TableCell>
                            <TableCell>
                              {new Date(inscription.date_inscription).toLocaleDateString("fr-FR")}
                            </TableCell>
                            <TableCell>{badgeInscription}</TableCell>
                            <TableCell>{badgeFormation}</TableCell>
                            <TableCell>
                              {(() => {
                                const pres = inscription.presences || [];
                                if (pres.length === 0) return <span className="text-muted-foreground text-xs">—</span>;
                                const total = pres.length;
                                const presentCount = pres.filter((p: any) => p.present).length;
                                const absentCount = total - presentCount;
                                const allAbsent = presentCount === 0;
                                return (
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-xs">{presentCount}/{total} présent(s)</span>
                                    {allAbsent && (
                                      <Badge variant="destructive" className="text-xs">Absent total</Badge>
                                    )}
                                    {absentCount > 0 && !allAbsent && (
                                      <span className="text-xs text-orange-600">{absentCount} absence(s)</span>
                                    )}
                                  </div>
                                );
                              })()}
                            </TableCell>
                            <TableCell className="text-right">
                              {!inscription.validee &&   !inscription.rejetee ? (
                                <div className={`flex justify-end gap-2 ${!canManageInscriptions ? 'opacity-50' : ''}`}>
                                  {!isManager && (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleAcceptInscription(inscription.id)}
                                    disabled={
                                      !canManageInscriptions ||
                                      processingAction === inscription.id ||
                                      acceptedCount >= sessionData.quota
                                    }
                                    className="h-8"
                                    title={
                                      !canManageInscriptions
                                        ? inscriptionsNotYetOpen
                                          ? "Les inscriptions ne sont pas encore ouvertes"
                                          : inscriptionsClosed
                                          ? "Les inscriptions sont fermées"
                                          : "La session est terminée"
                                        : acceptedCount >= sessionData.quota
                                        ? "Quota atteint"
                                        : "Accepter cette inscription"
                                    }
                                  >
                                    {processingAction === inscription.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                    ) : (
                                      <BadgeCheck className="h-3 w-3 mr-1" />
                                    )}
                                    Accepter & Assigner
                                  </Button>
                                )}
                                {!isManager && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleRejectInscription(inscription.id)}
                                    disabled={
                                      !canManageInscriptions ||
                                      processingAction === inscription.id
                                    }
                                    className="h-8"
                                    title={
                                      !canManageInscriptions
                                        ? inscriptionsNotYetOpen
                                          ? "Les inscriptions ne sont pas encore ouvertes"
                                          : inscriptionsClosed
                                          ? "Les inscriptions sont fermées"
                                          : "La session est terminée"
                                        : "Rejeter cette inscription"
                                    }
                                  >
                                    {processingAction === inscription.id  ? (
                                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                    ) : (
                                      <XCircle className="h-3 w-3 mr-1" />
                                    )}
                                    Rejeter
                                  </Button>
                                )}
                                </div>
                              ) : (
                                // Actions for validated inscriptions
                                <div className="flex justify-end gap-2">
                                  {inscription.convertie_en_formation && statutFormation !== "completee" && !isManager && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleOpenFormationDialog(inscription)}
                                    >
                                      Modifier le statut
                                    </Button>
                                  )}
                                  {inscription.convertie_en_formation && !isManager && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleOpenDocumentsDialog(inscription)}
                                    >
                                      <Files className="h-3 w-3 mr-1" />
                                      Attestations
                                    </Button>
                                  )}
                                  {inscription.validee && !isManager && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleEditServices(inscription)}
                                    >
                                      <Pencil className="h-3 w-3 mr-1" />
                                      Services
                                    </Button>
                                  )}
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                  )}
                </TableBody>
              </Table>
            </div>

            {acceptedCount >= sessionData.quota && (
              <Alert className="mt-4" variant="destructive">
                <Info className="h-4 w-4" />
                <AlertTitle>Quota atteint</AlertTitle>
                <AlertDescription>
                  Le quota de {sessionData.quota} participants validés pour cette session est atteint.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>)}

          {/* Tab: Gérer les inscriptions (toujours accessible) */}
          <TabsContent value="manage" className="mt-4">
              {!canManageInscriptions && (
                <Alert className="mb-4" variant="destructive">
                  <Info className="h-4 w-4" />
                  <AlertTitle>Modifications temporairement indisponibles</AlertTitle>
                  <AlertDescription>
                    {inscriptionsNotYetOpen && (
                      <>
                        Vous ne pouvez pas ajouter d'inscriptions avant le{" "}
                        <strong>{new Date(sessionData.date_ouverture_inscription).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}</strong>
                      </>
                    )}
                    {inscriptionsClosed && (
                      <>
                        La période d'inscription s'est terminée le{" "}
                        <strong>{new Date(sessionData.date_fermeture_inscription).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}</strong>
                      </>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <div className={!canManageInscriptions ? 'opacity-50 pointer-events-none' : ''}>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-muted-foreground">
                    {filteredUsers.length} employé(s) compatibles disponibles à inscrire
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedUsers.length} nouvel(les) employé(s) sélectionné(s)
                  </p>
                </div>

                <div className="flex items-center mb-4">
                  <Search className="h-4 w-4 mr-2 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher un employé..."
                    value={searchUsersTerm}
                    onChange={(e) => setSearchUsersTerm(e.target.value)}
                    className="max-w-sm"
                    disabled={!canManageInscriptions}
                  />
                </div>

                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12"></TableHead>
                        <TableHead>Nom</TableHead>
                        <TableHead>Matricule</TableHead>
                        <TableHead>Poste actuel</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">
                            {searchUsersTerm
                              ? "Aucun résultat trouvé"
                              : "Aucun employé compatible disponible à inscrire"}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredUsers.map((user) => {
                          const currentMobilite = user.mobilites?.[0];
                          const currentPoste = currentMobilite?.poste;
                          const isInactive = user.actif === false;

                          return (
                            <TableRow key={user.id} className={isInactive ? "bg-slate-50 opacity-75" : ""}>
                              <TableCell>
                                <Checkbox
                                  checked={selectedUsers.includes(user.id)}
                                  onCheckedChange={() => handleToggleUser(user.id)}
                                  disabled={!canManageInscriptions}
                                />
                              </TableCell>
                              <TableCell>
                                {user.prenom} {user.nom}
                                {isInactive && (
                                  <span className="ml-2 text-xs text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded">Inactif</span>
                                )}
                              </TableCell>
                              <TableCell>{user.matricule}</TableCell>
                              <TableCell>
                                {currentPoste?.nom || "Aucun poste assigné"}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>

                <div className="flex justify-end mt-4">
                  <Button
                    onClick={handleUpdateInscriptions}
                    disabled={!canManageInscriptions || submitting || selectedUsers.length === 0}
                    title={
                      !canManageInscriptions
                        ? inscriptionsNotYetOpen
                          ? "Les inscriptions ne sont pas encore ouvertes"
                          : "Les inscriptions sont fermées"
                        : selectedUsers.length === 0
                        ? "Sélectionnez au moins un employé"
                        : "Ajouter les inscriptions sélectionnées"
                    }>
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Ajout en cours...
                      </>
                    ) : (
                      `Ajouter ${selectedUsers.length} inscription${selectedUsers.length > 1 ? 's' : ''}`
                    )}
                  </Button>
                </div>
              </div>
            </TabsContent>
        </Tabs>
      </CardContent>

      {/* Dialog pour mettre à jour le statut de la formation */}
      {formationDialogOpen && selectedFormationAssignee && (
        <UpdateFormationStatus
          open={formationDialogOpen}
          onOpenChange={(open) => {
            setFormationDialogOpen(open);
            if (!open) {
              setSelectedFormationAssignee(null);
              // Recharger les statuts après modification
              const loadFormationStatuses = async () => {
                const updates: Record<number, string | null> = {};
                await Promise.all(
                  inscriptions
                    .filter((insc) => insc.convertie_en_formation)
                    .map(async (insc) => {
                      const statut = await fetchFormationStatus(insc);
                      updates[insc.id] = statut;
                    })
                );
                setFormationStatusByInscription(updates);
              };
              loadFormationStatuses();
            }
          }}
          formation={selectedFormationAssignee}
          onSuccess={() => {
            // Recharger les statuts après succès
            const loadFormationStatuses = async () => {
              const updates: Record<number, string | null> = {};
              await Promise.all(
                inscriptions
                  .filter((insc) => insc.convertie_en_formation)
                  .map(async (insc) => {
                    const statut = await fetchFormationStatus(insc);
                    updates[insc.id] = statut;
                  })
              );
              setFormationStatusByInscription(updates);
            };
            loadFormationStatuses();

            setFormationDialogOpen(false);
            setSelectedFormationAssignee(null);
            toast.success("Statut de la formation mis à jour avec succès");
          }}
        />
      )}

      {/* Dialog pour importer des inscriptions via Excel */}
      <InscriptionImport
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        sessionId={sessionId}
        onImportSuccess={() => setReloadKey(prev => prev + 1)}
      />

      {/* Dialog pour définir les services lors de l'acceptation */}
      <AttestationManagerDialog
        open={documentsDialogOpen}
        onOpenChange={(open) => {
          setDocumentsDialogOpen(open);
          if (!open) {
            setSelectedFormationAssigneeForDocuments(null);
          }
        }}
        formationAssigneeId={selectedFormationAssigneeForDocuments?.id ?? null}
        formationLabel={selectedFormationAssigneeForDocuments?.formation?.nom || "cette formation"}
        employeeLabel={
          selectedFormationAssigneeForDocuments?.utilisateur
            ? `${selectedFormationAssigneeForDocuments.utilisateur.prenom} ${selectedFormationAssigneeForDocuments.utilisateur.nom}`
            : undefined
        }
        onDocumentsChange={(updatedDocuments) => {
          setSelectedFormationAssigneeForDocuments((currentFormation) =>
            currentFormation ? { ...currentFormation, attestation_documents: updatedDocuments } : currentFormation
          );
        }}
      />

      <ServiceDialog
        open={serviceDialogOpen}
        onOpenChange={setServiceDialogOpen}
        onConfirm={handleConfirmWithServices}
        employeeName={
          selectedInscriptionForService
            ? `${selectedInscriptionForService.utilisateur?.prenom} ${selectedInscriptionForService.utilisateur?.nom}`
            : ""
        }
      />

      {/* Dialog pour éditer les services d'une inscription validée */}
      <ServiceDialog
        open={editServiceDialogOpen}
        onOpenChange={setEditServiceDialogOpen}
        onConfirm={handleUpdateServices}
        employeeName={
          editingServiceInscription
            ? `${editingServiceInscription.utilisateur?.prenom} ${editingServiceInscription.utilisateur?.nom}`
            : ""
        }
        initialServices={editServiceInitial}
        mode="edit"
      />
    </Card>
  );
}

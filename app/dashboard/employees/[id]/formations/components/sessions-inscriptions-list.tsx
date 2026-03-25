"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, AlertCircle, ClipboardEdit, Pencil } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SessionInscription } from "@/lib/types";
import { sessionsApi, usersApi } from "@/lib/api-utils";
import ManageInscriptionDialog from "./manage-inscription-dialog";
import ServiceDialog, { ServiceData } from "@/app/dashboard/sessions/[id]/components/service-dialog";
import { useSession } from "next-auth/react";


interface SessionsInscriptionsListProps {
  employeeId: string;
}

export default function SessionsInscriptionsList({ employeeId }: SessionsInscriptionsListProps) {

  const { data: authSession } = useSession();
  const isManager = authSession?.user?.droits_id === 3;

  const [inscriptions, setInscriptions] = useState<SessionInscription[]>([]);
  const [filteredInscriptions, setFilteredInscriptions] = useState<SessionInscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);
  const [selectedInscription, setSelectedInscription] = useState<SessionInscription | null>(null);
  const [editServiceDialogOpen, setEditServiceDialogOpen] = useState(false);
  const [editingServiceInscription, setEditingServiceInscription] = useState<SessionInscription | null>(null);
  const [editServiceInitial, setEditServiceInitial] = useState<Partial<ServiceData> | undefined>(undefined);
  
  const fetchInscriptions = async () => {
    try {
      setLoading(true);
      // Utiliser l'API pour récupérer les inscriptions de l'utilisateur
      const data = await usersApi.getUserInscriptions(employeeId);
      setInscriptions(data);
      setFilteredInscriptions(data);
    } catch (error) {
      console.error("Error fetching session inscriptions:", error);
      toast.error("Impossible de charger les inscriptions aux sessions de cet employé. Veuillez actualiser la page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInscriptions();
  }, [employeeId]);

  // Filter inscriptions when search term changes
  useEffect(() => {
    if (!inscriptions.length) return;
    
    const term = searchTerm.toLowerCase().trim();
    
    if (!term) {
      setFilteredInscriptions(inscriptions);
      return;
    }
    
    const filtered = inscriptions.filter(inscription => {
      const sessionName = inscription.session?.nom?.toLowerCase() || "";
      const formationName = inscription.session?.formation?.nom?.toLowerCase() || "";
      
      return (
        sessionName.includes(term) || 
        formationName.includes(term)
      );
    });
    
    setFilteredInscriptions(filtered);
  }, [searchTerm, inscriptions]);

  const handleManageInscription = (inscription: SessionInscription) => {
    setSelectedInscription(inscription);
    setIsManageDialogOpen(true);
  };

  const handleEditServices = (inscription: SessionInscription) => {
    const svc = (inscription as any).services;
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
      await sessionsApi.updateInscriptionServices(
        editingServiceInscription.session_id,
        editingServiceInscription.id,
        {
          hebergement: services.hebergement,
          hebergement_montant_ht: services.hebergement_montant_ht,
          hebergement_montant: services.hebergement_montant,
          transport: services.transport,
          transport_montant_ht: services.transport_montant_ht,
          transport_montant: services.transport_montant,
          restauration: services.restauration,
          restauration_montant_ht: services.restauration_montant_ht,
          restauration_montant: services.restauration_montant,
        }
      );
      toast.success("Services mis \u00e0 jour avec succ\u00e8s");
      setEditServiceDialogOpen(false);
      setEditingServiceInscription(null);
      fetchInscriptions();
    } catch (error: any) {
      toast.error(error?.data?.error || "Erreur lors de la mise \u00e0 jour des services");
      throw error;
    }
  };

  const getStatusBadge = (inscription: SessionInscription) => {
    if (inscription.validee && inscription.convertie_en_formation) {
      return <Badge variant="default">Validée & Convertie</Badge>;
    } else if (inscription.validee) {
      return <Badge variant="default">Validée</Badge>;
    } else {
      return <Badge variant="outline">En attente</Badge>;
    }
  };

  // Helper function to safely format dates
  const formatDate = (dateValue: string | Date | undefined): string => {
    if (!dateValue) return "Date non définie";
    try {
      return new Date(dateValue).toLocaleDateString("fr-FR");
    } catch (error) {
      console.error("Error formatting date:", error);
      return "Date invalide";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="ml-2">Chargement des inscriptions...</p>
      </div>
    );
  }

  if (inscriptions.length === 0) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Cet employé n'a pas encore d'inscriptions à des sessions de formation
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Search className="h-4 w-4 mr-2 text-muted-foreground" />
          <Input
            placeholder="Rechercher une inscription..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-[300px]"
          />
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">
            {filteredInscriptions.length} inscription(s)
          </span>
        </div>
      </div>

      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Session</TableHead>
              <TableHead>Formation</TableHead>
              <TableHead>Période</TableHead>
              <TableHead>Date d'inscription</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInscriptions.filter(inscription => !inscription.rejetee).length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  {searchTerm ? "Aucun résultat ne correspond à votre recherche" : "Aucune inscription"}
                </TableCell>
              </TableRow>
            ) : (
              filteredInscriptions
                .filter(inscription => !inscription.rejetee)
                .map((inscription) => (
                  <TableRow key={inscription.id}>
                    <TableCell className="font-medium">{inscription.session?.nom}</TableCell>
                    <TableCell>{inscription.session?.formation?.nom}</TableCell>
                    <TableCell>
                      <div className="whitespace-nowrap">
                        {inscription.session?.date_debut ? formatDate(inscription.session.date_debut) : "Non définie"} → {" "}
                        {inscription.session?.date_fin ? formatDate(inscription.session.date_fin) : "Non définie"}
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(inscription.date_inscription)}</TableCell>
                    <TableCell>{getStatusBadge(inscription)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {/* N'affiche le bouton que si l'inscription n'est PAS validée */}
                        {!inscription.validee && !isManager && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleManageInscription(inscription)}
                          >
                            <ClipboardEdit className="h-4 w-4" />
                          </Button>
                        )}
                        {/* Bouton éditer services pour inscriptions validées */}
                        {inscription.validee && !isManager && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditServices(inscription)}
                            title="Éditer les services"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedInscription && (
        <ManageInscriptionDialog
          open={isManageDialogOpen}
          onOpenChange={setIsManageDialogOpen}
          inscription={selectedInscription}
          onSuccess={fetchInscriptions}
        />
      )}

      {/* Dialog pour éditer les services */}
      <ServiceDialog
        open={editServiceDialogOpen}
        onOpenChange={setEditServiceDialogOpen}
        onConfirm={handleUpdateServices}
        employeeName={
          editingServiceInscription?.session?.nom || ""
        }
        initialServices={editServiceInitial}
        mode="edit"
      />
    </div>
  );
}

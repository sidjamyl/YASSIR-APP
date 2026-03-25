"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Formation, Poste } from "@/lib/types";
import { formationsApi, postesApi, formationsAssigneesApi } from "@/lib/api-utils";
import { handleCatchError } from "@/lib/toast-utils";
import FormationList from "./components/formation-list";
import FormationForm from "./components/formation-form";
import SessionForm from "../sessions/components/session-form";
import FormationImport from "./components/formation-import";
import ValidationPage from "./validation/page";

export default function FormationsPage() {
  const { data: session } = useSession();
  const isManager = session?.user?.droits_id === 3;
  const isAdmin = session?.user?.droits_id === 1;
  
  const [formations, setFormations] = useState<Formation[]>([]);
  const [postes, setPostes] = useState<Poste[]>([]);
  const [formationsToValidate, setFormationsToValidate] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [validationSearchTerm, setValidationSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("liste");
  
  // State for dialog management
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);  const [isCreateSessionDialogOpen, setIsCreateSessionDialogOpen] = useState(false);
  const [editingFormation, setEditingFormation] = useState<Formation | null>(null);
  const [selectedFormation, setSelectedFormation] = useState<Formation | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch formations with their associated positions
      const formationsData = await formationsApi.getAll();
      setFormations(formationsData);

      // Fetch positions
      const postesData = await postesApi.getAll();
      setPostes(postesData);

      // Fetch formations pending validation only if user is a manager
      if (isManager) {
        try {
          const toValidateData = await formationsAssigneesApi.getPending();
          setFormationsToValidate(toValidateData);
        } catch {
          // Silently handle - original code only set data if response was ok
        }
      }
    } catch (error) {
      handleCatchError(error, "Impossible de charger les formations et leurs données associées");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFormation = () => {
    setIsAddDialogOpen(true);
  };

  const handleEditFormation = (formation: Formation) => {
    setEditingFormation(formation);
    setIsEditDialogOpen(true);
  };
  const handleCreateSession = (formation: Formation) => {
    // First set the selected formation
    setSelectedFormation(formation);
    // Then open the dialog in the next tick to avoid concurrent state updates
    setTimeout(() => {
      setIsCreateSessionDialogOpen(true);
    }, 0);
  };

  const handleDeleteFormation = async (formation: Formation) => {
    try {
      await formationsApi.delete(formation.id);
      toast.success("Formation supprimée avec succès");
      fetchData();
    } catch (error: any) {
      if (error.data?.message) {
        toast.error(`${error.data.message || "La suppression de la formation a échoué. Veuillez réessayer."}`);
      } else {
        handleCatchError(error, "La suppression de la formation a échoué");
      }
    }
  };

  const handleValidateFormation = async (id: number) => {
    try {
      await formationsAssigneesApi.valider(id, {
        valide_par_manager: "validee",
        competence_acquise: "validee",
      });
      toast.success("Formation validée avec succès");
      setFormationsToValidate(prev => prev.filter(f => f.id !== id));
    } catch (error: any) {
      if (error.data?.message) {
        toast.error(`${error.data.message || "La validation de la formation a échoué. Veuillez réessayer."}`);
      } else {
        handleCatchError(error, "La validation de la formation a échoué");
      }
    }
  };

  // Filter formations based on search term
  const filteredFormations = formations.filter(formation =>
    formation.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    formation.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (formation.postes && Array.isArray(formation.postes) && formation.postes.some(fp => 
      fp.poste && fp.poste.nom && fp.poste.nom.toLowerCase().includes(searchTerm.toLowerCase())
    ))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-primary">Formations</h1>
        <p className="text-muted-foreground">Gérez les formations disponibles dans votre entreprise</p>
      </div>

      <Tabs defaultValue={session?.user?.droits_id === 3 ? "validation" : "liste"}>
        <TabsList>
          {isAdmin && (
            <TabsTrigger value="liste">Liste des formations</TabsTrigger>
          )}
          <TabsTrigger value="validation">
            Validation des compétences
          </TabsTrigger>
        </TabsList>
        <div className="mt-6">
          {isAdmin && (
          <TabsContent value="liste">
            <Card>
              <CardHeader>
                <CardTitle>Formations disponibles</CardTitle>
                <CardDescription>
                  Liste de toutes les formations disponibles dans votre entreprise
                </CardDescription>
              </CardHeader>
              <FormationList
                formations={filteredFormations}
                postes={postes}
                loading={loading}
                onAddFormation={handleAddFormation}
                onEditFormation={handleEditFormation}
                onDeleteFormation={handleDeleteFormation}
                onCreateSession={handleCreateSession}
                onImportFormation={() => setIsImportDialogOpen(true)}
              />
            </Card>
          </TabsContent>
          )}
  
          {(isManager || isAdmin) && (
            <TabsContent value="validation">
              <ValidationPage/>
            </TabsContent>
          )}
        </div>
      </Tabs>

      {/* Dialogs */}
      <FormationForm
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={fetchData}
        postes={postes}
        editingFormation={null}
      />
      
      <FormationForm
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSuccess={fetchData}
        postes={postes}
        editingFormation={editingFormation}
      />
        {isCreateSessionDialogOpen && selectedFormation && (
        <SessionForm
          open={isCreateSessionDialogOpen}
          onOpenChange={(open) => {
            setIsCreateSessionDialogOpen(open);
            if (!open) {
              // Clear selected formation when closing the dialog
              setSelectedFormation(null);
            }
          }}
          onSuccess={fetchData}
          formation={selectedFormation}
        />
      )}

      <FormationImport
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportSuccess={fetchData}
      />
    </div>
  );
}


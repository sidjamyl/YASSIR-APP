"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Loader2, BookOpen, GraduationCap, PenSquare, Calendar, Plus } from "lucide-react";
import { Formation } from "@/lib/types";
import { formationsApi, postesApi } from "@/lib/api-utils";
import FormationForm from "../components/formation-form";
import FormationSessions from "./components/formation-sessions";
import SessionForm from "../../sessions/components/session-form";


export default function FormationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [formation, setFormation] = useState<Formation | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("details");
  const [isEditFormationDialogOpen, setIsEditFormationDialogOpen] = useState(false);
  const [isCreateSessionDialogOpen, setIsCreateSessionDialogOpen] = useState(false);
  const [postes, setPostes] = useState<any[]>([]);

  useEffect(() => {
    fetchFormationDetails();
    fetchPostes();
  }, [params.id]);

  const fetchFormationDetails = async () => {
    try {
      setLoading(true);
      const data = await formationsApi.getById(params.id as string);
      setFormation(data);
    } catch (error) {
      toast.error("Impossible de charger les détails de la formation. Vérifiez votre connexion et actualisez la page.");
    } finally {
      setLoading(false);
    }
  };

  const fetchPostes = async () => {
    try {
      const data = await postesApi.getAll();
      setPostes(data);
    } catch (error) {
      // Silently handle postes fetch failure
    }
  };

  const handleEditFormation = () => {
    setIsEditFormationDialogOpen(true);
  };

  const handleCreateSession = () => {
    setIsCreateSessionDialogOpen(true);
  };

  const handleRefresh = () => {
    fetchFormationDetails();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement des détails de la formation...</span>
      </div>
    );
  }

  if (!formation) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-2xl font-bold mb-4">Formation non trouvée</h2>
        <Button onClick={() => router.push('/dashboard/formations')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour à la liste des formations
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Button variant="ghost" onClick={() => router.push('/dashboard/formations')} className="mb-2">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour à la liste
          </Button>
          <h1 className="text-3xl font-bold">{formation.nom}</h1>
          <div className="flex items-center mt-2 gap-2">
            <Badge variant={formation.generique ? "secondary" : "outline"}>
              {formation.generique ? "Formation générique" : "Formation spécifique"}
            </Badge>
            <Badge variant={formation.obligatoire ? "default" : "outline"}>
              {formation.obligatoire ? "Obligatoire" : "Optionnelle"}
            </Badge>
            <Badge variant={formation.type === "interne" ? "outline" : "secondary"}>
              {formation.type === "interne" ? "Formation interne" : "Formation externe"}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleEditFormation}>
            <PenSquare className="mr-2 h-4 w-4" />
            Modifier
          </Button>
          <Button onClick={() => router.push("/dashboard/sessions")}>
            <Calendar className="mr-2 h-4 w-4" />
            Créer une session
          </Button>
        </div>
      </div>

      <Separator />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="details">
            <BookOpen className="mr-2 h-4 w-4" />
            Détails
          </TabsTrigger>
          <TabsTrigger value="sessions">
            <Calendar className="mr-2 h-4 w-4" />
            Sessions
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <GraduationCap className="mr-2 h-5 w-5" />
                  Détails de la formation
                </CardTitle>
                <CardDescription>
                  Informations générales sur cette formation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-muted-foreground">
                    {formation.description || "Aucune description fournie"}
                  </p>
                </div>

                {!formation.generique && formation.postes && formation.postes.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Postes associés</h3>
                    <div className="flex flex-wrap gap-2">
                      {formation.postes.map((fp) => (
                        <Badge key={fp.id} variant="secondary">
                          {fp.poste?.nom || `Poste #${fp.poste_id}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sessions">
            <FormationSessions 
              formationId={parseInt(params.id as string)} 
              onCreateSession={handleCreateSession}
            />
          </TabsContent>
        </div>
      </Tabs>

      {/* Dialogs */}
      <FormationForm
        open={isEditFormationDialogOpen}
        onOpenChange={setIsEditFormationDialogOpen}
        onSuccess={handleRefresh}
        postes={postes}
        editingFormation={formation}
      />
      
      <SessionForm
        open={isCreateSessionDialogOpen}
        onOpenChange={setIsCreateSessionDialogOpen}
        onSuccess={handleRefresh}
        formation={formation}
      />
    </div>
  );
}
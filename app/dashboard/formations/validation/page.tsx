"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormationAssignee } from "@/lib/types";
import { formationsAssigneesApi } from "@/lib/api-utils";
import { toast } from "sonner";
import ValidationTable from "./components/validation-table";
import { handleCatchError } from "@/lib/toast-utils";

export default function ValidationPage() {
  const router = useRouter();
  const [formationsToValidate, setFormationsToValidate] = useState<FormationAssignee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await formationsAssigneesApi.getPending();
        setFormationsToValidate(data);
      } catch (error) {
        handleCatchError(error, "Impossible de charger les formations en attente de validation");
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  const handleValidateFormation = (id: number, joursRestants: number, etat: "validee" | "rejetee") => {
    // Retirer la formation de la liste (l'appel API est déjà fait par le composant enfant)
    setFormationsToValidate((prev) => 
      prev.filter((formation) => formation.id !== id)
    );
    
    toast.success(etat === "validee" ? "Formation validée avec succès" : "Formation rejetée avec succès");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          
          <h1 className="text-2xl font-bold">Validation des compétences</h1>
        </div>
      </div>
      
      <Separator />
      
      <Card>
        <CardHeader>
          <CardTitle>Formations à valider</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ValidationTable 
            formationsToValidate={formationsToValidate}
            onValidate={handleValidateFormation}
            loading={loading}
          />
        </CardContent>
      </Card>
    </div>
  );
}

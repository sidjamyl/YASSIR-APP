"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, PlusCircle, CalendarRange, BookOpen } from "lucide-react";
import { usersApi } from "@/lib/api-utils";
import { Utilisateur } from "@/lib/types";
import AssignedFormationsList from "./components/assigned-formations-list";
import SessionsInscriptionsList from "./components/sessions-inscriptions-list";
import LoadingState from "./components/loading-state";
import AssignFormationDialog from "./components/assign-formation-dialog";
import { useSession } from "next-auth/react";

export default function EmployeeFormationsPage() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.id as string;
  
  const [employee, setEmployee] = useState<Utilisateur | null>(null);
  const [loading, setLoading] = useState(true);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
   const { data: authSession } = useSession();

  const isManager = authSession?.user?.droits_id === 3;
  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        setLoading(true);
        // Correction : assure que l'ID est bien un nombre
        const idNum = Number(employeeId);
        if (!idNum || isNaN(idNum)) {
          setEmployee(null);
          toast.error("L'identifiant de l'employé est invalide. Vérifiez l'URL ou retournez à la liste des employés.");
          return;
        }
        const userData = await usersApi.getById(idNum);
        // API may wrap response as { utilisateur: ... } or return directly
        setEmployee((userData as any).utilisateur || userData || null);
      } catch (error) {
        console.error("Error fetching employee:", error);
        setEmployee(null);
        toast.error("Impossible de charger les données de l'employé. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    };

    fetchEmployee();
  }, [employeeId]);

  if (loading) {
    return <LoadingState />;
  }

  if (!employee) {
    return (
      <div className="container py-10">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour
          </Button>
        </div>
        <div className="flex justify-center items-center h-64">
          <p className="text-muted-foreground">Employé non trouvé</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" onClick={() => router.back()} className="p-0 h-8">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Retour
            </Button>
          </div>
          <h1 className="text-3xl font-bold">
            Formations de {employee.prenom} {employee.nom}
          </h1>
          <p className="text-muted-foreground mt-2">
            Gérez les formations et inscriptions de l'employé
          </p>
        </div>
        
      </div>

      <Separator className="mb-6" />

      <Tabs defaultValue="formations" className="space-y-6">
        <TabsList>
          <TabsTrigger value="formations" className="flex items-center">
            <BookOpen className="h-4 w-4 mr-2" />
            Formations assignées
          </TabsTrigger>
         
          <TabsTrigger value="inscriptions" className="flex items-center">
            <CalendarRange className="h-4 w-4 mr-2" />
            Inscriptions aux sessions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="formations" className="space-y-4">
          <AssignedFormationsList employeeId={employeeId} />
        </TabsContent>

        <TabsContent value="inscriptions" className="space-y-4">
          <SessionsInscriptionsList employeeId={employeeId} />
        </TabsContent>
      </Tabs>

      {/* Dialog pour assigner une formation */}
      <AssignFormationDialog
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        employeeId={parseInt(employeeId)}
        onAssignSuccess={() => {
          // Reload the assigned formations list after a successful assignment
          toast.success("Formation assignée avec succès");
        }}
      />
    </div>
  );
}

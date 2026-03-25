"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Separator } from "@/components/ui/separator";
import EmployeeList from "./components/employee-list";
import EmployeeForm from "./components/employee-form";
import EmployeeEditForm from "./components/employee-edit-form";
import EmployeeImport from "./components/employee-import";
import { Utilisateur } from "@/lib/types";
import { usersApi } from "@/lib/api-utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet, Upload, UserPlus } from "lucide-react";

export default function EmployeesPage() {
  const { data: authSession } = useSession();
  const isManager = authSession?.user?.droits_id === 3;
  const [employees, setEmployees] = useState<Utilisateur[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Utilisateur | null>(null);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const data = await usersApi.getAll();
      setEmployees(data);
    } catch (error) {
      console.error("Error fetching employees:", error);
      toast.error("Impossible de charger la liste des employés. Vérifiez votre connexion et actualisez la page.");
    } finally {
      setLoading(false);
    }
  };

  // Make this more robust with a stronger refresh
  const handleFormSuccess = () => {
    // Force a complete refresh
    setTimeout(() => {
      fetchEmployees();
    }, 300); // Small delay to ensure server-side processing is complete
  };

  const handleAddEmployee = () => {
    setIsAddDialogOpen(true);
  };

  const handleEditEmployee = (employee: Utilisateur) => {
    setEditingEmployee(employee);
    setIsEditDialogOpen(true);
  };

  const handleImportEmployees = () => {
    setIsImportDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-bold">Employés</h1>
        <Separator className="my-6" />
        <div className="flex justify-center items-center h-64">
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-primary">Employés</h1>
          <p className="text-muted-foreground mt-2">
            Gérez les employés et leurs informations personnelles.
          </p>
        </div>
        <div className="flex gap-2">
          {!isManager && (
          <Button variant="outline" onClick={handleImportEmployees}>
            <Upload className="h-4 w-4 mr-2" />
            Importer
          </Button>
          )}
        </div>
      </div>
      
      <Separator className="my-6" />
      
      <EmployeeList 
        employees={employees} 
        onAddEmployee={handleAddEmployee}
        onEditEmployee={handleEditEmployee}
      />
      
      <EmployeeForm 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleFormSuccess}
      />
      
      {editingEmployee && (
        <EmployeeEditForm
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          onSuccess={handleFormSuccess}
          employee={editingEmployee}
        />
      )}
      
      <EmployeeImport
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportSuccess={handleFormSuccess}
      />
    </div>
  );
}

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Table, 
  TableHeader, 
  TableRow, 
  TableHead, 
  TableBody, 
  TableCell
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Eye, Pencil, GraduationCap, Search, UserPlus, UserX, Briefcase, FileText, Settings, Trash2, Plus } from "lucide-react";
import { Utilisateur, FormationAssignee, Siege, Categorie } from "@/lib/types";
import { usersApi, siegesApi, categoriesApi } from "@/lib/api-utils";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";

interface EmployeeWithFormations extends Utilisateur {
  formations?: FormationAssignee[];
  poste?: string;
}

interface EmployeeListProps {
  employees: Utilisateur[];
  onAddEmployee: () => void;
  onEditEmployee: (employee: Utilisateur) => void;
}

export default function EmployeeList({ employees, onAddEmployee, onEditEmployee }: EmployeeListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [employeesWithFormations, setEmployeesWithFormations] = useState<EmployeeWithFormations[]>([]);
  const [loadingFormations, setLoadingFormations] = useState(true);
  const [showInactive, setShowInactive] = useState(false);
  const { data: session } = useSession();
  
  // Siege management state
  const [siegeDialogOpen, setSiegeDialogOpen] = useState(false);
  const [newSiegeName, setNewSiegeName] = useState("");
  const [newSiegeCode, setNewSiegeCode] = useState("");
  const [isSubmittingSiege, setIsSubmittingSiege] = useState(false);
  const [sieges, setSieges] = useState<Siege[]>([]);

  // Category management state
  const [categorieDialogOpen, setCategorieDialogOpen] = useState(false);
  const [newCategorieName, setNewCategorieName] = useState("");
  const [newCategorieCode, setNewCategorieCode] = useState("");
  const [isSubmittingCategorie, setIsSubmittingCategorie] = useState(false);
  const [categories, setCategories] = useState<Categorie[]>([]);

  // Delete employee state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<EmployeeWithFormations | null>(null);

  // Delete siege state
  const [siegeDeleteConfirmOpen, setSiegeDeleteConfirmOpen] = useState(false);
  const [siegeToDelete, setSiegeToDelete] = useState<{id: number, nom: string} | null>(null);

  // Delete category state
  const [categorieDeleteConfirmOpen, setCategorieDeleteConfirmOpen] = useState(false);
  const [categorieToDelete, setCategorieToDelete] = useState<{id: number, nom: string} | null>(null);
  
  // Fetch sieges function
  const fetchSieges = async () => {
    try {
      const data = await siegesApi.getAll();
      setSieges(data);
    } catch (error) {
      console.error('Error fetching sieges:', error);
      toast.error("Impossible de charger la liste des sièges. Veuillez actualiser la page.");
    }
  };

  // Fetch categories function
  const fetchCategories = async () => {
    try {
      const data = await categoriesApi.getAll();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Fetch formations and postes for each employee
  useEffect(() => {
    fetchSieges();
    fetchCategories();
    
    const fetchEmployeeData = async () => {
      try {
        setLoadingFormations(true);
        const updatedEmployees = await Promise.all(
          employees.map(async (employee) => {
            try {
              const [formations, mobilites] = await Promise.all([
                usersApi.getUserFormations(employee.id.toString()),
                usersApi.getUserMobilites(employee.id.toString())
                
              ]);
              
              // Récupérer le poste actuel (le premier sans date_fin)
              const currentMobilite = mobilites.find(m => m.date_fin === null);
              const poste = currentMobilite?.poste?.nom || "Non assigné";
              
              
              return { ...employee, formations, poste };
            } catch (error) {
              console.error(`Error fetching data for employee ${employee.id}:`, error);
              return { ...employee, formations: [], poste: "Erreur" };
            }
          })
        );
        
        setEmployeesWithFormations(updatedEmployees);
      } catch (error) {
        console.error("Error fetching employee data:", error);
      } finally {
        setLoadingFormations(false);
      }
    };
    
    fetchEmployeeData();
  }, [employees]);
  
  // Modifier la fonction de filtrage pour prendre en compte le statut actif et le siège
  const filteredEmployees = employeesWithFormations.filter(employee => {
    // Considérer les valeurs undefined comme "actif = true" (par défaut)
    const isActive = employee.actif !== false;

    // Filtrer par statut actif/inactif
    if (showInactive && isActive) return false;
    if (!showInactive && !isActive) return false;

    // Filtrer par terme de recherche (inclure le siège)
    const searchText = searchTerm.toLowerCase();
    if (
      employee.nom.toLowerCase().includes(searchText) ||
      employee.prenom.toLowerCase().includes(searchText) ||
      employee.matricule.toLowerCase().includes(searchText) ||
      (employee.poste && employee.poste.toLowerCase().includes(searchText)) ||
      (employee.siege?.nom && employee.siege.nom.toLowerCase().includes(searchText))
    ) {
      return true;
    }

    return false;
  });
  
  // Filtrer pour managers : ne voir que leurs propres employés
  const filteredEmployeesForManagers = filteredEmployees.filter(employee => {
    // Si manager connecté, ne voir que ses employés
    if (session?.user?.droits_id === 3) {
      // Correction : s'assurer que les deux valeurs sont bien des nombres
      return Number(employee.manager_id) === Number(session.user.id);
    }
    return true;
  });
  
  // Function to display formation status badges
  const getFormationStatusBadge = (status: string) => {
    switch (status) {
      case "non_faite":
        return <Badge variant="outline" className="mr-1">Non commencée</Badge>;
      case "en_cours":
        return <Badge variant="secondary" className="mr-1">En cours</Badge>;
      case "completee":
        return <Badge variant="default" className="mr-1">Complétée</Badge>;
      default:
        return <Badge variant="outline" className="mr-1">{status}</Badge>;
    }
  };

  // Toggle user status
  const toggleUserStatus = async (id: number, currentStatus: boolean) => {
    try {
      await usersApi.updateStatus(id, !currentStatus);

      // Update the local state
      setEmployeesWithFormations(prev => prev.map(emp =>
        emp.id === id ? { ...emp, actif: !currentStatus } : emp
      ));

      toast.success(`Utilisateur ${!currentStatus ? 'activé' : 'désactivé'} avec succès`);
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      const msg = error?.data?.error || "Erreur lors de la modification du statut de l'utilisateur";
      toast.error(msg);
    }
  };
  
  // Add new siege
  const handleAddSiege = async () => {
    if (!newSiegeName.trim() || !newSiegeCode.trim()) {
      toast.error("Le nom et le code du siège sont requis");
      return;
    }

    setIsSubmittingSiege(true);
    try {
      await siegesApi.create({
        nom: newSiegeName.trim(),
        code: newSiegeCode.trim().toUpperCase(),
        actif: true
      });

      // Refresh sieges list
      fetchSieges();

      setNewSiegeName("");
      setNewSiegeCode("");
      toast.success("Siège ajouté avec succès");
    } catch (error: any) {
      console.error('Error adding siege:', error);
      toast.error(error.data?.error || error.message || "L'ajout du siège a échoué. Veuillez réessayer.");
    } finally {
      setIsSubmittingSiege(false);
    }
  };
  
  // Delete siege
  const handleDeleteSiegeClick = (siegeId: number, siegeName: string) => {
    setSiegeToDelete({ id: siegeId, nom: siegeName });
    setSiegeDeleteConfirmOpen(true);
  };

  const confirmDeleteSiege = async () => {
    if (!siegeToDelete) return;
    try {
      await siegesApi.delete(siegeToDelete.id);
      fetchSieges();
      toast.success("Siège supprimé avec succès");
    } catch (error: any) {
      console.error('Error deleting siege:', error);
      toast.error(error.data?.error || error.message || "La suppression du siège a échoué. Veuillez réessayer.");
    } finally {
      setSiegeDeleteConfirmOpen(false);
      setSiegeToDelete(null);
    }
  };

  // Add new category
  const handleAddCategorie = async () => {
    if (!newCategorieName.trim() || !newCategorieCode.trim()) {
      toast.error("Le nom et le code de la catégorie sont requis");
      return;
    }

    setIsSubmittingCategorie(true);
    try {
      await categoriesApi.create({
        nom: newCategorieName.trim(),
        code: newCategorieCode.trim().toUpperCase(),
        actif: true
      });

      fetchCategories();
      setNewCategorieName("");
      setNewCategorieCode("");
      toast.success("Catégorie ajoutée avec succès");
    } catch (error: any) {
      console.error('Error adding category:', error);
      toast.error(error.data?.error || error.message || "L'ajout de la catégorie a échoué.");
    } finally {
      setIsSubmittingCategorie(false);
    }
  };

  // Delete category
  const handleDeleteCategorieClick = (categorieId: number, categorieName: string) => {
    setCategorieToDelete({ id: categorieId, nom: categorieName });
    setCategorieDeleteConfirmOpen(true);
  };

  const confirmDeleteCategorie = async () => {
    if (!categorieToDelete) return;
    try {
      await categoriesApi.delete(categorieToDelete.id);
      fetchCategories();
      toast.success("Catégorie supprimée avec succès");
    } catch (error: any) {
      console.error('Error deleting category:', error);
      toast.error(error.data?.error || error.message || "La suppression de la catégorie a échoué.");
    } finally {
      setCategorieDeleteConfirmOpen(false);
      setCategorieToDelete(null);
    }
  };

  // Delete employee permanently
  const handleDeleteClick = (employee: EmployeeWithFormations) => {
    setEmployeeToDelete(employee);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    try {
      await usersApi.delete(employeeToDelete.id);
      setEmployeesWithFormations(prev => prev.filter(emp => emp.id !== employeeToDelete.id));
      toast.success(`${employeeToDelete.prenom} ${employeeToDelete.nom} a été supprimé définitivement`);
    } catch (error: any) {
      console.error('Error deleting employee:', error);
      const msg = error?.data?.error || "Erreur lors de la suppression de l'employé";
      toast.error(msg);
    } finally {
      setDeleteConfirmOpen(false);
      setEmployeeToDelete(null);
    }
  };

  return (
    <>
      <div className="flex flex-col md:flex-row gap-4 justify-between mb-6">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher un employé..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          {session?.user?.droits_id !== 3 && (
          <Button 
            variant={showInactive ? "secondary" : "outline"} 
            onClick={() => setShowInactive(!showInactive)}
          >
            <UserX className="mr-2 h-4 w-4" />
            {showInactive ? "Employés inactifs" : "Voir inactifs"}
          </Button>
          )}
          
          {session?.user?.droits_id !== 3 && (
          <Button 
            variant="outline" 
            onClick={() => setSiegeDialogOpen(true)}
          >
            <Settings className="mr-2 h-4 w-4" />
            Gérer les sièges
          </Button>
          )}

          {session?.user?.droits_id !== 3 && (
          <Button 
            variant="outline" 
            onClick={() => setCategorieDialogOpen(true)}
          >
            <Settings className="mr-2 h-4 w-4" />
            Gérer les catégories
          </Button>
          )}
          
          {session?.user?.droits_id !== 3 && (
          <Button onClick={onAddEmployee}>
            <UserPlus className="mr-2 h-4 w-4" />
            Ajouter un employé
          </Button>
          )}
        </div>
      </div>
      
      
      {loadingFormations ? (
        <div className="text-center p-6 border rounded-lg">
          <p className="text-muted-foreground">Chargement des données...</p>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="text-center p-6 border rounded-lg">
          <p className="text-muted-foreground">Aucun employé trouvé</p>
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Matricule</TableHead>
                <TableHead>Poste</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Formations</TableHead>
                <TableHead>Siège</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployeesForManagers.map((employee) => (
                <TableRow key={employee.id} className={employee.actif === false ? "bg-slate-50" : ""}>
                  <TableCell>
                    <div className="font-medium">
                      {employee.prenom} {employee.nom}
                    </div>
                  </TableCell>
                  <TableCell>{employee.matricule}</TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Briefcase className="mr-1 h-4 w-4 text-muted-foreground" />
                      <span className="truncate max-w-[150px]">{employee.poste}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      employee.droits_id === 1 ? "outline" : 
                      employee.droits_id === 3 ? "default" : "secondary"
                    }>
                      {employee.droits_id === 1 
                        ? "Admin" 
                        : employee.droits_id === 3 
                          ? "Manager" 
                          : "Employé"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {employee.formations && employee.formations.length > 0 ? (
                      <Badge variant="outline">{employee.formations.length}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{employee.siege?.nom || "-"}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-1">
                      <Link href={`/dashboard/employees/${employee.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={`/dashboard/passeport/${employee.id}`}>
                        <Button variant="ghost" size="sm" title="Voir le passeport">
                          <FileText className="h-4 w-4" />
                        </Button>
                      </Link>
                      {employee.actif !== false && (
                        <>
                          <Link href={`/dashboard/employees/${employee.id}/formations`}>
                            <Button variant="ghost" size="sm">
                              <GraduationCap className="h-4 w-4" />
                            </Button>
                          </Link>
                          {session?.user?.droits_id !== 3 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEditEmployee(employee)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          )}
                        </>
                      )}
                      {showInactive && employee.actif === false && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteClick(employee)}
                          title="Supprimer définitivement"
                        >
                          <Trash2 className="h-4 w-4" />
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
      
      {/* Siege Management Dialog */}
      <Dialog open={siegeDialogOpen} onOpenChange={setSiegeDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Gestion des sièges sociaux</DialogTitle>
            <DialogDescription>
              Ajoutez ou supprimez des sièges sociaux pour votre organisation
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 overflow-y-auto flex-1 pr-2">
            {/* Add new siege form */}
            <div className="border rounded-lg p-4 space-y-4">
              <h3 className="font-semibold">Ajouter un nouveau siège</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="siege-nom">Nom du siège</Label>
                  <Input
                    id="siege-nom"
                    value={newSiegeName}
                    onChange={(e) => setNewSiegeName(e.target.value)}
                    placeholder="ex: Oran"
                  />
                </div>
                <div>
                  <Label htmlFor="siege-code">Code du siège</Label>
                  <Input
                    id="siege-code"
                    value={newSiegeCode}
                    onChange={(e) => setNewSiegeCode(e.target.value.toUpperCase())}
                    placeholder="ex: ORAN"
                  />
                </div>
              </div>
              <Button 
                onClick={handleAddSiege} 
                disabled={isSubmittingSiege || !newSiegeName.trim() || !newSiegeCode.trim()}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter le siège
              </Button>
            </div>
            
            {/* List of existing sieges */}
            <div className="space-y-2">
              <h3 className="font-semibold">Sièges existants</h3>
              <div className="border rounded-lg divide-y max-h-[40vh] overflow-y-auto">
                {sieges.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    Aucun siège disponible
                  </div>
                ) : (
                  sieges.map((siege) => (
                    <div key={siege.id} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-medium">{siege.nom}</div>
                        <div className="text-sm text-muted-foreground">Code: {siege.code}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteSiegeClick(siege.id, siege.nom)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setSiegeDialogOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Employee Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suppression définitive</AlertDialogTitle>
            <AlertDialogDescription>
              {employeeToDelete && (
                <>
                  Vous êtes sur le point de supprimer définitivement{" "}
                  <strong>{employeeToDelete.prenom} {employeeToDelete.nom}</strong> (matricule : {employeeToDelete.matricule}).
                  <br /><br />
                  Cette action est irréversible. Toutes les données associées à cet employé
                  (formations, mobilités, inscriptions aux sessions, validations) seront
                  définitivement supprimées.
                  <br /><br />
                  Cette action ne peut pas être annulée.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteEmployee} className="bg-destructive text-destructive-foreground">
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Siege Confirmation Dialog */}
      <AlertDialog open={siegeDeleteConfirmOpen} onOpenChange={setSiegeDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {siegeToDelete && (
                <>
                  Vous êtes sur le point de supprimer le siège{" "}
                  <strong>&quot;{siegeToDelete.nom}&quot;</strong>.
                  <br /><br />
                  Cette action est irréversible. Les employés associés à ce siège
                  devront être réassignés à un autre siège.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSiege} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Category Management Dialog */}
      <Dialog open={categorieDialogOpen} onOpenChange={setCategorieDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Gestion des catégories</DialogTitle>
            <DialogDescription>
              Ajoutez ou supprimez des catégories pour classer vos employés
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 overflow-y-auto flex-1 pr-2">
            <div className="border rounded-lg p-4 space-y-4">
              <h3 className="font-semibold">Ajouter une nouvelle catégorie</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="categorie-nom">Nom de la catégorie</Label>
                  <Input
                    id="categorie-nom"
                    value={newCategorieName}
                    onChange={(e) => setNewCategorieName(e.target.value)}
                    placeholder="ex: Cadre"
                  />
                </div>
                <div>
                  <Label htmlFor="categorie-code">Code de la catégorie</Label>
                  <Input
                    id="categorie-code"
                    value={newCategorieCode}
                    onChange={(e) => setNewCategorieCode(e.target.value.toUpperCase())}
                    placeholder="ex: CADRE"
                  />
                </div>
              </div>
              <Button 
                onClick={handleAddCategorie} 
                disabled={isSubmittingCategorie || !newCategorieName.trim() || !newCategorieCode.trim()}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter la catégorie
              </Button>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-semibold">Catégories existantes</h3>
              <div className="border rounded-lg divide-y max-h-[40vh] overflow-y-auto">
                {categories.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    Aucune catégorie disponible
                  </div>
                ) : (
                  categories.map((cat) => (
                    <div key={cat.id} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-medium">{cat.nom}</div>
                        <div className="text-sm text-muted-foreground">Code: {cat.code}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCategorieClick(cat.id, cat.nom)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategorieDialogOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation Dialog */}
      <AlertDialog open={categorieDeleteConfirmOpen} onOpenChange={setCategorieDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {categorieToDelete && (
                <>
                  Vous êtes sur le point de supprimer la catégorie{" "}
                  <strong>&quot;{categorieToDelete.nom}&quot;</strong>.
                  <br /><br />
                  Cette action est irréversible.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteCategorie} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

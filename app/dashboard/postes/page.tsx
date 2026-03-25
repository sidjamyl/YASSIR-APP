"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, Search } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import PosteList from "./components/poste-list";
import PosteForm from "./components/poste-form";
import { Poste } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { handleCatchError } from "@/lib/toast-utils";
import { postesApi } from "@/lib/api-utils";

export default function PostesPage() {
  const [postes, setPostes] = useState<Poste[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingPoste, setEditingPoste] = useState<Poste | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchPostes();
  }, []);

  const fetchPostes = async () => {
    try {
      setLoading(true);
      const data = await postesApi.getAll();
      setPostes(data);
    } catch (error) {
      handleCatchError(error, "Impossible de charger la liste des postes");
    } finally {
      setLoading(false);
    }
  };

  const handleAddPoste = () => {
    setIsAddDialogOpen(true);
  };

  const handleEditPoste = (poste: Poste) => {
    setEditingPoste(poste);
    setIsEditDialogOpen(true);
  };

  const handleFormSuccess = () => {
    fetchPostes(); // Refresh the list after adding/editing
  };

  // Filter postes based on search term
  const filteredPostes = postes.filter(
    poste => 
      poste.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (poste.description && poste.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-primary">Gestion des Postes</h1>
          <p className="text-muted-foreground mt-2">
            Gérez les postes disponibles dans l'entreprise
          </p>
        </div>
        <Button onClick={handleAddPoste}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Ajouter un poste
        </Button>
      </div>
      
      <Separator />
      
      <div className="relative w-full md:w-96">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Rechercher un poste..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <PosteList
          postes={filteredPostes}
          onEditPoste={handleEditPoste}
          onDeleteSuccess={fetchPostes}
        />
      )}
      
      <PosteForm 
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleFormSuccess}
      />
      
      <PosteForm 
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSuccess={handleFormSuccess}
        editingPoste={editingPoste}
      />
    </div>
  );
}
        
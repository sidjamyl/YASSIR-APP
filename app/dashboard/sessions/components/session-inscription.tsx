import { useState, useEffect } from "react";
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
import { Search, Loader2, AlertTriangle, Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { fetchData, formationsApi, sessionsApi } from "@/lib/api-utils";

// Définition des interfaces pour les types de données
interface Poste {
  id: number;
  nom: string;
  description?: string;
}

interface Mobilite {
  id: number;
  utilisateur_id: number;
  poste_id: number;
  date_debut: string | Date;
  date_fin?: string | Date;
  poste?: Poste;
}

interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  matricule: string;
  mobilites?: Mobilite[];
}

interface Formation {
  id: number;
  nom: string;
  description?: string;
}

interface FormationPoste {
  id: number;
  formation_id: number;
  poste_id: number;
  poste?: Poste;
}

interface Session {
  id: number;
  formation_id: number;
  nom: string;
  date_debut: string | Date;
  date_fin: string | Date;
  date_ouverture_inscription: string | Date;
  date_fermeture_inscription: string | Date;
  quota: number;
  lieu?: string;
  description?: string;
  statut: string;
  durée?: number;
  formation?: Formation;
}

interface SessionInscription {
  id: number;
  session_id: number;
  utilisateur_id: number;
  statut: string;
  date_inscription: string | Date;
  utilisateur?: Utilisateur;
  validee: boolean;
  convertie_en_formation?: boolean;
  date_debut?: string | Date | null;
  date_fin?: string | Date | null;
}

interface IncompatibleUser {
  id: number;
  nom: string;
  prenom: string;
  poste?: string;
}

interface ErrorData {
  error: string;
  incompatibleUsers?: IncompatibleUser[];
}

interface SessionInscriptionProps {
  session: Session;
}

export default function SessionInscription({ session }: SessionInscriptionProps) {
  const [inscriptions, setInscriptions] = useState<SessionInscription[]>([]);
  const [allUsers, setAllUsers] = useState<Utilisateur[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<Utilisateur[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [formationPostes, setFormationPostes] = useState<FormationPoste[]>([]);
  const [formationHasPostes, setFormationHasPostes] = useState<boolean>(true);

  // Ajouter ces états pour gérer le filtrage spécifique pour les formations génériques
  const [showOnlyWithPosition, setShowOnlyWithPosition] = useState<boolean>(false);

  // Récupérer les inscriptions existantes et les informations sur les postes de la formation
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        // Récupération de la formation et des postes
        const formationData = await formationsApi.getById(session.formation_id);

        const postesData = await fetchData<FormationPoste[]>(`/api/formations/${session.formation_id}/postes`);

        const postes = postesData || [];
        setFormationPostes(postes);
        setFormationHasPostes(postes.length > 0);

        // Récupération des inscriptions
        const inscriptionsData = await sessionsApi.getInscriptions(session.id);
        setInscriptions(inscriptionsData as unknown as SessionInscription[]);

        // Récupération de tous les utilisateurs
        const usersData = await fetchData<Utilisateur[]>("/api/utilisateurs?include=mobilites");

        // CORRECTION: Nouvelle logique pour filtrer les utilisateurs
        if (postes.length > 0) {
          // Formation avec postes spécifiques
          const posteIds = postes.map(p => p.poste_id);

          // Filtrer les utilisateurs ayant une mobilité active avec un poste compatible
          const filteredUsersData = usersData.filter(user => {
            if (!user.mobilites || user.mobilites.length === 0) {
              return false;
            }

            // Prendre la mobilité la plus récente
            const currentMobilite = user.mobilites.sort(
              (a, b) => new Date(b.date_debut).getTime() - new Date(a.date_debut).getTime()
            )[0];

            // Vérifier si le poste actuel est compatible
            return posteIds.includes(currentMobilite.poste_id);
          });

          setAllUsers(filteredUsersData);
          setFilteredUsers(filteredUsersData);
        } else {
          // Formation générique: tous les utilisateurs sont compatibles
          setAllUsers(usersData);
          setFilteredUsers(usersData);
        }

        // Pré-sélection des utilisateurs déjà inscrits
        const inscribedUserIds = (inscriptionsData as unknown as SessionInscription[]).map(
          inscription => inscription.utilisateur_id
        );
        setSelectedUsers(inscribedUserIds);

      } catch (error) {
        setError(error instanceof Error ? error.message : "Une erreur technique est survenue. Veuillez réessayer.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [session.id, session.formation_id]);

  // Filtrer les utilisateurs en fonction du terme de recherche
  useEffect(() => {
    let filtered = allUsers;
    
    // Filtrer par terme de recherche
    if (searchTerm.trim() !== "") {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (user) =>
          user.nom.toLowerCase().includes(term) ||
          user.prenom.toLowerCase().includes(term) ||
          user.email.toLowerCase().includes(term) ||
          user.matricule.toLowerCase().includes(term)
      );
    }
    
    // Pour les formations génériques, option de filtrer uniquement les utilisateurs avec un poste
    if (!formationHasPostes && showOnlyWithPosition) {
      filtered = filtered.filter(user => 
        user.mobilites && 
        user.mobilites.length > 0 && 
        user.mobilites[0].poste_id
      );
    }
    
    setFilteredUsers(filtered);
  }, [searchTerm, allUsers, formationHasPostes, showOnlyWithPosition]);

  const handleToggleUser = (userId: number): void => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSubmit = async (): Promise<void> => {
    try {
      setSubmitting(true);

      const updatedInscriptions = await fetchData<SessionInscription[]>(
        `/api/sessions/${session.id}/inscriptions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            utilisateur_ids: selectedUsers,
          }),
        }
      );

      toast.success("Inscriptions mises à jour avec succès");
      setInscriptions(updatedInscriptions);
    } catch (error: any) {
      // Gestion spéciale pour les utilisateurs incompatibles
      if (error.incompatibleUsers && error.incompatibleUsers.length > 0) {
        const userNames = error.incompatibleUsers
          .map(
            (u: IncompatibleUser) => `${u.prenom} ${u.nom} (${u.poste || "Aucun poste"})`
          )
          .join(", ");

        toast.error(
          `Certains utilisateurs n'ont pas de poste compatible: ${userNames}. Veuillez vérifier leurs affectations.`
        );
      } else {
        toast.error(
          error instanceof Error ? error.message : "La mise à jour des inscriptions a échoué. Veuillez réessayer."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gestion des inscriptions</CardTitle>
        <CardDescription>
          Sélectionnez les employés à inscrire pour cette session
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* Afficher un message informatif au lieu d'un avertissement si la formation n'a pas de postes */}
        {!formationHasPostes && (
          <Alert className="mb-4">
            <Info className="h-4 w-4" />
            <AlertTitle>Formation générique</AlertTitle>
            <AlertDescription>
              Cette formation n'est liée à aucun poste spécifique. Tous les employés peuvent y être inscrits.
              {/* Option pour gérer les postes si nécessaire */}
              <div className="mt-2 text-xs">
                <Button
                  variant="link"
                  className="p-0 h-auto text-xs"
                  onClick={() =>
                    (window.location.href = `/dashboard/formations/${session.formation_id}`)
                  }
                >
                  Associer des postes à cette formation
                </Button>
                {" si vous souhaitez limiter les inscriptions à certains profils."}
              </div>
            </AlertDescription>
          </Alert>
        )}
        {/* Affichage du nombre d'employés compatibles */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex items-center cursor-help">
                    {filteredUsers.length} employé(s) {formationHasPostes ? "compatible(s)" : ""} disponible(s)
                    <Info className="h-4 w-4 ml-1" />
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {formationHasPostes 
                    ? "Seuls les employés dont le poste actuel est compatible avec cette formation sont affichés."
                    : "Tous les employés peuvent être inscrits à cette formation générique."}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </p>
          <p className="text-sm text-muted-foreground">
            {selectedUsers.length} employé(s) sélectionné(s)
          </p>
        </div>
        <div className="flex items-center mb-4">
          <Search className="h-4 w-4 mr-2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un employé..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>
        {/* Ajouter un filtre pour les formations génériques */}
        {!formationHasPostes && (
          <div className="flex items-center mt-2 mb-4">
            <Checkbox
              id="filterWithPosition"
              checked={showOnlyWithPosition}
              onCheckedChange={(checked) => setShowOnlyWithPosition(!!checked)}
              className="mr-2"
            />
            <label 
              htmlFor="filterWithPosition" 
              className="text-sm cursor-pointer"
            >
              Afficher uniquement les employés ayant un poste assigné
            </label>
          </div>
        )}
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Matricule</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Poste actuel</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4">
                    {searchTerm
                      ? "Aucun résultat trouvé"
                      : "Aucun employé avec un poste compatible"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => {
                  // Trouver la mobilité la plus récente de l'utilisateur
                  const currentMobilite = user.mobilites && user.mobilites.length > 0
                    ? user.mobilites.sort(
                        (a, b) => new Date(b.date_debut).getTime() - new Date(a.date_debut).getTime()
                      )[0]
                    : null;

                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onCheckedChange={() => handleToggleUser(user.id)}
                        />
                      </TableCell>
                      <TableCell>{user.prenom} {user.nom}</TableCell>
                      <TableCell>{user.matricule}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {currentMobilite && currentMobilite.poste ? (
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            formationHasPostes
                              ? "bg-primary/10 text-primary" // Poste compatible (formation avec postes)
                              : "bg-slate-100 text-slate-700" // Formation sans postes spécifiques
                          }`}>
                            {currentMobilite.poste.nom}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">
                            {formationHasPostes
                              ? "Aucun poste compatible"
                              : "Aucun poste assigné"}
                          </span>
                        )}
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
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Mise à jour...
              </>
            ) : (
              "Mettre à jour les inscriptions"
            )}
          </Button>
        </div>
      </CardContent>
      
    </Card>
  );
}
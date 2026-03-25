import { Utilisateur, Mobilite } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { fetchData } from "@/lib/api-utils";

interface EmployeeInfoCardProps {
  employee: Utilisateur;
}

export default function EmployeeInfoCard({ employee }: EmployeeInfoCardProps) {
  const [currentMobilite, setCurrentMobilite] = useState<Mobilite | null>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    manager_id: "",
  });
  
  useEffect(() => {
    const fetchMobilite = async () => {
      try {
        setLoading(true);
        const mobilites = await fetchData<Mobilite[]>(`/api/utilisateurs/${employee.id}/mobilites`);

        const current = mobilites.find(m => m.date_fin === null) ||
          mobilites.sort((a, b) =>
            new Date(b.date_debut).getTime() - new Date(a.date_debut).getTime()
          )[0];

        setCurrentMobilite(current || null);
      } catch (error) {
        console.error("[EmployeeInfoCard] Erreur lors de la récupération de la mobilité:", error);
      } finally {
        setLoading(false);
      }
    };

    if (employee?.id) {
      fetchMobilite();
    }
  }, [employee]);

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Informations personnelles</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-muted-foreground">Matricule</div>
              <div>{employee.matricule || "Non défini"}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">Date de recrutement</div>
              <div>
                {employee.date_recrutement 
                  ? new Date(employee.date_recrutement).toLocaleDateString("fr-FR") 
                  : "Non définie"}
              </div>
            </div>
          </div>

          <div>
            <div className="text-sm font-medium text-muted-foreground">Email</div>
            <div className="truncate max-w-full" title={employee.email}>
              {employee.email || "Non défini"}
            </div>
          </div>

          <div>
            <div className="text-sm font-medium text-muted-foreground">Type de compte</div>
            <div>
              {employee.droits_id === 1 
                ? "Administrateur" 
                : employee.droits_id === 2 
                  ? "Employé" 
                  : employee.droits_id === 3 
                    ? "Manager" 
                    : "Non défini"}
            </div>
          </div>

          <div>
            <div className="text-sm font-medium text-muted-foreground">Manager</div>
            <div>
              {employee.manager
                ? `${employee.manager.prenom} ${employee.manager.nom} (${employee.manager.email})`
                : "Aucun manager"}
            </div>
          </div>

          {loading ? (
            <div className="text-sm text-muted-foreground">Chargement du poste actuel...</div>
          ) : currentMobilite ? (
            <div>
              <div className="text-sm font-medium text-muted-foreground">Poste actuel</div>
              <div className="flex items-center">
                <Badge variant="outline" className="mr-2">
                  {currentMobilite.poste?.nom || "Poste inconnu"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Depuis le {new Date(currentMobilite.date_debut).toLocaleDateString("fr-FR")}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <div className="text-sm font-medium text-muted-foreground">Poste actuel</div>
              <div className="text-sm text-muted-foreground">Aucun poste assigné</div>
            </div>
          )}

          {employee.droits_id === 3 && employee.employes && employee.employes.length > 0 && (
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Équipe managée</div>
              <ul className="list-disc list-inside space-y-1">
                {employee.employes.map(emp => (
                  <li key={emp.id}>
                    {emp.prenom} {emp.nom} ({emp.email})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

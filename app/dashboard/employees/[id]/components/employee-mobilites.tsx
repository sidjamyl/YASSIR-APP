import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table, 
  TableHeader, 
  TableRow, 
  TableHead, 
  TableBody, 
  TableCell 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Calendar } from "lucide-react";
import { Mobilite } from "@/lib/types";
import { usersApi } from "@/lib/api-utils";
import { toast } from "sonner";

interface EmployeeMobilitesProps {
  employeeId: string | number;
}

export default function EmployeeMobilites({ employeeId }: EmployeeMobilitesProps) {
  const [mobilites, setMobilites] = useState<Mobilite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMobilites = async () => {
      try {
        setLoading(true);
        const data = await usersApi.getUserMobilites(employeeId);
        setMobilites(data);
      } catch (error) {
        console.error("Error fetching mobilités:", error);
        toast.error("Impossible de charger l'historique des mobilités de cet employé. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    };

    fetchMobilites();
  }, [employeeId]);

  // Find current mobilité (no end date)
  const currentMobilite = mobilites.find(m => !m.date_fin);

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Parcours professionnel</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center p-4">Chargement des mobilités...</div>
        ) : mobilites.length === 0 ? (
          <div className="text-center p-4">
            <p className="text-muted-foreground">Aucune mobilité trouvée</p>
          </div>
        ) : (
          <>
            {currentMobilite && (
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-6">
                <div className="flex items-start gap-3">
                  <CalendarDays className="h-10 w-10 text-blue-600 dark:text-blue-400 mt-1" />
                  <div>
                    <h4 className="font-semibold text-xl mb-1">
                      Poste actuel: {currentMobilite.poste?.nom}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Depuis le {new Date(currentMobilite.date_debut).toLocaleDateString("fr-FR")}
                    </p>
                    {currentMobilite.cachet ? (
                      <Badge className="mt-2" variant="outline">
                        Validé
                      </Badge>
                    ) : (
                      <Badge className="mt-2" variant="secondary">
                        En cours
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Poste</TableHead>
                  <TableHead>Date de début</TableHead>
                  <TableHead>Date de fin</TableHead>
                  <TableHead>Validation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mobilites.map(mobilite => (
                  <TableRow key={mobilite.id}>
                    <TableCell className="font-medium">
                      {mobilite.poste?.nom}
                    </TableCell>
                    <TableCell>
                      {new Date(mobilite.date_debut).toLocaleTimeString("fr-FR")}
                    </TableCell>
                    <TableCell>
                      {mobilite.date_fin 
                        ? new Date(mobilite.date_fin).toLocaleDateString("fr-FR") 
                        : <Badge>En cours</Badge>
                      }
                    </TableCell>
                    <TableCell>
                      {mobilite.cachet ? (
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Validé
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">Non validé</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  );
}

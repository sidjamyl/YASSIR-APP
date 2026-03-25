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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { FormationAssignee } from "@/lib/types";
import { usersApi } from "@/lib/api-utils";
import { toast } from "sonner";

interface EmployeeFormationsProps {
  employeeId: string | number;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "non_faite":
      return <Badge variant="outline">Non commencée</Badge>;
    case "en_cours":
      return <Badge variant="secondary">En cours</Badge>;
    case "completee":
      return <Badge variant="default">Complétée</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function EmployeeFormations({ employeeId }: EmployeeFormationsProps) {
  const [formations, setFormations] = useState<FormationAssignee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFormations = async () => {
      try {
        setLoading(true);
        const data = await usersApi.getUserFormations(employeeId);
        setFormations(data);
      } catch (error) {
        console.error("Error fetching formations:", error);
        toast.error("Impossible de charger les formations de cet employé. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    };

    fetchFormations();
  }, [employeeId]);

  const nonCompletedFormations = formations.filter(
    f => f.statut !== "completee"
  );

  const completedFormations = formations.filter(
    f => f.statut === "completee"
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Formations</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="active">
          <TabsList className="mb-4">
            <TabsTrigger value="active">
              Formations en cours ({nonCompletedFormations.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Formations complétées ({completedFormations.length})
            </TabsTrigger>
            <TabsTrigger value="all">
              Toutes les formations ({formations.length})
            </TabsTrigger>
          </TabsList>

          {loading ? (
            <div className="text-center p-4">Chargement des formations...</div>
          ) : formations.length === 0 ? (
            <div className="text-center p-4">
              <p className="text-muted-foreground">Aucune formation assignée</p>
            </div>
          ) : (
            <>
              <TabsContent value="active">
                <FormationTable formations={nonCompletedFormations} />
              </TabsContent>
              
              <TabsContent value="completed">
                <FormationTable formations={completedFormations} />
              </TabsContent>
              
              <TabsContent value="all">
                <FormationTable formations={formations} />
              </TabsContent>
            </>
          )}
        </Tabs>
      </CardContent>
    </Card>
  );
}

function FormationTable({ formations }: { formations: FormationAssignee[] }) {
  if (formations.length === 0) {
    return (
      <div className="text-center p-4">
        <p className="text-muted-foreground">Aucune formation dans cette catégorie</p>
      </div>
    );
  }
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Formation</TableHead>
          <TableHead>Poste</TableHead>
          <TableHead>Statut</TableHead>
          <TableHead>Date de début</TableHead>
          <TableHead>Date de fin</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {formations.map(formation => (
          <TableRow key={formation.id}>
            <TableCell className="font-medium">
              {formation.formation?.nom}
            </TableCell>
            <TableCell>
              {formation.mobilite?.poste?.nom}
            </TableCell>
            <TableCell>
              {getStatusBadge(formation.statut)}
            </TableCell>
            <TableCell>
              {formation.date_debut 
                ? new Date(formation.date_debut).toLocaleDateString("fr-FR")
                : "-"
              }
            </TableCell>
            <TableCell>
              {formation.date_fin 
                ? new Date(formation.date_fin) .toLocaleDateString("fr-FR")
                : "-"
              }
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

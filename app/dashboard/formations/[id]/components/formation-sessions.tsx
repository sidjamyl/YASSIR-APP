import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Session } from "@/lib/types";
import { sessionsApi } from "@/lib/api-utils";
import { Calendar, ArrowUpRight, PenSquare, Plus, CalendarDays, Users } from "lucide-react";

interface FormationSessionsProps {
  formationId: number;
  onCreateSession: () => void;
}

export default function FormationSessions({ formationId, onCreateSession }: FormationSessionsProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        setLoading(true);
        const data = await sessionsApi.getByFormation(formationId);
        setSessions(data);
      } catch (error) {
        toast.error("Impossible de charger les sessions liées à cette formation. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [formationId]);

  const handleViewSession = (sessionId: number) => {
    router.push(`/dashboard/sessions/${sessionId}`);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "planifiee":
        return <Badge variant="outline">Planifiée</Badge>;
      case "en_cours":
        return <Badge variant="secondary">En cours</Badge>;
      case "terminee":
        return <Badge variant="default">Terminée</Badge>;
      case "annulee":
        return <Badge variant="destructive">Annulée</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-5 w-5" />
            Sessions de formation
          </CardTitle>
          <CardDescription>
            Sessions programmées pour cette formation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            Chargement des sessions...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-5 w-5" />
            Sessions de formation
          </CardTitle>
          <CardDescription>
            Sessions programmées pour cette formation
          </CardDescription>
        </div>
        <Button onClick={() => router.push("/dashboard/sessions")}>
          <Plus className="mr-2 h-4 w-4" />
          Créer une session
        </Button>
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
          <div className="text-center py-8 border rounded-lg">
            <CalendarDays className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-medium text-lg mb-1">Aucune session programmée</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Cette formation n'a pas encore de sessions programmées.
            </p>
            <Button onClick={() => router.push("/dashboard/sessions")}>
              <Plus className="mr-2 h-4 w-4" />
              Créer une session
            </Button>
          </div>
        ) : (
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead>Inscriptions</TableHead>
                  <TableHead>Lieu</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">
                      {session.nom}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col space-y-1">
                        <span className="text-sm">
                          {formatDate(session.date_debut)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          au {formatDate(session.date_fin)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span>
                          {session.inscriptions?.length || 0} / {session.quota}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {session.lieu || "Non spécifié"}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(session.statut)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleViewSession(session.id)}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
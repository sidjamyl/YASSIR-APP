import { useState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CalendarIcon, Loader2, ExternalLink } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SessionInscription } from "@/lib/types";
import { usersApi } from "@/lib/api-utils";

interface EmployeeSessionsProps {
  employeeId: string;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "non_faite":
      return <Badge variant="outline">Non faite</Badge>;
    case "en_cours":
      return <Badge variant="secondary">En cours</Badge>;
    case "completee":
      return <Badge variant="default">Complétée</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function formatDate(date: string | Date | null | undefined) {
  if (!date) return "Non définie";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export default function EmployeeSessions({ employeeId }: EmployeeSessionsProps) {
  const [inscriptions, setInscriptions] = useState<SessionInscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInscriptions = async () => {
      try {
        setLoading(true);
        const data = await usersApi.getUserInscriptions(employeeId);
        setInscriptions(data);
      } catch (error) {
        console.error("Error fetching user inscriptions:", error);
        toast.error("Impossible de charger les inscriptions aux sessions de cet employé. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    };
    fetchInscriptions();
  }, [employeeId]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Sessions de formation
          </CardTitle>
          <CardDescription>Sessions auxquelles l'employé est inscrit</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2 border rounded-lg p-4">
                <Skeleton className="h-6 w-3/4" />
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-1/4" />
                </div>
                <div className="flex justify-between mt-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-16" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarIcon className="h-5 w-5" />
          Sessions de formation
        </CardTitle>
        <CardDescription>Sessions auxquelles l'employé est inscrit</CardDescription>
      </CardHeader>
      <CardContent>
        {inscriptions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Cet utilisateur n'est inscrit à aucune session de formation
          </div>
        ) : (
          <div className="space-y-4">
            {inscriptions.map((inscription) => {
              return (
                <div key={inscription.id} className="border rounded-lg p-4 hover:border-primary transition-colors">
                  {/* Formation en grand */}
                  <div className="font-extrabold text-primary text-2xl mb-1">
                    {inscription.session?.formation?.nom || "Formation inconnue"}
                  </div>
                  {/* Session en petit */}
                  <div className="text-sm text-muted-foreground mb-2">
                    {inscription.session?.nom || "Session sans nom"}
                  </div>
                  {getStatusBadge(inscription.statut)}
                  
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Date d'inscription</p>
                      <p className="text-sm">{formatDate(inscription.date_inscription)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Validation</p>
                      <p className="text-sm">
                        {inscription.validee ? (
                          <Badge variant="default" className="mt-1">Validée</Badge>
                        ) : (
                          <Badge variant="outline" className="mt-1">Non validée</Badge>
                        )}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Début</p>
                      <p className="text-sm">{formatDate(inscription.session?.date_debut)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Fin</p>
                      <p className="text-sm">{formatDate(inscription.session?.date_fin)}</p>
                    </div>
                  </div>

                  <div className="flex justify-end mt-3">
                    {inscription.session?.id && (
                      <Link href={`/dashboard/sessions/${inscription.session.id}`} passHref>
                        <Button variant="outline" size="sm" asChild>
                          <span>
                            <ExternalLink className="h-4 w-4 mr-1" />
                            Voir la session
                          </span>
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <div className="text-xs text-muted-foreground">
          Total: {inscriptions.length} session(s)
        </div>
      </CardFooter>
    </Card>
  );
}
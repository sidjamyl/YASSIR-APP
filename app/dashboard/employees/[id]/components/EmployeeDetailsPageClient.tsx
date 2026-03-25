"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ChevronLeft, Briefcase, BookOpen } from "lucide-react";
import { usersApi } from "@/lib/api-utils";
import { Utilisateur, Mobilite, FormationAssignee } from "@/lib/types";
import EmployeeInfoCard from "./employee-info-card";
import EmployeeSessions from "./employee-sessions";
import SousComptesManager from "./sous-comptes-manager";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function EmployeeDetailsPageClient({ employeeId }: { employeeId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [employee, setEmployee] = useState<Utilisateur | null>(null);
  const [mobilites, setMobilites] = useState<Mobilite[]>([]);
  const [formations, setFormations] = useState<FormationAssignee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Récupérer les données de l'employé directement avec le bon format d'ID
        const employeeData = await usersApi.getById(employeeId);
        // Vérifier si l'employé existe
        if (!employeeData || !employeeData.id) {
          toast.error("L'employé demandé n'a pas été trouvé. Il a peut-être été supprimé. Retournez à la liste des employés.");
          router.push("/dashboard/employees");
          return;
        }
        setEmployee(employeeData);

        // Récupérer les mobilités
        const mobilitesData = await usersApi.getUserMobilites(employeeId);
        setMobilites(mobilitesData);

        // Récupérer les formations assignées
        const formationsData = await usersApi.getUserFormations(employeeId);
        setFormations(formationsData);
      } catch (error) {
        console.error("Error fetching employee data:", error);
        toast.error("Impossible de charger les informations de l'employé. Vérifiez votre connexion et actualisez la page.");
        router.push("/dashboard/employees");
      } finally {
        setLoading(false);
      }
    };

    if (employeeId) {
      fetchData();
    }
  }, [employeeId, router]);

  const getFormationsByMobilite = (mobilite: Mobilite) => formations.filter(f => f.mobilite_id === mobilite.id);

  const getStatusBadge = () => {
    if (!employee) return null;
    const isActive = employee.actif !== false;
    return <Badge variant={isActive ? "default" : "destructive"}>{isActive ? "Actif" : "Inactif"}</Badge>;
  };

  const toggleEmployeeStatus = async () => {
    if (!employee) return;
    try {
      const newStatus = employee.actif !== false ? false : true;

      // Utilisation de usersApi.update au lieu d'un fetch direct
      await usersApi.update(employee.id, { actif: newStatus });

      setEmployee({ ...employee, actif: newStatus });
      toast.success(
        newStatus
          ? "L'employé a été activé avec succès"
          : "L'employé a été désactivé avec succès"
      );
    } catch (error) {
      console.error("Erreur lors de la modification du statut:", error);
      toast.error("La modification du statut de l'employé a échoué. Veuillez réessayer.");
    }
  };

  if (loading) return <div className="flex justify-center p-6">Chargement des données...</div>;
  if (!employee) return <div className="text-center p-6">Employé non trouvé</div>;

  const currentMobilite = mobilites.length > 0
    ? (mobilites[0].date_fin ? null : mobilites[0])
    : null;
  const managerHistory = employee.manager_history ?? [];
  const sortedManagerHistory = [...managerHistory].sort((left, right) => {
    if (!left.date_fin && right.date_fin) {
      return -1;
    }

    if (left.date_fin && !right.date_fin) {
      return 1;
    }

    return new Date(right.date_debut).getTime() - new Date(left.date_debut).getTime();
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard/employees")}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Retour
          </Button>
          <h1 className="text-2xl font-bold">
            {employee.prenom} {employee.nom}
          </h1>
          {getStatusBadge()}
        </div>
        {session?.user?.droits_id !== 3 && (
        <Button variant={employee.actif !== false ? "destructive" : "default"} onClick={toggleEmployeeStatus}>
          {employee.actif !== false ? "Désactiver" : "Activer"}
        </Button>
        )}
      </div>

      <Separator />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-1">
          <EmployeeInfoCard employee={employee} />
          <p className="text-sm text-muted-foreground">
            Siège social : {employee.siege?.nom || "-"}
          </p>
          {session?.user?.droits_id === 1 && (
            <div className="mt-4">
              <SousComptesManager employeeId={employee.id} primaryDroitsId={employee.droits_id ?? null} />
            </div>
          )}
          {currentMobilite && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>{employee.actif ? "Poste actuel" : "Dernier poste"}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-3">
                  <Briefcase className="h-10 w-10 text-blue-600 dark:text-blue-400 mt-1" />
                  <div>
                    <h4 className="font-semibold text-xl mb-1">
                      {currentMobilite.poste?.nom || "Poste inconnu"}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Depuis le {new Date(currentMobilite.date_debut).toLocaleDateString("fr-FR")}
                    </p>
                    {currentMobilite.raison && (
                      <p className="text-sm text-muted-foreground mt-1">
                        <span className="font-medium">Raison:</span> {currentMobilite.raison}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Historique des managers</CardTitle>
              <CardDescription>Suivi des affectations manager dans le temps</CardDescription>
            </CardHeader>
            <CardContent>
              {managerHistory.length === 0 ? (
                employee.manager ? (
                  <div className="space-y-2">
                    <div className="font-medium">
                      {employee.manager.prenom} {employee.manager.nom}
                    </div>
                    <p className="text-sm text-muted-foreground">{employee.manager.email}</p>
                    <Badge variant="outline">Actuel</Badge>
                    <p className="text-sm text-muted-foreground">
                      Historique non encore renseigné pour les anciennes affectations.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Aucun historique de manager</p>
                )
              ) : (
                <div className="space-y-4">
                  {sortedManagerHistory.map((entry) => (
                    <div key={entry.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-medium">
                            {entry.manager
                              ? `${entry.manager.prenom} ${entry.manager.nom}`
                              : "Manager supprimé"}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {entry.manager?.email || "Email indisponible"}
                          </p>
                        </div>
                        {!entry.date_fin ? <Badge variant="outline">Actuel</Badge> : null}
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {entry.date_fin ? "Du " : "Depuis "}
                        {new Date(entry.date_debut).toLocaleDateString("fr-FR")}
                        {entry.date_fin
                          ? ` au ${new Date(entry.date_fin).toLocaleDateString("fr-FR")}`
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <Tabs defaultValue="sessions">
            <TabsList className="mb-4">
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="mobilites">Parcours professionnel</TabsTrigger>
            </TabsList>
            <TabsContent value="sessions">
              <EmployeeSessions employeeId={employeeId} />
            </TabsContent>
            <TabsContent value="mobilites">
              <Card>
                <CardHeader>
                  <CardTitle>Historique des postes</CardTitle>
                  <CardDescription>Parcours professionnel et formations associées</CardDescription>
                </CardHeader>
                <CardContent>
                  {mobilites.length === 0 ? (
                    <div className="text-center p-4">
                      <p className="text-muted-foreground">Aucun historique de postes</p>
                    </div>
                  ) : (
                    mobilites.map(mobilite => {
                      const relatedFormations = getFormationsByMobilite(mobilite);
                      return (
                        <div key={mobilite.id} className="pb-6 border-b last:border-0">
                          <div className="flex items-start gap-3 mb-4">
                            <div
                              className={`h-10 w-10 flex items-center justify-center rounded-full ${
                                !mobilite.date_fin ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              <Briefcase className="h-5 w-5" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg">
                                {mobilite.poste?.nom || "Poste inconnu"}
                                {!mobilite.date_fin && (
                                  <Badge className="ml-2" variant="outline">
                                    {employee.actif ? "Actuel" : "Dernier post"}
                                  </Badge>
                                )}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                <span className="font-medium">Date de prise de poste :</span>{" "}
                                {new Date(mobilite.date_debut).toLocaleDateString("fr-FR")}
                                {mobilite.date_fin
                                  ? ` → ${new Date(mobilite.date_fin).toLocaleDateString("fr-FR")}`
                                  : " – Présent"}
                              </p>
                              {mobilite.raison && (
                                <p className="text-sm mt-1">
                                  <span className="text-muted-foreground font-medium">Raison :</span> {mobilite.raison}
                                </p>
                              )}
                            </div>
                          </div>
                          {relatedFormations.length > 0 && (
                            <div className="ml-12">
                              <h4 className="text-sm font-medium flex items-center mb-2">
                                <BookOpen className="mr-2 h-4 w-4" />
                                Formations suivies pendant cette période
                              </h4>
                              <div className="bg-slate-50 dark:bg-slate-900 rounded-md p-3">
                                <ul className="space-y-2">
                                  {relatedFormations.map(formation => (
                                    <li key={formation.id} className="text-sm flex justify-between">
                                      <span>{formation.formation?.nom}</span>
                                      <Badge
                                        variant={
                                          formation.statut === "completee"
                                            ? "default"
                                            : formation.statut === "en_cours"
                                            ? "secondary"
                                            : "outline"
                                        }
                                      >
                                        {formation.statut === "completee"
                                          ? "Complétée"
                                          : formation.statut === "en_cours"
                                          ? "En cours"
                                          : "Non commencée"}
                                      </Badge>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Check, Loader2, Pencil, X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

import { budgetsApi, sessionsApi } from "@/lib/api-utils";
import { formatDzd, serviceTtcToHt } from "@/lib/service-amounts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";

type ServiceKey = "hebergement" | "transport" | "restauration";

interface ServiceAmountPair {
  enabled: boolean;
  ht: number | null;
  ttc: number | null;
}

interface ServiceStatsEntry {
  count: number;
  totalTtc: number;
  totalHt: number;
}

interface ServiceStats {
  hebergement: ServiceStatsEntry;
  transport: ServiceStatsEntry;
  restauration: ServiceStatsEntry;
}

interface EmployeeWithServices {
  id: number;
  nom: string;
  prenom: string;
  matricule: string;
  session: string;
  sessionId: number;
  inscriptionId: number;
  services: Record<ServiceKey, ServiceAmountPair>;
  totalTtc: number;
  totalHt: number;
  allAbsent: boolean;
  presenceInfo: { present: number; total: number };
}

type EditableServiceValues = Record<
  ServiceKey,
  {
    ht: number | null;
    ttc: number | null;
  }
>;

const EMPTY_SERVICE_STATS: ServiceStats = {
  hebergement: { count: 0, totalTtc: 0, totalHt: 0 },
  transport: { count: 0, totalTtc: 0, totalHt: 0 },
  restauration: { count: 0, totalTtc: 0, totalHt: 0 },
};

const createEmptyEditValues = (): EditableServiceValues => ({
  hebergement: { ht: null, ttc: null },
  transport: { ht: null, ttc: null },
  restauration: { ht: null, ttc: null },
});

export default function BudgetPage() {
  const [annee, setAnnee] = useState(new Date().getFullYear());
  const [budget, setBudget] = useState<number | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [newBudget, setNewBudget] = useState("");
  const [loading, setLoading] = useState(true);

  const [budgetPedagoHT, setBudgetPedagoHT] = useState(0);
  const [budgetPedagoTTC, setBudgetPedagoTTC] = useState(0);
  const [budgetServicesHT, setBudgetServicesHT] = useState(0);
  const [budgetServicesTTC, setBudgetServicesTTC] = useState(0);
  const [serviceStats, setServiceStats] = useState<ServiceStats>(EMPTY_SERVICE_STATS);
  const [employeesWithServices, setEmployeesWithServices] = useState<EmployeeWithServices[]>([]);

  const [editingRow, setEditingRow] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<EditableServiceValues>(createEmptyEditValues());

  useEffect(() => {
    void loadData();
  }, [annee]);

  const getServiceHt = (amountHt?: number | null, amountTtc?: number | null) =>
    amountHt ?? serviceTtcToHt(amountTtc) ?? 0;

  const formatServicePair = (service: ServiceAmountPair) => {
    if (!service.enabled) {
      return "-";
    }

    return `${formatDzd(service.ht ?? 0)} / ${formatDzd(service.ttc ?? 0)}`;
  };

  const loadData = async () => {
    setLoading(true);

    try {
      const budgets = await budgetsApi.getAll();
      const foundBudget = budgets.find((item: any) => item.annee === annee);
      setBudget(foundBudget ? foundBudget.montant : null);

      const allSessions = await sessionsApi.getAll();
      const filteredSessions = allSessions.filter(
        (session: any) => new Date(session.date_debut).getFullYear() === annee
      );
      setSessions(filteredSessions);

      let totalPedagoHt = 0;
      let totalPedagoTtc = 0;
      for (const session of filteredSessions) {
        totalPedagoHt += session.budget_ht || 0;
        totalPedagoTtc += session.budget_ttc || 0;
      }
      setBudgetPedagoHT(totalPedagoHt);
      setBudgetPedagoTTC(totalPedagoTtc);

      const employeesData: EmployeeWithServices[] = [];
      const nextStats: ServiceStats = {
        hebergement: { count: 0, totalTtc: 0, totalHt: 0 },
        transport: { count: 0, totalTtc: 0, totalHt: 0 },
        restauration: { count: 0, totalTtc: 0, totalHt: 0 },
      };
      let totalServicesTtc = 0;
      let totalServicesHt = 0;

      for (const session of filteredSessions) {
        try {
          const inscriptions = await sessionsApi.getInscriptions(session.id);
          const validatedInscriptions = inscriptions.filter((inscription: any) => inscription.validee);

          for (const inscription of validatedInscriptions) {
            const services = inscription.services;
            if (!services) {
              continue;
            }

            const presences = inscription.presences || [];
            const totalSeances = presences.length;
            const presentCount = presences.filter((presence: any) => presence.present).length;
            const allAbsent = totalSeances > 0 && presentCount === 0;

            const employeeServices: Record<ServiceKey, ServiceAmountPair> = {
              hebergement: {
                enabled: Boolean(services.hebergement),
                ht: services.hebergement
                  ? getServiceHt(services.hebergement_montant_ht, services.hebergement_montant)
                  : null,
                ttc: services.hebergement ? services.hebergement_montant ?? 0 : null,
              },
              transport: {
                enabled: Boolean(services.transport),
                ht: services.transport
                  ? getServiceHt(services.transport_montant_ht, services.transport_montant)
                  : null,
                ttc: services.transport ? services.transport_montant ?? 0 : null,
              },
              restauration: {
                enabled: Boolean(services.restauration),
                ht: services.restauration
                  ? getServiceHt(services.restauration_montant_ht, services.restauration_montant)
                  : null,
                ttc: services.restauration ? services.restauration_montant ?? 0 : null,
              },
            };

            const employeeTotalTtc =
              (employeeServices.hebergement.enabled ? employeeServices.hebergement.ttc ?? 0 : 0) +
              (employeeServices.transport.enabled ? employeeServices.transport.ttc ?? 0 : 0) +
              (employeeServices.restauration.enabled ? employeeServices.restauration.ttc ?? 0 : 0);
            const employeeTotalHt =
              (employeeServices.hebergement.enabled ? employeeServices.hebergement.ht ?? 0 : 0) +
              (employeeServices.transport.enabled ? employeeServices.transport.ht ?? 0 : 0) +
              (employeeServices.restauration.enabled ? employeeServices.restauration.ht ?? 0 : 0);
            const hasAnyService =
              employeeServices.hebergement.enabled ||
              employeeServices.transport.enabled ||
              employeeServices.restauration.enabled;

            if (employeeServices.hebergement.enabled && !allAbsent) {
              nextStats.hebergement.count += 1;
              nextStats.hebergement.totalTtc += employeeServices.hebergement.ttc ?? 0;
              nextStats.hebergement.totalHt += employeeServices.hebergement.ht ?? 0;
            }

            if (employeeServices.transport.enabled && !allAbsent) {
              nextStats.transport.count += 1;
              nextStats.transport.totalTtc += employeeServices.transport.ttc ?? 0;
              nextStats.transport.totalHt += employeeServices.transport.ht ?? 0;
            }

            if (employeeServices.restauration.enabled && !allAbsent) {
              nextStats.restauration.count += 1;
              nextStats.restauration.totalTtc += employeeServices.restauration.ttc ?? 0;
              nextStats.restauration.totalHt += employeeServices.restauration.ht ?? 0;
            }

            if (hasAnyService && inscription.utilisateur) {
              if (!allAbsent) {
                totalServicesTtc += employeeTotalTtc;
                totalServicesHt += employeeTotalHt;
              }

              employeesData.push({
                id: inscription.utilisateur.id,
                nom: inscription.utilisateur.nom,
                prenom: inscription.utilisateur.prenom,
                matricule: inscription.utilisateur.matricule,
                session: session.nom,
                sessionId: session.id,
                inscriptionId: inscription.id,
                services: employeeServices,
                totalTtc: employeeTotalTtc,
                totalHt: employeeTotalHt,
                allAbsent,
                presenceInfo: { present: presentCount, total: totalSeances },
              });
            }
          }
        } catch (error) {
          console.error(`Error loading inscriptions for session ${session.id}:`, error);
        }
      }

      setBudgetServicesHT(totalServicesHt);
      setBudgetServicesTTC(totalServicesTtc);
      setServiceStats(nextStats);
      setEmployeesWithServices(employeesData);
    } catch (error) {
      console.error("Error loading budget data:", error);
      toast.error("Erreur lors du chargement des donnees budgetaires");
    } finally {
      setLoading(false);
    }
  };

  const handleSetBudget = async () => {
    if (!newBudget) {
      return;
    }

    try {
      const response = await budgetsApi.set(annee, parseInt(newBudget, 10));
      setBudget(response.montant);
      setNewBudget("");
      toast.success("Budget defini avec succes");
    } catch {
      toast.error("La definition du budget a echoue.");
    }
  };

  const handleStartEdit = (employee: EmployeeWithServices) => {
    setEditingRow(`${employee.inscriptionId}`);
    setEditValues({
      hebergement: {
        ht: employee.services.hebergement.enabled ? employee.services.hebergement.ht ?? 0 : null,
        ttc: employee.services.hebergement.enabled ? employee.services.hebergement.ttc ?? 0 : null,
      },
      transport: {
        ht: employee.services.transport.enabled ? employee.services.transport.ht ?? 0 : null,
        ttc: employee.services.transport.enabled ? employee.services.transport.ttc ?? 0 : null,
      },
      restauration: {
        ht: employee.services.restauration.enabled ? employee.services.restauration.ht ?? 0 : null,
        ttc: employee.services.restauration.enabled ? employee.services.restauration.ttc ?? 0 : null,
      },
    });
  };

  const handleCancelEdit = () => {
    setEditingRow(null);
    setEditValues(createEmptyEditValues());
  };

  const handleEditValueChange = (
    serviceKey: ServiceKey,
    amountType: "ht" | "ttc",
    value: string
  ) => {
    const amount = value === "" ? null : Number(value);

    setEditValues((previous) => ({
      ...previous,
      [serviceKey]: {
        ...previous[serviceKey],
        [amountType]: Number.isNaN(amount) ? null : amount,
      },
    }));
  };

  const handleSaveEdit = async (employee: EmployeeWithServices) => {
    try {
      await sessionsApi.updateInscriptionServices(employee.sessionId, employee.inscriptionId, {
        hebergement: employee.services.hebergement.enabled,
        hebergement_montant_ht: employee.services.hebergement.enabled
          ? editValues.hebergement.ht
          : null,
        hebergement_montant: employee.services.hebergement.enabled
          ? editValues.hebergement.ttc
          : null,
        transport: employee.services.transport.enabled,
        transport_montant_ht: employee.services.transport.enabled
          ? editValues.transport.ht
          : null,
        transport_montant: employee.services.transport.enabled
          ? editValues.transport.ttc
          : null,
        restauration: employee.services.restauration.enabled,
        restauration_montant_ht: employee.services.restauration.enabled
          ? editValues.restauration.ht
          : null,
        restauration_montant: employee.services.restauration.enabled
          ? editValues.restauration.ttc
          : null,
      });
      toast.success("Montants mis a jour");
      setEditingRow(null);
      setEditValues(createEmptyEditValues());
      await loadData();
    } catch {
      toast.error("Erreur lors de la mise a jour des montants");
    }
  };

  const renderEditableServiceInputs = (serviceKey: ServiceKey) => (
    <div className="ml-auto grid w-28 gap-1">
      <Input
        type="number"
        min={0}
        step="0.01"
        placeholder="HT"
        value={editValues[serviceKey].ht ?? ""}
        onChange={(event) => handleEditValueChange(serviceKey, "ht", event.target.value)}
      />
      <Input
        type="number"
        min={0}
        step="0.01"
        placeholder="TTC"
        value={editValues[serviceKey].ttc ?? ""}
        onChange={(event) => handleEditValueChange(serviceKey, "ttc", event.target.value)}
      />
    </div>
  );

  const absentCount = employeesWithServices.filter((employee) => employee.allAbsent).length;
  const grandTotalHT = budgetPedagoHT + budgetServicesHT;
  const grandTotalTTC = budgetPedagoTTC + budgetServicesTTC;

  const pieData = [
    { name: "Pedagogie TTC", value: budgetPedagoTTC },
    { name: "Services TTC", value: budgetServicesTTC },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Budget annuel de formation ({annee})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex items-center gap-4">
            <Input
              type="number"
              min={0}
              placeholder="Definir le budget annuel (DZD)"
              value={newBudget}
              onChange={(event) => setNewBudget(event.target.value)}
            />
            <Button onClick={handleSetBudget}>Definir / Modifier</Button>
            <Input
              type="number"
              min={2000}
              max={2100}
              value={annee}
              onChange={(event) => setAnnee(Number(event.target.value))}
              className="w-24"
            />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h3 className="mb-4 text-lg font-semibold">Recapitulatif budgetaire</h3>

              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">Budget annuel global</div>
                <div className="text-xl font-bold">
                  {budget !== null ? formatDzd(budget) : "Non defini"}
                </div>
              </div>

              <div className="space-y-2 border-t pt-3">
                <div className="text-sm font-semibold">Budget pedagogique</div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">HT:</span>
                  <span className="font-medium">{formatDzd(budgetPedagoHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">TTC:</span>
                  <span className="font-medium">{formatDzd(budgetPedagoTTC)}</span>
                </div>
              </div>

              <div className="space-y-2 border-t pt-3">
                <div className="text-sm font-semibold">Budget services</div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">HT:</span>
                  <span className="font-medium">{formatDzd(budgetServicesHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">TTC:</span>
                  <span className="font-medium">{formatDzd(budgetServicesTTC)}</span>
                </div>
              </div>

              <div className="space-y-2 rounded-md bg-blue-50 p-3">
                <div className="text-sm font-semibold">Grand total</div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">HT total:</span>
                  <span className="text-lg font-bold">{formatDzd(grandTotalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">TTC total:</span>
                  <span className="text-lg font-bold text-blue-600">{formatDzd(grandTotalTTC)}</span>
                </div>
              </div>

              {budget !== null ? (
                <div className="space-y-2 border-t pt-3">
                  <div className="flex justify-between">
                    <span className="text-sm font-semibold">Reste disponible:</span>
                    <span
                      className={`font-bold ${
                        budget - grandTotalTTC < 0 ? "text-red-600" : "text-green-600"
                      }`}
                    >
                      {formatDzd(budget - grandTotalTTC)}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={(entry: any) => (entry.value ? `${entry.name}: ${formatDzd(entry.value)}` : entry.name)}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`${entry.name}-${index}`} fill={index === 0 ? "#2563eb" : "#10b981"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => formatDzd(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <Tabs defaultValue="sessions" className="mt-8">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="employees">Collaborateurs avec services</TabsTrigger>
              <TabsTrigger value="services">Recap services</TabsTrigger>
            </TabsList>

            {absentCount > 0 ? (
              <Alert variant="destructive" className="mt-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  {absentCount} collaborateur(s) totalement absent(s) - leurs montants de
                  services sont exclus des totaux budgetaires.
                </AlertDescription>
              </Alert>
            ) : null}

            <TabsContent value="sessions" className="mt-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Session</TableHead>
                      <TableHead>Formation</TableHead>
                      <TableHead className="text-right">Budget HT</TableHead>
                      <TableHead className="text-right">Budget TTC</TableHead>
                      <TableHead className="text-center">Debut</TableHead>
                      <TableHead className="text-center">Fin</TableHead>
                      <TableHead className="text-center">Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="py-4 text-center text-muted-foreground">
                          Aucune session pour cette annee
                        </TableCell>
                      </TableRow>
                    ) : (
                      sessions.map((session: any) => (
                        <TableRow key={session.id}>
                          <TableCell>{session.nom}</TableCell>
                          <TableCell>{session.formation?.nom || "-"}</TableCell>
                          <TableCell className="text-right">{formatDzd(session.budget_ht)}</TableCell>
                          <TableCell className="text-right">{formatDzd(session.budget_ttc)}</TableCell>
                          <TableCell className="text-center">
                            {new Date(session.date_debut).toLocaleDateString("fr-FR")}
                          </TableCell>
                          <TableCell className="text-center">
                            {new Date(session.date_fin).toLocaleDateString("fr-FR")}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline">{session.statut}</Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="employees" className="mt-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Matricule</TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead>Prenom</TableHead>
                      <TableHead>Session</TableHead>
                      <TableHead className="text-center">Presences</TableHead>
                      <TableHead className="text-right">Hebergement HT/TTC</TableHead>
                      <TableHead className="text-right">Transport HT/TTC</TableHead>
                      <TableHead className="text-right">Restauration HT/TTC</TableHead>
                      <TableHead className="text-right">Total HT/TTC</TableHead>
                      <TableHead className="text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employeesWithServices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="py-4 text-center text-muted-foreground">
                          Aucun collaborateur n&apos;a beneficie de services
                        </TableCell>
                      </TableRow>
                    ) : (
                      employeesWithServices.map((employee) => {
                        const rowKey = `${employee.inscriptionId}`;
                        const isEditing = editingRow === rowKey;

                        return (
                          <TableRow
                            key={`${employee.id}-${employee.sessionId}`}
                            className={employee.allAbsent ? "opacity-60 line-through" : ""}
                          >
                            <TableCell>{employee.matricule}</TableCell>
                            <TableCell>{employee.nom}</TableCell>
                            <TableCell>{employee.prenom}</TableCell>
                            <TableCell>{employee.session}</TableCell>
                            <TableCell className="text-center">
                              {employee.presenceInfo.total > 0 ? (
                                <span
                                  className={
                                    employee.allAbsent
                                      ? "font-semibold text-red-600"
                                      : employee.presenceInfo.present < employee.presenceInfo.total
                                        ? "text-orange-600"
                                        : "text-green-600"
                                  }
                                >
                                  {employee.presenceInfo.present}/{employee.presenceInfo.total}
                                  {employee.allAbsent ? (
                                    <Badge variant="destructive" className="ml-2 text-xs">
                                      Absent total
                                    </Badge>
                                  ) : null}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">N/A</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {isEditing
                                ? renderEditableServiceInputs("hebergement")
                                : formatServicePair(employee.services.hebergement)}
                            </TableCell>
                            <TableCell className="text-right">
                              {isEditing
                                ? renderEditableServiceInputs("transport")
                                : formatServicePair(employee.services.transport)}
                            </TableCell>
                            <TableCell className="text-right">
                              {isEditing
                                ? renderEditableServiceInputs("restauration")
                                : formatServicePair(employee.services.restauration)}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {`${formatDzd(employee.totalHt)} / ${formatDzd(employee.totalTtc)}`}
                            </TableCell>
                            <TableCell className="text-center">
                              {isEditing ? (
                                <div className="flex justify-center gap-1">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    onClick={() => handleSaveEdit(employee)}
                                  >
                                    <Check className="h-4 w-4 text-green-600" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    onClick={handleCancelEdit}
                                  >
                                    <X className="h-4 w-4 text-red-600" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  onClick={() => handleStartEdit(employee)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="services" className="mt-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {([
                  ["Hebergement", serviceStats.hebergement],
                  ["Transport", serviceStats.transport],
                  ["Restauration", serviceStats.restauration],
                ] as const).map(([label, stats]) => (
                  <Card key={label}>
                    <CardHeader>
                      <CardTitle className="text-lg">{label}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Beneficiaires:</span>
                          <span className="font-semibold">{stats.count}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">HT:</span>
                          <span className="font-bold">{formatDzd(stats.totalHt)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">TTC:</span>
                          <span className="font-bold text-blue-600">{formatDzd(stats.totalTtc)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

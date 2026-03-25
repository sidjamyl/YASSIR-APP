"use client";

import { useState, useEffect } from "react";
import { Separator } from "@/components/ui/separator";
import DashboardStats from "./components/dashboard-stats";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Info, Loader2 } from "lucide-react";
import { bilanApi } from "@/lib/api-utils";

export default function DashboardPage() {
  const [bilanAnnee, setBilanAnnee] = useState(new Date().getFullYear());
  const [bilanData, setBilanData] = useState<any[]>([]);
  const [bilanLoading, setBilanLoading] = useState(false);

  const loadBilan = async () => {
    setBilanLoading(true);
    try {
      const data = await bilanApi.getByYear(bilanAnnee);
      setBilanData(data);
    } catch (error) {
      console.error("Error loading bilan:", error);
    } finally {
      setBilanLoading(false);
    }
  };

  useEffect(() => {
    loadBilan();
  }, [bilanAnnee]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-primary">Tableau de bord</h1>
        <p className="text-muted-foreground mt-2">
          Bienvenue sur votre application de gestion des passeports de formation.
        </p>
      </div>
      
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Information</AlertTitle>
        <AlertDescription>
          Ce tableau de bord vous présente une vue d&apos;ensemble des activités de formation et des statistiques clés.
        </AlertDescription>
      </Alert>
      
      <Separator />

      <Tabs defaultValue="stats">
        <TabsList>
          <TabsTrigger value="stats">Statistiques générales</TabsTrigger>
          <TabsTrigger value="bilan">Bilan annuel</TabsTrigger>
        </TabsList>

        <TabsContent value="stats" className="mt-4">
          <Card className="bg-card/50 border shadow-sm">
            <CardHeader>
              <CardTitle>Statistiques générales</CardTitle>
              <CardDescription>
                Vue d&apos;ensemble de votre système de gestion des formations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DashboardStats />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bilan" className="mt-4">
          <Card className="bg-card/50 border shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Bilan annuel des formations</CardTitle>
                  <CardDescription>
                    Collaborateurs ayant suivi au moins une formation dans l&apos;année
                  </CardDescription>
                </div>
                <Input
                  type="number"
                  min={2000}
                  max={2100}
                  value={bilanAnnee}
                  onChange={(e) => setBilanAnnee(Number(e.target.value))}
                  className="w-24"
                />
              </div>
            </CardHeader>
            <CardContent>
              {bilanLoading ? (
                <div className="flex justify-center items-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : bilanData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Aucun collaborateur n&apos;a suivi de formation en {bilanAnnee}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground">
                    {bilanData.length} collaborateur(s) ayant suivi au moins une formation en {bilanAnnee}
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Matricule</TableHead>
                          <TableHead>Nom</TableHead>
                          <TableHead>Prénom</TableHead>
                          <TableHead>Siège</TableHead>
                          <TableHead>Catégorie</TableHead>
                          <TableHead>Formations</TableHead>
                          <TableHead className="text-center">Nb formations</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {bilanData.map((emp: any) => (
                          <TableRow key={emp.id}>
                            <TableCell>{emp.matricule}</TableCell>
                            <TableCell>{emp.nom}</TableCell>
                            <TableCell>{emp.prenom}</TableCell>
                            <TableCell>{emp.siege || "-"}</TableCell>
                            <TableCell>{emp.categorie || "-"}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {emp.formations.map((f: any, idx: number) => (
                                  <Badge
                                    key={idx}
                                    variant={f.statut === "completee" ? "default" : "outline"}
                                    className="text-xs"
                                  >
                                    {f.nom}
                                    {f.session_nom ? ` (${f.session_nom})` : ""}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-center font-semibold">
                              {emp.formations.length}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}


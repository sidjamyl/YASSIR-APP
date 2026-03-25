import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Clock, GraduationCap, User } from "lucide-react";
import type { Utilisateur, FormationAssignee } from "@/lib/types";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";

interface Props {
  utilisateur: Utilisateur;
  formationsAssignees: FormationAssignee[];
}

export default function EmployeeDashboard({ utilisateur, formationsAssignees }: Props) {
  // Statistiques personnelles
  const total = formationsAssignees.length;
  const completed = formationsAssignees.filter(f => f.statut === "completee").length;
  const inProgress = formationsAssignees.filter(f => f.statut === "en_cours").length;
  const notStarted = formationsAssignees.filter(f => f.statut === "non_faite").length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Données pour le graphique camembert
  const pieData = [
    { name: "Validées", value: completed },
    { name: "En cours", value: inProgress },
    { name: "Non commencées", value: notStarted }
  ];
  const COLORS = ["#22c55e", "#2563eb", "#fbbf24"]; // vert, bleu, jaune

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <User className="h-6 w-6 text-[var(--brand-primary)]" />
        <div>
          <div className="font-bold text-lg">{utilisateur.prenom} {utilisateur.nom}</div>
          <div className="text-xs text-muted-foreground">{utilisateur.email}</div>
        </div>
      </div>
      {/* Graphique principal */}
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-[var(--brand-primary)]" />
              <span className="font-semibold">Formations assignées</span>
              <Badge variant="outline">{total}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="font-semibold">Formations validées</span>
              <Badge variant="default">{completed}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[var(--brand-secondary)]" />
              <span className="font-semibold">En cours</span>
              <Badge variant="secondary">{inProgress}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">Non commencées</span>
              <Badge variant="outline">{notStarted}</Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex flex-col gap-2 relative">
            <div className="font-semibold mb-1">Taux de complétion</div>
            <Progress value={completionRate} className="h-3" />
            <div className="text-sm mt-2">
              {completionRate}% des formations assignées sont validées.
            </div>
            {/* Mini-graphique camembert en bas à droite */}
            
          </CardContent>
        </Card>
      </div>
      <div>
        <div className="font-semibold mb-2">Dernières formations assignées</div>
        <div className="space-y-2">
          {formationsAssignees.slice(0, 5).map(f => (
            <div key={f.id} className="flex items-center gap-2 text-sm">
              <span className="font-medium">{f.formation?.nom || "Formation"}</span>
              <Badge variant={
                f.statut === "completee"
                  ? "default"
                  : f.statut === "en_cours"
                  ? "secondary"
                  : "outline"
              }>
                {f.statut === "completee"
                  ? "Validée"
                  : f.statut === "en_cours"
                  ? "En cours"
                  : "Non commencée"}
              </Badge>
            </div>
          ))}
          {formationsAssignees.length === 0 && (
            <div className="text-muted-foreground text-sm">Aucune formation assignée.</div>
          )}
        </div>
      </div>
    </div>
  );
}

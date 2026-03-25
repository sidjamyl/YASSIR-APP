"use client";

import { useEffect, useState } from "react";
import { 
  Users, 
  BookOpen, 
  Award, 
  CheckCircle, 
  Calendar, 
  UserCheck, 
  Clock, 
  Briefcase,
  BarChart,
  TrendingUp,
  AlertCircle,
  FileCheck,
  PieChart,
  LineChart,
  Binary,
  CheckCircle2,
  Activity,
  TrendingDown,
  User,
  Target
} from "lucide-react";
import { toast } from "sonner";
import StatsCard from "./stats-card";
import { fetchData } from "@/lib/api-utils";
import { Stats } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";

// Importation de la bibliothèque de graphiques
import {
  Bar,
  BarChart as RechartsBarChart,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  CartesianGrid,
  Area,
  AreaChart
} from "recharts";

// Types pour les données des graphiques
type FormationCount = Record<number, number>;
type SuccessRateByFormation = Record<number, {
  name: string;
  rate: number;
  completed: number;
  total: number;
}>;

// Modifiez votre interface CustomizedLabelProps pour être compatible avec PieLabelProps
interface CustomizedLabelProps {
  cx: number;
  cy: number;
  midAngle: number | undefined; // Modifier ici pour accepter undefined
  innerRadius: number;
  outerRadius: number;
  percent: number;
  index: number;
  name?: string;
  value: number;
  fill?: string;
}

export default function DashboardStats() {
  const [stats, setStats] = useState<Stats>({
    // Statistiques de base
    employeesCount: 0,
    formationsCount: 0,
    assignedFormationsCount: 0,
    completedFormationsCount: 0,
    
    // Nouvelles statistiques
    activeSessionsCount: 0,
    upcomingSessionsCount: 0,
    completedSessionsCount: 0,
    averageCompletionRate: 0,
    totalInscriptionsCount: 0,
    pendingInscriptionsCount: 0,
    validatedInscriptionsCount: 0,
    inscriptionRatio: 0,
    mobilityCount: 0,
    sessionsThisMonth: 0,
    
    // Distributions
    formationTypeDistribution: {
      presentiel: 0,
      distanciel: 0,
      e_learning: 0
    },
    sessionStatusDistribution: {
      planifiee: 0,
      en_cours: 0,
      terminee: 0,
      annulee: 0
    },
    
    // Nouvelles métriques pour les graphiques
    formationCompletionByMonth: [],
    formationPopularity: [],
    formationSuccessRate: [],
    
    // Nouvelles métriques pour inscriptions et sessions
    inscriptionsByMonth: [],
    inscriptionStatusDistribution: {
      validee: 0,
      non_validee: 0,
      convertie: 0
    },
    sessionsByMonth: [],
    sessionLocationDistribution: [],
    topEmployeeStats: []
  });
  
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('all');

  // Couleurs pour les graphiques
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#8dd1e1'];
  const RADIAN = Math.PI / 180;

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        
        // 1. Récupérer les utilisateurs
        const employeesData = await fetchData<any[]>('/api/utilisateurs');
        const employeesCount = employeesData.filter((user) => user.droits_id === 2).length;
        
        // 2. Récupérer les formations
        const formationsData = await fetchData<any[]>('/api/formations');
        const formationsCount = formationsData.length;
        
        // Distribution des types de formation
        const formationTypeDistribution = {
          presentiel: formationsData.filter(f => f.type === 'presentiel').length,
          distanciel: formationsData.filter(f => f.type === 'distanciel').length,
          e_learning: formationsData.filter(f => f.type === 'e_learning').length
        };
        
        // 3. Récupérer toutes les formations assignées
        const assignedData = await fetchData<any[]>('/api/formations-assignees');
        const assignedFormationsCount = assignedData.length;
        
        // Formations complétées
        const completedFormationsCount = assignedData.filter(
          (formation) => formation.statut === "completee"
        ).length;
        
        // Taux moyen de complétion
        const averageCompletionRate = assignedFormationsCount > 0 
          ? Math.round((completedFormationsCount / assignedFormationsCount) * 100) 
          : 0;
        
        // Popularité des formations (top 5)
        const formationCounts: FormationCount = {};
        assignedData.forEach(assignment => {
          const formationId = assignment.formation_id as number;
          formationCounts[formationId] = (formationCounts[formationId] || 0) + 1;
        });
        
        // Convertir en tableau pour le tri
        const formationPopularityArray = Object.entries(formationCounts)
          .map(([formationIdStr, count]) => {
            const formationId = parseInt(formationIdStr, 10);
            const formation = formationsData.find(f => f.id === formationId);
            return {
              name: formation ? formation.nom.slice(0, 15) + (formation.nom.length > 15 ? '...' : '') : `Formation ${formationId}`,
              value: count as number,
              fill: COLORS[formationId % COLORS.length]
            };
          })
          .sort((a, b) => b.value - a.value)
          .slice(0, 5);
        
        // Taux de participation par formation (top 5)
        const successRateByFormation: SuccessRateByFormation = {};
        formationsData.forEach(formation => {
          const assignmentsForFormation = assignedData.filter(a => a.formation_id === formation.id);
          const completedForFormation = assignmentsForFormation.filter(a => a.statut === "completee").length;
          const totalForFormation = assignmentsForFormation.length;
          
          if (totalForFormation > 0) {
            const successRate = Math.round((completedForFormation / totalForFormation) * 100);
            successRateByFormation[formation.id] = {
              name: formation.nom.slice(0, 15) + (formation.nom.length > 15 ? '...' : ''),
              rate: successRate,
              completed: completedForFormation,
              total: totalForFormation
            };
          }
        });
        
        const formationSuccessRateArray = Object.values(successRateByFormation)
          .sort((a, b) => b.rate - a.rate)
          .slice(0, 5)
          .map((item, index) => ({
            ...item,
            fill: COLORS[index % COLORS.length]
          }));
        
        // Génération de données mensuelles pour les six derniers mois
        const currentDate = new Date();
        const formationCompletionByMonth = [];
        
        for (let i = 5; i >= 0; i--) {
          const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
          const monthName = month.toLocaleDateString('fr-FR', { month: 'short' });
          
          const completionsInMonth = assignedData.filter(assignment => {
            if (!assignment.date_fin) return false;
            const completionDate = new Date(assignment.date_fin);
            return completionDate.getMonth() === month.getMonth() && 
                   completionDate.getFullYear() === month.getFullYear() &&
                   assignment.statut === "completee";
          }).length;
          
          formationCompletionByMonth.push({
            name: monthName,
            completions: completionsInMonth
          });
        }
        
        // 4. Récupérer les sessions
        const sessionsData = await fetchData<any[]>('/api/sessions');
        
        // Sessions actives, à venir et terminées
        const now = new Date();
        const activeSessionsCount = sessionsData.filter(session => {
          const startDate = new Date(session.date_debut);
          const endDate = new Date(session.date_fin);
          return startDate <= now && endDate >= now;
        }).length;
        
        const upcomingSessionsCount = sessionsData.filter(session => {
          const startDate = new Date(session.date_debut);
          return startDate > now;
        }).length;
        
        const completedSessionsCount = sessionsData.filter(session => {
          const endDate = new Date(session.date_fin);
          return endDate < now;
        }).length;
        
        // Distribution des statuts de session
        const sessionStatusDistribution = {
          planifiee: sessionsData.filter(s => s.statut === 'planifiee').length,
          en_cours: sessionsData.filter(s => s.statut === 'en_cours').length,
          terminee: sessionsData.filter(s => s.statut === 'terminee').length,
          annulee: sessionsData.filter(s => s.statut === 'annulee').length
        };
        
        // Sessions ce mois-ci
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const sessionsThisMonth = sessionsData.filter(session => {
          const sessionDate = new Date(session.date_debut);
          return sessionDate.getMonth() === currentMonth && 
                 sessionDate.getFullYear() === currentYear;
        }).length;
        
        // Distribution des lieux des sessions
        const locationCounts: Record<string, number> = {};
        sessionsData.forEach(session => {
          const location = session.lieu || 'Non spécifié';
          locationCounts[location] = (locationCounts[location] || 0) + 1;
        });
        
        const sessionLocationDistribution = Object.entries(locationCounts)
          .map(([location, count], index) => ({
            name: location,
            value: count,
            fill: COLORS[index % COLORS.length]
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5);
        
        // Sessions par mois
        const sessionsByMonth = [];
        for (let i = 5; i >= 0; i--) {
          const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
          const monthName = month.toLocaleDateString('fr-FR', { month: 'short' });
          
          const plannedSessions = sessionsData.filter(session => {
            const sessionDate = new Date(session.date_debut);
            return sessionDate.getMonth() === month.getMonth() && 
                   sessionDate.getFullYear() === month.getFullYear() &&
                   session.statut === "planifiee";
          }).length;
          
          const activeSessions = sessionsData.filter(session => {
            const sessionDate = new Date(session.date_debut);
            return sessionDate.getMonth() === month.getMonth() && 
                   sessionDate.getFullYear() === month.getFullYear() &&
                   session.statut === "en_cours";
          }).length;
          
          const completedSessions = sessionsData.filter(session => {
            const sessionDate = new Date(session.date_debut);
            return sessionDate.getMonth() === month.getMonth() && 
                   sessionDate.getFullYear() === month.getFullYear() &&
                   session.statut === "terminee";
          }).length;
          
          sessionsByMonth.push({
            name: monthName,
            planifiées: plannedSessions,
            'en cours': activeSessions,
            terminées: completedSessions
          });
        }
        
        // 5. Récupérer les inscriptions
        let totalInscriptionsCount = 0;
        let pendingInscriptionsCount = 0;
        let validatedInscriptionsCount = 0;
        let convertedInscriptionsCount = 0;
        
        // Compter les inscriptions par session
        for (const session of sessionsData) {
          if (session.inscriptions) {
            totalInscriptionsCount += session.inscriptions.length;
            pendingInscriptionsCount += session.inscriptions.filter((i: any) => !i.validee).length;
            validatedInscriptionsCount += session.inscriptions.filter((i: any) => i.validee).length;
            convertedInscriptionsCount += session.inscriptions.filter((i: any) => i.convertie_en_formation).length;
          }
        }
        
        // Distribution du statut des inscriptions pour pie chart
        const inscriptionStatusDistribution = {
          validee: validatedInscriptionsCount,
          non_validee: pendingInscriptionsCount,
          convertie: convertedInscriptionsCount
        };
        
        // Ratio d'inscriptions validées
        const inscriptionRatio = totalInscriptionsCount > 0 
          ? Math.round((validatedInscriptionsCount / totalInscriptionsCount) * 100) 
          : 0;
        
        // Inscriptions par mois
        const inscriptionsByMonth = [];
        for (let i = 5; i >= 0; i--) {
          const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
          const monthName = month.toLocaleDateString('fr-FR', { month: 'short' });
          
          // Calculer les inscriptions totales et validées pour ce mois
          let monthTotalInscriptions = 0;
          let monthValidatedInscriptions = 0;
          
          sessionsData.forEach(session => {
            if (session.inscriptions) {
              const sessionInscriptions = session.inscriptions.filter((inscription: any) => {
                if (!inscription.date_inscription) return false;
                const inscriptionDate = new Date(inscription.date_inscription);
                return inscriptionDate.getMonth() === month.getMonth() && 
                       inscriptionDate.getFullYear() === month.getFullYear();
              });
              
              monthTotalInscriptions += sessionInscriptions.length;
              monthValidatedInscriptions += sessionInscriptions.filter((i: any) => i.validee).length;
            }
          });
          
          inscriptionsByMonth.push({
            name: monthName,
            total: monthTotalInscriptions,
            validées: monthValidatedInscriptions
          });
        }
        
        // 6. Statistiques des employés les plus actifs (top 3)
        const employeeStats: Record<number, { id: number; name: string; totalFormations: number; completedFormations: number }> = {};
        
        // Analyser les formations assignées par employé
        assignedData.forEach(assignment => {
          const userId = assignment.utilisateur_id as number;
          const user = employeesData.find(u => u.id === userId);
          
          if (user) {
            if (!employeeStats[userId]) {
              employeeStats[userId] = {
                id: userId,
                name: `${user.prenom} ${user.nom}`,
                totalFormations: 0,
                completedFormations: 0
              };
            }
            
            employeeStats[userId].totalFormations++;
            
            if (assignment.statut === "completee") {
              employeeStats[userId].completedFormations++;
            }
          }
        });
        
        const topEmployeeStats = Object.values(employeeStats)
          .sort((a, b) => b.completedFormations - a.completedFormations)
          .slice(0, 3)
          .map(employee => ({
            ...employee,
            completionRate: Math.round((employee.completedFormations / employee.totalFormations) * 100)
          }));
        
        // 7. Récupérer les mobilités
        const mobilites = await fetchData<any[]>('/api/mobilites');
        const mobilityCount = mobilites.length;
        
        setStats({
          // Statistiques de base
          employeesCount,
          formationsCount,
          assignedFormationsCount,
          completedFormationsCount,
          
          // Nouvelles statistiques
          activeSessionsCount,
          upcomingSessionsCount,
          completedSessionsCount,
          averageCompletionRate,
          totalInscriptionsCount,
          pendingInscriptionsCount,
          validatedInscriptionsCount,
          inscriptionRatio,
          mobilityCount,
          sessionsThisMonth,
          
          // Distributions
          formationTypeDistribution,
          sessionStatusDistribution,
          
          // Nouvelles métriques pour les graphiques
          formationCompletionByMonth,
          formationPopularity: formationPopularityArray,
          formationSuccessRate: formationSuccessRateArray,
          
          // Nouvelles métriques pour inscriptions et sessions
          inscriptionsByMonth,
          inscriptionStatusDistribution,
          sessionsByMonth,
          sessionLocationDistribution,
          topEmployeeStats
        });
        
      } catch (error) {
        console.error("Erreur lors du chargement des statistiques", error);
        toast.error("Impossible de charger les statistiques du tableau de bord. Veuillez actualiser la page.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Fonction utilitaire pour calculer les pourcentages
  function calculatePercentage(value: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }
  
  // Fonction pour le rendu des labels dans les graphiques en camembert
  const renderCustomizedLabel = (props: CustomizedLabelProps) => {
    const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;
    // Gérer le cas où midAngle est undefined
    const angle = midAngle || 0;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-angle * RADIAN);
    const y = cy + radius * Math.sin(-angle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={12}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  // Données pour les graphiques en camembert
  const formationTypeData = [
    { name: 'Présentiel', value: stats.formationTypeDistribution.presentiel, fill: '#0088FE' },
    { name: 'Distanciel', value: stats.formationTypeDistribution.distanciel, fill: '#00C49F' },
    { name: 'E-Learning', value: stats.formationTypeDistribution.e_learning, fill: '#FFBB28' }
  ];
  
  const inscriptionStatusData = [
    { name: 'Validées', value: stats.inscriptionStatusDistribution.validee, fill: '#0088FE' },
    { name: 'Non validées', value: stats.inscriptionStatusDistribution.non_validee, fill: '#FF8042' },
    { name: 'Converties en formation', value: stats.inscriptionStatusDistribution.convertie, fill: '#00C49F' }
  ];

  return (
    <div className="space-y-8">
      {/* Vue générale - Statistiques de haut niveau */}
      <div className="flex flex-col space-y-6">
        {/* Section 1: Statistiques principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Employés"
            value={stats.employeesCount}
            description="Employés enregistrés"
            icon={Users}
          />
          
          <StatsCard
            title="Formations"
            value={stats.formationsCount}
            description="Formations disponibles"
            icon={BookOpen}
          />
          
          <StatsCard
            title="Sessions"
            value={sessionsTotal()}
            description={`${stats.activeSessionsCount} sessions en cours`}
            icon={Calendar}
          />
          
          <StatsCard
            title="Inscriptions"
            value={stats.totalInscriptionsCount}
            description={`${stats.inscriptionRatio}% validées`}
            icon={UserCheck}
          />
        </div>

        {/* Section 2: Vue d'ensemble - Graphique multi-données */}
        <Card>
          <CardHeader>
            <CardTitle>Vue d'ensemble</CardTitle>
            <CardDescription>
              Évolution des formations, sessions et inscriptions sur les 6 derniers mois
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsLineChart
                data={getOverviewData()}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="formations" stroke="#0088FE" activeDot={{ r: 8 }} strokeWidth={2} />
                <Line type="monotone" dataKey="sessions" stroke="#00C49F" strokeWidth={2} />
                <Line type="monotone" dataKey="inscriptions" stroke="#FFBB28" strokeWidth={2} />
              </RechartsLineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
        {/* Section 3: Indicateurs de performance clés */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <p className="text-muted-foreground text-sm">Taux de participation</p>
                <div className="relative flex justify-center">
                  <div className="text-4xl font-bold">{stats.averageCompletionRate}%</div>
                  {stats.averageCompletionRate > 50 ? (
                    <TrendingUp className="h-5 w-5 text-green-500 ml-2 mt-2" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-amber-500 ml-2 mt-2" />
                  )}
                </div>
                <Progress 
                  value={stats.averageCompletionRate} 
                  className={`h-2 mt-2 ${stats.averageCompletionRate > 50 ? "[--progress-foreground:theme(colors.green.500)]" : "[--progress-foreground:theme(colors.amber.500)]"}`}
                />
                <p className="text-xs text-muted-foreground pt-2">
                  Formations complétées / formations assignées
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <p className="text-muted-foreground text-sm">Taux de validation des inscriptions</p>
                <div className="relative flex justify-center">
                  <div className="text-4xl font-bold">{stats.inscriptionRatio}%</div>
                  {stats.inscriptionRatio > 50 ? (
                    <TrendingUp className="h-5 w-5 text-green-500 ml-2 mt-2" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-amber-500 ml-2 mt-2" />
                  )}
                </div>
                <Progress  
                  value={stats.inscriptionRatio} 
                  className={`h-2 mt-2 ${stats.inscriptionRatio > 50 ? "[--progress-foreground:theme(colors.green.500)]" : "[--progress-foreground:theme(colors.amber.500)]"}`}
                />
                <p className="text-xs text-muted-foreground pt-2">
                  Inscriptions validées / inscriptions totales
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <p className="text-muted-foreground text-sm">Sessions actives</p>
                <div className="relative flex justify-center">
                  <div className="text-4xl font-bold">{stats.activeSessionsCount}</div>
                  <Activity className="h-5 w-5 text-primary ml-2 mt-2" />
                </div>
                <Progress 
                  value={calculatePercentage(stats.activeSessionsCount, sessionsTotal())} 
                  className="h-2 mt-2"
                />
                <p className="text-xs text-muted-foreground pt-2">
                  {calculatePercentage(stats.activeSessionsCount, sessionsTotal())}% des sessions sont actuellement en cours
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Onglets statistiques détaillées */}
      <Tabs defaultValue="formations" className="w-full">
        <TabsList className="grid grid-cols-3 max-w-md mb-4">
          <TabsTrigger value="formations">Formations</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="inscriptions">Inscriptions</TabsTrigger>
        </TabsList>
        
        {/* Onglet Formations */}
        <TabsContent value="formations" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Taux de participation"
              value={`${stats.averageCompletionRate}%`}
              description="Formations complétées"
              icon={CheckCircle2}
            />
            
          
            
            <StatsCard
              title="Nombre de formations"
              value={stats.formationPopularity.length}
              description="nombre de formations créees sur la plateforme"
              icon={BarChart}
            />
            
           


          </div>
          
          {/* Nouvelle section avec des graphiques */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Graphique de distribution des types de formation */}
              <Card>
              <CardHeader>
                <CardTitle>Taux de participation par formation</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {stats.formationSuccessRate.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={stats.formationSuccessRate} margin={{ left: 20 }}>
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 12 }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        domain={[0, 100]} 
                        tickFormatter={(value) => `${value}%`} 
                      />
                      <Tooltip formatter={(value) => [`${value}%`, 'Taux de participation']} />
                      <Bar dataKey="rate" name="Taux de participation">
                        {stats.formationSuccessRate.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </RechartsBarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">Aucune donnée disponible</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Graphique des formations les plus populaires */}
            <Card>
              <CardHeader>
                <CardTitle>Formations les plus populaires</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {stats.formationPopularity.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={stats.formationPopularity} layout="vertical" margin={{ left: 20 }}>
                      <XAxis type="number" />
                      <YAxis 
                        type="category" 
                        dataKey="name" 
                        width={100}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip />
                      <Bar dataKey="value" name="Nombre d'inscriptions">
                        {stats.formationPopularity.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </RechartsBarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">Aucune donnée disponible</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Graphique du taux de participation par formation */}
          
            {/* Graphique des formations complétées par mois */}
            <Card>
              <CardHeader>
                <CardTitle>Formations complétées par mois</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {stats.formationCompletionByMonth.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={stats.formationCompletionByMonth}>
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="completions" name="Formations complétées" fill="#8884d8" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">Aucune donnée disponible</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Section employés performants */}
          <Card>
            <CardHeader>
              <CardTitle>Top 3 des employés les plus actifs</CardTitle>
              <CardDescription>
                Employés ayant terminé le plus grand nombre de formations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {stats.topEmployeeStats.map((employee, index) => (
                  <div key={employee.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center mr-3 
                          ${index === 0 ? "bg-yellow-100 text-yellow-700" : 
                            index === 1 ? "bg-gray-100 text-gray-700" : 
                            "bg-amber-100 text-amber-700"}`}>
                          {index + 1}
                        </div>
                        <span className="font-medium">{employee.name}</span>
                      </div>
                      <span className="text-sm">
                        {employee.completedFormations} / {employee.totalFormations} formations
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span>Taux de complétion</span>
                        <span>{employee.completionRate}%</span>
                      </div>
                      <Progress value={employee.completionRate} className="h-2" />
                    </div>
                  </div>
                ))}
                
                {stats.topEmployeeStats.length === 0 && (
                  <div className="text-center py-6">
                    <p className="text-muted-foreground">Aucune donnée disponible</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Onglet Sessions */}
        <TabsContent value="sessions" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatsCard
              title="Sessions Actives"
              value={stats.activeSessionsCount}
              description="En cours actuellement"
              icon={Calendar}
            />
            
            <StatsCard
              title="Sessions à Venir"
              value={stats.upcomingSessionsCount}
              description="Planifiées"
              icon={Clock}
            />
            
            <StatsCard
              title="Sessions Terminées"
              value={stats.completedSessionsCount}
              description="Complétées"
              icon={FileCheck}
            />
          </div>
          
          {/* Distribution des sessions par statut */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Distribution des sessions par statut</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Planifiées</span>
                      <span className="text-sm font-medium">{stats.sessionStatusDistribution.planifiee}</span>
                    </div>
                    <Progress value={calculatePercentage(stats.sessionStatusDistribution.planifiee, 
                      Object.values(stats.sessionStatusDistribution).reduce((a, b) => a + b, 0))} 
                      className="h-2 bg-blue-100" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">En cours</span>
                      <span className="text-sm font-medium">{stats.sessionStatusDistribution.en_cours}</span>
                    </div>
                    <Progress value={calculatePercentage(stats.sessionStatusDistribution.en_cours, 
                      Object.values(stats.sessionStatusDistribution).reduce((a, b) => a + b, 0))} 
                      className="h-2 bg-green-100" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Terminées</span>
                      <span className="text-sm font-medium">{stats.sessionStatusDistribution.terminee}</span>
                    </div>
                    <Progress value={calculatePercentage(stats.sessionStatusDistribution.terminee, 
                      Object.values(stats.sessionStatusDistribution).reduce((a, b) => a + b, 0))} 
                      className="h-2 bg-purple-100" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Annulées</span>
                      <span className="text-sm font-medium">{stats.sessionStatusDistribution.annulee}</span>
                    </div>
                    <Progress value={calculatePercentage(stats.sessionStatusDistribution.annulee, 
                      Object.values(stats.sessionStatusDistribution).reduce((a, b) => a + b, 0))} 
                      className="h-2 bg-red-100" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Distribution des sessions par lieu */}
           
          {/* Sessions par mois avec statut */}
          <Card>
            <CardHeader>
              <CardTitle>Évolution des sessions par mois</CardTitle>
              <CardDescription>
                Distribution mensuelle des sessions par statut
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[350px]">
              {stats.sessionsByMonth.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart
                    data={stats.sessionsByMonth}
                    margin={{
                      top: 20,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="planifiées" stackId="a" fill="#0088FE" />
                    <Bar dataKey="en cours" stackId="a" fill="#00C49F" />
                    <Bar dataKey="terminées" stackId="a" fill="#8884d8" />
                  </RechartsBarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-muted-foreground">Aucune donnée disponible</p>
                </div>
              )}
            </CardContent>
          </Card>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatsCard
              title="Sessions ce mois"
              value={stats.sessionsThisMonth}
              description={`${new Date().toLocaleString('fr-FR', { month: 'long' })} ${new Date().getFullYear()}`}
              icon={TrendingUp}
            />
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none text-muted-foreground">
                      Taux d'occupation
                    </p>
                    <p className="text-2xl font-bold">{calculateOccupancyRate()}%</p>
                    <p className="text-xs text-muted-foreground">
                      Inscriptions / places disponibles
                    </p>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-full">
                    <Target className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        {/* Onglet Inscriptions */}
        <TabsContent value="inscriptions" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatsCard
              title="Total Inscriptions"
              value={stats.totalInscriptionsCount}
              description="Toutes les inscriptions"
              icon={UserCheck}
            />
            
            <StatsCard
              title="Inscriptions en attente"
              value={stats.pendingInscriptionsCount}
              description="Non validées"
              icon={AlertCircle}
            />
            
            <StatsCard
              title="Inscriptions validées"
              value={stats.validatedInscriptionsCount}
              description="Approuvées"
              icon={FileCheck}
            />
          </div>
          
          {/* Graphiques pour les inscriptions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Taux de validation des inscriptions */}
            <Card>
              <CardHeader>
                <CardTitle>Taux de validation des inscriptions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center font-bold text-2xl">
                    {stats.inscriptionRatio}%
                  </div>
                  <Progress value={stats.inscriptionRatio} className="h-3" />
                  <p className="text-muted-foreground text-sm text-center">
                    {stats.validatedInscriptionsCount} inscriptions validées sur {stats.totalInscriptionsCount} au total
                  </p>
                </div>
              </CardContent>
            </Card>
            
            {/* Distribution du statut des inscriptions */}
            
          </div>
          
          {/* Évolution des inscriptions par mois */}
          <Card>
            <CardHeader>
              <CardTitle>Évolution des inscriptions par mois</CardTitle>
              <CardDescription>
                Inscriptions totales et validées au fil du temps
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[350px]">
              {stats.inscriptionsByMonth.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={stats.inscriptionsByMonth}
                    margin={{
                      top: 10,
                      right: 30,
                      left: 0,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="total" stackId="1" stroke="#8884d8" fill="#8884d8" />
                    <Area type="monotone" dataKey="validées" stackId="2" stroke="#82ca9d" fill="#82ca9d" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-muted-foreground">Aucune donnée disponible</p>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Indicateurs clés pour les inscriptions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none text-muted-foreground">
                      Inscriptions par employé
                    </p>
                    <p className="text-2xl font-bold">{calculateInscriptionsPerEmployee()}</p>
                    <p className="text-xs text-muted-foreground">
                      Moyenne d'inscriptions par employé
                    </p>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-full">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
  
  // Fonctions utilitaires pour calculer des métriques
  function sessionsTotal() {
    return stats.activeSessionsCount + stats.upcomingSessionsCount + stats.completedSessionsCount;
  }
  
  function calculateOccupancyRate() {
    // Calculer le taux d'occupation des sessions (total inscriptions / total places)
    const totalQuota = 100; // À remplacer par la somme des quotas de toutes les sessions
    return Math.round((stats.totalInscriptionsCount / totalQuota) * 100) || 0;
  }
  
  function calculateConversionRate() {
    // Calculer le taux de conversion des inscriptions en formations
    return stats.validatedInscriptionsCount > 0
      ? Math.round((stats.inscriptionStatusDistribution.convertie / stats.validatedInscriptionsCount) * 100)
      : 0;
  }
  
  function calculateInscriptionsPerEmployee() {
    // Calculer le nombre moyen d'inscriptions par employé
    return stats.employeesCount > 0
      ? (stats.totalInscriptionsCount / stats.employeesCount).toFixed(1)
      : '0';
  }
  
  function getOverviewData() {
    // Combiner les données mensuelles pour avoir un aperçu global
    return stats.formationCompletionByMonth.map((item, index) => ({
      name: item.name,
      formations: item.completions,
      sessions: calculateSessionsForMonth(index),
      inscriptions: calculateInscriptionsForMonth(index)
    }));
  }
  
  function calculateSessionsForMonth(index: number) {
    if (!stats.sessionsByMonth[index]) return 0;
    const sessionData = stats.sessionsByMonth[index];
    return (sessionData.planifiées || 0) + (sessionData['en cours'] || 0) + (sessionData.terminées || 0);
  }
  
  function calculateInscriptionsForMonth(index: number) {
    return stats.inscriptionsByMonth[index]?.total || 0;
  }
}
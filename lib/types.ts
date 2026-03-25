/**
 * Type definitions for the application
 * Aligned with prisma/schema.prisma
 */

export type TypeFormation = 'presentiel' | 'distanciel' | 'e_learning';
export type StatutFormation = 'non_faite' | 'en_cours' | 'completee';
export type RoleUtilisateur = 'utilisateur' | 'admin' | 'manager';
export type StatutSession = 'planifiee' | 'en_cours' | 'terminee' | 'annulee';
export type TypeRaison = "mutation" | "promotion" | "retrogradation" | "reconversion" | "premier_poste";
export type EtatValidation = "validee" | "rejetee" | "en_attente";

export interface Siege {
  id: number;
  code: string;
  nom: string;
  actif: boolean;
}

export interface Categorie {
  id: number;
  code: string;
  nom: string;
  actif: boolean;
}

export interface Utilisateur {
  id: number;
  nom: string;
  matricule: string;
  prenom: string;
  email: string;
  mot_de_passe?: string;
  photo_url?: string | null;
  date_recrutement: Date;
  date_naissance?: Date | string | null;
  sexe?: string | null;
  droits_id: number | null;
  droits?: DroitAcces;
  actif: boolean;
  siege_id: number;
  siege?: Siege;
  categorie_id?: number | null;
  categorie?: Categorie | null;
  manager_id?: number | null;
  manager?: Utilisateur | null;
  employes?: Utilisateur[];
  manager_history?: ManagerHistory[];
  managed_history_entries?: ManagerHistory[];
  mobilites?: Mobilite[];
  inscriptions_sessions?: SessionInscription[];
  sous_comptes?: SousCompte[];
}

export interface DroitAcces {
  id: number;
  peut_voir_tous_les_passeports: boolean;
  peut_ajouter_formation: boolean;
  peut_valider_formations: boolean;
  peut_modifier_mobilite: boolean;
  peut_assigner_formation: boolean;
  peut_voir_stats_globale: boolean;
  utilisateurs?: Utilisateur[];
}

export interface ManagerHistory {
  id: number;
  utilisateur_id: number;
  manager_id?: number | null;
  date_debut: Date | string;
  date_fin?: Date | string | null;
  utilisateur?: Utilisateur;
  manager?: Utilisateur | null;
}

export interface Poste {
  id: number;
  nom: string;
  description?: string | null;
  formations?: Formation[];
  mobilites?: Mobilite[];
}

export interface Formation {
  id: number;
  nom: string;
  obligatoire: boolean;
  description: string;
  generique: boolean;
  type: "interne" | "externe";
  delai_validation?: number | null;
  created_by_import?: boolean;
  postes?: FormationPoste[];
  sessions?: Session[];
  partenaires?: Partenaire[];
}

export interface FormationPoste {
  id: number;
  formation_id: number;
  poste_id: number;
  poste?: Poste;
  formation?: Formation;
}

export interface Mobilite {
  id: number;
  utilisateur_id: number;
  poste_id: number;
  date_debut: string;
  date_fin: string | null;
  cachet_id: number | null;
  raison: TypeRaison;
  utilisateur?: Utilisateur;
  poste?: Poste;
  cachet?: CachetValidation;
}

export interface FormationAssignee {
  id: number;
  utilisateur_id: number;
  formation_id: number;
  mobilite_id: number;
  date_assignation: Date | string;
  statut: StatutFormation;
  date_debut?: Date | string | null;
  date_fin?: Date | string | null;
  competence_acquise: EtatValidation;
  valide_par_manager: EtatValidation;
  session_id?: number | null;
  utilisateur?: Utilisateur;
  formation?: Formation;
  mobilite?: Mobilite;
  session?: Session | null;
  attestation_documents?: FormationAttestationDocument[];
}

export interface Session {
  id: number;
  formation_id: number;
  nom: string;
  date_debut: string | Date;
  date_fin: string | Date;
  date_ouverture_inscription: string | Date;
  date_fermeture_inscription: string | Date;
  quota: number;
  lieu?: string;
  description?: string;
  duree?: number;
  statut: StatutSession;
  siege_id: number;
  siege?: Siege;
  partenaire_id?: number | null;
  partenaire?: Partenaire | null;
  formation?: Formation;
  inscriptions?: SessionInscription[];
  formation_assignees?: FormationAssignee[];
  seances?: Seance[];
  delai_validation?: number | null;
  budget_ht?: number | null;
  budget_ttc?: number | null;
  nom_formateur?: string | null;
  imputable_taxe?: boolean;
  support_documents?: SessionSupportDocument[];
}

export interface SessionInscription {
  id: number;
  session_id: number;
  utilisateur_id: number;
  statut: string;
  date_inscription: string | Date;
  date_debut?: string | Date | null;
  date_fin?: string | Date | null;
  commentaire?: string | null;
  validee: boolean;
  convertie_en_formation: boolean;
  rejetee?: boolean;
  session?: Session;
  utilisateur?: Utilisateur;
  services?: InscriptionService;
  presences?: Presence[];
}

export interface InscriptionService {
  id: number;
  inscription_id: number;
  hebergement: boolean;
  hebergement_montant_ht?: number | null;
  hebergement_montant?: number | null;
  transport: boolean;
  transport_montant_ht?: number | null;
  transport_montant?: number | null;
  restauration: boolean;
  restauration_montant_ht?: number | null;
  restauration_montant?: number | null;
}

export interface Seance {
  id: number;
  session_id: number;
  date: string | Date;
  duree_heures: number;
  description?: string | null;
  presences?: Presence[];
}

export interface Presence {
  id: number;
  seance_id: number;
  inscription_id: number;
  present: boolean;
  seance?: Seance;
  inscription?: SessionInscription;
}

export interface SessionSupportDocument {
  id: number;
  session_id: number;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string | Date;
}

export interface FormationAttestationDocument {
  id: number;
  formation_assignee_id: number;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string | Date;
}

export interface CachetValidation {
  id: number;
  mobilite_id: number;
  valide_par: number;
  date_validation: Date | string;
  commentaire: string;
  validateur?: Utilisateur;
  mobilites?: Mobilite[];
}

export interface Stats {
  employeesCount: number;
  formationsCount: number;
  assignedFormationsCount: number;
  completedFormationsCount: number;
  activeSessionsCount: number;
  upcomingSessionsCount: number;
  completedSessionsCount: number;
  averageCompletionRate: number;
  totalInscriptionsCount: number;
  pendingInscriptionsCount: number;
  validatedInscriptionsCount: number;
  inscriptionRatio: number;
  mobilityCount: number;
  sessionsThisMonth: number;
  formationTypeDistribution: {
    presentiel: number;
    distanciel: number;
    e_learning: number;
  };
  sessionStatusDistribution: {
    planifiee: number;
    en_cours: number;
    terminee: number;
    annulee: number;
  };
  formationCompletionByMonth: Array<{
    name: string;
    completions: number;
  }>;
  formationPopularity: Array<{
    name: string;
    value: number;
    fill: string;
  }>;
  formationSuccessRate: Array<{
    name: string;
    rate: number;
    completed: number;
    total: number;
    fill: string;
  }>;
  inscriptionsByMonth: Array<{
    name: string;
    total: number;
    validées: number;
  }>;
  inscriptionStatusDistribution: {
    validee: number;
    non_validee: number;
    convertie: number;
  };
  sessionsByMonth: Array<{
    name: string;
    planifiées: number;
    'en cours': number;
    terminées: number;
  }>;
  sessionLocationDistribution: Array<{
    name: string;
    value: number;
    fill: string;
  }>;
  topEmployeeStats: Array<{
    id: number;
    name: string;
    totalFormations: number;
    completedFormations: number;
    completionRate: number;
  }>;
}

export interface Partenaire {
  id: number;
  nom: string;
  type: string;
  description?: string | null;
  rc?: string | null;
  nif?: string | null;
  nis?: string | null;
  rib?: string | null;
  created_by_import?: boolean;
  sessions?: Session[];
  formations?: Formation[];
}

export interface Budget {
  id: number;
  annee: number;
  montant: number;
}

export interface SousCompte {
  id: number;
  utilisateur_id: number;
  droits_id: number;
  label?: string | null;
  droits?: DroitAcces;
  utilisateur?: Utilisateur;
}

export interface AvailableRole {
  droits_id: number;
  label: string;
  isPrimary: boolean;
}

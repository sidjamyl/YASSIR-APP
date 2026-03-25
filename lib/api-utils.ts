/**
 * Centralized API utilities for all data fetching.
 * All dashboard components should use these functions instead of direct fetch().
 */
import {
  Utilisateur,
  Formation,
  FormationAssignee,
  Poste,
  Mobilite,
  Session,
  SessionInscription,
  Partenaire,
  Siege,
  Categorie,
  Budget,
  SousCompte,
  AvailableRole,
  Seance,
  Presence,
  InscriptionService,
  SessionSupportDocument,
  FormationAttestationDocument,
} from './types';

/**
 * Generic fetch function with error handling.
 * Throws enriched errors with status code and response data.
 */
export async function fetchData<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const error: any = new Error(`Error: ${response.status} ${response.statusText}`);
    error.status = response.status;
    if (errorData) {
      error.data = errorData;
      if (response.status === 409 && errorData.incompatibleUsers) {
        error.incompatibleUsers = errorData.incompatibleUsers;
      }
    }
    throw error;
  }

  // Gérer les réponses sans body (204 No Content)
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  return await response.json();
}

// --- Formations ---

export const formationsApi = {
  getAll: () => fetchData<Formation[]>('/api/formations?include=postes'),
  getById: (id: string | number) => fetchData<Formation>(`/api/formations/${id}`),
  create: (data: Partial<Formation> & { posteIds?: number[] }) =>
    fetchData<Formation>('/api/formations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Partial<Formation> & { posteIds?: number[] }) =>
    fetchData<Formation>(`/api/formations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/formations/${id}`, { method: 'DELETE' }),
  search: (query: string) =>
    fetchData<Formation[]>(`/api/formations/search?query=${encodeURIComponent(query)}`),
  getPostes: (id: string | number) =>
    fetchData<Array<{ id: number; poste_id: number; formation_id: number; poste?: Poste }>>(`/api/formations/${id}/postes`),
  parseExcel: (formData: FormData) =>
    fetchRawResponse('/api/formations/parse-excel', {
      method: 'POST',
      body: formData,
    }),
  importExcel: (formData: FormData) =>
    fetchRawResponse('/api/formations/import-excel', {
      method: 'POST',
      body: formData,
    }),
  downloadTemplate: async (): Promise<Blob> => {
    const response = await fetch('/api/formations/template');
    if (!response.ok) {
      throw new Error('Echec du téléchargement du modèle');
    }
    return await response.blob();
  },
};

// --- Utilisateurs ---

export const usersApi = {
  getAll: () =>
    fetchData<Utilisateur[]>('/api/utilisateurs', {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    }),
  getById: (id: string | number) => fetchData<Utilisateur>(`/api/utilisateurs/${id}`),
  create: (data: Record<string, unknown>) =>
    fetchData<Utilisateur>('/api/utilisateurs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Record<string, unknown>) =>
    fetchData<Utilisateur>(`/api/utilisateurs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/utilisateurs/${id}`, { method: 'DELETE' }),
  getUserFormations: (id: string | number) =>
    fetchData<FormationAssignee[]>(`/api/utilisateurs/${id}/formations?include=session,formation,mobilite,attestations`),
  getUserInscriptions: (id: string | number) =>
    fetchData<SessionInscription[]>(`/api/utilisateurs/${id}/inscriptions`),
  getUserMobilites: (id: string | number) =>
    fetchData<Mobilite[]>(`/api/utilisateurs/${id}/mobilites`),
  getUserPasseport: (id: string | number) =>
    fetchData<Record<string, unknown>>(`/api/utilisateurs/${id}/passeport`),
  getEligibleSessions: (id: string | number) =>
    fetchData<Session[]>(`/api/utilisateurs/${id}/sessions_eligibles`),
  inscribeToSession: (id: string | number, sessionId: number) =>
    fetchData<Record<string, unknown>>(`/api/utilisateurs/${id}/sessions_eligibles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    }),
  updateStatus: (id: string | number, actif: boolean) =>
    fetchData<Utilisateur>(`/api/utilisateurs/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actif }),
    }),
  // Sous-comptes
  getSousComptes: (id: string | number) =>
    fetchData<SousCompte[]>(`/api/utilisateurs/${id}/sous-comptes`),
  addSousCompte: (id: string | number, data: { droits_id: number; label?: string }) =>
    fetchData<SousCompte>(`/api/utilisateurs/${id}/sous-comptes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deleteSousCompte: (id: string | number, sousCompteId: number) =>
    fetchData<{ success: boolean }>(`/api/utilisateurs/${id}/sous-comptes?sousCompteId=${sousCompteId}`, {
      method: 'DELETE',
    }),
};

// --- Auth ---
export const authCheckRoles = (email: string, password: string) =>
  fetchData<{ hasMultipleRoles: boolean; availableRoles: AvailableRole[]; user: { id: number; nom: string; prenom: string; email: string } }>('/api/auth/check-roles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

// --- Formations Assignees ---

export const formationsAssigneesApi = {
  getAll: () => fetchData<FormationAssignee[]>('/api/formations-assignees'),
  getById: (id: string | number) => fetchData<FormationAssignee>(`/api/formations-assignees/${id}`),
  create: (data: Record<string, unknown>) =>
    fetchData<FormationAssignee>('/api/formations-assignees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Record<string, unknown>) =>
    fetchData<FormationAssignee>(`/api/formations-assignees/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/formations-assignees/${id}`, { method: 'DELETE' }),
  valider: (id: string | number, data: Record<string, unknown>) =>
    fetchData<FormationAssignee>(`/api/formations-assignees/${id}/valider`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  getPending: () =>
    fetchData<FormationAssignee[]>('/api/formations-assignees?pending_validation=true'),
  getByUsers: (userIds: number[]) =>
    fetchData<FormationAssignee[]>(`/api/formations-assignees?utilisateur_ids=${userIds.join(',')}`),
};

// --- Postes ---

export const postesApi = {
  getAll: () => fetchData<Poste[]>('/api/postes'),
  getById: (id: string | number) => fetchData<Poste>(`/api/postes/${id}`),
  create: (data: Record<string, unknown>) =>
    fetchData<Poste>('/api/postes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Record<string, unknown>) =>
    fetchData<Poste>(`/api/postes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/postes/${id}`, { method: 'DELETE' }),
  getFormations: (id: string | number) =>
    fetchData<Formation[]>(`/api/postes/${id}/formations`),
  getEmployeeCounts: () =>
    fetchData<Record<number, number>>('/api/postes/count-employees'),
};

// --- Mobilites ---

export const mobilitesApi = {
  getAll: () => fetchData<Mobilite[]>('/api/mobilites'),
  getCurrentByUsers: (userIds: number[]) =>
    fetchData<Mobilite[]>(`/api/mobilites?utilisateur_ids=${userIds.join(',')}&current=true`),
  getById: (id: string | number) => fetchData<Mobilite>(`/api/mobilites/${id}`),
  create: (data: Record<string, unknown>) =>
    fetchData<Mobilite>('/api/mobilites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Record<string, unknown>) =>
    fetchData<Mobilite>(`/api/mobilites/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/mobilites/${id}`, { method: 'DELETE' }),
  getFormations: (id: string | number) =>
    fetchData<FormationAssignee[]>(`/api/mobilites/${id}/formations`),
  getUserMobilites: (userId: string | number) =>
    fetchData<Mobilite[]>(`/api/utilisateurs/${userId}/mobilites`),
  endCurrent: (userId: string | number, data: { date_fin: string }) =>
    fetchData<Mobilite>('/api/mobilites/end-current', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, date_fin: data.date_fin }),
    }),
};

// --- Sessions ---

export const sessionsApi = {
  getAll: () => fetchData<Session[]>('/api/sessions'),
  getById: (id: string | number) => fetchData<Session>(`/api/sessions/${id}`),
  getByFormation: (formationId: string | number) =>
    fetchData<Session[]>(`/api/formations/${formationId}/sessions`),
  create: (data: Record<string, unknown>) =>
    fetchData<Session>('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Record<string, unknown>) =>
    fetchData<Session>(`/api/sessions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/sessions/${id}`, { method: 'DELETE' }),
  getInscriptions: (sessionId: string | number) =>
    fetchData<SessionInscription[]>(`/api/sessions/${sessionId}/inscriptions`),
  updateInscriptions: async (sessionId: string | number, userIds: number[]) => {
    await fetchData<SessionInscription[]>(`/api/sessions/${sessionId}/inscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ utilisateur_ids: userIds, mode: 'add_only' }),
    });
    return await fetchData<SessionInscription[]>(`/api/sessions/${sessionId}/inscriptions`);
  },
  validateInscription: (
    sessionId: string | number,
    inscriptionId: string | number,
    data: Record<string, unknown>
  ) =>
    fetchData<SessionInscription>(`/api/sessions/${sessionId}/inscriptions/${inscriptionId}/validate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  getCompatibleUsers: (sessionId: string | number) =>
    fetchData<Utilisateur[]>(`/api/sessions/${sessionId}/compatible-users`),
  getAllCompatibleUsers: (sessionId: string | number) =>
    fetchData<Utilisateur[]>(`/api/sessions/${sessionId}/all-compatible-users`),
  rejectInscription: (sessionId: number, inscriptionId: number) =>
    fetchData<SessionInscription>(`/api/sessions/${sessionId}/inscriptions/${inscriptionId}/reject`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rejetee: true }),
    }),
  parseExcel: (formData: FormData) =>
    fetchRawResponse('/api/sessions/parse-excel', {
      method: 'POST',
      body: formData,
    }),
  importExcel: (formData: FormData) =>
    fetchRawResponse('/api/sessions/import-excel', {
      method: 'POST',
      body: formData,
    }),
  downloadTemplate: async (): Promise<Blob> => {
    const response = await fetch('/api/sessions/template');
    if (!response.ok) {
      throw new Error('Echec du téléchargement du modèle');
    }
    return await response.blob();
  },
  parseInscriptionsExcel: (sessionId: string | number, formData: FormData) =>
    fetchRawResponse(`/api/sessions/${sessionId}/inscriptions/parse-excel`, {
      method: 'POST',
      body: formData,
    }),
  importInscriptionsExcel: (sessionId: string | number, formData: FormData) =>
    fetchRawResponse(`/api/sessions/${sessionId}/inscriptions/import-excel`, {
      method: 'POST',
      body: formData,
    }),
  downloadInscriptionsTemplate: async (sessionId: string | number): Promise<Blob> => {
    const response = await fetch(`/api/sessions/${sessionId}/inscriptions/template`);
    if (!response.ok) {
      throw new Error('Echec du téléchargement du modèle');
    }
    return await response.blob();
  },
  // --- Séances ---
  getSeances: (sessionId: string | number) =>
    fetchData<Seance[]>(`/api/sessions/${sessionId}/seances`),
  createSeance: (sessionId: string | number, data: Record<string, unknown>) =>
    fetchData<Seance>(`/api/sessions/${sessionId}/seances`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  updateSeance: (sessionId: string | number, seanceId: string | number, data: Record<string, unknown>) =>
    fetchData<Seance>(`/api/sessions/${sessionId}/seances/${seanceId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deleteSeance: (sessionId: string | number, seanceId: string | number) =>
    fetchData<void>(`/api/sessions/${sessionId}/seances/${seanceId}`, { method: 'DELETE' }),
  // --- Présences ---
  getPresences: (sessionId: string | number, seanceId: string | number) =>
    fetchData<Presence[]>(`/api/sessions/${sessionId}/seances/${seanceId}/presences`),
  updatePresences: (sessionId: string | number, seanceId: string | number, presences: { inscription_id: number; present: boolean }[]) =>
    fetchData<Presence[]>(`/api/sessions/${sessionId}/seances/${seanceId}/presences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presences }),
    }),
  // --- Services update ---
  updateInscriptionServices: (sessionId: string | number, inscriptionId: string | number, services: Record<string, unknown>) =>
    fetchData<InscriptionService>(`/api/sessions/${sessionId}/inscriptions/${inscriptionId}/services`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(services),
    }),
  getSupportDocuments: (sessionId: string | number) =>
    fetchData<SessionSupportDocument[]>(`/api/sessions/${sessionId}/supports`),
  uploadSupportDocuments: (sessionId: string | number, formData: FormData) =>
    fetchData<SessionSupportDocument[]>(`/api/sessions/${sessionId}/supports`, {
      method: 'POST',
      body: formData,
    }),
  deleteSupportDocument: (sessionId: string | number, supportId: string | number) =>
    fetchData<void>(`/api/sessions/${sessionId}/supports/${supportId}`, {
      method: 'DELETE',
    }),
};

export const formationDocumentsApi = {
  getAttestations: (formationAssigneeId: string | number) =>
    fetchData<FormationAttestationDocument[]>(`/api/formations-assignees/${formationAssigneeId}/attestations`),
  uploadAttestations: (formationAssigneeId: string | number, formData: FormData) =>
    fetchData<FormationAttestationDocument[]>(`/api/formations-assignees/${formationAssigneeId}/attestations`, {
      method: 'POST',
      body: formData,
    }),
  deleteAttestation: (formationAssigneeId: string | number, attestationId: string | number) =>
    fetchData<void>(`/api/formations-assignees/${formationAssigneeId}/attestations/${attestationId}`, {
      method: 'DELETE',
    }),
};

// --- Partenaires ---

export const partenairesApi = {
  getAll: () => fetchData<Partenaire[]>('/api/partenaires'),
  getById: (id: string | number) => fetchData<Partenaire>(`/api/partenaires/${id}`),
  create: (data: Record<string, unknown>) =>
    fetchData<Partenaire>('/api/partenaires', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  update: (id: string | number, data: Record<string, unknown>) =>
    fetchData<Partenaire>(`/api/partenaires/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/partenaires/${id}`, { method: 'DELETE' }),
};

// --- Sieges ---

export const siegesApi = {
  getAll: () => fetchData<Siege[]>('/api/sieges'),
  create: (data: Record<string, unknown>) =>
    fetchData<Siege>('/api/sieges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/sieges/${id}`, { method: 'DELETE' }),
};

// --- Categories ---

export const categoriesApi = {
  getAll: () => fetchData<Categorie[]>('/api/categories'),
  create: (data: Record<string, unknown>) =>
    fetchData<Categorie>('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  delete: (id: string | number) =>
    fetchData<void>(`/api/categories/${id}`, { method: 'DELETE' }),
};

// --- Budgets ---

export const budgetsApi = {
  getAll: () => fetchData<Budget[]>('/api/budgets'),
  set: (annee: number, montant: number) =>
    fetchData<Budget>('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ annee, montant }),
    }),
};

// --- Auth ---

export const authApi = {
  checkUser: (email: string) =>
    fetchData<{ exists: boolean; active?: boolean }>(`/api/check-user?email=${encodeURIComponent(email)}`),
  getSession: () =>
    fetchData<Record<string, any>>('/api/auth/session'),
  forgotPassword: (email: string) =>
    fetchData<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    fetchData<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    }),
};

// --- Employees (import/export) ---

/**
 * Fetch that returns the raw Response object for FormData uploads.
 * Used for file uploads where we need access to both success and error response bodies.
 */
export async function fetchRawResponse(url: string, options?: RequestInit): Promise<Response> {
  return await fetch(url, options);
}

export const employeesApi = {
  parseExcel: (formData: FormData) =>
    fetchRawResponse('/api/employees/parse-excel', {
      method: 'POST',
      body: formData,
    }),
  importExcel: (formData: FormData) =>
    fetchRawResponse('/api/employees/import-excel', {
      method: 'POST',
      body: formData,
    }),
  downloadTemplate: async (): Promise<Blob> => {
    const response = await fetch('/api/employees/template');
    if (!response.ok) {
      throw new Error('Echec du téléchargement du modèle');
    }
    return await response.blob();
  },
};

// --- Exports ---

export const exportsApi = {
  downloadTrainingRegister: async (year: number): Promise<{ blob: Blob; filename: string }> => {
    const response = await fetch(`/api/exports/registre-formation?year=${year}`);

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || "Echec du telechargement du registre formation");
    }

    const contentDisposition = response.headers.get("content-disposition") || "";
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);

    return {
      blob: await response.blob(),
      filename: filenameMatch?.[1] || `registre-formation-${year}.xlsx`,
    };
  },
};

// --- Bilan ---

export const bilanApi = {
  getByYear: (annee: number) =>
    fetchData<any[]>(`/api/bilan?annee=${annee}`),
};

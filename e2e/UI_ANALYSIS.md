# GIG-APP UI Analysis for E2E Testing

> Comprehensive analysis of all pages, forms, dialogs, tables, and user flows.  
> Language: French (UI labels). App: Next.js + NextAuth + Prisma + shadcn/ui.

---

## Table of Contents

1. [Roles & Access Control](#roles--access-control)
2. [Login Page](#1-login-page)
3. [Forgot Password Page](#2-forgot-password-page)
4. [Reset Password Page](#3-reset-password-page)
5. [Dashboard Layout (Sidebar)](#4-dashboard-layout-sidebar)
6. [Dashboard Home](#5-dashboard-home)
7. [Formations Page](#6-formations-page)
8. [Formation Form Dialog](#7-formation-form-dialog)
9. [Formation List](#8-formation-list)
10. [Formation Import Dialog](#9-formation-import-dialog)
11. [Formation Detail Page](#10-formation-detail-page)
12. [Validation Page (Formations)](#11-validation-page)
13. [Validation Table](#12-validation-table)
14. [Formation Assign Dialog](#13-formation-assign-dialog)
15. [Sessions Page](#14-sessions-page)
16. [Session Form Dialog](#15-session-form-dialog)
17. [Session List (inline)](#16-session-list)
18. [Session Detail Page](#17-session-detail-page)
19. [Manage Inscriptions](#18-manage-inscriptions)
20. [Session Inscription (Admin)](#19-session-inscription-admin)
21. [Employees Page](#20-employees-page)
22. [Employee List](#21-employee-list)
23. [Employee Form (Add)](#22-employee-form-add)
24. [Employee Edit Form](#23-employee-edit-form)
25. [Employee Detail Page](#24-employee-detail-page)
26. [Employee Formations Page](#25-employee-formations-page)
27. [Postes Page](#26-postes-page)
28. [Poste Form Dialog](#27-poste-form-dialog)
29. [Poste List](#28-poste-list)
30. [Partenaires Page](#29-partenaires-page)
31. [Budget Page](#30-budget-page)
32. [Passeport Page](#31-passeport-page)
33. [Passeport Layout](#32-passeport-layout)
34. [Employee Dashboard Dialog](#33-employee-dashboard-dialog)
35. [Session Inscription Dialog (Employee)](#34-session-inscription-dialog-employee)

---

## Roles & Access Control

| Role       | `droits_id` | Dashboard | Postes | Budget | Partenaires | Formations | Formations→Validation | Sessions | Employees | Passeport |
|------------|-------------|-----------|--------|--------|-------------|------------|----------------------|----------|-----------|-----------|
| **Admin**  | 1           | ✅        | ✅     | ✅     | ✅          | ✅ (list+validation) | ✅           | ✅       | ✅        | ✅ (view any via dashboard) |
| **Manager**| 3           | ❌ (→employees) | ❌ | ❌ | ❌      | ❌ list, ✅ validation | ✅           | ✅       | ✅ (own employees only) | ❌ |
| **Employee**| 2          | ❌ (→passeport) | ❌ | ❌ | ❌      | ❌          | ❌                   | ❌       | ❌        | ✅ (own only) |

**Middleware** (`middleware.ts`):
- `/dashboard/*` → requires `droits_id` 1 or 3
- `/passeport/:id` → requires authenticated user with matching ID
- Managers redirected away from `/dashboard`, `/dashboard/postes`, `/dashboard/budget`, `/dashboard/partenaires` → `/dashboard/employees`

**Login redirect logic**:
- `droits_id === 2` (Employee) → `/passeport/{userId}`
- Others → `/dashboard`
- Inactive users (`actif === false`) → blocked with error message

---

## 1. Login Page

| Property | Value |
|----------|-------|
| **Route** | `/login` |
| **File** | `app/login/page.tsx` |

### Form Fields

| Field | Label | Type | ID | Placeholder | Required | Selector |
|-------|-------|------|----|-------------|----------|----------|
| Email | `Email` | `email` | `email` | `votre.email@exemple.com` | ✅ | `#email` |
| Password | `Mot de passe` | `password`/`text` (toggle) | `password` | `••••••••` | ✅ | `#password` |
| Remember me | `Se souvenir de moi` | checkbox | `remember` | - | ❌ | `#remember` |

### Buttons

| Button | Text | Type | Selector |
|--------|------|------|----------|
| Submit | `Se connecter` / `Connexion en cours...` | submit | `button[type="submit"]` |
| Toggle password visibility | (icon) | button | `.absolute.right-3` (Eye/EyeOff icon) |

### Links

| Link | Text | Href |
|------|------|------|
| Forgot password | `Mot de passe oublié ? Ou premiere connexion ?` | `/auth/forgot-password` |

### Error Display
- Error div: `div.text-destructive` — shows `"Identifiants invalides"`, `"Votre compte est inactif..."`, etc.

### Toast Messages
- `"Identifiants incorrects"` (error)
- `"Votre compte est inactif. Connexion impossible."` (error)
- `"Une erreur est survenue lors de la connexion"` (error)

---

## 2. Forgot Password Page

| Property | Value |
|----------|-------|
| **Route** | `/auth/forgot-password` (also linked from `/login/forgot-password/page.tsx` but the form links to `/auth/forgot-password`) |
| **File** | `app/login/forgot-password/page.tsx` |

### Form Fields

| Field | Label | Type | ID | Placeholder | Required |
|-------|-------|------|----|-------------|----------|
| Email | `Email` | `email` | `email` | `votre.email@exemple.com` | ✅ |

### Buttons

| Button | Text | Selector |
|--------|------|----------|
| Submit | `Envoyer le lien` / `Envoi en cours...` | `button[type="submit"]` |
| Back (after send) | `Retour` | `button` (variant=outline) |

### Links

| Link | Text | Href |
|------|------|------|
| Back to login | `Retour à la connexion` | `/login` |

### States
- **Initial**: Shows email form
- **Email sent** (`emailSent=true`): Shows success message + "Retour" button

### Toast Messages
- `"Aucun compte n'est associé à cette adresse email"` (error)
- `"Ce compte a été désactivé..."` (error)
- `"Un lien de réinitialisation a été envoyé..."` (success)
- `"Erreur lors de l'envoi du lien de réinitialisation"` (error)

---

## 3. Reset Password Page

| Property | Value |
|----------|-------|
| **Route** | `/auth/reset-password?token=...` |
| **Files** | `app/auth/reset-password/page.tsx` + `ResetPasswordForm.tsx` |

### Form Fields

| Field | Label | Type | ID | Placeholder | Required | Min Length |
|-------|-------|------|----|-------------|----------|-----------|
| Password | `Nouveau mot de passe` | `password`/`text` | `password` | `••••••••` | ✅ | 6 |

### Buttons

| Button | Text | Selector |
|--------|------|----------|
| Submit | `Réinitialiser` / `Réinitialisation en cours...` | `button[type="submit"]` |
| Toggle password | (Eye icon) | `.absolute.right-3` |
| Login (after success) | `Se connecter` | `button` (full width) |

### Links

| Link | Text | Href |
|------|------|------|
| Back to login | `Retour à la connexion` | `/auth/login` |

### States
- **Form view**: password input
- **Success view**: shows `"Mot de passe réinitialisé !"` + "Se connecter" button

---

## 4. Dashboard Layout (Sidebar)

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/layout.tsx` |

### Navigation Links

| Link Text | Href | Icon | Visible To |
|-----------|------|------|------------|
| `Tableau de bord` | `/dashboard` | BarChart3 | Admin only (`droits_id !== 3`) |
| `Employés` | `/dashboard/employees` | Users | All dashboard users |
| `Formations` | `/dashboard/formations` | GraduationCap | All dashboard users |
| `Postes` | `/dashboard/postes` | Briefcase | Admin only (`droits_id !== 3`) |
| `Partenaires` | `/dashboard/partenaires` | Handshake | Admin only (`droits_id !== 3`) |
| `Budget` | `/dashboard/budget` | BarChart3 | Admin only (`droits_id !== 3`) |
| `Sessions` | `/dashboard/sessions` | Calendar | All dashboard users |

### Buttons

| Button | Text | Selector |
|--------|------|----------|
| Logout | `Déconnexion` | `button` containing LogOut icon |
| Mobile menu toggle | (Menu/X icon) | `button` (variant=ghost, size=icon) |

### User Info Display
- Avatar with first letter of name
- Full name
- Email (truncated)
- Role badge: `Admin` (droits_id=1, blue) or `Manager` (droits_id=3, green)

---

## 5. Dashboard Home

| Property | Value |
|----------|-------|
| **Route** | `/dashboard` |
| **File** | `app/dashboard/page.tsx` |
| **Access** | Admin only (managers redirected by middleware) |

### Elements
- **Title**: `"Tableau de bord"` (h1)
- **Subtitle**: `"Bienvenue sur votre application de gestion des passeports de formation."`
- **Alert**: Informational alert with `"Ce tableau de bord vous présente..."` text
- **Stats Card**: `<DashboardStats />` component — complex stats with charts (Recharts: PieChart, BarChart, LineChart)

### Stats Displayed (from `dashboard-stats.tsx`)
- Employees count
- Formations count
- Assigned formations count
- Completed formations count
- Active/Upcoming/Completed sessions
- Various charts and distributions

---

## 6. Formations Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/formations` |
| **File** | `app/dashboard/formations/page.tsx` |

### Tabs

| Tab | Value | Visible To |
|-----|-------|------------|
| `Liste des formations` | `liste` | Admin only (`isAdmin`) |
| `Validation` | `validation` | Admin + Manager |

- **Default tab**: `validation` for managers, `liste` for others

### Tab Content
- **liste** tab: Contains `<FormationList>` inside a Card
- **validation** tab: Contains `<ValidationPage>`

### Dialogs Triggered
- `<FormationForm>` (add) — triggered by "Ajouter une formation" button in FormationList
- `<FormationForm>` (edit) — triggered by edit button per row
- `<SessionForm>` — triggered by "Créer une session" action on a formation
- `<FormationImport>` — triggered by "Importer" button

---

## 7. Formation Form Dialog

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/formations/components/formation-form.tsx` |
| **Component** | `<FormationForm>` |
| **Type** | Dialog (shadcn Dialog) |

### Dialog Title
- Add: `"Ajouter une formation"`
- Edit: `"Modifier la formation"`

### Form Fields

| Field | Label | Type | ID | Placeholder | Required |
|-------|-------|------|----|-------------|----------|
| Name | `Nom de la formation` | text | `nom` | `Nom de la formation` | ✅ |
| Description | `Description` | textarea | `description` | `Description détaillée de la formation` | ✅ |
| Type | `Type de formation` | select | `type` | `Sélectionner un type` | ✅ |
| Validation delay | `Délai de validation (jours)` | number | `delai_validation` | - | ✅ (min=1) |
| Generic | `Formation générique (applicable à tous les postes)` | checkbox | `generique` | - | - |
| Associated postes | `Postes associés` | combobox (Popover+Command) | - | `Sélectionner des postes` | Conditional (required if not generic) |
| Mandatory | `Formation obligatoire` | checkbox | `obligatoire` | - | - |

### Select Options for Type
- `interne` → "Interne"
- `externe` → "Externe"

### Buttons

| Button | Text | Action |
|--------|------|--------|
| Cancel | `Annuler` | Close dialog |
| Submit (add) | `Créer` / `Enregistrement...` | Submit form |
| Submit (edit) | `Mettre à jour` / `Enregistrement...` | Submit form |

### Conditional Rendering
- If `generique` is unchecked: shows "Postes associés" combobox with multi-select
- Selected postes shown as Badge chips with × remove button

---

## 8. Formation List

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/formations/components/formation-list.tsx` |

### Search Input

| Field | Placeholder | Selector |
|-------|-------------|----------|
| Search | `Rechercher une formation...` | `input[type="search"]` with Search icon |

### Action Buttons (top)

| Button | Text | Icon |
|--------|------|------|
| Import | `Importer` | Upload |
| Add | `Ajouter une formation` | - |

### Table Columns

| Column | Header |
|--------|--------|
| 1 | `Nom` |
| 2 | `Description` |
| 3 | `Type` (Badge: Interne/Externe) |
| 4 | `Obligatoire` (Badge: Oui/Non) |
| 5 | `Postes` (Badges: Générique or poste names) |
| 6 | `Délai validation` |
| 7 | `Actions` (right-aligned) |

### Row Actions (per formation)

| Button | Icon | Title | Action |
|--------|------|-------|--------|
| Edit | Edit (Pencil) | `Modifier` | Opens FormationForm in edit mode |
| Delete | Trash2 (red) | `Supprimer` | Opens delete confirmation AlertDialog |
| Details | ArrowUpRight | `Voir les détails` | Navigates to `/dashboard/formations/{id}` |

### Delete Confirmation Dialog (AlertDialog)
- Title: `"Confirmer la suppression"`
- Description: `"Vous êtes sur le point de supprimer la formation "{name}"..."`
- Cancel: `"Annuler"`
- Confirm: `"Supprimer"` (destructive style)

---

## 9. Formation Import Dialog

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/formations/components/formation-import.tsx` |
| **Type** | Dialog |

### Dialog Title
- `"Importation des formations"`

### Tabs
- `Fichier` (upload)
- `Aperçu` (preview)
- `Erreurs` (errors, disabled if no errors)
- `Résultats` (results, disabled if no results)

### Upload Tab Elements

| Element | Selector/Description |
|---------|---------------------|
| Template download button | `"Télécharger le modèle"` (FileSpreadsheet icon) |
| File input | `#formation-file-upload` (hidden, accepts `.xlsx,.xls`) |
| Browse button | `"Sélectionner le fichier"` |
| Progress bar | `<Progress>` component |

### Preview Tab
- Alert showing count of formations found
- Table with parsed formation data
- Import button

### Buttons

| Button | Text | Action |
|--------|------|--------|
| Download template | `Télécharger le modèle` | Downloads `.xlsx` template |
| Select file | `Sélectionner le fichier` | Opens file picker |
| Import | `Importer les formations` | Starts import |

---

## 10. Formation Detail Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/formations/{id}` |
| **File** | `app/dashboard/formations/[id]/page.tsx` |

### Header Elements
- Back button: `"Retour à la liste"` → `/dashboard/formations`
- Formation name (h1)
- Badges: Generic/Specific, Obligatoire/Optionnelle, Interne/Externe

### Action Buttons

| Button | Text | Icon |
|--------|------|------|
| Edit | `Modifier` | PenSquare |
| Create session | `Créer une session` | Calendar |

### Tabs

| Tab | Value | Icon |
|-----|-------|------|
| `Détails` | `details` | BookOpen |
| `Sessions` | `sessions` | Calendar |

### Details Tab Content
- Description text
- Associated postes (Badges, only for non-generic)

### Dialogs
- `<FormationForm>` (edit mode)
- `<SessionForm>` (create, pre-filled with formation)

---

## 11. Validation Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/formations` (validation tab) |
| **File** | `app/dashboard/formations/validation/page.tsx` |

### Elements
- Title: `"Validation des Formations"` (h1)
- Card with title `"Formations à valider"`
- Contains `<ValidationTable>` component

---

## 12. Validation Table

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/formations/validation/components/validation-table.tsx` |

### Search Input

| Field | Placeholder | Selector |
|-------|-------------|----------|
| Search | `Rechercher une formation à valider...` | `input` with Search icon, `w-[300px]` |

### Counter
- `"{n} formation(s) à valider"` text

### Table Columns

| Column | Header |
|--------|--------|
| 1 | `Employé` (name + matricule) |
| 2 | `Formation` (name + description) |
| 3 | `Statut` (Badge: Non commencée/En cours/Complétée) |
| 4 | `Date de fin` |
| 5 | `Délai validation` (colored: red=days remaining, green=expired) |
| 6 | `Actions` |

### Action Buttons (per row)

| Button | Text | Style |
|--------|------|-------|
| Validate | `Valider` | `bg-green-600` |
| Reject | `Rejeter` | `bg-red-600` |

### Warning Dialog (when delay not expired)
- Title: `"Attention"`
- Message: `"Le délai de validation n'est pas dépassé ({n} jour(s) restants)."`
- Cancel: `"Annuler"`
- Confirm: `"Valider quand même"` or `"Rejeter quand même"`

### Conditional Filtering
- **Managers**: Only see their own employees (`fa.utilisateur?.manager_id === managerId`)
- **Admins**: See all pending validations

---

## 13. Formation Assign Dialog

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/formations/components/formation-assign.tsx` |
| **Type** | Dialog |

### Elements
- Employee multi-select combobox (Popover+Command)
- Shows eligible employees based on formation type (generic vs specific postes)
- Selected employees displayed as Badges

### Buttons
- `Annuler` (cancel)
- `Assigner` (submit)

---

## 14. Sessions Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/sessions` |
| **File** | `app/dashboard/sessions/page.tsx` |

### Page Header Buttons

| Button | Text | Icon |
|--------|------|------|
| Import | `Importer` | Upload |
| Create | `Créer une session` | CalendarPlus |

### Tabs (session filtering)

| Tab | Value | Filter Logic |
|-----|-------|--------------|
| `Planifiées` | `planned` | `date_debut > now` |
| `En cours` | `ongoing` | `date_debut <= now && date_fin >= now` |
| `Terminées` | `completed` | `date_fin < now` |
| `Toutes` | `all` | No filter |

### Search Input

| Field | Placeholder | Selector |
|-------|-------------|----------|
| Search | `Rechercher une session...` | `input` with Search icon, `w-[300px]` |

### Counter
- `"{n} session(s)"` text

### Session Table (inline `SessionList` component in page.tsx)

| Column | Header |
|--------|--------|
| 1 | `Formation` |
| 2 | `Nom de la session` |
| 3 | `Partenaire` |
| 4 | `Siège` |
| 5 | `Dates` (debut, fin, inscription period) |
| 6 | `Statut` (Badge: Planifiée/En cours/Terminée/Annulée) |
| 7 | `Actions` |

### Row Actions

| Button | Icon | Title | Action |
|--------|------|-------|--------|
| Details | Info | `Voir les détails` | Link to `/dashboard/sessions/{id}` |
| Edit | PenSquare | `Modifier` | Opens SessionForm edit dialog |
| Delete | Trash2 (red) | `Supprimer` | Opens delete AlertDialog (disabled if has inscriptions) |

### Delete Confirmation
- Title: `"Êtes-vous sûr ?"`
- Cancel: `"Annuler"`
- Confirm: `"Supprimer"` (bg-red-600)

### Dialogs
- `<SessionForm>` (create, with `allFormations`)
- `<SessionForm>` (edit, with `editingSession`)
- `<SessionInscription>` (manage inscriptions, in a Dialog wrapper)
- `<SessionImport>` (import sessions from Excel)

---

## 15. Session Form Dialog

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/sessions/components/session-form.tsx` |
| **Type** | Dialog |

### Dialog Title
- Create: `"Créer une nouvelle session"` or `"Créez une session pour la formation « {name} »"`
- Edit: `"Modifier la session"`

### Tabs (within dialog)

| Tab | Value |
|-----|-------|
| `Général` | `general` |
| `Dates` | `dates` |
| `Détails` | `details` |

### General Tab Fields

| Field | Label | Type | ID | Placeholder | Required |
|-------|-------|------|----|-------------|----------|
| Formation | `Formation` | search+select | `formation_id` | `Rechercher une formation...` / `Sélectionner une formation` | ✅ (hidden if formation prop given) |
| Session name | `Nom de la session` | text | `nom` | `Ex: Session de Février 2023` | ✅ |
| Quota | `Nombre de participants (quota)` | number | `quota` | - | ✅ (min=1 or initialQuota in edit) |
| Duration | `Durée effective (jours)` | number | `duree` | - | ✅ (min=1) |
| Siege | `Siège social` | select | - | `Sélectionner un siège` | ✅ |
| Partenaire | `Partenaire (optionnel)` | select | - | `Aucun partenaire` | ❌ |
| Budget | `Budget de la session (DZD)` | number | `budget` | `Ex: 100000` | ❌ |

### Dates Tab Fields

| Field | Label | Type | ID | Required |
|-------|-------|------|----|----------|
| Start date | `Date de début de la session` | datetime-local | `date_debut` | ✅ |
| End date | `Date de fin de la session` | datetime-local | `date_fin` | ✅ |
| Inscription open | `Ouverture des inscriptions` | datetime-local | `date_ouverture_inscription` | ✅ |
| Inscription close | `Fermeture des inscriptions` | datetime-local | `date_fermeture_inscription` | ✅ |

### Details Tab Fields

| Field | Label | Type | ID | Placeholder | Required |
|-------|-------|------|----|-------------|----------|
| Location | `Lieu` | text | `lieu` | `Ex: Salle de conférence A` | ❌ |
| Description | `Description (optionnel)` | textarea | `description` | `Ajoutez des détails sur cette session...` | ❌ |

### Buttons

| Button | Text | Action |
|--------|------|--------|
| Cancel | `Annuler` | Close dialog |
| Submit (create) | `Créer` / `Création...` | Submit |
| Submit (edit) | `Modifier` / `Mise à jour...` | Submit |

### Validation Rules
- `date_fin > date_debut`
- `date_fermeture_inscription > date_ouverture_inscription`
- `date_ouverture_inscription <= date_debut`
- `date_fermeture_inscription <= date_fin - duree`
- For 5+ day formations: inscription period must be ≥ 5 days
- In edit mode: quota can only be increased, not decreased

---

## 16. Session List (component)

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/sessions/components/session-list.tsx` |
| **Note** | This component appears to be unused (see comment in file). The inline `SessionList` in `page.tsx` is used instead. |

### Table Columns (full version in session-list.tsx)

| Column | Header |
|--------|--------|
| 1 | `Formationsss` (typo in code) |
| 2 | `Nom de la session` |
| 3 | `Partenaire` |
| 4 | `Dates` |
| 5 | `Lieu` |
| 6 | `Inscriptions` (count/quota + status badge) |
| 7 | `Statut` |
| 8 | `Siège` |
| 9 | `Budget` (+ cost per participant) |
| 10 | `Actions` |

### Row Actions

| Button | Icon | Title |
|--------|------|-------|
| View details | Eye | `Voir les détails` → Link to `/dashboard/sessions/{id}` |
| Manage inscriptions | UserPlus | `Gérer les inscriptions` |
| Edit | Edit | `Modifier la session` |
| Delete | Trash (red) | `Supprimer la session` (disabled if has inscriptions) |

---

## 17. Session Detail Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/sessions/{id}` |
| **File** | `app/dashboard/sessions/[id]/page.tsx` |

### Header Elements
- Back link: `"Retour aux sessions"` → `/dashboard/sessions`
- Session name (h1)
- Formation name badge (link to `/dashboard/formations/{formation_id}`)
- Status badge

### Info Cards (4 columns)
1. **Période**: Start/End dates, effective duration
2. **Inscriptions**: Count/quota, inscription dates
3. **Partenaire**: Partner name + type badge
4. (Additional card implied by grid)

### Tabs

| Tab | Value |
|-----|-------|
| `Détails` | `details` |
| `Inscriptions` | `inscriptions` |

### Components
- `<SessionDetails>` — detailed session info with dates, progress bars, enrollment stats
- `<ManageInscriptions>` — full inscription management

### Dialogs
- `<SessionForm>` (edit)
- `<SessionInscription>` (manage inscriptions - dialog wrapper)

---

## 18. Manage Inscriptions

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/sessions/[id]/components/manage-inscriptions.tsx` |

### Tabs

| Tab | Value |
|-----|-------|
| `Inscriptions` | `inscriptions` |
| `Gérer les inscriptions` | (add new users) |

### Inscriptions Tab
- Search input: `"Rechercher..."` 
- Table of inscribed users with status badges
- Per-row actions: Validate, Reject, Convert to formation, Update status

### Add Users Tab
- Search input: `"Rechercher un employé..."`
- Table of compatible (non-inscribed) users with checkboxes
- Button: `"Ajouter les inscriptions sélectionnées"`
- Import button for bulk inscription import

### Conditional Rendering
- **Managers**: See only their own employees
- **Admins**: See all compatible users

---

## 19. Session Inscription (Admin)

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/sessions/components/session-inscription.tsx` |

### Elements
- Search input for users
- Table of compatible users with checkboxes for selection
- Pre-selected: already inscribed users
- Submit button to update inscriptions

---

## 20. Employees Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/employees` |
| **File** | `app/dashboard/employees/page.tsx` |

### Page Header

| Button | Text | Icon |
|--------|------|------|
| Import | `Importer` | Upload |

### Components
- `<EmployeeList>` — main table
- `<EmployeeForm>` — add new employee dialog
- `<EmployeeEditForm>` — edit employee dialog
- `<EmployeeImport>` — import from Excel dialog

---

## 21. Employee List

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/employees/components/employee-list.tsx` |

### Search Input

| Field | Placeholder | Selector |
|-------|-------------|----------|
| Search | `Rechercher un employé...` | `input[type="search"]` with Search icon |

### Action Buttons (top bar)

| Button | Text | Icon |
|--------|------|------|
| Toggle inactive | `Voir inactifs` / `Employés inactifs` | UserX |
| Manage sieges | `Gérer les sièges` | Settings |
| Add employee | `Ajouter un employé` | UserPlus |

### Table Columns

| Column | Header |
|--------|--------|
| 1 | `Nom` (prenom + nom) |
| 2 | `Matricule` |
| 3 | `Poste` |
| 4 | `Type` (Badge: Admin/Manager/Employé) |
| 5 | `Formations` (count badge) |
| 6 | `Siège` (badge) |
| 7 | `Actions` |

### Row Actions

| Button | Icon | Action | Condition |
|--------|------|--------|-----------|
| View | Eye | Link to `/dashboard/employees/{id}` | Always |
| Passeport | FileText | Link to `/dashboard/passeport/{id}` | Always |
| Formations | GraduationCap | Link to `/dashboard/employees/{id}/formations` | Active employees only |
| Edit | Pencil | Opens EmployeeEditForm | Active employees only |
| Delete | Trash2 (red) | Opens delete confirmation | Inactive view only |

### Conditional Filtering
- **Managers (`droits_id === 3`)**: Only see employees where `employee.manager_id === session.user.id`
- **Admins**: See all employees

### Siege Management Dialog
- Opens via "Gérer les sièges" button
- Fields: `nom` (text), `code` (text, uppercased)
- List of existing sieges with delete buttons
- Delete siege confirmation AlertDialog

### Delete Employee Confirmation
- Title with employee name
- Destructive action

---

## 22. Employee Form (Add)

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/employees/components/employee-form.tsx` |
| **Type** | Dialog |

### Dialog Title
- `"Ajouter un nouvel employé"`

### Tabs

| Tab | Value |
|-----|-------|
| `Informations générales` | `info` |
| `Poste & Accès` | `poste` |

### Info Tab Fields

| Field | Label | Type | ID | Required |
|-------|-------|------|----|----------|
| First name | `Prénom` | text | `prenom` | ✅ |
| Last name | `Nom` | text | `nom` | ✅ |
| Email | `Email` | email | `email` | ✅ |
| Matricule | `Matricule` | text | `matricule` | ✅ |
| Password | `Mot de passe` | password | `mot_de_passe` | ✅ |
| Siege | `Siège social` | select | - | ✅ |

### Poste Tab Fields

| Field | Label | Type | ID | Required | Notes |
|-------|-------|------|----|----------|-------|
| Recruitment date | `Date de recrutement` | date | `date_recrutement` | ✅ | |
| Account type | `Type de compte` | select | - | ✅ | Admin(1)/Manager(3)/Employé(2). Managers can only create Employé |
| Poste | `Poste` | select | - | ✅ | From postes list |
| Mobility reason | `Raison de la mobilité` | select | - | ✅ | premier_poste/mutation/promotion/retrogradation/reconversion |
| Manager | `Manager` | select | - | Required for employees (droits_id=2) | Auto-assigned if logged-in user is manager |

### Buttons

| Button | Text |
|--------|------|
| Cancel | `Annuler` |
| Submit | `Créer l'employé` / `Création en cours...` |

---

## 23. Employee Edit Form

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/employees/components/employee-edit-form.tsx` |
| **Type** | Dialog |

### Dialog Title
- `"Modifier l'employé"`

### Tabs

| Tab | Value |
|-----|-------|
| `Informations` | `info` |
| `Poste & Droits` | `poste` |

### Info Tab Fields

| Field | Label | Type | ID | Required | Notes |
|-------|-------|------|----|----------|-------|
| First name | `Prénom` | text | `prenom` | ✅ | |
| Last name | `Nom` | text | `nom` | ✅ | |
| Email | `Email` | email | `email` | ✅ | |
| Password | `Mot de passe` | password | `mot_de_passe` | ❌ | `"Laisser vide pour ne pas modifier"` |
| Matricule | `Matricule` | text | `matricule` | ✅ | Disabled for managers |
| Recruitment date | `Date de recrutement du poste actuel` | date | `date_recrutement` | ❌ | With "modifier" button to clear |

### Poste Tab Fields

| Field | Label | Type | Required | Notes |
|-------|-------|------|----------|-------|
| Siege | `Siège social` | select | ✅ | |
| Active status | `Utilisateur actif` | checkbox | - | |
| Account type | `Type de compte` | select | ✅ | Disabled for managers |
| Current poste | `Changer de poste` | select | ❌ | Include "Retirer le poste actuel" option |
| New poste date | `Date du nouveau poste` | date | Conditional | Shown when poste changes |
| Mobility reason | `Raison du changement` | select | Conditional | Required when poste changes |
| Manager | `Manager` | select | Required for employees | |

### Buttons

| Button | Text |
|--------|------|
| Cancel | `Annuler` |
| Submit | `Mettre à jour` / `Mise à jour en cours...` |

---

## 24. Employee Detail Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/employees/{id}` |
| **File** | `app/dashboard/employees/[id]/page.tsx` → `EmployeeDetailsPageClient.tsx` |

### Header
- Back button: `"Retour"` → `/dashboard/employees`
- Employee name (h1)
- Status badge (Actif/Inactif)
- Toggle status button: `"Désactiver"` or `"Activer"`

### Layout
- Left column (1/3): EmployeeInfoCard + Siege info + Current poste card
- Right column (2/3): Tabs

### Tabs

| Tab | Value |
|-----|-------|
| `Sessions` | `sessions` |
| `Parcours professionnel` | `mobilites` |

### Mobilites Tab
- Chronological list of all positions with:
  - Poste name
  - Date range
  - Reason for mobility
  - Badge "Actuel" for current position
  - Related formations for each mobility

---

## 25. Employee Formations Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/employees/{id}/formations` |
| **File** | `app/dashboard/employees/[id]/formations/page.tsx` |

### Header
- Back button
- Title: `"Formations de {prenom} {nom}"`

### Tabs

| Tab | Value | Icon |
|-----|-------|------|
| `Formations assignées` | `formations` | BookOpen |
| `Inscriptions aux sessions` | `inscriptions` | CalendarRange |

### Components
- `<AssignedFormationsList>` — list of formations assigned to the employee
- `<SessionsInscriptionsList>` — list of session inscriptions
- `<AssignFormationDialog>` — dialog to assign a new formation

---

## 26. Postes Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/postes` |
| **File** | `app/dashboard/postes/page.tsx` |
| **Access** | Admin only |

### Header

| Button | Text | Icon |
|--------|------|------|
| Add | `Ajouter un poste` | PlusCircle |

### Search Input

| Field | Placeholder | Selector |
|-------|-------------|----------|
| Search | `Rechercher un poste...` | `input[type="search"]` with Search icon |

### Components
- `<PosteList>` — table of postes
- `<PosteForm>` (add mode)
- `<PosteForm>` (edit mode)

---

## 27. Poste Form Dialog

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/postes/components/poste-form.tsx` |
| **Type** | Dialog |

### Dialog Title
- Add: `"Ajouter un poste"`
- Edit: `"Modifier le poste"`

### Form Fields

| Field | Label | Type | ID | Placeholder | Required |
|-------|-------|------|----|-------------|----------|
| Name | `Nom du poste` | text | `nom` | `Nom du poste` | ✅ |
| Description | `Description (optionnelle)` | textarea | `description` | `Description du poste` | ❌ |

### Buttons

| Button | Text |
|--------|------|
| Cancel | `Annuler` |
| Submit (add) | `Créer` / `Création...` |
| Submit (edit) | `Modifier` / `Modification...` |

---

## 28. Poste List

| Property | Value |
|----------|-------|
| **File** | `app/dashboard/postes/components/poste-list.tsx` |

### Table Columns

| Column | Header |
|--------|--------|
| 1 | `Nom` |
| 2 | `Descriptions` |
| 3 | `Effectif` (employee count) |
| 4 | `Actions` |

### Row Actions

| Button | Icon | Style |
|--------|------|-------|
| Edit | Pencil | variant=outline |
| Delete | Trash2 | variant=destructive |

### Delete Dialogs

**Confirmation (no employees)**:
- Title: `"Supprimer le poste"`
- Cancel: `"Annuler"`
- Confirm: `"Supprimer"` (destructive)

**Blocked (has employees)**:
- Title: `"Suppression impossible"` (with AlertTriangle icon)
- Shows count of active and historical employees
- Lists consequences of deletion
- Action: `"Compris"` (only cancel)

---

## 29. Partenaires Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/partenaires` |
| **File** | `app/dashboard/partenaires/page.tsx` |
| **Access** | Admin only |

### Header

| Button | Text | Icon |
|--------|------|------|
| Add | `Ajouter un partenaire` | Plus |

### Display
- **Card grid** (1/2/3 columns responsive) — NOT a table
- Each card shows: name, type badge, description, RC/NIF/NIS/RIB when present

### Card Actions

| Button | Text | Icon | Style |
|--------|------|------|-------|
| Edit | `Modifier` | Pencil | variant=outline, size=sm |
| Delete | `Supprimer` | Trash2 | variant=destructive, size=sm |

### Add/Edit Dialog

| Field | Label | Type | ID | Placeholder | Required |
|-------|-------|------|----|-------------|----------|
| Name | `Nom` | text | `nom` | - | ✅ |
| Type | `Type` | select | - | `Sélectionner un type` | ✅ |
| Description | `Description` | textarea | `description` | `Description du partenaire` | ❌ |
| RC | `RC (Registre de Commerce)` | text | `rc` | `N° RC` | ❌ |
| NIF | `NIF (N° Identification Fiscale)` | text | `nif` | `N° NIF` | ❌ |
| NIS | `NIS (N° Identification Statistique)` | text | `nis` | `N° NIS` | ❌ |
| RIB | `RIB (Relevé d'Identité Bancaire)` | text | `rib` | `N° RIB` | ❌ |

### Type Select Options
- `entreprise` → "Entreprise"
- `particulier` → "Particulier"
- `autre` → "Autre"

### Buttons (dialog)

| Button | Text |
|--------|------|
| Cancel | `Annuler` |
| Submit (add) | `Ajouter` |
| Submit (edit) | `Mettre à jour` |

### Delete Confirmation
- Title: `"Confirmer la suppression"`
- Description mentions partner name
- Cancel: `"Annuler"`
- Confirm: `"Supprimer"` (destructive)

---

## 30. Budget Page

| Property | Value |
|----------|-------|
| **Route** | `/dashboard/budget` |
| **File** | `app/dashboard/budget/page.tsx` |
| **Access** | Admin only |

### Form Elements

| Field | Type | Placeholder | Notes |
|-------|------|-------------|-------|
| Budget amount | number (min=0) | `Définir le budget annuel (DZD)` | |
| Year | number (min=2000, max=2100) | - | Default: current year |

### Buttons

| Button | Text |
|--------|------|
| Set budget | `Définir / Modifier` |

### Display
- Annual budget amount (or "Non défini")
- Total sessions cost
- Remaining budget
- Pie chart (Recharts): "Consommé" vs "Restant"

### Sessions Table

| Column | Header | Alignment |
|--------|--------|-----------|
| 1 | `Session` | left |
| 2 | `Formation` | left |
| 3 | `Budget` | right |
| 4 | `Début` | center |
| 5 | `Fin` | center |
| 6 | `Statut` | center (Badge) |

---

## 31. Passeport Page

| Property | Value |
|----------|-------|
| **Route** | `/passeport/{id}` |
| **File** | `app/passeport/[id]/page.tsx` |
| **Access** | Employee only (must match own ID) |

### Loading State
- Spinner with `"Chargement du passeport..."`

### Error State
- `"Utilisateur non trouvé"` with ⚠️ emoji
- Back button

### Content
- Renders `<PasseportLayout>` component with user data, mobilites, formations

---

## 32. Passeport Layout

| Property | Value |
|----------|-------|
| **File** | `app/passeport/PasseportLayout.tsx` |

### Header Elements

| Button | Text | Icon |
|--------|------|------|
| Dashboard | `Voir mon tableau de bord` | BarChart3 |

### Passeport Pages (paginated booklet)

| Page | Component | Content |
|------|-----------|---------|
| 1 | `Page1Landing` | Landing page |
| 2 | `Page2Identite` | User identity + current position |
| 3 | `Page3FormationsObligatoires` | Mandatory formations list |
| 4 | `Page4PosteActuel` | Current position formations |
| 5+ | `PagePosteSuivant` | Previous positions formations (one per mobilite) |

### Navigation

| Button | Text |
|--------|------|
| Previous | `Précédent` |
| Next | `Suivant` |
| Page dots | Clickable dots for direct navigation |
| Page counter | `"{current} / {total}"` badge |

### Dialogs
- `<SessionInscriptionDialog>` — employee can self-inscribe to sessions
- `<EmployeeDashboard>` dialog — opened via "Voir mon tableau de bord"

---

## 33. Employee Dashboard Dialog

| Property | Value |
|----------|-------|
| **File** | `app/passeport/EmployeeDashboard.tsx` |
| **Type** | Dialog (opened from PasseportLayout) |

### Content (read-only display)
- User info (name, email)
- Stats cards:
  - Formations assignées (total)
  - Formations validées (completed)
  - En cours (in progress)
  - Non commencées (not started)
- Completion rate progress bar with percentage
- Last 5 assigned formations with status badges

---

## 34. Session Inscription Dialog (Employee)

| Property | Value |
|----------|-------|
| **File** | `app/passeport/SessionInscriptionDialog.tsx` |
| **Type** | Dialog |

### Dialog Title
- `"S'inscrire à une session"`

### Content
- List of eligible sessions (based on employee's poste)
- Each session card shows:
  - Session name
  - Formation name
  - Formation description
  - Date range
  - Location
  - Compatible postes

### Per-Session Button

| Button | Text | Action |
|--------|------|--------|
| Inscribe | `S'inscrire` | Inscribes employee to session |

### States
- **Loading**: Spinner
- **No sessions**: `"Aucune session disponible pour votre poste."`

---

## User Flows for E2E Testing

### Flow 1: Admin Login → Dashboard
1. Navigate to `/login`
2. Enter admin email + password
3. Click "Se connecter"
4. Verify redirect to `/dashboard`
5. Verify sidebar shows all links (Employés, Formations, Postes, Partenaires, Budget, Sessions)

### Flow 2: Employee Login → Passeport
1. Navigate to `/login`
2. Enter employee email + password
3. Click "Se connecter"
4. Verify redirect to `/passeport/{employeeId}`
5. Navigate through passeport pages

### Flow 3: Manager Login → Employees
1. Navigate to `/login`
2. Enter manager email + password
3. Click "Se connecter"
4. Verify redirect to `/dashboard` → middleware redirects to `/dashboard/employees`
5. Verify only own employees are visible

### Flow 4: CRUD Formation (Admin)
1. Go to `/dashboard/formations`
2. Click "Ajouter une formation"
3. Fill form: nom, description, type, delai_validation
4. Toggle generique, select postes if needed
5. Click "Créer"
6. Verify formation in list
7. Click edit icon → modify → "Mettre à jour"
8. Click delete icon → confirm → verify removal

### Flow 5: CRUD Session (Admin)
1. Go to `/dashboard/sessions`
2. Click "Créer une session"
3. Fill General tab: select formation, name, quota, duration, siege
4. Fill Dates tab: all 4 date fields
5. Fill Details tab: lieu, description
6. Click "Créer"
7. Verify session in list
8. Manage inscriptions: click UserPlus icon → select users → save

### Flow 6: CRUD Employee (Admin)
1. Go to `/dashboard/employees`
2. Click "Ajouter un employé"
3. Fill Info tab: prenom, nom, email, matricule, password, siege
4. Fill Poste tab: date_recrutement, type, poste, raison, manager
5. Click "Créer l'employé"
6. Verify employee in list
7. Click edit → modify fields → "Mettre à jour"

### Flow 7: CRUD Poste (Admin)
1. Go to `/dashboard/postes`
2. Click "Ajouter un poste"
3. Fill nom + description
4. Click "Créer"
5. Edit → "Modifier"
6. Delete → verify blocked if employees exist

### Flow 8: CRUD Partenaire (Admin)
1. Go to `/dashboard/partenaires`
2. Click "Ajouter un partenaire"
3. Fill all fields
4. Click "Ajouter"
5. Edit card → "Mettre à jour"
6. Delete card → confirm

### Flow 9: Formation Validation (Manager)
1. Login as manager
2. Go to `/dashboard/formations` (validation tab auto-selected)
3. See pending formations for own employees
4. Click "Valider" → confirm if delay warning
5. Verify formation removed from list

### Flow 10: Employee Self-Inscription (Employee)
1. Login as employee → passeport
2. Click "S'inscrire à une session" (if button present in layout)
3. See eligible sessions
4. Click "S'inscrire"
5. Verify toast success

### Flow 11: Budget Management (Admin)
1. Go to `/dashboard/budget`
2. Enter budget amount
3. Click "Définir / Modifier"
4. Change year → verify data updates
5. Review pie chart and sessions table

### Flow 12: Import Formations (Admin)
1. Go to `/dashboard/formations`
2. Click "Importer"
3. Download template
4. Upload filled Excel file
5. Review preview
6. Click import
7. Verify results

### Flow 13: Forgot Password / Reset
1. Go to `/login`
2. Click "Mot de passe oublié ?"
3. Enter email → submit
4. (simulate) Navigate to `/auth/reset-password?token=...`
5. Enter new password → submit
6. Click "Se connecter"

---

## Key Selectors Summary

| Element | Selector Strategy |
|---------|-------------------|
| Email input (login) | `#email` |
| Password input (login) | `#password` |
| Login button | `button[type="submit"]` with text "Se connecter" |
| Sidebar nav links | `a[href="/dashboard/..."]` |
| Search inputs | `input[type="search"]` or `input` with placeholder text |
| Dialog titles | `[role="dialog"] h2` or DialogTitle |
| Table rows | `table tbody tr` |
| Toast messages | `.sonner-toast` (Sonner toast library) |
| Badges | `[data-slot="badge"]` or `.badge` |
| Alert dialogs | `[role="alertdialog"]` |
| Tab triggers | `[role="tab"]` with specific text |
| Select triggers | `[role="combobox"]` |
| Checkboxes | `[role="checkbox"]` or `#specific-id` |

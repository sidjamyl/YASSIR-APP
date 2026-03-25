import { useState, useEffect } from "react";
import { toast } from "sonner";
import { handleCatchError } from "@/lib/toast-utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Formation, Session, Partenaire, Siege, SessionSupportDocument } from "@/lib/types";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Info, Loader2, AlertTriangle, X, Paperclip } from "lucide-react";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchData, formationsApi, sessionsApi, siegesApi } from "@/lib/api-utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import TrainingDocumentsList from "@/components/training-documents/training-documents-list";
import {
  formatTrainingDocumentSize,
  MAX_TRAINING_DOCUMENT_SIZE_BYTES,
  MAX_TRAINING_DOCUMENT_SIZE_LABEL,
} from "@/lib/training-documents";

interface SessionFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  formation?: Formation | null;
  editingSession?: Session | null;
  allFormations?: Formation[]; // Tableau de toutes les formations disponibles
}

export default function SessionForm({
  open,
  onOpenChange,
  onSuccess,
  formation,
  editingSession,
  allFormations = []
}: SessionFormProps) {
  const isEditing = !!editingSession;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    formation_id: 0,
    nom: "",
    date_debut: "",
    date_fin: "",
    date_ouverture_inscription: "",
    date_fermeture_inscription: "",
    quota: 10,
    lieu: "",
    description: "",
    duree: 1, // valeur par défaut pour la durée effective
    siege_id: 1, // valeur par défaut pour le siège social (Oran)
    budget_ht: null as number | null,
    budget_ttc: null as number | null,
    nom_formateur: "",
    imputable_taxe: false,
  });
  const [partenaires, setPartenaires] = useState<Partenaire[]>([]);
  const [partenaireId, setPartenaireId] = useState<number | null>(editingSession?.partenaire_id ?? null);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [formationSearch, setFormationSearch] = useState("");
  const [sieges, setSieges] = useState<Siege[]>([]);
  const [supportFiles, setSupportFiles] = useState<File[]>([]);
  const [existingSupportDocuments, setExistingSupportDocuments] = useState<SessionSupportDocument[]>([]);
  const [deletingSupportId, setDeletingSupportId] = useState<number | null>(null);
  
  // Mémoriser le quota initial pour validation
  const [initialQuota, setInitialQuota] = useState<number>(0);

  useEffect(() => {
    if (open) {
      // Fetch sieges
      const fetchSieges = async () => {
        try {
          const data = await siegesApi.getAll();
          setSieges(data);
        } catch (error) {
          toast.error("Impossible de charger la liste des sièges. Veuillez actualiser la page.");
        }
      };
      
      fetchSieges();
      
      if (isEditing && editingSession) {
        // Format all dates for input type="datetime-local"
        const formatDate = (date: string | Date) => {
          const d = new Date(date);
          return d.toISOString().slice(0, 16);
        };
        
        // Utiliser la durée effective existante ou une valeur par défaut
        const dureeEffective = editingSession.duree ?? 1;
        
        setFormData({
          formation_id: editingSession.formation_id,
          nom: editingSession.nom,
          date_debut: formatDate(editingSession.date_debut),
          date_fin: formatDate(editingSession.date_fin),
          date_ouverture_inscription: formatDate(editingSession.date_ouverture_inscription),
          date_fermeture_inscription: formatDate(editingSession.date_fermeture_inscription),
          quota: editingSession.quota,
          lieu: editingSession.lieu || "",
          description: editingSession.description || "",
          duree: dureeEffective,
          siege_id: editingSession.siege_id || 1,
          budget_ht: editingSession.budget_ht ?? null,
          budget_ttc: editingSession.budget_ttc ?? null,
          nom_formateur: editingSession.nom_formateur || "",
          imputable_taxe: editingSession.imputable_taxe ?? false,
        });
        
        // Mémoriser le quota initial
        setInitialQuota(editingSession.quota);
        setPartenaireId(editingSession.partenaire_id ?? null);
        setExistingSupportDocuments(editingSession.support_documents || []);
        setSupportFiles([]);
      } else {
        // Default values for a new session
        const now = new Date();
        const nextWeek = new Date(now);
        nextWeek.setDate(now.getDate() + 7);
        const nextMonth = new Date(now);
        nextMonth.setDate(now.getDate() + 30);
        
        // Format dates for input
        const formatDate = (date: Date) => {
          return date.toISOString().slice(0, 16);
        };
        
        setFormData({
          formation_id: formation ? formation.id : (allFormations.length > 0 ? allFormations[0].id : 0),
          nom: "",
          date_debut: formatDate(nextWeek),
          date_fin: formatDate(nextMonth),
          date_ouverture_inscription: formatDate(now),
          date_fermeture_inscription: formatDate(nextWeek),
          quota: 10,
          lieu: "",
          description: "",
          duree: 1,
          siege_id: 1,
          budget_ht: null,
          budget_ttc: null,
          nom_formateur: "",
          imputable_taxe: false,
        });
        
        // En création, pas de quota initial à respecter
        setInitialQuota(0);
        setPartenaireId(null);
        setExistingSupportDocuments([]);
        setSupportFiles([]);
      }
    }
  }, [open, isEditing, editingSession, formation, allFormations]);

  useEffect(() => {
    // Charger la liste des partenaires
    const fetchPartenaires = async () => {
      try {
        const data = await fetchData<Partenaire[]>("/api/partenaires");
        setPartenaires(data);
      } catch (error) {
        toast.error("Impossible de charger la liste des partenaires. Veuillez actualiser la page.");
      }
    };
    fetchPartenaires();
  }, []);

  useEffect(() => {
    // Charger la liste des formations
    const fetchFormations = async () => {
      try {
        const data = await formationsApi.getAll();
        setFormations(data);
      } catch (error) {
        toast.error("Impossible de charger la liste des formations. Veuillez actualiser la page.");
      }
    };
    fetchFormations();
  }, []);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const mergeFiles = (currentFiles: File[], newFiles: File[]) => {
    const fileMap = new Map<string, File>();

    for (const file of [...currentFiles, ...newFiles]) {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      fileMap.set(key, file);
    }

    return Array.from(fileMap.values());
  };

  const handleSupportFilesChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);

    if (files.length === 0) {
      return;
    }

    const oversizedFile = files.find((file) => file.size > MAX_TRAINING_DOCUMENT_SIZE_BYTES);

    if (oversizedFile) {
      toast.error(`Le fichier "${oversizedFile.name}" dépasse ${MAX_TRAINING_DOCUMENT_SIZE_LABEL}.`);
      event.target.value = "";
      return;
    }

    setSupportFiles((currentFiles) => mergeFiles(currentFiles, files));
    event.target.value = "";
  };

  const handleRemoveSelectedSupportFile = (fileToRemove: File) => {
    setSupportFiles((currentFiles) =>
      currentFiles.filter(
        (file) =>
          !(
            file.name === fileToRemove.name &&
            file.size === fileToRemove.size &&
            file.lastModified === fileToRemove.lastModified
          )
      )
    );
  };

  const handleDeleteExistingSupport = async (supportId: number) => {
    if (!editingSession) {
      return;
    }

    try {
      setDeletingSupportId(supportId);
      await sessionsApi.deleteSupportDocument(editingSession.id, supportId);
      setExistingSupportDocuments((currentDocuments) =>
        currentDocuments.filter((document) => document.id !== supportId)
      );
      toast.success("Support supprimé.");
    } catch (error: any) {
      toast.error(error?.data?.error || "La suppression du support a échoué.");
    } finally {
      setDeletingSupportId(null);
    }
  };

  // Handler spécial pour le quota
  const handleQuotaChange = (value: string) => {
    const newQuota = parseInt(value) || 1;
    
    // En mode édition, empêcher la diminution du quota
    if (isEditing && newQuota < initialQuota) {
      toast.error(`Le quota ne peut être réduit en dessous de ${initialQuota} participants`);
      return;
    }
    
    handleChange("quota", newQuota);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.formation_id) {
      toast.error("Veuillez sélectionner une formation");
      return;
    }
    
    if (!formData.nom.trim()) {
      toast.error("Veuillez saisir un nom pour la session");
      return;
    }
    
    if (!formData.date_debut || !formData.date_fin) {
      toast.error("Les dates de début et de fin sont requises");
      return;
    }
    
    if (!formData.date_ouverture_inscription || !formData.date_fermeture_inscription) {
      toast.error("Les dates d'inscription sont requises");
      return;
    }
    
    if (formData.quota < 1) {
      toast.error("Le quota doit être d'au moins 1 participant");
      return;
    }
    
    // En mode édition, vérifier que le quota n'a pas diminué
    if (isEditing && formData.quota < initialQuota) {
      toast.error(`Le quota ne peut pas être inférieur au quota initial (${initialQuota})`);
      return;
    }
    
    // Date validations
    const dateDebut = new Date(formData.date_debut);
    const dateFin = new Date(formData.date_fin);
    const dateOuvertureInscription = new Date(formData.date_ouverture_inscription);
    const dateFermetureInscription = new Date(formData.date_fermeture_inscription);
    
    // Vérifier que durée effective est valide
    if (formData.duree < 1) {
      toast.error("La durée effective doit être d'au moins 1 jour");
      return;
    }
    
    // Vérifier que la période totale est suffisamment longue pour la durée effective
    const periodeJours = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));
    if (periodeJours < formData.duree) {
      toast.error(`La période totale de la session (${periodeJours} jours) doit être au moins égale à sa durée effective (${formData.duree} jours)`);
      return;
    }
    
    if (dateDebut >= dateFin) {
      toast.error("La date de fin doit être postérieure à la date de début");
      return;
    }
    
    if (dateOuvertureInscription >= dateFermetureInscription) {
      toast.error("La date de fermeture des inscriptions doit être postérieure à la date d'ouverture");
      return;
    }

    // Vérifier que la date d'ouverture est avant le début de la session
    if (dateOuvertureInscription > dateDebut) {
      toast.error("La date d'ouverture des inscriptions doit être antérieure à la date de début de la session");
      return;
    }
    
    // Calculer la date limite (fin - durée effective)
    const dateLimiteInscription = new Date(dateFin);
    dateLimiteInscription.setDate(dateFin.getDate() - formData.duree);
    
    // Vérifier que la fermeture des inscriptions respecte la règle de date limite
    if (dateFermetureInscription > dateLimiteInscription) {
      toast.error(`La date de fermeture des inscriptions doit être au plus tard ${formData.duree} jours avant la fin de la session (${dateLimiteInscription.toLocaleDateString()})`);
      return;
    }
    
    // Validation for long formations
    const durationInDays = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));
    const inscriptionPeriodInDays = Math.ceil((dateFermetureInscription.getTime() - dateOuvertureInscription.getTime()) / (1000 * 60 * 60 * 24));
    
    if (durationInDays >= 5 && inscriptionPeriodInDays < 5) {
      toast.error("Pour une formation de 5 jours ou plus, la période d'inscription doit être d'au moins 5 jours");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const sessionData = {
        ...formData,
        partenaire_id: partenaireId,
      };
      let savedSession: Session;

      if (isEditing) {
        savedSession = await sessionsApi.update(editingSession!.id, sessionData);
      } else {
        savedSession = await sessionsApi.create(sessionData);
      }

      let uploadFailed = false;

      if (supportFiles.length > 0) {
        try {
          const uploadFormData = new FormData();
          supportFiles.forEach((file) => uploadFormData.append("files", file));

          const uploadedDocuments = await sessionsApi.uploadSupportDocuments(savedSession.id, uploadFormData);
          setExistingSupportDocuments(uploadedDocuments);
          setSupportFiles([]);
        } catch (error) {
          uploadFailed = true;
          console.error("Error uploading support files:", error);
        }
      }

      onOpenChange(false);
      onSuccess();

      if (uploadFailed) {
        toast.error(
          `La session a bien été ${isEditing ? "mise à jour" : "créée"}, mais l'envoi des supports a échoué.`
        );
      } else {
        toast.success(`Session ${isEditing ? "modifiée" : "créée"} avec succès`);
      }
    } catch (error) {
      handleCatchError(error, `La ${isEditing ? 'modification' : 'création'} de la session a échoué`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[650px] max-h-[90vh] h-[650px] overflow-y-auto"
        style={{ minHeight: 500, maxHeight: "90vh" }}
      >
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Modifier la session" : "Créer une nouvelle session"}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Modifiez les informations de la session existante."
              : formation 
                ? `Créez une session pour la formation « ${formation.nom} »`
                : "Créez une nouvelle session de formation."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs defaultValue="general" className="w-full">
            <TabsList className="grid grid-cols-4 mb-4">
              <TabsTrigger value="general">Général</TabsTrigger>
              <TabsTrigger value="dates">Dates</TabsTrigger>
              <TabsTrigger value="details">Détails</TabsTrigger>
              <TabsTrigger value="supports">Supports</TabsTrigger>
            </TabsList>

            {/* Onglet informations générales */}
            <TabsContent value="general" className="space-y-4 py-2">
              {!formation && (
                <div className="grid gap-2">
                  <Label htmlFor="formation_id">Formation</Label>
                  <div className="relative">
                    <Input
                      placeholder="Rechercher une formation..."
                      value={formationSearch}
                      onChange={e => setFormationSearch(e.target.value)}
                      className="mb-2"
                    />
                    <Select
                      value={formData.formation_id?.toString() || ""}
                      onValueChange={value => setFormData(prev => ({
                        ...prev,
                        formation_id: parseInt(value, 10)
                      }))}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner une formation" />
                      </SelectTrigger>
                      <SelectContent>
                        {formations
                          .filter(f =>
                            f.nom.toLowerCase().includes(formationSearch.toLowerCase())
                          )
                          .map(f => (
                            <SelectItem key={f.id} value={f.id.toString()}>
                              {f.nom}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="grid gap-2">
                <Label htmlFor="nom">Nom de la session</Label>
                <Input
                  id="nom"
                  value={formData.nom}
                  onChange={(e) => handleChange("nom", e.target.value)}
                  placeholder="Ex: Session de Février 2023"
                  disabled={isSubmitting}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="quota" className="flex items-center">
                  Nombre de participants (quota)
                  {isEditing && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 ml-2">
                            <Info className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p>⚠️ Le quota ne peut être qu'augmenté, pas diminué.</p>
                          <p className="mt-1 text-xs">Quota initial: {initialQuota} participants</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </Label>
                <Input
                  id="quota"
                  type="number"
                  min={isEditing ? initialQuota : 1}
                  value={formData.quota}
                  onChange={(e) => handleQuotaChange(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
                {isEditing && formData.quota !== initialQuota && (
                  <Alert className="mt-2">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      {formData.quota > initialQuota ? (
                        <span className="text-green-700">
                          ✅ Le quota sera augmenté de {initialQuota} à {formData.quota} participants
                        </span>
                      ) : (
                        <span className="text-red-700">
                          ❌ Le quota ne peut pas être réduit en dessous de {initialQuota}
                        </span>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="duree" className="flex items-center">
                  Durée effective (jours)
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 ml-2">
                          <Info className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        <p>La durée effective correspond au temps réel nécessaire pour suivre la formation complète, indépendamment de la période totale de la session.</p>
                        <p className="mt-1">Exemples:</p>
                        <ul className="list-disc pl-4 mt-1 text-xs">
                          <li>Une formation de 2 jours peut s'étaler sur une semaine</li>
                          <li>Une formation de 3 jours peut être dispensée sur un mois</li>
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="duree"
                    type="number"
                    min="1"
                    value={formData.duree}
                    onChange={(e) => handleChange("duree", parseInt(e.target.value) || 1)}
                    required
                  />
                </div>
                {formData.date_debut && formData.date_fin && (
                  <p className="text-xs text-muted-foreground">
                    La session s'étend sur {Math.ceil((new Date(formData.date_fin).getTime() - new Date(formData.date_debut).getTime()) / (1000 * 60 * 60 * 24))} jours au total.
                  </p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="siege">Siège social</Label>
                <Select
                  value={formData.siege_id.toString()}
                  onValueChange={value => handleChange("siege_id", parseInt(value))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un siège" />
                  </SelectTrigger>
                  <SelectContent>
                    {sieges.map((siege) => (
                      <SelectItem key={siege.id} value={siege.id.toString()}>
                        {siege.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Partenaire optionnel avec bouton de suppression */}
              <div className="grid gap-2">
                <Label htmlFor="partenaire_id" className="flex items-center justify-between">
                  <span>Partenaire (optionnel)</span>
                  {partenaireId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setPartenaireId(null)}
                      className="h-6 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <X className="h-3 w-3 mr-1" />
                      Retirer
                    </Button>
                  )}
                </Label>
                <Select
                  value={partenaireId?.toString() || "none"}
                  onValueChange={val => setPartenaireId(val === "none" ? null : parseInt(val, 10))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Aucun partenaire" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      <span className="text-muted-foreground">Aucun partenaire</span>
                    </SelectItem>
                    {partenaires.map((p) => (
                      <SelectItem key={p.id} value={p.id.toString()}>
                        {p.nom} ({p.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {partenaireId && (
                  <p className="text-xs text-muted-foreground">
                    ✓ Partenaire sélectionné : {partenaires.find(p => p.id === partenaireId)?.nom}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="budget_ht">Budget pédagogique HT (DZD)</Label>
                  <Input
                    id="budget_ht"
                    type="number"
                    min={0}
                    step="0.01"
                    value={formData.budget_ht ?? ""}
                    onChange={e => setFormData(f => ({ ...f, budget_ht: e.target.value ? parseFloat(e.target.value) : null }))}
                    placeholder="Ex: 100000.00"
                  />
                </div>
                
                <div>
                  <Label htmlFor="budget_ttc">Budget pédagogique TTC (DZD)</Label>
                  <Input
                    id="budget_ttc"
                    type="number"
                    min={0}
                    step="0.01"
                    value={formData.budget_ttc ?? ""}
                    onChange={e => setFormData(f => ({ ...f, budget_ttc: e.target.value ? parseFloat(e.target.value) : null }))}
                    placeholder="Ex: 120000.00"
                  />
                </div>
              </div>
            </TabsContent>

            {/* Onglet dates */}
            <TabsContent value="dates" className="space-y-4 py-2">
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="date_debut">Date de début de la session</Label>
                  <Input
                    id="date_debut"
                    type="datetime-local"
                    value={formData.date_debut}
                    onChange={(e) => handleChange("date_debut", e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="date_fin">Date de fin de la session</Label>
                  <Input
                    id="date_fin"
                    type="datetime-local"
                    value={formData.date_fin}
                    onChange={(e) => handleChange("date_fin", e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="date_ouverture_inscription">Ouverture des inscriptions</Label>
                  <Input
                    id="date_ouverture_inscription"
                    type="datetime-local"
                    value={formData.date_ouverture_inscription}
                    onChange={(e) => handleChange("date_ouverture_inscription", e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="date_fermeture_inscription">Fermeture des inscriptions</Label>
                  <Input
                    id="date_fermeture_inscription"
                    type="datetime-local"
                    value={formData.date_fermeture_inscription}
                    onChange={(e) => handleChange("date_fermeture_inscription", e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>
            </TabsContent>

            {/* Onglet détails */}
            <TabsContent value="details" className="space-y-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="nom_formateur">Nom du formateur (optionnel)</Label>
                <Input
                  id="nom_formateur"
                  value={formData.nom_formateur}
                  onChange={(e) => handleChange("nom_formateur", e.target.value)}
                  placeholder="Ex: M. Dupont"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="imputable_taxe"
                  checked={formData.imputable_taxe}
                  onCheckedChange={(checked) => handleChange("imputable_taxe", checked === true)}
                />
                <Label htmlFor="imputable_taxe" className="cursor-pointer">
                  Imputable à la taxe
                </Label>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="lieu">Lieu</Label>
                <Input
                  id="lieu"
                  value={formData.lieu}
                  onChange={(e) => handleChange("lieu", e.target.value)}
                  placeholder="Ex: Salle de conférence A"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description (optionnel)</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Ajoutez des détails sur cette session..."
                  rows={3}
                />
              </div>
            </TabsContent>

            <TabsContent value="supports" className="space-y-4 py-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-3">
                  <Paperclip className="mt-0.5 h-5 w-5 text-slate-500" />
                  <div>
                    <div className="font-medium text-slate-900">Supports de formation</div>
                    <p className="text-sm text-slate-500">
                      Ajoutez un ou plusieurs fichiers. Ils seront visibles dans le passeport des employés
                      dès que leur inscription à la session est validée.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Taille maximale : {MAX_TRAINING_DOCUMENT_SIZE_LABEL} par fichier.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="support-files">Nouveaux fichiers</Label>
                <Input id="support-files" type="file" multiple onChange={handleSupportFilesChange} />
              </div>

              {supportFiles.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-slate-700">Fichiers prêts à être envoyés</div>
                  {supportFiles.map((file) => {
                    const fileKey = `${file.name}-${file.size}-${file.lastModified}`;

                    return (
                      <div
                        key={fileKey}
                        className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-slate-900">{file.name}</div>
                          <div className="text-xs text-slate-500">{formatTrainingDocumentSize(file.size)}</div>
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() => handleRemoveSelectedSupportFile(file)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {isEditing ? (
                <TrainingDocumentsList
                  title="Supports déjà enregistrés"
                  documents={existingSupportDocuments}
                  emptyLabel="Aucun support n'a encore été enregistré pour cette session."
                  buildDocumentUrl={(documentId) => `/api/sessions/${editingSession?.id}/supports/${documentId}`}
                  onDelete={handleDeleteExistingSupport}
                  deletingId={deletingSupportId}
                />
              ) : (
                <div className="rounded-md border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
                  Les supports seront enregistrés juste après la création de la session.
                </div>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isEditing ? "Mise à jour..." : "Création..."}
                </>
              ) : (
                isEditing ? "Modifier" : "Créer"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

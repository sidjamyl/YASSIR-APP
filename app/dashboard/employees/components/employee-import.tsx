"use client";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertTriangle, FileSpreadsheet, UploadCloud } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { employeesApi } from "@/lib/api-utils";

interface EmployeeImportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess: () => void;
}

interface EmployeeData {
  nom: string;
  prenom: string;
  email: string;
  matricule: string;
  date_recrutement?: Date | string;
  poste?: string;
  manager?: string; // Email ou ID du manager
  siege?: string; // Siège social
  type?: string; // Manager ou Employé
  categorie?: string; // Catégorie (optionnel)
  date_naissance?: Date | string | null; // Date de naissance (optionnel)
  sexe?: string; // M ou F (optionnel)
}

interface DuplicateInfo {
  employee: EmployeeData;
  existingUser?: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    matricule: string;
  };
  duplicateType: string[];
}

export default function EmployeeImport({
  open,
  onOpenChange,
  onImportSuccess,
}: EmployeeImportProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [parsedData, setParsedData] = useState<EmployeeData[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("upload");
  const [importResults, setImportResults] = useState<any>(null);
  const [duplicateHandlingMode, setDuplicateHandlingMode] = useState("skip");
  const [potentialDuplicates, setPotentialDuplicates] = useState<DuplicateInfo[]>([]);
  const [showDuplicatesWarning, setShowDuplicatesWarning] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Validate file type
      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        toast.error("Veuillez sélectionner un fichier Excel valide (.xlsx ou .xls)");
        return;
      }

      setSelectedFile(file);
      setParsedData([]);
      setErrors([]);
      setImportResults(null);
      
      // Parse the Excel file
      parseExcelFile(file);
    }
  };

  const parseExcelFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(30);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('handleDuplicates', 'detect'); // Just detect duplicates first

      // Send to our parse API
      const response = await employeesApi.parseExcel(formData);

      setUploadProgress(70);
      
      const data = await response.json();
      
      setUploadProgress(100);

      if (!response.ok) {
        // Gestion améliorée des erreurs
        let errorMessages: string[] = [];
        
        if (data.error) {
          errorMessages.push(data.error);
        }
        
        if (data.details && Array.isArray(data.details)) {
          errorMessages = [...errorMessages, ...data.details];
        } else if (data.details && typeof data.details === 'string') {
          errorMessages.push(data.details);
        }
        
        if (errorMessages.length === 0) {
          errorMessages = ["Une erreur s'est produite lors de l'analyse du fichier"];
        }
        
        setErrors(errorMessages);
        setCurrentTab("errors");
        toast.error(`${errorMessages.length} erreur(s) détectée(s) dans le fichier Excel`);
      } else {
        setParsedData(data.employees || []);
        
        // Check for duplicates detected during parsing
        if (data.duplicates && data.duplicates.length > 0) {
          setPotentialDuplicates(data.duplicates);
          setShowDuplicatesWarning(true);
          setCurrentTab("duplicates"); // Switch to duplicates tab
          toast.warning(`Analyse terminée: ${data.employees?.length || 0} employés valides, ${data.duplicates.length} doublons détectés. Vérifiez l'onglet Doublons.`);
        } else {
          setCurrentTab("preview");
          toast.success(`${data.employees?.length || 0} employés trouvés dans le fichier`);
        }
      }
    } catch (error) {
      console.error("Error parsing Excel file:", error);
      setErrors([`Erreur lors de l'analyse du fichier: ${error instanceof Error ? error.message : String(error)}`]);
      setCurrentTab("errors");
      toast.error("L'analyse du fichier Excel a échoué. Vérifiez que le fichier est au bon format et n'est pas corrompu.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(30);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('handleDuplicates', duplicateHandlingMode);

      // Send to our import API
      const response = await employeesApi.importExcel(formData);

      setUploadProgress(70);
      
      const data = await response.json();
      
      setUploadProgress(100);

      if (!response.ok) {
        // Gestion améliorée des erreurs pour l'importation

        // Set the import results even for errors to show detailed information
        setImportResults(data);
        
        let errorMessages: string[] = [];
        
        if (data.error) {
          errorMessages.push(data.error);
        }
        
        if (data.details && Array.isArray(data.details)) {
          errorMessages = [...errorMessages, ...data.details];
        } else if (data.details && typeof data.details === 'string') {
          errorMessages.push(data.details);
        }

        // Include duplicate information in errors if available
        if (data.duplicates && Array.isArray(data.duplicates)) {
          data.duplicates.forEach((duplicate: any) => {
            const duplicateTypes = duplicate.duplicateType.map((type: string) => {
              switch (type) {
                case 'email': return `Email "${duplicate.employee.email}" déjà utilisé`;
                case 'matricule': return `Matricule "${duplicate.employee.matricule}" déjà utilisé`;  
                case 'nom_prenom': return `Nom/Prénom "${duplicate.employee.nom} ${duplicate.employee.prenom}" déjà utilisé`;
                default: return `${type} en conflit`;
              }
            }).join(' & ');
            
            const existingUser = duplicate.existingUser;
            const existingInfo = existingUser ? 
              ` par "${existingUser.nom} ${existingUser.prenom}" (${existingUser.email})` : '';
            
            errorMessages.push(`❌ "${duplicate.employee.nom} ${duplicate.employee.prenom}" ignoré: ${duplicateTypes}${existingInfo}`);
          });
        }
        
        // Add duplicate details if available
        if (data.duplicateDetails) {
          errorMessages.push(`📋 Détails: ${data.duplicateDetails}`);
        }
        
        if (errorMessages.length === 0) {
          errorMessages = ["Une erreur s'est produite lors de l'importation"];
        }
        
        setErrors(errorMessages);
        
        // Always show errors tab first when there are errors, then allow switching to results
        setCurrentTab("errors");
        
        // Create a more detailed error message for toast
        let toastMessage = 'Importation échouée:';
        if (data.successful > 0) toastMessage += ` ${data.successful} créés,`;
        if (data.skipped > 0) toastMessage += ` ${data.skipped} doublons détectés,`;
        if (data.failed > 0) toastMessage += ` ${data.failed} erreurs techniques`;
        
        // Remove trailing comma
        toastMessage = toastMessage.replace(/,$/, '');
        
        toast.error(toastMessage);
      } else {
        setImportResults(data);
        setCurrentTab("results");
        onImportSuccess();
        
        // Create a more detailed success message
        let successMessage = `${data.successful} employés créés`;
        if (data.skipped > 0) {
          successMessage += `, ${data.skipped} doublons ignorés`;
        }
        if (data.failed > 0) {
          successMessage += `, ${data.failed} erreurs`;
        }
        
        toast.success(`Importation terminée : ${successMessage}`);
      }
    } catch (error) {
      console.error("Error importing Excel file:", error);
      setErrors([`Erreur lors de l'importation du fichier: ${error instanceof Error ? error.message : String(error)}`]);
      setCurrentTab("errors");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await employeesApi.downloadTemplate();

      // Create a link element and trigger download
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'template-employees.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Modèle téléchargé avec succès");
    } catch (error) {
      console.error("Error downloading template:", error);
      toast.error("Le téléchargement du modèle Excel a échoué. Veuillez réessayer.");
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setParsedData([]);
    setErrors([]);
    setImportResults(null);
    setCurrentTab("upload");
    
    // Reset file input
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  // Contenu de l'onglet des doublons avec informations détaillées
  const DuplicatesContent = () => (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-md p-4 flex-shrink-0">
        <h3 className="font-medium text-amber-800 flex items-center text-sm">
          <AlertTriangle className="h-4 w-4 mr-2" />
          Doublons détectés ({potentialDuplicates.length})
        </h3>
        <p className="text-amber-700 text-xs mt-2">
          Les employés suivants existent déjà dans la base de données. 
          Veuillez choisir comment traiter ces doublons.
        </p>
      </div>
      
      
      
      <div className="flex-1 min-h-0">
        <div className="bg-muted px-4 py-2 border-b border-t border-l border-r rounded-t-md">
          <h4 className="font-medium text-sm">Détails des doublons ({potentialDuplicates.length})</h4>
        </div>
        <div className="border-l border-r border-b rounded-b-md overflow-hidden h-[300px]">
          <div className="h-full overflow-y-auto p-4 space-y-3">
            {potentialDuplicates.map((duplicate: any, index: number) => (
              <div key={index} className="border rounded-md p-3 bg-white">
                <div className="mb-3">
                  <div className="flex items-start justify-between mb-2 gap-2">
                    <h5 className="font-medium text-red-700 text-sm flex-1">
                      📋 {duplicate.employee?.nom || duplicate.nom} {duplicate.employee?.prenom || duplicate.prenom}
                    </h5>
                    <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded flex-shrink-0">
                      Doublon
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground break-all">
                    📧 {duplicate.employee?.email || duplicate.email}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    🆔 {duplicate.employee?.matricule || duplicate.matricule}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div>
                    <strong className="text-amber-700 text-xs">🔍 Conflits:</strong>
                    <div className="ml-2 mt-1 space-y-1">
                      {duplicate.duplicateType?.map((type: string, idx: number) => (
                        <div key={idx} className="flex items-start text-amber-600 text-xs gap-2">
                          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-1.5 flex-shrink-0"></span>
                          <span className="break-all">
                            {type === 'email' && `Email "${duplicate.employee?.email || duplicate.email}" déjà utilisé`}
                            {type === 'matricule' && `Matricule "${duplicate.employee?.matricule || duplicate.matricule}" déjà utilisé`}
                            {type === 'nom_prenom' && `Nom/Prénom déjà utilisé`}
                          </span>
                        </div>
                      )) || (
                        <div className="text-amber-600 text-xs">Conflit détecté</div>
                      )}
                    </div>
                  </div>
                  
                  {duplicate.existingUser && (
                    <div className="bg-blue-50 border border-blue-200 p-2 rounded text-xs">
                      <strong className="text-blue-800">👤 Utilisateur existant:</strong>
                      <div className="mt-1 text-blue-700 space-y-1">
                        <div className="break-all">📝 {duplicate.existingUser.nom} {duplicate.existingUser.prenom}</div>
                        <div className="break-all">📧 {duplicate.existingUser.email}</div>
                        <div>🆔 {duplicate.existingUser.matricule}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div className="flex justify-between mt-4 flex-shrink-0 gap-2">
        <Button variant="outline" onClick={() => setCurrentTab("preview")} size="sm">
          Retour à l'aperçu
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetForm} size="sm">
            Autre fichier
          </Button>
          <Button onClick={handleImport} disabled={isUploading} size="sm">
            {isUploading ? (
              <>
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                Importation...
              </>
            ) : (
              `Continuer (${parsedData.length} nouveaux)`
            )}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Importation des employés</DialogTitle>
          <DialogDescription>
            Importez des employés à partir d'un fichier Excel. Téléchargez le modèle pour voir le format requis.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={currentTab} onValueChange={setCurrentTab} className="flex flex-col flex-1 min-h-0">
          <TabsList className="grid grid-cols-5 flex-shrink-0 sticky top-0 bg-background z-10">
            <TabsTrigger value="upload" className="text-xs">Fichier</TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">Aperçu</TabsTrigger>
            <TabsTrigger value="duplicates" disabled={potentialDuplicates.length === 0} className="text-xs">
              Doublons {potentialDuplicates.length > 0 ? `(${potentialDuplicates.length})` : ""}
            </TabsTrigger>
            <TabsTrigger value="errors" disabled={errors.length === 0} className="text-xs">
              Erreurs {errors.length > 0 ? `(${errors.length})` : ""}
            </TabsTrigger>
            <TabsTrigger value="results" disabled={!importResults} className="text-xs">Résultats</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="py-4 flex-1 overflow-y-auto">
            <div className="flex justify-center mb-6">
              <Button
                variant="outline"
                onClick={handleDownloadTemplate}
                className="flex items-center"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Télécharger le modèle
              </Button>
            </div>
            
            <div className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center">
              <UploadCloud className="h-10 w-10 text-muted-foreground mb-4" />
              <p className="text-sm mb-2">Déposez votre fichier Excel ici ou cliquez pour parcourir</p>
              <input
                id="file-upload"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="secondary"
                onClick={() => document.getElementById('file-upload')?.click()}
                disabled={isUploading}
              >
                Sélectionner le fichier
              </Button>
              {selectedFile && (
                <p className="text-sm mt-4">
                  Fichier sélectionné: <span className="font-medium">{selectedFile.name}</span>
                </p>
              )}
              
              {isUploading && (
                <div className="w-full mt-4">
                  <Progress value={uploadProgress} className="h-2" />
                  <p className="text-xs text-center mt-1">Traitement en cours...</p>
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="preview" className="py-4 flex-1 overflow-y-auto">
            {parsedData.length > 0 && (
              <div className="space-y-4">
                <Alert className="flex-shrink-0">
                  <AlertTitle className="flex items-center">
                    <FileSpreadsheet className="mr-2 h-4 w-4" /> 
                    {parsedData.length} employés trouvés dans le fichier
                  </AlertTitle>
                  <AlertDescription>
                    Vérifiez les données ci-dessous avant d'importer. Tous les employés recevront un mot de passe temporaire aléatoire.
                  </AlertDescription>
                </Alert>
                
                <div className="border rounded-md overflow-auto">
                  <div className="max-h-[400px] overflow-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-background">
                        <TableRow>
                          <TableHead className="min-w-[100px]">Nom</TableHead>
                          <TableHead className="min-w-[100px]">Prénom</TableHead>
                          <TableHead className="min-w-[200px]">Email</TableHead>
                          <TableHead className="min-w-[100px]">Matricule</TableHead>
                          <TableHead className="min-w-[120px]">Date recrutement</TableHead>
                          <TableHead className="min-w-[120px]">Poste</TableHead>
                          <TableHead className="min-w-[120px]">Manager</TableHead>
                          <TableHead className="min-w-[100px]">Siège</TableHead>
                          <TableHead className="min-w-[100px]">
                            Type
                          </TableHead>
                          <TableHead className="min-w-[100px]">Catégorie</TableHead>
                          <TableHead className="min-w-[110px]">Date naissance</TableHead>
                          <TableHead className="min-w-[60px]">Sexe</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedData.map((employee, index) => (
                          <TableRow key={index}>
                            <TableCell className="max-w-[100px] truncate" title={employee.nom}>
                              {employee.nom}
                            </TableCell>
                            <TableCell className="max-w-[100px] truncate" title={employee.prenom}>
                              {employee.prenom}
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate" title={employee.email}>
                              {employee.email}
                            </TableCell>
                            <TableCell className="max-w-[100px] truncate" title={employee.matricule}>
                              {employee.matricule}
                            </TableCell>
                            <TableCell className="max-w-[120px] truncate">
                              {employee.date_recrutement 
                                ? new Date(employee.date_recrutement).toLocaleDateString() 
                                : 'Non défini'}
                            </TableCell>
                            <TableCell className="max-w-[120px] truncate" title={employee.poste || "Non défini"}>
                              {employee.poste || "Non défini"}
                            </TableCell>
                            <TableCell className="max-w-[120px] truncate" title={employee.manager || "Aucun"}>
                              {employee.manager || "Aucun"}
                            </TableCell>
                            <TableCell className="max-w-[100px] truncate">
                              {employee.siege || "Oran"}
                            </TableCell>
                            <TableCell className="max-w-[100px]">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                                employee.type === 'Manager' 
                                  ? 'bg-blue-100 text-blue-800' 
                                  : 'bg-green-100 text-green-800'
                              }`}>
                                {employee.type || "Employé"}
                              </span>
                            </TableCell>
                            <TableCell className="max-w-[100px] truncate" title={employee.categorie || 'Non défini'}>
                              {employee.categorie || <span className="text-muted-foreground">-</span>}
                            </TableCell>
                            <TableCell className="max-w-[110px] truncate">
                              {employee.date_naissance 
                                ? new Date(employee.date_naissance).toLocaleDateString() 
                                : <span className="text-muted-foreground">-</span>}
                            </TableCell>
                            <TableCell>
                              {employee.sexe || <span className="text-muted-foreground">-</span>}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
                
                <div className="flex justify-end flex-shrink-0">
                  <Button 
                    variant="secondary" 
                    className="mr-2"
                    onClick={resetForm}
                  >
                    Annuler
                  </Button>
                  <Button 
                    onClick={handleImport}
                    disabled={isUploading}
                  >
                    Importer {parsedData.length} employés
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="duplicates" className="py-4 flex-1 overflow-y-auto">
            {DuplicatesContent()}
          </TabsContent>
          
          <TabsContent value="errors" className="py-4 flex-1 overflow-y-auto">
            {errors.length > 0 && (
              <div className="space-y-4">
                <Alert variant="destructive" className="flex-shrink-0">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle className="text-sm">Problèmes détectés</AlertTitle>
                  <AlertDescription className="text-xs">
                    {errors.length} problème(s) détectés. Voir les détails ci-dessous.
                  </AlertDescription>
                </Alert>
                
                <div className="border rounded-md">
                  <div className="bg-muted px-4 py-2 border-b">
                    <h4 className="font-medium text-sm">Détails des erreurs ({errors.length})</h4>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto p-4">
                    <div className="space-y-3">
                      {errors.map((error, index) => {
                        // Determine error type for styling
                        const isDuplicate = error.includes('ignoré:') || error.includes('❌');
                        const isDetail = error.includes('📋 Détails:');
                        
                        return (
                          <div key={index} className={`flex items-start space-x-3 p-3 border rounded-md ${
                            isDuplicate ? 'bg-amber-50 border-amber-200' : 
                            isDetail ? 'bg-blue-50 border-blue-200' :
                            'bg-red-50 border-red-200'
                          }`}>
                            <div className={`flex-shrink-0 w-6 h-6 border rounded-full flex items-center justify-center ${
                              isDuplicate ? 'bg-amber-100 border-amber-300' :
                              isDetail ? 'bg-blue-100 border-blue-300' :
                              'bg-red-100 border-red-300'
                            }`}>
                              {isDuplicate ? (
                                <span className="text-xs">⚠️</span>
                              ) : isDetail ? (
                                <span className="text-xs">ℹ️</span>
                              ) : (
                                <span className="text-xs font-medium text-red-600">{index + 1}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs break-words ${
                                isDuplicate ? 'text-amber-800' :
                                isDetail ? 'text-blue-800' :
                                'text-red-800'
                              }`}>{error}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                    <h4 className="font-medium text-blue-800 mb-2 text-sm">Conseils pour résoudre :</h4>
                    <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside">
                      <li><strong>Format :</strong> Colonnes obligatoires (Nom, Prénom, Email, Matricule)</li>
                      <li><strong>Emails :</strong> Format valide (ex: user@domain.com)</li>
                      <li><strong>Dates :</strong> Format Excel ou YYYY-MM-DD</li>
                      <li><strong>Matricules :</strong> Min. 3 caractères, pas de caractères spéciaux</li>
                      <li><strong>Doublons :</strong> Emails, matricules et noms/prénoms uniques</li>
                      <li><strong>Manager :</strong> Email valide ou ID numérique <span className="text-red-600 font-semibold">(OBLIGATOIRE pour les Employés)</span></li>
                      <li><strong>Rôle du Manager :</strong> <span className="text-red-600 font-semibold">L'utilisateur spécifié comme manager DOIT avoir le rôle "Manager" (pas Employé ni Admin)</span></li>
                      <li><strong>Type :</strong> "Manager" ou "Employé" (si Employé, Manager requis)</li>
                      <li><strong>Siège :</strong> Oran, Alger ou Constantine</li>
                    </ul>
                  </div>
                  
                  {/* Affichage détaillé des erreurs de validation de manager */}
                  {errors.some(error => 
                    error.includes('est un Employé, pas un Manager') || 
                    error.includes('est un Administrateur, pas un Manager') ||
                    error.includes('est un Inconnu, pas un Manager')
                  ) && (
                    <div className="bg-red-50 border-2 border-red-300 rounded-md p-4">
                      <h4 className="font-semibold text-red-800 mb-3 text-sm flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        ⚠️ Erreurs de validation du Manager
                      </h4>
                      <div className="space-y-3">
                        {errors
                          .filter(error => 
                            error.includes('est un Employé, pas un Manager') || 
                            error.includes('est un Administrateur, pas un Manager') ||
                            error.includes('est un Inconnu, pas un Manager')
                          )
                          .map((error, index) => (
                            <div key={index} className="bg-white border border-red-200 rounded p-3">
                              <p className="text-xs text-red-800 font-medium mb-2">
                                {error.split(':')[0]}
                              </p>
                              <p className="text-xs text-red-600 ml-4">
                                ⚠️ {error.split(':').slice(1).join(':').trim()}
                              </p>
                            </div>
                          ))
                        }
                      </div>
                      <div className="mt-3 bg-blue-50 border border-blue-200 rounded p-3">
                        <p className="text-xs text-blue-800 font-medium mb-2">
                          💡 Solution :
                        </p>
                        <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside ml-2">
                          <li>Vérifiez que l'email ou l'ID spécifié dans la colonne "Manager" correspond bien à un utilisateur ayant le <strong>rôle "Manager"</strong></li>
                          <li>Les <strong>Employés ne peuvent pas être managers</strong> d'autres employés</li>
                          <li>Les <strong>Administrateurs ne sont pas considérés comme managers</strong> dans ce contexte</li>
                          <li>Créez d'abord les managers nécessaires, puis importez les employés</li>
                          <li>Consultez la liste des managers disponibles dans l'application avant l'importation</li>
                        </ul>
                      </div>
                    </div>
                  )}
                  
                  {/* Affichage des erreurs "Manager obligatoire" */}
                  {errors.some(error => error.includes('Le champ Manager est obligatoire pour les employés')) && (
                    <div className="bg-orange-50 border-2 border-orange-300 rounded-md p-4">
                      <h4 className="font-semibold text-orange-800 mb-3 text-sm flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        ⚠️ Manager obligatoire pour les Employés
                      </h4>
                      <div className="space-y-2">
                        {errors
                          .filter(error => error.includes('Le champ Manager est obligatoire pour les employés'))
                          .map((error, index) => (
                            <div key={index} className="bg-white border border-orange-200 rounded p-2">
                              <p className="text-xs text-orange-800">
                                {error}
                              </p>
                            </div>
                          ))
                        }
                      </div>
                      <div className="mt-3 bg-blue-50 border border-blue-200 rounded p-3">
                        <p className="text-xs text-blue-800 font-medium mb-2">
                          💡 Solution :
                        </p>
                        <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside ml-2">
                          <li>Remplissez la colonne <strong>"Manager (email ou ID)"</strong> pour tous les employés</li>
                          <li>Utilisez l'email ou l'ID numérique d'un manager existant</li>
                          <li>Si vous créez un Manager, le champ Manager est optionnel</li>
                        </ul>
                      </div>
                    </div>
                  )}
                  
                  {/* Affichage des erreurs "Manager introuvable" */}
                  {errors.some(error => 
                    error.includes('Aucun utilisateur trouvé avec l\'email') || 
                    error.includes('Aucun utilisateur trouvé avec l\'ID') ||
                    error.includes('Manager invalide ou introuvable')
                  ) && (
                    <div className="bg-yellow-50 border-2 border-yellow-300 rounded-md p-4">
                      <h4 className="font-semibold text-yellow-800 mb-3 text-sm flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        ⚠️ Managers introuvables
                      </h4>
                      <div className="space-y-2">
                        {errors
                          .filter(error => 
                            error.includes('Aucun utilisateur trouvé avec l\'email') || 
                            error.includes('Aucun utilisateur trouvé avec l\'ID') ||
                            error.includes('Manager invalide ou introuvable')
                          )
                          .map((error, index) => (
                            <div key={index} className="bg-white border border-yellow-200 rounded p-2">
                              <p className="text-xs text-yellow-800">
                                {error}
                              </p>
                            </div>
                          ))
                        }
                      </div>
                      <div className="mt-3 bg-blue-50 border border-blue-200 rounded p-3">
                        <p className="text-xs text-blue-800 font-medium mb-2">
                          💡 Solution :
                        </p>
                        <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside ml-2">
                          <li>Vérifiez que l'email ou l'ID du manager existe dans la base de données</li>
                          <li>Vérifiez l'orthographe de l'email (sensible à la casse)</li>
                          <li>Créez d'abord les managers manquants avant d'importer leurs employés</li>
                          <li>Consultez la liste des utilisateurs disponibles dans l'application</li>
                        </ul>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex justify-between flex-wrap gap-2">
                    <Button 
                      variant="outline" 
                      onClick={handleDownloadTemplate}
                      className="flex items-center"
                      size="sm"
                    >
                      <FileSpreadsheet className="mr-2 h-3 w-3" />
                      Modèle
                    </Button>
                    
                    <div className="flex gap-2">
                      {/* Show "View Results" button if we have import results with detailed info */}
                      {importResults && (importResults.duplicates?.length > 0 || importResults.errors?.length > 0) && (
                        <Button 
                          variant="outline" 
                          onClick={() => setCurrentTab("results")}
                          className="flex items-center"
                          size="sm"
                        >
                          <AlertTriangle className="mr-2 h-3 w-3" />
                          Résultats
                        </Button>
                      )}
                      <Button 
                        variant="outline" 
                        onClick={resetForm}
                        size="sm"
                      >
                        Autre fichier
                      </Button>
                      <Button 
                        onClick={() => setCurrentTab("upload")}
                        size="sm"
                      >
                        Retour
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="results" className="py-4 flex-1 overflow-y-auto">
            {importResults && (
              <div className="space-y-4">
                <Alert className={`${importResults.successful > 0 ? "bg-success/20" : ""}`}>
                  <AlertTitle className="text-sm">Résultats de l'importation</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div>Total traités :</div>
                      <div className="font-medium">{importResults.total}</div>
                      
                      <div>Créés :</div>
                      <div className="font-medium text-green-600">{importResults.successful}</div>
                      
                      <div>Doublons ignorés :</div>
                      <div className="font-medium text-amber-600">{importResults.skipped || 0}</div>
                      
                      <div>Erreurs :</div>
                      <div className="font-medium text-red-600">{importResults.failed}</div>
                    </div>
                  </AlertDescription>
                </Alert>
                
                <div className="space-y-4">
                    {/* Section des doublons détectés */}
                    {importResults.duplicates && importResults.duplicates.length > 0 && (
                      <div>
                        <h4 className="font-medium text-amber-800 mb-2 flex items-center text-sm">
                          <AlertTriangle className="h-3 w-3 mr-2" />
                          Doublons détectés ({importResults.duplicates.length})
                        </h4>
                        <div className="border rounded-md bg-amber-50/50">
                          <div className="p-3 space-y-2">
                            {importResults.duplicates.map((duplicate: any, index: number) => (
                              <div key={index} className="border rounded-md p-2 bg-white">
                                <div className="mb-2">
                                  <div className="flex items-start justify-between mb-1 gap-2">
                                    <p className="font-medium text-xs text-red-700">
                                      📋 {duplicate.employee.nom} {duplicate.employee.prenom}
                                    </p>
                                    <span className="text-xs px-1 py-0.5 bg-red-100 text-red-700 rounded flex-shrink-0">
                                      Ignoré
                                    </span>
                                  </div>
                                  <div className="text-xs text-muted-foreground break-all">
                                    📧 {duplicate.employee.email}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    🆔 {duplicate.employee.matricule}
                                  </div>
                                </div>
                                
                                <div className="space-y-1">
                                  <div className="text-xs">
                                    <strong className="text-amber-700">🔍 Conflits:</strong>
                                    <div className="ml-2 mt-1 space-y-1">
                                      {duplicate.duplicateType.map((type: string, idx: number) => (
                                        <div key={idx} className="flex items-start text-amber-600 gap-1">
                                          <span className="w-1 h-1 bg-amber-500 rounded-full mt-1.5 flex-shrink-0"></span>
                                          <span className="break-all text-xs">
                                            {type === 'email' && `Email déjà utilisé`}
                                            {type === 'matricule' && `Matricule déjà utilisé`}
                                            {type === 'nom_prenom' && `Nom/Prénom déjà utilisé`}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  
                                  {duplicate.existingUser && (
                                    <div className="bg-blue-50 border border-blue-200 p-1.5 rounded text-xs">
                                      <strong className="text-blue-800">👤 Existant:</strong>
                                      <div className="mt-1 text-blue-700 space-y-0.5">
                                        <div className="break-all">📝 {duplicate.existingUser.nom} {duplicate.existingUser.prenom}</div>
                                        <div className="break-all">📧 {duplicate.existingUser.email}</div>
                                        <div>🆔 {duplicate.existingUser.matricule}</div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Section des erreurs */}
                    {importResults.errors && importResults.errors.length > 0 && (
                      <div>
                        <h4 className="font-medium text-red-800 mb-2 flex items-center text-sm">
                          <AlertTriangle className="h-3 w-3 mr-2" />
                          Erreurs ({importResults.errors.length})
                        </h4>
                        <div className="border rounded-md bg-red-50/50">
                          <div className="p-3 space-y-2">
                            {importResults.errors.map((errorItem: any, index: number) => (
                              <div key={index} className="border rounded-md p-2 bg-white">
                                <div className="mb-1">
                                  <p className="font-medium text-xs text-red-800">
                                    {errorItem.employee?.nom} {errorItem.employee?.prenom}
                                  </p>
                                  <div className="text-xs text-muted-foreground break-all">
                                    {errorItem.employee?.email} - {errorItem.employee?.matricule}
                                  </div>
                                </div>
                                <p className="text-xs text-red-600 break-words">{errorItem.error}</p>
                                {errorItem.duplicateInfo && (
                                  <div className="text-xs text-amber-600 mt-1">
                                    Types: {errorItem.duplicateInfo.duplicateType.join(', ')}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                </div>

                {/* Section des catégories auto-créées */}
                {importResults.autoCreated?.categories?.length > 0 && (
                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertTitle className="text-sm text-blue-800">
                      Catégories créées automatiquement ({importResults.autoCreated.categories.length})
                    </AlertTitle>
                    <AlertDescription>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {importResults.autoCreated.categories.map((cat: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="text-xs bg-blue-100 text-blue-700 border-blue-300">
                            {cat}
                          </Badge>
                        ))}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
                
                <div className="flex justify-between flex-shrink-0 gap-2">
                  {/* Show "View Errors" button if we have errors */}
                  {errors.length > 0 && (
                    <Button 
                      variant="outline" 
                      onClick={() => setCurrentTab("errors")}
                      className="flex items-center"
                      size="sm"
                    >
                      <AlertTriangle className="mr-2 h-3 w-3" />
                      Erreurs ({errors.length})
                    </Button>
                  )}
                  
                  <div className="flex gap-2 ml-auto">
                    <Button 
                      variant="outline"
                      onClick={resetForm}
                      size="sm"
                    >
                      Nouveau fichier
                    </Button>
                    <Button 
                      onClick={() => {
                        onOpenChange(false);
                        if (importResults.successful > 0) {
                          onImportSuccess();
                        }
                      }}
                      size="sm"
                    >
                      Terminé
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        <DialogFooter className="sm:justify-start flex-shrink-0">
          {currentTab === "upload" && !selectedFile && (
            <div className="text-xs text-muted-foreground">
              <p>Types supportés : .xlsx, .xls</p>
              <p>Première ligne = en-têtes.</p>
              <p>Colonnes : Manager (email/ID), Siège (Oran/Alger/Constantine), Type (Manager/Employé)</p>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

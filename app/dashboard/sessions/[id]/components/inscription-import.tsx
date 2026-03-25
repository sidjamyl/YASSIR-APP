"use client";
import { useState } from "react";
import {
  Loader2,
  AlertTriangle,
  FileSpreadsheet,
  UploadCloud,
} from "lucide-react";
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
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { sessionsApi } from "@/lib/api-utils";

interface InscriptionImportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: number;
  onImportSuccess: () => void;
}

interface ParsedInscription {
  matricule: string;
  nom?: string;
  prenom?: string;
  utilisateur_id?: number;
  statut_inscription: string;
  convertie_en_formation: boolean;
  statut_formation: string;
  validation_manager: string;
  competence_acquise: string;
  date_inscription: string;
  has_active_mobilite?: boolean;
}

interface DuplicateInfo {
  inscription: ParsedInscription;
  existingStatus: string;
}

export default function InscriptionImport({
  open,
  onOpenChange,
  sessionId,
  onImportSuccess,
}: InscriptionImportProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [parsedData, setParsedData] = useState<ParsedInscription[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("upload");
  const [importResults, setImportResults] = useState<any>(null);
  const [potentialDuplicates, setPotentialDuplicates] = useState<DuplicateInfo[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
        toast.error("Veuillez sélectionner un fichier Excel valide (.xlsx ou .xls)");
        return;
      }

      setSelectedFile(file);
      setParsedData([]);
      setErrors([]);
      setImportResults(null);
      setPotentialDuplicates([]);

      parseExcelFile(file);
    }
  };

  const parseExcelFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(30);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await sessionsApi.parseInscriptionsExcel(sessionId, formData);
      setUploadProgress(70);

      const data = await response.json();
      setUploadProgress(100);

      if (!response.ok) {
        let errorMessages: string[] = [];

        if (data.error) {
          errorMessages.push(data.error);
        }

        if (data.details && Array.isArray(data.details)) {
          errorMessages = [...errorMessages, ...data.details];
        } else if (data.details && typeof data.details === "string") {
          errorMessages.push(data.details);
        }

        if (errorMessages.length === 0) {
          errorMessages = ["Une erreur s'est produite lors de l'analyse du fichier"];
        }

        setErrors(errorMessages);

        if (data.inscriptions && data.inscriptions.length > 0) {
          setParsedData(data.inscriptions);
        }
        if (data.duplicates) setPotentialDuplicates(data.duplicates);

        setCurrentTab("errors");
        toast.error(`${errorMessages.length} erreur(s) détectée(s) dans le fichier Excel`);
      } else {
        setParsedData(data.inscriptions || []);
        if (data.duplicates) setPotentialDuplicates(data.duplicates);

        if (data.duplicates?.length > 0) {
          setCurrentTab("preview");
          toast.warning(
            `${data.inscriptions?.length || 0} inscriptions analysées. ${data.duplicates.length} doublon(s) détecté(s) (seront ignorés).`
          );
        } else {
          setCurrentTab("preview");
          toast.success(`${data.inscriptions?.length || 0} inscriptions trouvées dans le fichier`);
        }
      }
    } catch (error) {
      setErrors([
        `Erreur lors de l'analyse du fichier: ${error instanceof Error ? error.message : String(error)}`,
      ]);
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
      formData.append("file", selectedFile);

      const response = await sessionsApi.importInscriptionsExcel(sessionId, formData);
      setUploadProgress(70);

      const data = await response.json();
      setUploadProgress(100);

      if (!response.ok) {
        setImportResults(data);

        let errorMessages: string[] = [];

        if (data.error) {
          errorMessages.push(data.error);
        }

        if (data.errors && Array.isArray(data.errors)) {
          data.errors.forEach((err: any) => {
            errorMessages.push(
              `Matricule "${err.matricule || "(inconnu)"}": ${err.error}`
            );
          });
        }

        if (errorMessages.length === 0) {
          errorMessages = ["Une erreur s'est produite lors de l'importation"];
        }

        setErrors(errorMessages);
        setCurrentTab("errors");

        let toastMessage = "Importation échouée:";
        if (data.successful > 0) toastMessage += ` ${data.successful} créées,`;
        if (data.failed > 0) toastMessage += ` ${data.failed} erreurs`;
        toastMessage = toastMessage.replace(/,$/, "");

        toast.error(toastMessage);
      } else {
        setImportResults(data);
        setCurrentTab("results");
        onImportSuccess();

        let msg = `${data.successful} inscription(s) importée(s)`;
        if (data.skipped > 0) msg += `, ${data.skipped} doublon(s) ignoré(s)`;

        toast.success(`Importation terminée : ${msg}`);
      }
    } catch (error) {
      setErrors([
        `Erreur lors de l'importation: ${error instanceof Error ? error.message : String(error)}`,
      ]);
      setCurrentTab("errors");
      toast.error("L'importation des inscriptions a échoué. Vérifiez le contenu du fichier et réessayez.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await sessionsApi.downloadInscriptionsTemplate(sessionId);

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `template-inscriptions-session-${sessionId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Modèle téléchargé avec succès");
    } catch (error) {
      toast.error("Le téléchargement du modèle Excel a échoué. Veuillez réessayer.");
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setParsedData([]);
    setErrors([]);
    setImportResults(null);
    setCurrentTab("upload");
    setPotentialDuplicates([]);

    const fileInput = document.getElementById("inscription-file-upload") as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case "validee":
        return <Badge className="bg-green-100 text-green-800">Validée</Badge>;
      case "rejetee":
        return <Badge className="bg-red-100 text-red-800">Rejetée</Badge>;
      case "en_attente":
        return <Badge className="bg-yellow-100 text-yellow-800">En attente</Badge>;
      default:
        return <Badge variant="outline">{statut}</Badge>;
    }
  };

  const getFormationStatutBadge = (statut: string) => {
    switch (statut) {
      case "non_faite":
        return <Badge className="bg-gray-100 text-gray-800">Non commencée</Badge>;
      case "en_cours":
        return <Badge className="bg-blue-100 text-blue-800">En cours</Badge>;
      case "completee":
        return <Badge className="bg-green-100 text-green-800">Complétée</Badge>;
      default:
        return <Badge variant="outline">{statut}</Badge>;
    }
  };

  const getValidationBadge = (val: string) => {
    switch (val) {
      case "validee":
        return <Badge className="bg-green-100 text-green-800">Validée</Badge>;
      case "en_attente":
        return <Badge className="bg-yellow-100 text-yellow-800">En attente</Badge>;
      default:
        return <Badge variant="outline">{val}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Importation des inscriptions</DialogTitle>
          <DialogDescription>
            Importez les inscriptions de cette session à partir d'un fichier Excel.
            Téléchargez le modèle pour voir le format requis.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={currentTab}
          onValueChange={setCurrentTab}
          className="flex flex-col flex-1 min-h-0"
        >
          <TabsList className="grid grid-cols-4 flex-shrink-0 sticky top-0 bg-background z-10">
            <TabsTrigger value="upload" className="text-xs">
              Fichier
            </TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">
              Aperçu
            </TabsTrigger>
            <TabsTrigger
              value="errors"
              disabled={errors.length === 0}
              className="text-xs"
            >
              Erreurs {errors.length > 0 ? `(${errors.length})` : ""}
            </TabsTrigger>
            <TabsTrigger
              value="results"
              disabled={!importResults}
              className="text-xs"
            >
              Résultats
            </TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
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
              <p className="text-sm mb-2">
                Déposez votre fichier Excel ici ou cliquez pour parcourir
              </p>
              <input
                id="inscription-file-upload"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="secondary"
                onClick={() =>
                  document.getElementById("inscription-file-upload")?.click()
                }
                disabled={isUploading}
              >
                Sélectionner le fichier
              </Button>
              {selectedFile && (
                <p className="text-sm mt-4">
                  Fichier sélectionné:{" "}
                  <span className="font-medium">{selectedFile.name}</span>
                </p>
              )}

              {isUploading && (
                <div className="w-full mt-4">
                  <Progress value={uploadProgress} className="h-2" />
                  <p className="text-xs text-center mt-1">
                    Traitement en cours...
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Preview Tab */}
          <TabsContent value="preview" className="py-4 flex-1 overflow-y-auto">
            {parsedData.length > 0 && (
              <div className="space-y-4">
                <Alert className="flex-shrink-0">
                  <AlertTitle className="flex items-center">
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    {parsedData.length} inscription(s) trouvée(s) dans le fichier
                  </AlertTitle>
                  <AlertDescription>
                    Vérifiez les données ci-dessous avant d'importer.
                  </AlertDescription>
                </Alert>

                {/* Duplicate warning */}
                {potentialDuplicates.length > 0 && (
                  <Alert className="bg-yellow-50 border-yellow-200 flex-shrink-0">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertTitle className="text-yellow-800 text-sm">
                      {potentialDuplicates.length} doublon(s) détecté(s)
                    </AlertTitle>
                    <AlertDescription className="text-yellow-700 text-xs">
                      Les employés suivants sont déjà inscrits à cette session et seront ignorés lors de l'importation :
                      <div className="flex flex-wrap gap-1 mt-1">
                        {potentialDuplicates.map((dup, i) => (
                          <Badge key={i} variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                            {dup.inscription.matricule} - {dup.inscription.prenom} {dup.inscription.nom} ({dup.existingStatus})
                          </Badge>
                        ))}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Data table */}
                <div className="border rounded-md overflow-auto">
                  <div className="max-h-[400px] overflow-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-background">
                        <TableRow>
                          <TableHead className="min-w-[100px]">Matricule</TableHead>
                          <TableHead className="min-w-[150px]">Nom</TableHead>
                          <TableHead className="min-w-[120px]">Statut inscr.</TableHead>
                          <TableHead className="min-w-[100px]">Convertie</TableHead>
                          <TableHead className="min-w-[120px]">Statut form.</TableHead>
                          <TableHead className="min-w-[120px]">Valid. manager</TableHead>
                          <TableHead className="min-w-[120px]">Compétence</TableHead>
                          <TableHead className="min-w-[100px]">Date inscr.</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedData.map((inscription, index) => {
                          const isDuplicate = potentialDuplicates.some(
                            d => d.inscription.matricule === inscription.matricule
                          );
                          return (
                            <TableRow key={index} className={isDuplicate ? "opacity-50" : ""}>
                              <TableCell className="font-mono text-xs">
                                {inscription.matricule}
                                {isDuplicate && (
                                  <Badge variant="outline" className="ml-1 text-[10px] px-1 py-0 bg-yellow-50 text-yellow-600 border-yellow-200">
                                    Doublon
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                {inscription.prenom} {inscription.nom}
                              </TableCell>
                              <TableCell>{getStatutBadge(inscription.statut_inscription)}</TableCell>
                              <TableCell>
                                {inscription.convertie_en_formation ? (
                                  <Badge className="bg-green-100 text-green-800">Oui</Badge>
                                ) : (
                                  <Badge variant="outline">Non</Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                {inscription.convertie_en_formation
                                  ? getFormationStatutBadge(inscription.statut_formation)
                                  : <span className="text-muted-foreground text-xs">-</span>
                                }
                              </TableCell>
                              <TableCell>
                                {inscription.convertie_en_formation
                                  ? getValidationBadge(inscription.validation_manager)
                                  : <span className="text-muted-foreground text-xs">-</span>
                                }
                              </TableCell>
                              <TableCell>
                                {inscription.convertie_en_formation
                                  ? getValidationBadge(inscription.competence_acquise)
                                  : <span className="text-muted-foreground text-xs">-</span>
                                }
                              </TableCell>
                              <TableCell className="text-xs">
                                {inscription.date_inscription}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <div className="flex justify-end flex-shrink-0">
                  <Button variant="secondary" className="mr-2" onClick={resetForm}>
                    Annuler
                  </Button>
                  <Button onClick={handleImport} disabled={isUploading}>
                    {isUploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Importation...
                      </>
                    ) : (
                      `Importer ${parsedData.length - potentialDuplicates.length} inscription(s)`
                    )}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Errors Tab */}
          <TabsContent value="errors" className="py-4 flex-1 overflow-y-auto">
            {errors.length > 0 && (
              <div className="space-y-4">
                <Alert variant="destructive" className="flex-shrink-0">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle className="text-sm">Problèmes détectés</AlertTitle>
                  <AlertDescription className="text-xs">
                    {errors.length} problème(s) détecté(s). Voir les détails ci-dessous.
                  </AlertDescription>
                </Alert>

                <div className="border rounded-md">
                  <div className="bg-muted px-4 py-2 border-b">
                    <h4 className="font-medium text-sm">
                      Détails des erreurs ({errors.length})
                    </h4>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto p-4">
                    <div className="space-y-3">
                      {errors.map((error, index) => (
                        <div
                          key={index}
                          className="flex items-start space-x-3 p-3 border rounded-md bg-red-50 border-red-200"
                        >
                          <div className="flex-shrink-0 w-6 h-6 border rounded-full flex items-center justify-center bg-red-100 border-red-300">
                            <span className="text-xs font-medium text-red-600">
                              {index + 1}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs break-words text-red-800">{error}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                    <h4 className="font-medium text-blue-800 mb-2 text-sm">
                      Conseils pour résoudre :
                    </h4>
                    <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside">
                      <li>
                        <strong>Matricule :</strong> Obligatoire, doit
                        correspondre à un employé existant et actif
                      </li>
                      <li>
                        <strong>Statut inscription :</strong> validee, rejetee,
                        ou en_attente (défaut: validee)
                      </li>
                      <li>
                        <strong>Convertie en formation :</strong> oui ou non
                        (défaut: oui)
                      </li>
                      <li>
                        <strong>Statut formation :</strong> non_faite, en_cours,
                        ou completee (défaut: non_faite)
                      </li>
                      <li>
                        <strong>Validation manager :</strong> validee ou
                        en_attente (défaut: en_attente)
                      </li>
                      <li>
                        <strong>Compétence acquise :</strong> validee ou
                        en_attente (défaut: en_attente)
                      </li>
                      <li>
                        <strong>Date inscription :</strong> Format YYYY-MM-DD
                        (défaut: date du jour)
                      </li>
                    </ul>
                  </div>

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
                      {importResults && importResults.errors?.length > 0 && (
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
                      <Button variant="outline" onClick={resetForm} size="sm">
                        Autre fichier
                      </Button>
                      <Button onClick={() => setCurrentTab("upload")} size="sm">
                        Retour
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Results Tab */}
          <TabsContent value="results" className="py-4 flex-1 overflow-y-auto">
            {importResults && (
              <div className="space-y-4">
                <Alert
                  className={`${importResults.successful > 0 ? "bg-success/20" : ""}`}
                >
                  <AlertTitle className="text-sm">
                    Résultats de l'importation
                  </AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div>Total traités :</div>
                      <div className="font-medium">{importResults.total}</div>

                      <div>Créées :</div>
                      <div className="font-medium text-green-600">
                        {importResults.successful}
                      </div>

                      <div>Doublons ignorés :</div>
                      <div className="font-medium text-amber-600">
                        {importResults.skipped || 0}
                      </div>

                      <div>Erreurs :</div>
                      <div className="font-medium text-red-600">
                        {importResults.failed}
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>

                {/* Errors from import */}
                {importResults.errors && importResults.errors.length > 0 && (
                  <div>
                    <h4 className="font-medium text-red-800 mb-2 flex items-center text-sm">
                      <AlertTriangle className="h-3 w-3 mr-2" />
                      Erreurs ({importResults.errors.length})
                    </h4>
                    <div className="border rounded-md bg-red-50/50">
                      <div className="p-3 space-y-2">
                        {importResults.errors.map(
                          (errorItem: any, index: number) => (
                            <div
                              key={index}
                              className="border rounded-md p-2 bg-white"
                            >
                              <div className="mb-1">
                                <p className="font-medium text-xs text-red-800">
                                  Matricule: {errorItem.matricule || "Inconnu"}
                                </p>
                              </div>
                              <p className="text-xs text-red-600 break-words">
                                {errorItem.error}
                              </p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-between flex-shrink-0 gap-2">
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
                    <Button variant="outline" onClick={resetForm} size="sm">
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
              <p>
                Colonnes : Matricule, Statut inscription, Convertie en formation,
                Statut formation, Validation manager, Compétence acquise, Date inscription
              </p>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

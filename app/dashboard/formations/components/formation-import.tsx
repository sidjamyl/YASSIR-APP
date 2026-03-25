"use client";
import { useState } from "react";
import {
  Loader2,
  AlertTriangle,
  FileSpreadsheet,
  UploadCloud,
  Plus,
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
import { formationsApi } from "@/lib/api-utils";

interface FormationImportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess: () => void;
}

interface ParsedFormation {
  nom: string;
  description: string;
  obligatoire: boolean;
  generique: boolean;
  type: "interne" | "externe";
  delai_validation: number;
  postes: string;
  postes_resolved: boolean;
  postes_ids: number[];
  postes_not_found: string[];
}

interface DuplicateInfo {
  formation: ParsedFormation;
  existingFormation: {
    id: number;
    nom: string;
  };
  duplicateType: string[];
}

export default function FormationImport({
  open,
  onOpenChange,
  onImportSuccess,
}: FormationImportProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [parsedData, setParsedData] = useState<ParsedFormation[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("upload");
  const [importResults, setImportResults] = useState<any>(null);
  const [potentialDuplicates, setPotentialDuplicates] = useState<
    DuplicateInfo[]
  >([]);
  const [autoCreatePostes, setAutoCreatePostes] = useState<string[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
        toast.error(
          "Veuillez sélectionner un fichier Excel valide (.xlsx ou .xls)"
        );
        return;
      }

      setSelectedFile(file);
      setParsedData([]);
      setErrors([]);
      setImportResults(null);
      setPotentialDuplicates([]);
      setAutoCreatePostes([]);

      parseExcelFile(file);
    }
  };

  const parseExcelFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(30);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await formationsApi.parseExcel(formData);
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
          errorMessages = [
            "Une erreur s'est produite lors de l'analyse du fichier",
          ];
        }

        setErrors(errorMessages);

        // Even on 400, the API may return partial valid formations
        if (data.formations && data.formations.length > 0) {
          setParsedData(data.formations);
        }
        if (data.duplicates) setPotentialDuplicates(data.duplicates);
        if (data.autoCreatePostes) setAutoCreatePostes(data.autoCreatePostes);

        setCurrentTab("errors");
        toast.error(
          `${errorMessages.length} erreur(s) détectée(s) dans le fichier Excel`
        );
      } else {
        setParsedData(data.formations || []);
        if (data.duplicates) setPotentialDuplicates(data.duplicates);
        if (data.autoCreatePostes) setAutoCreatePostes(data.autoCreatePostes);

        setCurrentTab("preview");
        if (data.duplicates?.length > 0 || data.autoCreatePostes?.length > 0) {
          toast.warning(
            `${data.formations?.length || 0} formations analysées. Vérifiez les avertissements.`
          );
        } else {
          toast.success(
            `${data.formations?.length || 0} formations trouvées dans le fichier`
          );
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

      const response = await formationsApi.importExcel(formData);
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
              `Formation "${err.formation?.nom || "(inconnue)"}": ${err.error}`
            );
          });
        }

        if (errorMessages.length === 0) {
          errorMessages = [
            "Une erreur s'est produite lors de l'importation",
          ];
        }

        setErrors(errorMessages);
        setCurrentTab("errors");
        toast.error(
          `Importation: ${data.successful || 0} créées, ${data.failed || 0} erreurs`
        );
      } else {
        setImportResults(data);
        setCurrentTab("results");
        onImportSuccess();
        let msg = `${data.successful} formations créées`;
        if (data.autoCreated?.postes?.length > 0)
          msg += `, ${data.autoCreated.postes.length} poste(s) créé(s)`;
        toast.success(`Importation terminée : ${msg}`);
      }
    } catch (error) {
      setErrors([
        `Erreur lors de l'importation: ${error instanceof Error ? error.message : String(error)}`,
      ]);
      setCurrentTab("errors");
      toast.error("L'importation des formations a échoué. Vérifiez le contenu du fichier et réessayez.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await formationsApi.downloadTemplate();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = "template-formations.xlsx";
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
    setAutoCreatePostes([]);

    const fileInput = document.getElementById(
      "formation-file-upload"
    ) as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Importation des formations</DialogTitle>
          <DialogDescription>
            Importez des formations à partir d'un fichier Excel. Téléchargez le
            modèle pour voir le format requis.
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
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Télécharger le
                modèle
              </Button>
            </div>

            <div className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center">
              <UploadCloud className="h-10 w-10 text-muted-foreground mb-4" />
              <p className="text-sm mb-2">
                Déposez votre fichier Excel ici ou cliquez pour parcourir
              </p>
              <input
                id="formation-file-upload"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="secondary"
                onClick={() =>
                  document.getElementById("formation-file-upload")?.click()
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
                    {parsedData.length} formations trouvées dans le fichier
                  </AlertTitle>
                  <AlertDescription>
                    Vérifiez les données ci-dessous avant d'importer.
                  </AlertDescription>
                </Alert>

                {/* Auto-create postes warning */}
                {autoCreatePostes.length > 0 && (
                  <Alert className="bg-amber-50 border-amber-200 flex-shrink-0">
                    <Plus className="h-4 w-4 text-amber-600" />
                    <AlertTitle className="text-amber-800 text-sm">
                      Postes à créer automatiquement
                    </AlertTitle>
                    <AlertDescription className="text-amber-700 text-xs">
                      <p className="mb-2">
                        Les postes suivants n'existent pas et seront créés
                        automatiquement lors de l'importation :
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {autoCreatePostes.map((p, i) => (
                          <Badge
                            key={i}
                            variant="outline"
                            className="bg-green-50 text-green-700 border-green-200"
                          >
                            {p}
                          </Badge>
                        ))}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Duplicate warning */}
                {potentialDuplicates.length > 0 && (
                  <Alert className="bg-yellow-50 border-yellow-200 flex-shrink-0">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertTitle className="text-yellow-800 text-sm">
                      {potentialDuplicates.length} doublon(s) détecté(s)
                    </AlertTitle>
                    <AlertDescription className="text-yellow-700 text-xs">
                      <p className="mb-2">
                        Les formations suivantes portent le même nom que des
                        formations existantes. Elles seront tout de même
                        importées :
                      </p>
                      <div className="space-y-1">
                        {potentialDuplicates.map((d, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className="bg-yellow-100 text-yellow-700 border-yellow-300"
                            >
                              {d.formation.nom}
                            </Badge>
                            <span className="text-xs">
                              (existe déjà : ID {d.existingFormation.id})
                            </span>
                          </div>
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
                          <TableHead className="min-w-[150px]">Nom</TableHead>
                          <TableHead className="min-w-[200px]">
                            Description
                          </TableHead>
                          <TableHead className="min-w-[90px]">
                            Obligatoire
                          </TableHead>
                          <TableHead className="min-w-[90px]">
                            Générique
                          </TableHead>
                          <TableHead className="min-w-[80px]">Type</TableHead>
                          <TableHead className="min-w-[60px]">Délai</TableHead>
                          <TableHead className="min-w-[150px]">
                            Postes
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedData.map((formation, index) => (
                          <TableRow key={index}>
                            <TableCell
                              className="max-w-[150px] truncate font-medium"
                              title={formation.nom}
                            >
                              {formation.nom}
                            </TableCell>
                            <TableCell
                              className="max-w-[200px] truncate text-xs"
                              title={formation.description}
                            >
                              {formation.description}
                            </TableCell>
                            <TableCell>
                              {formation.obligatoire ? (
                                <Badge
                                  variant="default"
                                  className="bg-orange-500 text-white"
                                >
                                  Oui
                                </Badge>
                              ) : (
                                <Badge variant="outline">Non</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {formation.generique ? (
                                <Badge variant="outline">Générique</Badge>
                              ) : (
                                <Badge variant="secondary">Spécifique</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {formation.type === "interne" ? (
                                <Badge variant="outline">Interne</Badge>
                              ) : (
                                <Badge variant="secondary">Externe</Badge>
                              )}
                            </TableCell>
                            <TableCell>{formation.delai_validation}j</TableCell>
                            <TableCell className="max-w-[150px]">
                              {formation.postes ? (
                                <div className="flex flex-wrap gap-1">
                                  {formation.postes
                                    .split(",")
                                    .map((p) => p.trim())
                                    .filter((p) => p)
                                    .map((posteName, i) => {
                                      const isNew =
                                        formation.postes_not_found.includes(
                                          posteName
                                        );
                                      return (
                                        <Badge
                                          key={i}
                                          variant="outline"
                                          className={
                                            isNew
                                              ? "bg-green-50 text-green-600 border-green-200 text-[10px] px-1 py-0"
                                              : "text-[10px] px-1 py-0"
                                          }
                                        >
                                          {posteName}
                                          {isNew && (
                                            <span className="ml-1 text-[9px]">Nouveau</span>
                                          )}
                                        </Badge>
                                      );
                                    })}
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-xs">
                                  -
                                </span>
                              )}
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
                  <Button onClick={handleImport} disabled={isUploading}>
                    {isUploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Importation...
                      </>
                    ) : (
                      `Importer ${parsedData.length} formations`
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
                  <AlertTitle className="text-sm">
                    Problèmes détectés
                  </AlertTitle>
                  <AlertDescription className="text-xs">
                    {errors.length} problème(s) détecté(s). Voir les détails
                    ci-dessous.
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
                            <p className="text-xs break-words text-red-800">
                              {error}
                            </p>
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
                        <strong>Nom :</strong> Obligatoire, max 200 caractères
                      </li>
                      <li>
                        <strong>Description :</strong> Obligatoire, max 5000
                        caractères
                      </li>
                      <li>
                        <strong>Obligatoire :</strong> Valeurs acceptées : Oui,
                        Non, true, false, 1, 0
                      </li>
                      <li>
                        <strong>Générique :</strong> Mêmes valeurs. Si "Non",
                        les postes sont pris en compte
                      </li>
                      <li>
                        <strong>Type :</strong> interne ou externe (défaut :
                        interne)
                      </li>
                      <li>
                        <strong>Délai validation :</strong> Entier entre 1 et
                        365 (défaut : 7)
                      </li>
                      <li>
                        <strong>Postes :</strong> Noms séparés par virgule. Si
                        introuvables, ils seront créés automatiquement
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

                      <div>Erreurs :</div>
                      <div className="font-medium text-red-600">
                        {importResults.failed}
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>

                {/* Auto-created postes */}
                {importResults.autoCreated?.postes?.length > 0 && (
                  <div className="border rounded-md bg-green-50/50">
                    <div className="bg-green-50 px-4 py-2 border-b">
                      <h4 className="font-medium text-green-800 text-sm flex items-center">
                        <Plus className="h-3 w-3 mr-2" />
                        Postes créés automatiquement
                      </h4>
                    </div>
                    <div className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {importResults.autoCreated.postes.map(
                          (p: string, i: number) => (
                            <Badge
                              key={i}
                              variant="outline"
                              className="bg-green-50 text-green-700 border-green-200"
                            >
                              {p}
                            </Badge>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}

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
                                  {errorItem.formation?.nom ||
                                    "Formation inconnue"}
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
                Colonnes : Nom, Description, Obligatoire, Générique, Type, Délai,
                Postes
              </p>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

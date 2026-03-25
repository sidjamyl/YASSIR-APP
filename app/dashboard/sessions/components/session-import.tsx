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
import { sessionsApi } from "@/lib/api-utils";

interface SessionImportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess: () => void;
}

interface ParsedSession {
  nom: string;
  formation: string;
  formation_id?: number;
  formation_resolved: boolean;
  date_debut: string;
  date_fin: string;
  date_ouverture_inscription: string;
  date_fermeture_inscription: string;
  quota: number;
  duree: number;
  siege: string;
  siege_id?: number;
  partenaire?: string;
  partenaire_id?: number;
  partenaire_resolved?: boolean;
  budget_ht?: number;
  budget_ttc?: number;
  nom_formateur?: string;
  imputable_taxe?: boolean;
}

interface DuplicateInfo {
  session: ParsedSession;
  existingSession: {
    id: number;
    nom: string;
    formation_id: number;
  };
  duplicateType: string[];
}

export default function SessionImport({
  open,
  onOpenChange,
  onImportSuccess,
}: SessionImportProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [parsedData, setParsedData] = useState<ParsedSession[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("upload");
  const [importResults, setImportResults] = useState<any>(null);
  const [potentialDuplicates, setPotentialDuplicates] = useState<
    DuplicateInfo[]
  >([]);
  const [autoCreateFormations, setAutoCreateFormations] = useState<string[]>(
    []
  );
  const [autoCreatePartenaires, setAutoCreatePartenaires] = useState<string[]>(
    []
  );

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
      setAutoCreateFormations([]);
      setAutoCreatePartenaires([]);

      parseExcelFile(file);
    }
  };

  const parseExcelFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(30);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await sessionsApi.parseExcel(formData);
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

        // Even on 400, the API may return partial valid sessions
        if (data.sessions && data.sessions.length > 0) {
          setParsedData(data.sessions);
        }
        if (data.duplicates) setPotentialDuplicates(data.duplicates);
        if (data.autoCreateFormations)
          setAutoCreateFormations(data.autoCreateFormations);
        if (data.autoCreatePartenaires)
          setAutoCreatePartenaires(data.autoCreatePartenaires);

        setCurrentTab("errors");
        toast.error(
          `${errorMessages.length} erreur(s) détectée(s) dans le fichier Excel`
        );
      } else {
        setParsedData(data.sessions || []);
        if (data.duplicates) setPotentialDuplicates(data.duplicates);
        if (data.autoCreateFormations)
          setAutoCreateFormations(data.autoCreateFormations);
        if (data.autoCreatePartenaires)
          setAutoCreatePartenaires(data.autoCreatePartenaires);

        if (
          data.duplicates?.length > 0 ||
          data.autoCreateFormations?.length > 0 ||
          data.autoCreatePartenaires?.length > 0
        ) {
          setCurrentTab("preview");
          toast.warning(
            `${data.sessions?.length || 0} sessions analysées. Vérifiez les avertissements.`
          );
        } else {
          setCurrentTab("preview");
          toast.success(
            `${data.sessions?.length || 0} sessions trouvées dans le fichier`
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

      const response = await sessionsApi.importExcel(formData);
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
              `Session "${err.session?.nom || "(inconnue)"}": ${err.error}`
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

        let toastMessage = "Importation échouée:";
        if (data.successful > 0)
          toastMessage += ` ${data.successful} créées,`;
        if (data.failed > 0)
          toastMessage += ` ${data.failed} erreurs`;
        toastMessage = toastMessage.replace(/,$/, "");

        toast.error(toastMessage);
      } else {
        setImportResults(data);
        setCurrentTab("results");
        onImportSuccess();

        let msg = `${data.successful} sessions créées`;
        if (data.autoCreated?.formations?.length > 0)
          msg += `, ${data.autoCreated.formations.length} formation(s) créée(s)`;
        if (data.autoCreated?.partenaires?.length > 0)
          msg += `, ${data.autoCreated.partenaires.length} partenaire(s) créé(s)`;

        toast.success(`Importation terminée : ${msg}`);
      }
    } catch (error) {
      setErrors([
        `Erreur lors de l'importation: ${error instanceof Error ? error.message : String(error)}`,
      ]);
      setCurrentTab("errors");
      toast.error("L'importation des sessions a échoué. Vérifiez le contenu du fichier et réessayez.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await sessionsApi.downloadTemplate();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = "template-sessions.xlsx";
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
    setAutoCreateFormations([]);
    setAutoCreatePartenaires([]);

    const fileInput = document.getElementById(
      "session-file-upload"
    ) as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const DuplicatesContent = () => (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 flex-shrink-0">
        <h3 className="font-medium text-yellow-800 flex items-center text-sm">
          <AlertTriangle className="h-4 w-4 mr-2" />
          Doublons détectés ({potentialDuplicates.length})
        </h3>
        <p className="text-yellow-700 text-xs mt-2">
          Les sessions suivantes portent le même nom que des sessions existantes.
          Elles seront tout de même importées.
        </p>
      </div>

      <div className="flex-1 min-h-0">
        <div className="bg-muted px-4 py-2 border-b border-t border-l border-r rounded-t-md">
          <h4 className="font-medium text-sm">
            Détails des doublons ({potentialDuplicates.length})
          </h4>
        </div>
        <div className="border-l border-r border-b rounded-b-md overflow-hidden h-[300px]">
          <div className="h-full overflow-y-auto p-4 space-y-3">
            {potentialDuplicates.map((duplicate, index) => (
              <div key={index} className="border rounded-md p-3 bg-white">
                <div className="mb-3">
                  <div className="flex items-start justify-between mb-2 gap-2">
                    <h5 className="font-medium text-yellow-700 text-sm flex-1">
                      {duplicate.session.nom}
                    </h5>
                    <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded flex-shrink-0">
                      Doublon
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Formation: {duplicate.session.formation}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Dates: {duplicate.session.date_debut} -{" "}
                    {duplicate.session.date_fin}
                  </div>
                </div>

                {duplicate.existingSession && (
                  <div className="bg-blue-50 border border-blue-200 p-2 rounded text-xs">
                    <strong className="text-blue-800">
                      Session existante:
                    </strong>
                    <div className="mt-1 text-blue-700 space-y-1">
                      <div>ID: {duplicate.existingSession.id}</div>
                      <div>Nom: {duplicate.existingSession.nom}</div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-between mt-4 flex-shrink-0 gap-2">
        <Button
          variant="outline"
          onClick={() => setCurrentTab("preview")}
          size="sm"
        >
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
              `Continuer l'importation (${parsedData.length} sessions)`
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
          <DialogTitle>Importation des sessions</DialogTitle>
          <DialogDescription>
            Importez des sessions à partir d'un fichier Excel. Téléchargez le
            modèle pour voir le format requis.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={currentTab}
          onValueChange={setCurrentTab}
          className="flex flex-col flex-1 min-h-0"
        >
          <TabsList className="grid grid-cols-5 flex-shrink-0 sticky top-0 bg-background z-10">
            <TabsTrigger value="upload" className="text-xs">
              Fichier
            </TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">
              Aperçu
            </TabsTrigger>
            <TabsTrigger
              value="duplicates"
              disabled={potentialDuplicates.length === 0}
              className="text-xs"
            >
              Doublons{" "}
              {potentialDuplicates.length > 0
                ? `(${potentialDuplicates.length})`
                : ""}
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
                id="session-file-upload"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="secondary"
                onClick={() =>
                  document.getElementById("session-file-upload")?.click()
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
                    {parsedData.length} sessions trouvées dans le fichier
                  </AlertTitle>
                  <AlertDescription>
                    Vérifiez les données ci-dessous avant d'importer.
                  </AlertDescription>
                </Alert>

                {/* Auto-create warnings */}
                {(autoCreateFormations.length > 0 ||
                  autoCreatePartenaires.length > 0) && (
                  <Alert className="bg-amber-50 border-amber-200 flex-shrink-0">
                    <Plus className="h-4 w-4 text-amber-600" />
                    <AlertTitle className="text-amber-800 text-sm">
                      Entités à créer automatiquement
                    </AlertTitle>
                    <AlertDescription className="text-amber-700 text-xs">
                      <p className="mb-2">
                        Les entités suivantes n'existent pas et seront créées
                        automatiquement lors de l'importation :
                      </p>
                      {autoCreateFormations.length > 0 && (
                        <div className="mb-2">
                          <strong>
                            Formations ({autoCreateFormations.length}) :
                          </strong>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {autoCreateFormations.map((f, i) => (
                              <Badge
                                key={i}
                                variant="outline"
                                className="bg-blue-50 text-blue-700 border-blue-200"
                              >
                                {f}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {autoCreatePartenaires.length > 0 && (
                        <div>
                          <strong>
                            Partenaires ({autoCreatePartenaires.length}) :
                          </strong>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {autoCreatePartenaires.map((p, i) => (
                              <Badge
                                key={i}
                                variant="outline"
                                className="bg-purple-50 text-purple-700 border-purple-200"
                              >
                                {p}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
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
                      Certaines sessions portent le même nom que des sessions
                      existantes. Elles seront tout de même importées.{" "}
                      <Button
                        variant="link"
                        size="sm"
                        className="text-xs p-0 h-auto ml-1"
                        onClick={() => setCurrentTab("duplicates")}
                      >
                        Voir les détails
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Data table */}
                <div className="border rounded-md overflow-auto">
                  <div className="max-h-[400px] overflow-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-background">
                        <TableRow>
                          <TableHead className="min-w-[120px]">Nom</TableHead>
                          <TableHead className="min-w-[120px]">
                            Formation
                          </TableHead>
                          <TableHead className="min-w-[100px]">
                            Date début
                          </TableHead>
                          <TableHead className="min-w-[100px]">
                            Date fin
                          </TableHead>
                          <TableHead className="min-w-[100px]">
                            Ouv. inscr.
                          </TableHead>
                          <TableHead className="min-w-[100px]">
                            Ferm. inscr.
                          </TableHead>
                          <TableHead className="min-w-[60px]">Quota</TableHead>
                          <TableHead className="min-w-[60px]">Durée</TableHead>
                          <TableHead className="min-w-[80px]">Siège</TableHead>
                          <TableHead className="min-w-[100px]">
                            Partenaire
                          </TableHead>
                          <TableHead className="min-w-[80px]">Budget HT</TableHead>
                          <TableHead className="min-w-[80px]">Budget TTC</TableHead>
                          <TableHead className="min-w-[120px]">Formateur</TableHead>
                          <TableHead className="min-w-[80px]">Imp. taxe</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedData.map((session, index) => (
                          <TableRow key={index}>
                            <TableCell
                              className="max-w-[120px] truncate"
                              title={session.nom}
                            >
                              {session.nom}
                            </TableCell>
                            <TableCell className="max-w-[120px]">
                              <div className="flex items-center gap-1">
                                <span
                                  className="truncate"
                                  title={session.formation}
                                >
                                  {session.formation}
                                </span>
                                {!session.formation_resolved && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] px-1 py-0 bg-blue-50 text-blue-600 border-blue-200 flex-shrink-0"
                                  >
                                    Nouveau
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs">
                              {session.date_debut}
                            </TableCell>
                            <TableCell className="text-xs">
                              {session.date_fin}
                            </TableCell>
                            <TableCell className="text-xs">
                              {session.date_ouverture_inscription}
                            </TableCell>
                            <TableCell className="text-xs">
                              {session.date_fermeture_inscription}
                            </TableCell>
                            <TableCell>{session.quota}</TableCell>
                            <TableCell>{session.duree}j</TableCell>
                            <TableCell
                              className="truncate"
                              title={session.siege}
                            >
                              {session.siege || "-"}
                            </TableCell>
                            <TableCell className="max-w-[100px]">
                              {session.partenaire ? (
                                <div className="flex items-center gap-1">
                                  <span
                                    className="truncate"
                                    title={session.partenaire}
                                  >
                                    {session.partenaire}
                                  </span>
                                  {session.partenaire_resolved === false && (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] px-1 py-0 bg-purple-50 text-purple-600 border-purple-200 flex-shrink-0"
                                    >
                                      Nouveau
                                    </Badge>
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-xs">
                                  -
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-xs">
                              {session.budget_ht != null ? session.budget_ht.toLocaleString() : '-'}
                            </TableCell>
                            <TableCell className="text-xs">
                              {session.budget_ttc != null ? session.budget_ttc.toLocaleString() : '-'}
                            </TableCell>
                            <TableCell className="max-w-[120px] truncate text-xs" title={session.nom_formateur || ''}>
                              {session.nom_formateur || '-'}
                            </TableCell>
                            <TableCell>
                              {session.imputable_taxe ? (
                                <Badge variant="outline" className="text-[10px] px-1 py-0 bg-green-50 text-green-600 border-green-200">
                                  Oui
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground text-xs">Non</span>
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
                      `Importer ${parsedData.length} sessions`
                    )}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Duplicates Tab */}
          <TabsContent
            value="duplicates"
            className="py-4 flex-1 overflow-y-auto"
          >
            {DuplicatesContent()}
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
                        <strong>Nom :</strong> Obligatoire, identifie la session
                      </li>
                      <li>
                        <strong>Formation :</strong> Nom ou ID. Si introuvable,
                        sera créée automatiquement
                      </li>
                      <li>
                        <strong>Dates :</strong> Format YYYY-MM-DD ou format date
                        Excel
                      </li>
                      <li>
                        <strong>Règles dates :</strong> Fin &gt; Début, Ouverture
                        inscr. &le; Début, Fermeture inscr. &gt; Ouverture,
                        Fermeture &le; Fin - Durée
                      </li>
                      <li>
                        <strong>Quota :</strong> Entier entre 1 et 1000
                      </li>
                      <li>
                        <strong>Durée :</strong> Entier entre 1 et 365 (jours
                        effectifs)
                      </li>
                      <li>
                        <strong>Siège :</strong>{" "}
                        <span className="text-red-600 font-semibold">
                          DOIT correspondre à un siège existant
                        </span>{" "}
                        (nom ou code)
                      </li>
                      <li>
                        <strong>Partenaire :</strong> Optionnel - nom ou ID. Si
                        introuvable, sera créé automatiquement
                      </li>
                    </ul>
                  </div>

                  {/* Siege-specific errors */}
                  {errors.some(
                    (error) =>
                      error.toLowerCase().includes("siège") &&
                      (error.includes("introuvable") ||
                        error.includes("invalide"))
                  ) && (
                    <div className="bg-red-50 border-2 border-red-300 rounded-md p-4">
                      <h4 className="font-semibold text-red-800 mb-3 text-sm flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        Erreurs de siège
                      </h4>
                      <div className="space-y-2">
                        {errors
                          .filter(
                            (e) =>
                              e.toLowerCase().includes("siège") &&
                              (e.includes("introuvable") ||
                                e.includes("invalide"))
                          )
                          .map((e, i) => (
                            <div
                              key={i}
                              className="bg-white border border-red-200 rounded p-2"
                            >
                              <p className="text-xs text-red-800">{e}</p>
                            </div>
                          ))}
                      </div>
                      <div className="mt-3 bg-blue-50 border border-blue-200 rounded p-3">
                        <p className="text-xs text-blue-800 font-medium mb-2">
                          Solution :
                        </p>
                        <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside ml-2">
                          <li>
                            Vérifiez l'orthographe du siège dans votre fichier
                            Excel
                          </li>
                          <li>
                            Le siège doit déjà exister dans l'application (pas de
                            création automatique)
                          </li>
                          <li>
                            Utilisez le modèle pour voir les sièges disponibles
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Date business rule errors */}
                  {errors.some(
                    (error) =>
                      error.includes("date") || error.includes("Date")
                  ) && (
                    <div className="bg-orange-50 border-2 border-orange-300 rounded-md p-4">
                      <h4 className="font-semibold text-orange-800 mb-3 text-sm flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        Erreurs de dates
                      </h4>
                      <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-3">
                        <p className="text-xs text-blue-800 font-medium mb-2">
                          Rappel des règles de dates :
                        </p>
                        <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside ml-2">
                          <li>La date de fin doit être après la date de début</li>
                          <li>
                            La période (fin - début) doit être &ge; durée effective
                          </li>
                          <li>
                            L'ouverture des inscriptions doit être &le; date de
                            début
                          </li>
                          <li>
                            La fermeture des inscriptions doit être après
                            l'ouverture
                          </li>
                          <li>
                            La fermeture des inscriptions doit être au plus tard
                            (date fin - durée) jours
                          </li>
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
                      {importResults &&
                        importResults.errors?.length > 0 && (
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

                {/* Auto-created entities */}
                {importResults.autoCreated &&
                  (importResults.autoCreated.formations?.length > 0 ||
                    importResults.autoCreated.partenaires?.length > 0) && (
                    <div className="border rounded-md bg-blue-50/50">
                      <div className="bg-blue-50 px-4 py-2 border-b">
                        <h4 className="font-medium text-blue-800 text-sm flex items-center">
                          <Plus className="h-3 w-3 mr-2" />
                          Entités créées automatiquement
                        </h4>
                      </div>
                      <div className="p-3 space-y-3">
                        {importResults.autoCreated.formations?.length > 0 && (
                          <div>
                            <strong className="text-xs text-blue-800">
                              Formations (
                              {importResults.autoCreated.formations.length}) :
                            </strong>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {importResults.autoCreated.formations.map(
                                (f: string, i: number) => (
                                  <Badge
                                    key={i}
                                    variant="outline"
                                    className="bg-blue-50 text-blue-700 border-blue-200"
                                  >
                                    {f}
                                  </Badge>
                                )
                              )}
                            </div>
                          </div>
                        )}
                        {importResults.autoCreated.partenaires?.length > 0 && (
                          <div>
                            <strong className="text-xs text-purple-800">
                              Partenaires (
                              {importResults.autoCreated.partenaires.length}) :
                            </strong>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {importResults.autoCreated.partenaires.map(
                                (p: string, i: number) => (
                                  <Badge
                                    key={i}
                                    variant="outline"
                                    className="bg-purple-50 text-purple-700 border-purple-200"
                                  >
                                    {p}
                                  </Badge>
                                )
                              )}
                            </div>
                          </div>
                        )}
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
                                  {errorItem.session?.nom || "Session inconnue"}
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
                Colonnes : Nom, Formation, Dates, Quota, Durée, Siège, Partenaire
              </p>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

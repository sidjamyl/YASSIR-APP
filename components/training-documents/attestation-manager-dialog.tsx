"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Loader2, Paperclip, Upload, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormationAttestationDocument } from "@/lib/types";
import { formationDocumentsApi } from "@/lib/api-utils";
import {
  formatTrainingDocumentSize,
  MAX_TRAINING_DOCUMENT_SIZE_BYTES,
  MAX_TRAINING_DOCUMENT_SIZE_LABEL,
} from "@/lib/training-documents";
import TrainingDocumentsList from "@/components/training-documents/training-documents-list";

interface AttestationManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formationAssigneeId: number | null;
  formationLabel: string;
  employeeLabel?: string;
  onDocumentsChange?: (documents: FormationAttestationDocument[]) => void;
}

function mergeFiles(existingFiles: File[], nextFiles: File[]) {
  const fileMap = new Map<string, File>();

  for (const file of [...existingFiles, ...nextFiles]) {
    const key = `${file.name}-${file.size}-${file.lastModified}`;
    fileMap.set(key, file);
  }

  return Array.from(fileMap.values());
}

export default function AttestationManagerDialog({
  open,
  onOpenChange,
  formationAssigneeId,
  formationLabel,
  employeeLabel,
  onDocumentsChange,
}: AttestationManagerDialogProps) {
  const [documents, setDocuments] = useState<FormationAttestationDocument[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const description = useMemo(() => {
    if (employeeLabel) {
      return `Gérez les attestations de ${employeeLabel} pour ${formationLabel}.`;
    }

    return `Gérez les attestations pour ${formationLabel}.`;
  }, [employeeLabel, formationLabel]);

  useEffect(() => {
    if (!open) {
      setSelectedFiles([]);
      return;
    }

    if (!formationAssigneeId) {
      return;
    }

    const loadDocuments = async () => {
      try {
        setLoading(true);
        const data = await formationDocumentsApi.getAttestations(formationAssigneeId);
        setDocuments(data);
      } catch (error) {
        console.error("Error loading attestations:", error);
        toast.error("Impossible de charger les attestations.");
      } finally {
        setLoading(false);
      }
    };

    loadDocuments();
  }, [open, formationAssigneeId]);

  const handleSelectFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFiles = Array.from(event.target.files || []);

    if (nextFiles.length === 0) {
      return;
    }

    const oversizedFile = nextFiles.find((file) => file.size > MAX_TRAINING_DOCUMENT_SIZE_BYTES);

    if (oversizedFile) {
      toast.error(`Le fichier "${oversizedFile.name}" dépasse ${MAX_TRAINING_DOCUMENT_SIZE_LABEL}.`);
      event.target.value = "";
      return;
    }

    setSelectedFiles((previousFiles) => mergeFiles(previousFiles, nextFiles));
    event.target.value = "";
  };

  const handleRemoveSelectedFile = (fileToRemove: File) => {
    setSelectedFiles((previousFiles) =>
      previousFiles.filter(
        (file) =>
          !(
            file.name === fileToRemove.name &&
            file.size === fileToRemove.size &&
            file.lastModified === fileToRemove.lastModified
          )
      )
    );
  };

  const handleUpload = async () => {
    if (!formationAssigneeId || selectedFiles.length === 0) {
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      const updatedDocuments = await formationDocumentsApi.uploadAttestations(formationAssigneeId, formData);
      setDocuments(updatedDocuments);
      setSelectedFiles([]);
      onDocumentsChange?.(updatedDocuments);
      toast.success("Attestation(s) enregistrée(s) avec succès.");
    } catch (error: any) {
      console.error("Error uploading attestations:", error);
      toast.error(error?.data?.error || "L'envoi des attestations a échoué.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (documentId: number) => {
    if (!formationAssigneeId) {
      return;
    }

    try {
      setDeletingId(documentId);
      await formationDocumentsApi.deleteAttestation(formationAssigneeId, documentId);
      const updatedDocuments = documents.filter((document) => document.id !== documentId);
      setDocuments(updatedDocuments);
      onDocumentsChange?.(updatedDocuments);
      toast.success("Attestation supprimée.");
    } catch (error: any) {
      console.error("Error deleting attestation:", error);
      toast.error(error?.data?.error || "La suppression de l'attestation a échoué.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Attestations de formation</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="text-sm font-medium text-slate-900">Ajouter de nouvelles attestations</div>
              <div className="text-xs text-slate-500">
                Formats libres, 50 Mo maximum par fichier. Visualisation directe quand le navigateur le permet.
              </div>
            </div>

            <Input type="file" multiple onChange={handleSelectFiles} />

            {selectedFiles.length > 0 ? (
              <div className="space-y-2">
                {selectedFiles.map((file) => {
                  const fileKey = `${file.name}-${file.size}-${file.lastModified}`;
                  return (
                    <div
                      key={fileKey}
                      className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{file.name}</div>
                        <div className="text-xs text-slate-500">{formatTrainingDocumentSize(file.size)}</div>
                      </div>

                      <Button variant="ghost" size="icon" onClick={() => handleRemoveSelectedFile(file)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button onClick={handleUpload} disabled={uploading || selectedFiles.length === 0}>
                {uploading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                Envoyer
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-lg border border-slate-200 p-8 text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Chargement des attestations...
            </div>
          ) : (
            <TrainingDocumentsList
              title="Attestations disponibles"
              documents={documents}
              emptyLabel="Aucune attestation déposée pour le moment."
              buildDocumentUrl={(documentId) =>
                `/api/formations-assignees/${formationAssigneeId}/attestations/${documentId}`
              }
              onDelete={handleDelete}
              deletingId={deletingId}
            />
          )}

          {!loading && documents.length === 0 && selectedFiles.length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4" />
                Les attestations déposées ici seront visibles dans le passeport de l'employé.
              </div>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import { Loader2, Download, Eye, FileText, Trash2 } from "lucide-react";
import { canPreviewTrainingDocument, formatTrainingDocumentSize } from "@/lib/training-documents";

type TrainingDocumentItem = {
  id: number;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string | Date;
};

interface TrainingDocumentsListProps {
  title?: string;
  documents: TrainingDocumentItem[];
  buildDocumentUrl: (documentId: number) => string;
  emptyLabel?: string;
  compact?: boolean;
  onDelete?: (documentId: number) => void;
  deletingId?: number | null;
}

export default function TrainingDocumentsList({
  title,
  documents,
  buildDocumentUrl,
  emptyLabel = "Aucun document",
  compact = false,
  onDelete,
  deletingId = null,
}: TrainingDocumentsListProps) {
  return (
    <div className="space-y-2">
      {title ? <div className="text-sm font-semibold text-slate-700">{title}</div> : null}

      {documents.length === 0 ? (
        <div className={`rounded-md border border-dashed border-slate-300 bg-slate-50 text-slate-500 ${compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm"}`}>
          {emptyLabel}
        </div>
      ) : (
        documents.map((document) => {
          const previewable = canPreviewTrainingDocument(document.mime_type);
          const documentUrl = buildDocumentUrl(document.id);

          return (
            <div
              key={document.id}
              className={`rounded-md border border-slate-200 bg-white ${compact ? "p-2" : "p-3"}`}
            >
              <div className={`flex ${compact ? "flex-col gap-2" : "flex-col gap-3 md:flex-row md:items-center md:justify-between"}`}>
                <div className="min-w-0">
                  <div className={`flex items-start gap-2 ${compact ? "text-xs" : "text-sm"}`}>
                    <FileText className={`${compact ? "mt-0.5 h-3.5 w-3.5" : "mt-0.5 h-4 w-4"} shrink-0 text-slate-500`} />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900">{document.file_name}</div>
                      <div className="text-slate-500">
                        {formatTrainingDocumentSize(document.file_size)} •{" "}
                        {new Date(document.uploaded_at).toLocaleDateString("fr-FR")}
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`flex flex-wrap gap-2 ${compact ? "" : "md:justify-end"}`}>
                  {previewable ? (
                    <Button variant="outline" size={compact ? "sm" : "sm"} asChild>
                      <a href={`${documentUrl}?disposition=inline`} target="_blank" rel="noreferrer">
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        Visualiser
                      </a>
                    </Button>
                  ) : null}

                  <Button variant="outline" size={compact ? "sm" : "sm"} asChild>
                    <a href={`${documentUrl}?disposition=attachment`} target="_blank" rel="noreferrer">
                      <Download className="mr-1 h-3.5 w-3.5" />
                      Télécharger
                    </a>
                  </Button>

                  {onDelete ? (
                    <Button
                      variant="outline"
                      size={compact ? "sm" : "sm"}
                      onClick={() => onDelete(document.id)}
                      disabled={deletingId === document.id}
                    >
                      {deletingId === document.id ? (
                        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                      )}
                      Supprimer
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

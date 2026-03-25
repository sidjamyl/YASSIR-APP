"use client";

import { FormationAssignee } from "@/lib/types";
import TrainingDocumentsList from "@/components/training-documents/training-documents-list";

interface TrainingDocumentsSectionsProps {
  formationAssignee: FormationAssignee;
  compact?: boolean;
}

export default function TrainingDocumentsSections({
  formationAssignee,
  compact = true,
}: TrainingDocumentsSectionsProps) {
  const supportDocuments = formationAssignee.session?.support_documents || [];
  const attestationDocuments = formationAssignee.attestation_documents || [];
  const sessionId = formationAssignee.session?.id;

  if (supportDocuments.length === 0 && attestationDocuments.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 space-y-2">
      {sessionId && supportDocuments.length > 0 ? (
        <TrainingDocumentsList
          title="Supports"
          documents={supportDocuments}
          buildDocumentUrl={(documentId) => `/api/sessions/${sessionId}/supports/${documentId}`}
          compact={compact}
        />
      ) : null}

      {attestationDocuments.length > 0 ? (
        <TrainingDocumentsList
          title="Attestations"
          documents={attestationDocuments}
          buildDocumentUrl={(documentId) =>
            `/api/formations-assignees/${formationAssignee.id}/attestations/${documentId}`
          }
          compact={compact}
        />
      ) : null}
    </div>
  );
}

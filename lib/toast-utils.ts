/**
 * Toast utilities for consistent error handling across the application.
 * All messages are written for non-technical end-users in French.
 */
import { toast } from "sonner";
import {
  getErrorMessage,
  getAllErrorMessages,
  isValidationError,
  isNotFoundError,
  isAuthError
} from "./error-utils";

/**
 * Display appropriate toast message based on error type
 */
function showErrorToast(error: any, context?: string) {
  // Validation errors (400) — show each field error individually
  if (isValidationError(error)) {
    const allErrors = getAllErrorMessages(error);
    allErrors.forEach(msg => toast.error(msg));
    return;
  }

  // Get the API-level message (already descriptive from the backend)
  let message = getErrorMessage(error);

  // Override only truly generic messages with user-friendly equivalents
  if (isAuthError(error)) {
    if (error?.status === 401) {
      message = "Votre session a expiré ou vous n'êtes pas connecté. Veuillez vous reconnecter.";
    } else {
      message = "Vous n'avez pas les droits nécessaires pour effectuer cette action. Contactez votre administrateur si besoin.";
    }
  } else if (isNotFoundError(error)) {
    // Prefer the API's specific 404 message (e.g. "L'employé demandé n'existe pas")
    // Fall back to a generic one only if the API didn't provide a meaningful message
    const apiMsg = error?.data?.error;
    if (apiMsg && apiMsg !== "Not Found") {
      message = apiMsg;
    } else if (context) {
      message = `${context} : l'élément demandé est introuvable. Il a peut-être été supprimé entre-temps.`;
    } else {
      message = "L'élément demandé est introuvable. Il a peut-être été supprimé entre-temps.";
    }
    toast.error(message);
    return;
  }

  // For conflict errors (409), the API message is already specific
  // For server errors (500), wrap with context
  if (error?.status === 500) {
    message = context
      ? `${context} : une erreur technique est survenue côté serveur. Veuillez réessayer ou contacter votre administrateur.`
      : "Une erreur technique est survenue côté serveur. Veuillez réessayer dans quelques instants.";
    toast.error(message);
    return;
  }

  // Add context prefix if provided and message doesn't already contain it
  if (context && !message.includes(context)) {
    message = `${context} : ${message}`;
  }

  toast.error(message);
}

/**
 * Error handling for try-catch blocks with contextual toast messages.
 * Example: handleCatchError(error, "Impossible de créer l'employé")
 */
export function handleCatchError(error: any, context?: string) {
  showErrorToast(error, context);
}
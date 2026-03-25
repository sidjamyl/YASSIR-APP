/**
 * Utilities for handling API errors and displaying user-friendly messages
 */

interface ZodFieldErrors {
  [field: string]: string[];
}

interface ZodFormErrors {
  formErrors: string[];
  fieldErrors: ZodFieldErrors;
}

interface ApiError {
  error: string;
  details?: ZodFormErrors;
  status?: number;
}

/**
 * Extract user-friendly error message from API response
 */
export function getErrorMessage(error: any): string {
  if (error?.data) {
    const apiError = error.data as ApiError;

    if (apiError.details) {
      const { fieldErrors, formErrors } = apiError.details;

      if (fieldErrors && Object.keys(fieldErrors).length > 0) {
        const firstField = Object.keys(fieldErrors)[0];
        const firstError = fieldErrors[firstField][0];
        return firstError;
      }

      if (formErrors && formErrors.length > 0) {
        return formErrors[0];
      }
    }

    if (apiError.error) {
      return apiError.error;
    }
  }

  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Une erreur inattendue s'est produite";
}

/**
 * Extract all error messages from a Zod validation error
 */
export function getAllErrorMessages(error: any): string[] {
  const messages: string[] = [];

  if (error?.data?.details) {
    const { fieldErrors, formErrors } = error.data.details;

    if (fieldErrors) {
      Object.entries(fieldErrors).forEach(([field, errors]) => {
        if (Array.isArray(errors)) {
          errors.forEach((err: string) => {
            // Show just the error message without the field name prefix
            // since the Zod messages are already descriptive enough
            messages.push(err);
          });
        }
      });
    }

    if (formErrors) {
      messages.push(...formErrors);
    }
  }

  if (messages.length === 0) {
    messages.push(getErrorMessage(error));
  }

  return messages;
}

/**
 * Check if error is a validation error (status 400)
 */
export function isValidationError(error: any): boolean {
  return error?.status === 400 || error?.data?.error === "Validation échouée";
}

/**
 * Check if error is a not found error (status 404)
 */
export function isNotFoundError(error: any): boolean {
  return error?.status === 404;
}

/**
 * Check if error is an authorization error (status 401/403)
 */
export function isAuthError(error: any): boolean {
  return error?.status === 401 || error?.status === 403;
}
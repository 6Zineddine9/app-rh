import { HttpErrorResponse } from '@angular/common/http';

/** Turns an API error into one readable message for the user. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return "Impossible de joindre l'API. Vérifiez que le serveur est démarré.";
    }
    const m = err.error?.message;
    if (Array.isArray(m)) return m.join(' · ');
    if (typeof m === 'string') return m;
  }
  return 'Une erreur est survenue.';
}

import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../models/api.models';
import { NotifyService } from '../services/notify.service';

export function extractApiErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado.';
  }
  if (err.status === 0) {
    return 'No se pudo conectar con el servidor API. Verifica que el backend esté en ejecución.';
  }
  const body = err.error as Partial<ApiError> | null;
  if (body?.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
    const details = Object.entries(body.fieldErrors)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(' · ');
    return `${body.message || 'Error de validación'} (${details})`;
  }
  if (body?.message) {
    return body.message;
  }
  return `Error HTTP ${err.status}: ${err.statusText || 'Solicitud rechazada'}`;
}

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotifyService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // Allow silent health checks or explicitly suppressed calls
      const silent = req.headers.has('X-Silent-Error');
      if (!silent) {
        notify.error(extractApiErrorMessage(err));
      }
      return throwError(() => err);
    })
  );
};

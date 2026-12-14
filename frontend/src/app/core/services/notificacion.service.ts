import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { EmailRequest, EmailResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/api/notificaciones`;

  enviarCorreo(payload: EmailRequest): Observable<EmailResponse> {
    return this.http.post<EmailResponse>(`${this.baseUrl}/correo`, payload);
  }
}

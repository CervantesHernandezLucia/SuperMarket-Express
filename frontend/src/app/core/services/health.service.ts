import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { HealthResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class HealthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  check(silent = true): Observable<HealthResponse> {
    const headers = silent ? new HttpHeaders({ 'X-Silent-Error': 'true' }) : undefined;
    return this.http.get<HealthResponse>(`${this.baseUrl}/api/health`, { headers });
  }
}

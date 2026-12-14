import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ProveedorRequest, ProveedorResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ProveedorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/api/proveedores`;

  listar(): Observable<ProveedorResponse[]> {
    return this.http.get<ProveedorResponse[]>(this.baseUrl);
  }

  obtenerPorId(id: number): Observable<ProveedorResponse> {
    return this.http.get<ProveedorResponse>(`${this.baseUrl}/${id}`);
  }

  crear(payload: ProveedorRequest): Observable<ProveedorResponse> {
    return this.http.post<ProveedorResponse>(this.baseUrl, payload);
  }

  actualizar(id: number, payload: ProveedorRequest): Observable<ProveedorResponse> {
    return this.http.put<ProveedorResponse>(`${this.baseUrl}/${id}`, payload);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

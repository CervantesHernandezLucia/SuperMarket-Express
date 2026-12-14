import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { VentaCreateRequest, VentaResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class VentaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/api/ventas`;

  listar(idCliente?: number | null): Observable<VentaResponse[]> {
    let params = new HttpParams();
    if (idCliente != null) {
      params = params.set('idCliente', String(idCliente));
    }
    return this.http.get<VentaResponse[]>(this.baseUrl, { params });
  }

  obtenerPorId(id: number): Observable<VentaResponse> {
    return this.http.get<VentaResponse>(`${this.baseUrl}/${id}`);
  }

  buscarPorFolio(folio: string): Observable<VentaResponse> {
    return this.http.get<VentaResponse>(
      `${this.baseUrl}/folio/${encodeURIComponent(folio.trim())}`
    );
  }

  crear(payload: VentaCreateRequest): Observable<VentaResponse> {
    return this.http.post<VentaResponse>(this.baseUrl, payload);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

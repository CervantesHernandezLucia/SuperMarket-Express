import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  ProductoRequest,
  ProductoResponse,
  StockAdjustRequest,
} from '../models/api.models';

export interface ProductoFilter {
  idCategoria?: number | null;
  idProveedor?: number | null;
  soloStockBajo?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/api/productos`;

  listar(filter: ProductoFilter = {}): Observable<ProductoResponse[]> {
    let params = new HttpParams();
    if (filter.idCategoria != null) {
      params = params.set('idCategoria', String(filter.idCategoria));
    }
    if (filter.idProveedor != null) {
      params = params.set('idProveedor', String(filter.idProveedor));
    }
    if (filter.soloStockBajo) {
      params = params.set('soloStockBajo', 'true');
    }
    return this.http.get<ProductoResponse[]>(this.baseUrl, { params });
  }

  obtenerPorId(id: number): Observable<ProductoResponse> {
    return this.http.get<ProductoResponse>(`${this.baseUrl}/${id}`);
  }

  buscarPorCodigo(codigoBarras: string): Observable<ProductoResponse> {
    return this.http.get<ProductoResponse>(
      `${this.baseUrl}/codigo/${encodeURIComponent(codigoBarras.trim())}`
    );
  }

  crear(payload: ProductoRequest): Observable<ProductoResponse> {
    return this.http.post<ProductoResponse>(this.baseUrl, payload);
  }

  actualizar(id: number, payload: ProductoRequest): Observable<ProductoResponse> {
    return this.http.put<ProductoResponse>(`${this.baseUrl}/${id}`, payload);
  }

  ajustarStock(id: number, delta: number): Observable<ProductoResponse> {
    const body: StockAdjustRequest = { delta };
    return this.http.patch<ProductoResponse>(`${this.baseUrl}/${id}/stock`, body);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

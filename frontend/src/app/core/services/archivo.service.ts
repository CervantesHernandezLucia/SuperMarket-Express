import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ArchivoResponse } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ArchivoService {
  private readonly http = inject(HttpClient);
  private readonly apiOrigin = inject(API_BASE_URL);
  private readonly baseUrl = `${this.apiOrigin}/api/archivos`;

  subir(file: File, idProducto?: number | null): Observable<ArchivoResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    let params = new HttpParams();
    if (idProducto != null) {
      params = params.set('idProducto', String(idProducto));
    }
    return this.http.post<ArchivoResponse>(this.baseUrl, formData, { params });
  }

  listar(idProducto?: number | null): Observable<ArchivoResponse[]> {
    let params = new HttpParams();
    if (idProducto != null) {
      params = params.set('idProducto', String(idProducto));
    }
    return this.http.get<ArchivoResponse[]>(this.baseUrl, { params });
  }

  descargarBlob(id: number, attachment = false): Observable<Blob> {
    const params = new HttpParams().set('attachment', String(attachment));
    return this.http.get(`${this.baseUrl}/${id}/descargar`, {
      params,
      responseType: 'blob',
    });
  }

  getDownloadUrl(id: number, attachment = false): string {
    return `${this.baseUrl}/${id}/descargar?attachment=${attachment}`;
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

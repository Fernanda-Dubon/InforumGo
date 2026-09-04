import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Interaccion } from './models/interaccion.model';

export interface InteraccionPayload {
  clienteId: number;
  tipo: string;
  nota?: string;
  estadoResultante?: string;
  seguimientoId?: number;
}

@Injectable({ providedIn: 'root' })
export class InteraccionesService {
  private apiUrl = `${environment.apiUrl}/interacciones`;

  constructor(private http: HttpClient) {}

  listarPorCliente(clienteId: number): Observable<Interaccion[]> {
    return this.http.get<Interaccion[]>(`${this.apiUrl}/cliente/${clienteId}`);
  }

  crear(payload: InteraccionPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
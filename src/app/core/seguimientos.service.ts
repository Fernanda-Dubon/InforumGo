import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Seguimiento, AlertaCliente } from './models/seguimiento.model';

export interface SeguimientoPayload {
  clienteId: number;
  tipo: string;
  fechaProgramada: string;
  nota?: string;
}

@Injectable({ providedIn: 'root' })
export class SeguimientosService {
  private apiUrl = `${environment.apiUrl}/seguimientos`;

  constructor(private http: HttpClient) {}

  listarPendientes(): Observable<Seguimiento[]> {
    return this.http.get<Seguimiento[]>(this.apiUrl);
  }

  listarAlertas(): Observable<{ diasUmbral: number; alertas: AlertaCliente[] }> {
    return this.http.get<{ diasUmbral: number; alertas: AlertaCliente[] }>(`${this.apiUrl}/alertas`);
  }

  listarPorCliente(clienteId: number): Observable<Seguimiento[]> {
    return this.http.get<Seguimiento[]>(`${this.apiUrl}/cliente/${clienteId}`);
  }

  crear(payload: SeguimientoPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  completar(id: number, nota: string | undefined, estadoResultante: string | undefined): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/completar`, { nota, estadoResultante });
  }

  cancelar(id: number): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/cancelar`, {});
  }
}
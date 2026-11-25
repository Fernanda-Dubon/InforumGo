import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CandidatoDestinatario, DestinatarioSolicitud } from './models/destinatario-solicitud.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DestinatariosSolicitudesService {
  private apiUrl = `${environment.apiUrl}/destinatarios-solicitudes`;

  constructor(private http: HttpClient) {}

  listar(): Observable<DestinatarioSolicitud[]> {
    return this.http.get<DestinatarioSolicitud[]>(this.apiUrl);
  }

  /** Usuarios activos con correo que todavía no están en la lista. */
  candidatos(): Observable<CandidatoDestinatario[]> {
    return this.http.get<CandidatoDestinatario[]>(`${this.apiUrl}/candidatos`);
  }

  agregar(usuarioId: number): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(this.apiUrl, { usuarioId });
  }

  quitar(usuarioId: number): Observable<{ mensaje: string; advertencia: string | null }> {
    return this.http.delete<{ mensaje: string; advertencia: string | null }>(`${this.apiUrl}/${usuarioId}`);
  }
}

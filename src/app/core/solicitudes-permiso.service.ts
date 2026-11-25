import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PerfilEmpleado, SolicitudPermiso, SolicitudPermisoPayload } from './models/solicitud-permiso.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SolicitudesPermisoService {
  private apiUrl = `${environment.apiUrl}/solicitudes-permiso`;

  constructor(private http: HttpClient) {}

  miPerfilEmpleado(): Observable<PerfilEmpleado> {
    return this.http.get<PerfilEmpleado>(`${this.apiUrl}/mi-perfil-empleado`);
  }

  listar(): Observable<SolicitudPermiso[]> {
    return this.http.get<SolicitudPermiso[]>(this.apiUrl);
  }

  obtener(id: number): Observable<SolicitudPermiso> {
    return this.http.get<SolicitudPermiso>(`${this.apiUrl}/${id}`);
  }

  crear(payload: SolicitudPermisoPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizarEstado(id: number, estado: 'Aprobado' | 'Rechazado', comentario?: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/estado`, { estado, comentario });
  }

  /** Cancela (revierte) un permiso ya aprobado, solo para dejar historial (no devuelve días). Con motivo obligatorio. */
  cancelar(id: number, motivo: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/cancelar`, { motivo });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }

  actualizar(id: number, payload: SolicitudPermisoPayload): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  listarPorEmpleado(empleadoId: number): Observable<SolicitudPermiso[]> {
    return this.http.get<SolicitudPermiso[]>(`${this.apiUrl}/empleado/${empleadoId}`);
  }
}
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AsignarPermisoPayload, EmpleadoParaAsignar, PerfilEmpleado, SolicitudPermiso, SolicitudPermisoPayload } from './models/solicitud-permiso.model';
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

  /** Empleados a los que puede asignar un permiso (su equipo, o toda la empresa si ve toda la empresa). */
  asignables(): Observable<EmpleadoParaAsignar[]> {
    return this.http.get<EmpleadoParaAsignar[]>(`${this.apiUrl}/asignables`);
  }

  /** Asigna un permiso a un empleado: queda aprobado y registrado quién lo asignó. No afecta el saldo de vacaciones. */
  asignar(payload: AsignarPermisoPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(`${this.apiUrl}/asignar`, payload);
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
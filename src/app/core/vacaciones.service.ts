import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PerfilEmpleado } from './models/solicitud-permiso.model';
import { SolicitudVacacion, SaldoVacaciones, EmpleadoEquipoVacaciones, MedioDia } from './models/vacaciones.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class VacacionesService {
  private apiUrl = `${environment.apiUrl}/vacaciones`;

  constructor(private http: HttpClient) {}

  miPerfilEmpleado(): Observable<PerfilEmpleado> {
    return this.http.get<PerfilEmpleado>(`${this.apiUrl}/mi-perfil-empleado`);
  }

  miSaldo(): Observable<SaldoVacaciones> {
    return this.http.get<SaldoVacaciones>(`${this.apiUrl}/mi-saldo`);
  }

  saldoDeEmpleado(empleadoId: number): Observable<SaldoVacaciones> {
    return this.http.get<SaldoVacaciones>(`${this.apiUrl}/saldo/${empleadoId}`);
  }

  /** Equipo del jefe (o toda la empresa, según el permiso) con sus días de vacaciones disponibles. */
  equipo(): Observable<EmpleadoEquipoVacaciones[]> {
    return this.http.get<EmpleadoEquipoVacaciones[]>(`${this.apiUrl}/equipo`);
  }

  listar(): Observable<SolicitudVacacion[]> {
    return this.http.get<SolicitudVacacion[]>(this.apiUrl);
  }

  listarPorEmpleado(empleadoId: number): Observable<SolicitudVacacion[]> {
    return this.http.get<SolicitudVacacion[]>(`${this.apiUrl}/empleado/${empleadoId}`);
  }

  obtener(id: number): Observable<SolicitudVacacion> {
    return this.http.get<SolicitudVacacion>(`${this.apiUrl}/${id}`);
  }

  crear(payload: { fechaInicio: string; fechaFin: string; medioDia?: MedioDia; motivo?: string; copiarA?: number[] }): Observable<{ id: number; diasSolicitados: number; mensaje: string }> {
    return this.http.post<{ id: number; diasSolicitados: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: { fechaInicio: string; fechaFin: string; medioDia?: MedioDia; motivo?: string }): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  actualizarEstado(id: number, estado: 'Aprobado' | 'Rechazado', comentario?: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/estado`, { estado, comentario });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
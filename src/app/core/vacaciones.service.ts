import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PerfilEmpleado } from './models/solicitud-permiso.model';
import { SolicitudVacacion, SaldoVacaciones, EmpleadoEquipoVacaciones, EmpleadoAsignable, MedioDia } from './models/vacaciones.model';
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

  /** Empleados a los que puede asignar vacaciones (su equipo, o toda la empresa si ve toda la empresa), con sus días disponibles. */
  asignables(): Observable<EmpleadoAsignable[]> {
    return this.http.get<EmpleadoAsignable[]>(`${this.apiUrl}/asignables`);
  }

  /** Asigna vacaciones a un empleado: se crean ya aprobadas y se rebajan de su saldo. */
  asignar(payload: { empleadoId: number; fechaInicio: string; fechaFin: string; medioDia?: MedioDia; motivo?: string }): Observable<{ id: number; diasSolicitados: number; mensaje: string }> {
    return this.http.post<{ id: number; diasSolicitados: number; mensaje: string }>(`${this.apiUrl}/asignar`, payload);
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

  /** Cancela unas vacaciones aprobadas que todavía no empiezan: los días vuelven al saldo del empleado. */
  cancelar(id: number, motivo: string): Observable<{ mensaje: string; diasDevueltos: number }> {
    return this.http.put<{ mensaje: string; diasDevueltos: number }>(`${this.apiUrl}/${id}/cancelar`, { motivo });
  }

  /** Acorta unas vacaciones aprobadas: `nuevaFechaFin` es el último día que sí se toma; el resto se devuelve al saldo. */
  acortar(id: number, nuevaFechaFin: string, motivo: string): Observable<{ mensaje: string; diasDevueltos: number; diasTomados: number; fechaFin: string }> {
    return this.http.put<{ mensaje: string; diasDevueltos: number; diasTomados: number; fechaFin: string }>(`${this.apiUrl}/${id}/acortar`, { nuevaFechaFin, motivo });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
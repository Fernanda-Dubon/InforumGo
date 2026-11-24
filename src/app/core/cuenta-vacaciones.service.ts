import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AjusteVacaciones, EmpleadoCuenta } from './models/cuenta-vacaciones.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CuentaVacacionesService {
  private apiUrl = `${environment.apiUrl}/cuenta-vacaciones`;

  constructor(private http: HttpClient) {}

  /** Empleados activos con su saldo de vacaciones actual. */
  empleados(): Observable<EmpleadoCuenta[]> {
    return this.http.get<EmpleadoCuenta[]>(`${this.apiUrl}/empleados`);
  }

  /** Rebaja `dias` del saldo de cada empleado indicado. Todo o nada: si a alguien no le alcanza, no se rebaja a nadie. */
  rebajar(empleadoIds: number[], dias: number, comentario: string): Observable<{ lote: string; aplicados: number; mensaje: string }> {
    return this.http.post<{ lote: string; aplicados: number; mensaje: string }>(`${this.apiUrl}/rebajar`, { empleadoIds, dias, comentario });
  }

  /** Historial de rebajas (más recientes primero). Con `empleadoId`, solo las de ese empleado. */
  historial(empleadoId?: number): Observable<AjusteVacaciones[]> {
    const url = empleadoId ? `${this.apiUrl}/historial?empleadoId=${empleadoId}` : `${this.apiUrl}/historial`;
    return this.http.get<AjusteVacaciones[]>(url);
  }

  /** Deja sin efecto una rebaja: el registro se conserva pero los días vuelven al saldo. */
  anular(id: number): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/ajustes/${id}/anular`, {});
  }
}

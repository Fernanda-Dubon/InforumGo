import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AusenciaCalendario, EmpleadoDisponible, DepartamentoVisible } from './models/calendario-ausencia.model';

@Injectable({ providedIn: 'root' })
export class CalendarioAusenciasService {
  private apiUrl = 'http://localhost:3000/api/calendario-ausencias';

  constructor(private http: HttpClient) {}

  listarEnRango(desde: string, hasta: string, departamentoId: number | null): Observable<AusenciaCalendario[]> {
    let url = `${this.apiUrl}?desde=${desde}&hasta=${hasta}`;
    if (departamentoId) url += `&departamentoId=${departamentoId}`;
    return this.http.get<AusenciaCalendario[]>(url);
  }

  empleadosDisponibles(): Observable<EmpleadoDisponible[]> {
    return this.http.get<EmpleadoDisponible[]>(`${this.apiUrl}/empleados-disponibles`);
  }

  departamentosVisibles(): Observable<DepartamentoVisible[]> {
    return this.http.get<DepartamentoVisible[]>(`${this.apiUrl}/departamentos-visibles`);
  }

  registrarAusencia(payload: { empleadoId: number; fechaInicio: string; fechaFin: string; nota?: string }): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }
}
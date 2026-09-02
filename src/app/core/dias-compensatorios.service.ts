import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DiaCompensatorio } from './models/dia-compensatorio.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DiasCompensatoriosService {
  private apiUrl = `${environment.apiUrl}/dias-compensatorios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<DiaCompensatorio[]> {
    return this.http.get<DiaCompensatorio[]>(this.apiUrl);
  }

  listarPorEmpleado(empleadoId: number): Observable<DiaCompensatorio[]> {
    return this.http.get<DiaCompensatorio[]>(`${this.apiUrl}/empleado/${empleadoId}`);
  }

  registrar(empleadoId: number, fechaFeriadoTrabajado: string, nota?: string): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, { empleadoId, fechaFeriadoTrabajado, nota });
  }

  canjear(id: number, fechaUso: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/canjear`, { fechaUso });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
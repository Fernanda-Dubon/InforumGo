import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Puesto } from './models/empleado.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PuestosService {
  private apiUrl = `${environment.apiUrl}/puestos`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Puesto[]> {
    return this.http.get<Puesto[]>(this.apiUrl);
  }

  listarPorDepartamento(departamentoId: number): Observable<Puesto[]> {
    return this.http.get<Puesto[]>(this.apiUrl, { params: { departamentoId } });
  }

  obtener(id: number): Observable<Puesto> {
    return this.http.get<Puesto>(`${this.apiUrl}/${id}`);
  }

  crear(payload: { nombre: string; descripcion?: string; perfil?: string; departamentoId: number }): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: { nombre: string; descripcion?: string; perfil?: string; departamentoId: number }): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
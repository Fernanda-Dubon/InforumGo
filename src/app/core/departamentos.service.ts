import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Departamento } from './models/empleado.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DepartamentosService {
  private apiUrl = `${environment.apiUrl}/departamentos`;
  constructor(private http: HttpClient) {}

  listar(): Observable<Departamento[]> {
    return this.http.get<Departamento[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Departamento> {
    return this.http.get<Departamento>(`${this.apiUrl}/${id}`);
  }

  crear(payload: { nombre: string; descripcion?: string }): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: { nombre: string; descripcion?: string }): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }

  listarJefesDisponibles(): Observable<{ id: number; nombre: string; rol_nombre: string }[]> {
    return this.http.get<any[]>(`${this.apiUrl}/jefes-disponibles`);
  }
}
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Empleado, EmpleadoPayload } from './models/empleado.model';
import { environment } from '../../environments/environment';

export interface ResultadoImportacion {
  totalFilas: number;
  exitosos: number;
  fallidos: number;
  errores: { fila: number; mensaje: string }[];
}

@Injectable({ providedIn: 'root' })
export class EmpleadosService {
  private apiUrl = `${environment.apiUrl}/empleados`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Empleado[]> {
    return this.http.get<Empleado[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Empleado> {
    return this.http.get<Empleado>(`${this.apiUrl}/${id}`);
  }

  crear(payload: EmpleadoPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: EmpleadoPayload): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  actualizarEstado(id: number, activo: boolean): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/estado`, { activo });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }

  // ---- Importación masiva ----

  descargarPlantilla(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/plantilla-importacion`, { responseType: 'blob' });
  }

  importar(archivo: File): Observable<ResultadoImportacion> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<ResultadoImportacion>(`${this.apiUrl}/importar`, formData);
  }
}
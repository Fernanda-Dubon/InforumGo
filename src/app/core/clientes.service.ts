import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Cliente } from './models/cliente.model';
import { environment } from '../../environments/environment';

export interface ClientePayload {
  nombreEmpresa: string;
  rubroId?: number;
  direccion?: string;
  nombreContacto: string;
  cargoContacto?: string;
  telefono?: string;
  correo?: string;
  productoOfrecido?: string;
}

export interface ResultadoImportacion {
  totalFilas: number;
  exitosos: number;
  fallidos: number;
  errores: { fila: number; mensaje: string }[];
}

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private apiUrl = `${environment.apiUrl}/clientes`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Cliente> {
    return this.http.get<Cliente>(`${this.apiUrl}/${id}`);
  }

  crear(payload: ClientePayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: ClientePayload): Observable<{ mensaje: string }> {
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
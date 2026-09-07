import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Plantilla } from './models/plantilla.model';

export interface PlantillaPayload {
  nombre: string;
  asunto: string;
  cuerpo: string;
}

@Injectable({ providedIn: 'root' })
export class PlantillasService {
  private apiUrl = `${environment.apiUrl}/plantillas`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Plantilla[]> {
    return this.http.get<Plantilla[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Plantilla> {
    return this.http.get<Plantilla>(`${this.apiUrl}/${id}`);
  }

  crear(payload: PlantillaPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: PlantillaPayload): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  actualizarEstado(id: number, activa: boolean): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/estado`, { activa });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http'; //Peticiones HTTP: Get, post, put, delete
import { Observable } from 'rxjs';
import { Anuncio } from './models/anuncio.model';
import { environment } from '../../environments/environment';

export interface AnuncioPayload {
  titulo: string;
  contenido: string;
  departamentoId: number | null;
  fechaPublicacion: string; // ISO datetime; si es futura, queda programado
}

@Injectable({ providedIn: 'root' })
export class AnunciosService {
  private apiUrl = `${environment.apiUrl}/anuncios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Anuncio[]> {
    return this.http.get<Anuncio[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Anuncio> {
    return this.http.get<Anuncio>(`${this.apiUrl}/${id}`);
  }

  crear(payload: AnuncioPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, payload);
  }

  actualizar(id: number, payload: AnuncioPayload): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, payload);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
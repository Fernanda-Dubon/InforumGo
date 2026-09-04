import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sector } from './models/sector.model';

@Injectable({ providedIn: 'root' })
export class SectoresService {
  private apiUrl = `${environment.apiUrl}/sectores`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Sector[]> {
    return this.http.get<Sector[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Sector> {
    return this.http.get<Sector>(`${this.apiUrl}/${id}`);
  }

  crear(nombre: string): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, { nombre });
  }

  actualizar(id: number, nombre: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, { nombre });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Feriado } from './models/feriado.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FeriadosService {
  private apiUrl = `${environment.apiUrl}/feriados`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Feriado[]> {
    return this.http.get<Feriado[]>(this.apiUrl);
  }

  crear(fecha: string, nombre: string): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, { fecha, nombre });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
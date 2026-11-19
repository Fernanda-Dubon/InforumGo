import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

/** Persona a quien se puede copiar en una solicitud (solo datos básicos, sin correo). */
export interface CandidatoCopia {
  id: number;
  nombre: string;
  departamento_nombre: string | null;
  puesto_nombre: string | null;
}

/** Persona copiada en una solicitud ya creada. */
export interface CopiadoSolicitud {
  id: number;
  nombre: string;
}

@Injectable({ providedIn: 'root' })
export class CopiasService {
  private apiUrl = `${environment.apiUrl}/copias`;

  constructor(private http: HttpClient) {}

  candidatos(): Observable<CandidatoCopia[]> {
    return this.http.get<CandidatoCopia[]>(`${this.apiUrl}/candidatos`);
  }
}

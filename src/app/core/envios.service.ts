import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Envio, DestinatarioDisponible, ClienteEnviado } from './models/envio.model';

export interface EnvioPayload {
  plantillaId: number;
  clienteIds: number[];
  programadoPara?: string;
  forzarDuplicados?: boolean;
}

@Injectable({ providedIn: 'root' })
export class EnviosService {
  private apiUrl = `${environment.apiUrl}/envios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Envio[]> {
    return this.http.get<Envio[]>(this.apiUrl);
  }

  obtener(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  /** A quién ya se le envió la plantilla (todas las plantillas si no se indica). */
  clientesEnviados(plantillaId: number | null): Observable<ClienteEnviado[]> {
    const url = plantillaId ? `${this.apiUrl}/clientes-enviados?plantillaId=${plantillaId}` : `${this.apiUrl}/clientes-enviados`;
    return this.http.get<ClienteEnviado[]>(url);
  }

  destinatariosDisponibles(plantillaId: number): Observable<DestinatarioDisponible[]> {
    return this.http.get<DestinatarioDisponible[]>(`${this.apiUrl}/destinatarios-disponibles/${plantillaId}`);
  }

  crear(payload: EnvioPayload): Observable<{ id: number; mensaje: string; omitidosPorDuplicado: number }> {
    return this.http.post<{ id: number; mensaje: string; omitidosPorDuplicado: number }>(this.apiUrl, payload);
  }

  cancelar(id: number): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/cancelar`, {});
  }
}
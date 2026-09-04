import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ConfiguracionComercial {
  dias_alerta_sin_seguimiento: number;
}

@Injectable({ providedIn: 'root' })
export class ConfiguracionComercialService {
  private apiUrl = `${environment.apiUrl}/configuracion-comercial`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<ConfiguracionComercial> {
    return this.http.get<ConfiguracionComercial>(this.apiUrl);
  }

  actualizar(dias: number): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(this.apiUrl, { diasAlertaSinSeguimiento: dias });
  }
}
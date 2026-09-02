import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PermisosAgrupados } from './models/rol.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PermisosService {
  private apiUrl = `${environment.apiUrl}/permisos`;

  constructor(private http: HttpClient) {}

  listarAgrupados(): Observable<PermisosAgrupados> {
    return this.http.get<PermisosAgrupados>(this.apiUrl);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PermisosAgrupados } from './models/rol.model';

@Injectable({ providedIn: 'root' })
export class PermisosService {
  private apiUrl = 'http://localhost:3000/api/permisos';

  constructor(private http: HttpClient) {}

  listarAgrupados(): Observable<PermisosAgrupados> {
    return this.http.get<PermisosAgrupados>(this.apiUrl);
  }
}

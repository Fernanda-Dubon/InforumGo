import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DashboardComercial } from './models/dashboard-comercial.model';

@Injectable({ providedIn: 'root' })
export class DashboardComercialService {
  private apiUrl = `${environment.apiUrl}/dashboard-comercial`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<DashboardComercial> {
    return this.http.get<DashboardComercial>(this.apiUrl);
  }
}
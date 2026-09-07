import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DashboardRrhhExtra } from './models/dashboard-jefe.model';

@Injectable({ providedIn: 'root' })
export class DashboardRrhhExtraService {
  private apiUrl = `${environment.apiUrl}/dashboard-jefe`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<DashboardRrhhExtra> {
    return this.http.get<DashboardRrhhExtra>(this.apiUrl);
  }
}
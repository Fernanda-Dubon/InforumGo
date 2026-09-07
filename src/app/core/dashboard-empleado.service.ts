import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DashboardEmpleado } from './models/dashboard-empleado.model';

@Injectable({ providedIn: 'root' })
export class DashboardEmpleadoService {
  private apiUrl = `${environment.apiUrl}/dashboard-empleado`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<DashboardEmpleado> {
    return this.http.get<DashboardEmpleado>(this.apiUrl);
  }
}
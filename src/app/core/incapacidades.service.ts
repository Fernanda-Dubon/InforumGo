import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EmpleadoParaAsignar, PerfilEmpleado } from './models/solicitud-permiso.model';
import { AsignarIncapacidadPayload, Incapacidad, IncapacidadPayload } from './models/incapacidad.model';
import { environment } from '../../environments/environment';
import { AlertDialogService } from './alert-dialog.service';
import { prepararVentana, entregarArchivo, cancelarVentana } from './abrir-archivo';

@Injectable({ providedIn: 'root' })
export class IncapacidadesService {
  private apiUrl = `${environment.apiUrl}/incapacidades`;

  constructor(private http: HttpClient, private alertDialog: AlertDialogService) {}

  miPerfilEmpleado(): Observable<PerfilEmpleado> {
    return this.http.get<PerfilEmpleado>(`${this.apiUrl}/mi-perfil-empleado`);
  }

  listar(): Observable<Incapacidad[]> {
    return this.http.get<Incapacidad[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Incapacidad> {
    return this.http.get<Incapacidad>(`${this.apiUrl}/${id}`);
  }

  private armarFormData(payload: IncapacidadPayload): FormData {
    const formData = new FormData();
    formData.append('tipoIncapacidad', payload.tipoIncapacidad);
    if (payload.tipoOtro) formData.append('tipoOtro', payload.tipoOtro);
    formData.append('numeroIncapacidad', payload.numeroIncapacidad);
    formData.append('fechaInicio', payload.fechaInicio);
    formData.append('fechaFin', payload.fechaFin);
    formData.append('diagnostico', payload.diagnostico);
    if (payload.evidencia) {
      formData.append('evidencia', payload.evidencia);
    }
    return formData;
  }

  /** Empleados a los que puede asignar una incapacidad (su equipo, o toda la empresa si ve toda la empresa). */
  asignables(): Observable<EmpleadoParaAsignar[]> {
    return this.http.get<EmpleadoParaAsignar[]>(`${this.apiUrl}/asignables`);
  }

  /** Asigna una incapacidad a un empleado: queda aprobada y registrado quién la asignó. No afecta el saldo de vacaciones. */
  asignar(payload: AsignarIncapacidadPayload): Observable<{ id: number; mensaje: string }> {
    const formData = this.armarFormData({ ...payload, evidencia: payload.evidencia });
    formData.append('empleadoId', String(payload.empleadoId));
    return this.http.post<{ id: number; mensaje: string }>(`${this.apiUrl}/asignar`, formData);
  }

  crear(payload: IncapacidadPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, this.armarFormData(payload));
  }

  actualizar(id: number, payload: IncapacidadPayload): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, this.armarFormData(payload));
  }

  actualizarEstado(id: number, estado: 'Aprobado' | 'Rechazado', comentario?: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/estado`, { estado, comentario });
  }

  /** Cancela (revierte) una incapacidad ya aprobada, solo para dejar historial. Con motivo obligatorio. */
  cancelar(id: number, motivo: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/cancelar`, { motivo });
  }

  listarPorEmpleado(empleadoId: number): Observable<Incapacidad[]> {
    return this.http.get<Incapacidad[]>(`${this.apiUrl}/empleado/${empleadoId}`);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }

  // Descarga el archivo autenticado (el interceptor agrega el Bearer token). PDF e imágenes se abren
  // en una pestaña nueva; si el navegador no deja abrirla, se descarga con su nombre.
  verArchivo(id: number, nombre: string, mime: string): void {
    const ventana = prepararVentana(mime); // se abre en el toque: los celulares bloquean las que se abren tras la descarga
    this.http.get(`${this.apiUrl}/${id}/archivo`, { responseType: 'blob' }).subscribe({
      next: (blob) => entregarArchivo(blob, mime, nombre, ventana),
      error: (err) => { cancelarVentana(ventana); this.alertDialog.alertaError(err, 'No se pudo abrir el archivo'); }
    });
  }
}

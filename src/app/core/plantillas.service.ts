import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Plantilla, PlantillaArchivo } from './models/plantilla.model';
import { AlertDialogService } from './alert-dialog.service';

export interface PlantillaPayload {
  nombre: string;
  asunto: string;
  cuerpo: string;
  archivosNuevos?: File[];        // hasta 5 archivos en total por plantilla
  archivosAEliminar?: number[];   // ids de adjuntos existentes que se quitan (solo al editar)
}

@Injectable({ providedIn: 'root' })
export class PlantillasService {
  private apiUrl = `${environment.apiUrl}/plantillas`;

  constructor(private http: HttpClient, private alertDialog: AlertDialogService) {}

  listar(): Observable<Plantilla[]> {
    return this.http.get<Plantilla[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Plantilla> {
    return this.http.get<Plantilla>(`${this.apiUrl}/${id}`);
  }

  // Se envía como multipart/form-data porque puede llevar archivos adjuntos
  private armarFormData(payload: PlantillaPayload): FormData {
    const formData = new FormData();
    formData.append('nombre', payload.nombre);
    formData.append('asunto', payload.asunto);
    formData.append('cuerpo', payload.cuerpo);
    (payload.archivosNuevos || []).forEach(f => formData.append('archivos', f, f.name));
    (payload.archivosAEliminar || []).forEach(id => formData.append('eliminarArchivos', String(id)));
    return formData;
  }

  crear(payload: PlantillaPayload): Observable<{ id: number; mensaje: string }> {
    return this.http.post<{ id: number; mensaje: string }>(this.apiUrl, this.armarFormData(payload));
  }

  actualizar(id: number, payload: PlantillaPayload): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}`, this.armarFormData(payload));
  }

  actualizarEstado(id: number, activa: boolean): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/estado`, { activa });
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }

  // Descarga el archivo con el token (el interceptor agrega el Bearer). PDF e imágenes se abren
  // en una pestaña nueva; Word y Excel se descargan con su nombre original.
  verArchivo(plantillaId: number, archivo: PlantillaArchivo): void {
    this.http.get(`${this.apiUrl}/${plantillaId}/archivos/${archivo.id}`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const tipado = new Blob([blob], { type: archivo.mime });
        const url = window.URL.createObjectURL(tipado);
        const seAbre = archivo.mime === 'application/pdf' || archivo.mime.startsWith('image/');

        if (seAbre) {
          window.open(url, '_blank');
        } else {
          const enlace = document.createElement('a');
          enlace.href = url;
          enlace.download = archivo.nombre;
          enlace.click();
        }
        setTimeout(() => window.URL.revokeObjectURL(url), 60000);
      },
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo abrir el archivo')
    });
  }
}

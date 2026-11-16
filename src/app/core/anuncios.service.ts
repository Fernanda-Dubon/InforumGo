import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http'; //Peticiones HTTP: Get, post, put, delete
import { Observable } from 'rxjs';
import { Anuncio, AnuncioArchivo } from './models/anuncio.model';
import { environment } from '../../environments/environment';
import { AlertDialogService } from './alert-dialog.service';

export interface AnuncioPayload {
  titulo: string;
  contenido: string;
  departamentoIds: number[];        // departamentos destino; [] = todos los departamentos
  fechaPublicacion: string; // ISO datetime; si es futura, queda programado
  archivosNuevos?: File[];          // hasta 5 archivos en total por anuncio
  archivosAEliminar?: number[];     // ids de adjuntos existentes que se quitan (solo al editar)
}

// Respuesta al crear/editar: incluye los empleados de los departamentos destino que no tienen usuario
export interface AnuncioGuardado {
  mensaje: string;
  sinUsuario?: string[];
}

// Límites y tipos que acepta el backend para los adjuntos
export const MAX_ARCHIVOS_ANUNCIO = 5;
export const MAX_TAMANO_ARCHIVO_MB = 10;
export const EXTENSIONES_ARCHIVO_ANUNCIO = '.pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx';

@Injectable({ providedIn: 'root' })
export class AnunciosService {
  private apiUrl = `${environment.apiUrl}/anuncios`;

  constructor(private http: HttpClient, private alertDialog: AlertDialogService) {}

  listar(): Observable<Anuncio[]> {
    return this.http.get<Anuncio[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Anuncio> {
    return this.http.get<Anuncio>(`${this.apiUrl}/${id}`);
  }

  // Se envía como multipart/form-data porque puede llevar archivos adjuntos
  private armarFormData(payload: AnuncioPayload): FormData {
    const formData = new FormData();
    formData.append('titulo', payload.titulo);
    formData.append('contenido', payload.contenido);
    payload.departamentoIds.forEach(id => formData.append('departamentoIds', String(id)));
    formData.append('fechaPublicacion', payload.fechaPublicacion);
    (payload.archivosNuevos || []).forEach(f => formData.append('archivos', f, f.name));
    (payload.archivosAEliminar || []).forEach(id => formData.append('eliminarArchivos', String(id)));
    return formData;
  }

  crear(payload: AnuncioPayload): Observable<AnuncioGuardado & { id: number }> {
    return this.http.post<AnuncioGuardado & { id: number }>(this.apiUrl, this.armarFormData(payload));
  }

  actualizar(id: number, payload: AnuncioPayload): Observable<AnuncioGuardado> {
    return this.http.put<AnuncioGuardado>(`${this.apiUrl}/${id}`, this.armarFormData(payload));
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }

  // Descarga el archivo con el token (el interceptor agrega el Bearer). PDF e imágenes se abren
  // en una pestaña nueva; Word y Excel se descargan con su nombre original.
  verArchivo(anuncioId: number, archivo: AnuncioArchivo): void {
    this.http.get(`${this.apiUrl}/${anuncioId}/archivos/${archivo.id}`, { responseType: 'blob' }).subscribe({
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

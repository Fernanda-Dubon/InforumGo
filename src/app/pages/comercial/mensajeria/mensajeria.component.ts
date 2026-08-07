import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Conversacion {
  cliente: string;
  empresa: string;
  ultimoMensaje: string;
  hora: string;
  noLeidos: number;
  advertencia?: boolean;
}

interface Mensaje {
  autor: 'yo' | 'cliente';
  texto: string;
  hora: string;
}

@Component({
  selector: 'app-mensajeria',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mensajeria.component.html',
  styleUrl: './mensajeria.component.scss'
})
export class MensajeriaComponent {
  conversaciones: Conversacion[] = [
    { cliente: 'Sandra López', empresa: 'Grupo Alta Vista', ultimoMensaje: 'Perfecto, quedamos así.', hora: '09:41', noLeidos: 0 },
    { cliente: 'Pedro Cruz', empresa: 'Distribuidora Norte', ultimoMensaje: '¿Me pueden enviar la cotización?', hora: '08:58', noLeidos: 2 },
    { cliente: 'Diana Reyes', empresa: 'Comercial San Rafael', ultimoMensaje: 'Ya fue contactada anteriormente', hora: 'Ayer', noLeidos: 0, advertencia: true },
  ];

  activa = this.conversaciones[0];

  mensajes: Mensaje[] = [
    { autor: 'cliente', texto: 'Hola, buenos días. Quería consultar sobre la propuesta.', hora: '09:20' },
    { autor: 'yo', texto: 'Buenos días Sandra, con gusto. Te comparto el detalle en unos minutos.', hora: '09:25' },
    { autor: 'cliente', texto: 'Perfecto, quedamos así.', hora: '09:41' },
  ];

  nuevoMensaje = '';

  seleccionar(c: Conversacion): void {
    this.activa = c;
  }

  enviar(): void {
    if (!this.nuevoMensaje.trim()) return;
    this.mensajes.push({ autor: 'yo', texto: this.nuevoMensaje, hora: 'Ahora' });
    this.nuevoMensaje = '';
  }
}

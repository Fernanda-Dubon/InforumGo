import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClientesService } from '../../../../core/clientes.service';
import { InteraccionesService } from '../../../../core/interacciones.service';
import { SeguimientosService } from '../../../../core/seguimientos.service';
import { AuthService } from '../../../../core/auth.service';
import { Cliente } from '../../../../core/models/cliente.model';
import { Interaccion } from '../../../../core/models/interaccion.model';
import { Seguimiento } from '../../../../core/models/seguimiento.model';
import { FechaHora12Component } from '../../../../shared/fecha-hora-12/fecha-hora-12.component';

@Component({
  selector: 'app-cliente-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FechaHora12Component],
  templateUrl: './cliente-detalle.component.html',
  styleUrl: './cliente-detalle.component.scss'
})
export class ClienteDetalleComponent implements OnInit {
  cliente: Cliente | null = null;
  cargando = true;

  historial: Interaccion[] = [];
  cargandoHistorial = true;
  errorHistorial = '';

  seguimientos: Seguimiento[] = [];
  cargandoSeguimientos = true;

  // ---- Modal: Registrar interacción ----
  modalInteraccionAbierto = false;
  tipoInteraccion: 'Llamada' | 'WhatsApp' | 'Correo' | 'Reunión' = 'Llamada';
  notaInteraccion = '';
  nuevoEstado = '';
  guardandoInteraccion = false;
  errorModalInteraccion = '';

  // ---- Modal: Programar seguimiento ----
  modalSeguimientoAbierto = false;
  tipoSeguimiento: 'Llamada' | 'WhatsApp' | 'Correo' | 'Reunión' = 'Llamada';
  fechaSeguimiento = '';
  hoy = '';
  notaSeguimiento = '';
  guardandoSeguimiento = false;
  errorModalSeguimiento = '';

  readonly ESTADOS = ['Nuevo', 'Contactado', 'Interesado', 'Reunión Agendada', 'Seguimiento Pendiente', 'No Interesado'];

  constructor(
    private route: ActivatedRoute,
    private clientesService: ClientesService,
    private interaccionesService: InteraccionesService,
    private seguimientosService: SeguimientosService,
    private auth: AuthService
  ) {}

  get puedeRegistrarInteraccion(): boolean {
    return this.auth.tienePermiso('interacciones.crear');
  }

  get puedeProgramarSeguimiento(): boolean {
    return this.auth.tienePermiso('seguimientos.crear');
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.clientesService.obtener(id).subscribe({
      next: (data) => {
        this.cliente = data;
        this.cargando = false;
        this.cargarHistorial();
        this.cargarSeguimientos();
      },
      error: () => { this.cargando = false; }
    });
  }

  cargarHistorial(): void {
    if (!this.cliente) return;
    this.cargandoHistorial = true;
    this.errorHistorial = '';
    this.interaccionesService.listarPorCliente(this.cliente.id).subscribe({
      next: (data) => { this.historial = data; this.cargandoHistorial = false; },
      error: (err) => {
        this.cargandoHistorial = false;
        // Un 403 significa que sí puede haber interacciones registradas,
        // solo que este usuario no tiene permiso para verlas — no se debe
        // confundir con "no hay interacciones" (que sí implica que está vacío).
        if (err?.status === 403) {
          this.errorHistorial = err?.error?.mensaje || 'No tienes permiso para ver el historial de interacciones de este cliente';
        }
      }
    });
  }

  cargarSeguimientos(): void {
    if (!this.cliente) return;
    this.cargandoSeguimientos = true;
    this.seguimientosService.listarPorCliente(this.cliente.id).subscribe({
      next: (data) => { this.seguimientos = data; this.cargandoSeguimientos = false; },
      error: () => { this.cargandoSeguimientos = false; }
    });
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }

  badgeClaseEstado(estado: string): string {
    switch (estado) {
      case 'Nuevo': return 'neutral';
      case 'Contactado': return 'info';
      case 'Interesado': return 'success';
      case 'Reunión Agendada': return 'info';
      case 'Seguimiento Pendiente': return 'warning';
      case 'No Interesado': return 'danger';
      default: return 'neutral';
    }
  }

  iconoTipo(tipo: string): string {
    switch (tipo) {
      case 'Llamada': return 'bi-telephone';
      case 'WhatsApp': return 'bi-whatsapp';
      case 'Correo': return 'bi-envelope';
      case 'Reunión': return 'bi-people';
      default: return 'bi-chat-dots';
    }
  }

  // ---- Modal: Registrar interacción ----

  abrirModalInteraccion(): void {
    this.errorModalInteraccion = '';
    this.tipoInteraccion = 'Llamada';
    this.notaInteraccion = '';
    this.nuevoEstado = this.cliente?.estado || 'Nuevo';
    this.modalInteraccionAbierto = true;
  }

  cerrarModalInteraccion(): void {
    this.modalInteraccionAbierto = false;
  }

  guardarInteraccion(): void {
    if (!this.cliente) return;
    this.errorModalInteraccion = '';
    this.guardandoInteraccion = true;

    this.interaccionesService.crear({
      clienteId: this.cliente.id,
      tipo: this.tipoInteraccion,
      nota: this.notaInteraccion.trim() || undefined,
      estadoResultante: this.nuevoEstado || undefined
    }).subscribe({
      next: () => {
        this.guardandoInteraccion = false;
        this.modalInteraccionAbierto = false;
        if (this.cliente && this.nuevoEstado) {
          this.cliente.estado = this.nuevoEstado as Cliente['estado'];
        }
        this.cargarHistorial();
      },
      error: (err) => {
        this.guardandoInteraccion = false;
        this.errorModalInteraccion = err?.error?.mensaje || 'No se pudo registrar la interacción';
      }
    });
  }

  // ---- Modal: Programar seguimiento ----

  abrirModalSeguimiento(): void {
    this.errorModalSeguimiento = '';
    this.tipoSeguimiento = 'Llamada';
    this.fechaSeguimiento = '';
    this.notaSeguimiento = '';
    this.hoy = this.aDatetimeLocal(new Date().toISOString());
    this.modalSeguimientoAbierto = true;
  }
    private aDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  cerrarModalSeguimiento(): void {
    this.modalSeguimientoAbierto = false;
  }

  guardarSeguimiento(): void {
    if (!this.cliente) return;
    this.errorModalSeguimiento = '';

    if (!this.fechaSeguimiento) {
      this.errorModalSeguimiento = 'Debes indicar la fecha y hora del seguimiento';
      return;
    }
    if (this.fechaSeguimiento < this.hoy) {
      this.errorModalSeguimiento = 'No puedes programar un seguimiento en una fecha que ya pasó';
      return;
    }

    this.guardandoSeguimiento = true;

    this.seguimientosService.crear({
      clienteId: this.cliente.id,
      tipo: this.tipoSeguimiento,
      fechaProgramada: new Date(this.fechaSeguimiento).toISOString(),
      nota: this.notaSeguimiento.trim() || undefined
    }).subscribe({
      next: () => {
        this.guardandoSeguimiento = false;
        this.modalSeguimientoAbierto = false;
        this.cargarSeguimientos();
      },
      error: (err) => {
        this.guardandoSeguimiento = false;
        this.errorModalSeguimiento = err?.error?.mensaje || 'No se pudo programar el seguimiento';
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalInteraccionAbierto) this.cerrarModalInteraccion();
    if (this.modalSeguimientoAbierto) this.cerrarModalSeguimiento();
  }
}
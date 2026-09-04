import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClientesService } from '../../../../core/clientes.service';
import { InteraccionesService } from '../../../../core/interacciones.service';
import { AuthService } from '../../../../core/auth.service';
import { Cliente } from '../../../../core/models/cliente.model';
import { Interaccion } from '../../../../core/models/interaccion.model';

@Component({
  selector: 'app-cliente-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cliente-detalle.component.html',
  styleUrl: './cliente-detalle.component.scss'
})
export class ClienteDetalleComponent implements OnInit {
  cliente: Cliente | null = null;
  cargando = true;

  historial: Interaccion[] = [];
  cargandoHistorial = true;

  // ---- Modal: Registrar interacción ----
  modalAbierto = false;
  tipoInteraccion: 'Llamada' | 'WhatsApp' | 'Correo' | 'Reunión' = 'Llamada';
  notaInteraccion = '';
  nuevoEstado = '';
  guardandoInteraccion = false;
  errorModal = '';

  readonly ESTADOS = ['Nuevo', 'Contactado', 'Interesado', 'Reunión Agendada', 'Seguimiento Pendiente', 'No Interesado'];

  constructor(
    private route: ActivatedRoute,
    private clientesService: ClientesService,
    private interaccionesService: InteraccionesService,
    private auth: AuthService
  ) {}

  get puedeRegistrar(): boolean {
    return this.auth.tienePermiso('interacciones.crear');
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.clientesService.obtener(id).subscribe({
      next: (data) => {
        this.cliente = data;
        this.cargando = false;
        this.cargarHistorial();
      },
      error: () => { this.cargando = false; }
    });
  }

  cargarHistorial(): void {
    if (!this.cliente) return;
    this.cargandoHistorial = true;
    this.interaccionesService.listarPorCliente(this.cliente.id).subscribe({
      next: (data) => { this.historial = data; this.cargandoHistorial = false; },
      error: () => { this.cargandoHistorial = false; }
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

  // ---- Modal ----

  abrirModal(): void {
    this.errorModal = '';
    this.tipoInteraccion = 'Llamada';
    this.notaInteraccion = '';
    this.nuevoEstado = this.cliente?.estado || 'Nuevo';
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    this.modalAbierto = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalAbierto) this.cerrarModal();
  }

  guardarInteraccion(): void {
    if (!this.cliente) return;
    this.errorModal = '';
    this.guardandoInteraccion = true;

    this.interaccionesService.crear({
      clienteId: this.cliente.id,
      tipo: this.tipoInteraccion,
      nota: this.notaInteraccion.trim() || undefined,
      estadoResultante: this.nuevoEstado || undefined
    }).subscribe({
      next: () => {
        this.guardandoInteraccion = false;
        this.modalAbierto = false;
        if (this.cliente && this.nuevoEstado) {
          this.cliente.estado = this.nuevoEstado as Cliente['estado'];
        }
        this.cargarHistorial();
      },
      error: (err) => {
        this.guardandoInteraccion = false;
        this.errorModal = err?.error?.mensaje || 'No se pudo registrar la interacción';
      }
    });
  }
}
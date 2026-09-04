import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ClientesService } from '../../../../core/clientes.service';
import { SectoresService } from '../../../../core/sectores.service';
import { Sector } from '../../../../core/models/sector.model';

@Component({
  selector: 'app-cliente-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cliente-form.component.html',
  styleUrl: './cliente-form.component.scss'
})
export class ClienteFormComponent implements OnInit {
  esEdicion = false;
  clienteId: number | null = null;

  // ---- Campos del formulario ----
  nombreEmpresa = '';
  rubroId: number | null = null;
  direccion = '';
  nombreContacto = '';
  cargoContacto = '';
  telefono = '';
  correo = '';
  productoOfrecido = '';
  activo = true;

  sectores: Sector[] = [];

  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private clientesService: ClientesService,
    private sectoresService: SectoresService
  ) {}

  ngOnInit(): void {
    this.sectoresService.listar().subscribe({
      next: (data) => { this.sectores = data; },
      error: () => {}
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.clienteId = idParam ? Number(idParam) : null;

    if (this.esEdicion && this.clienteId) {
      this.clientesService.obtener(this.clienteId).subscribe({
        next: (c) => {
          this.nombreEmpresa = c.nombre_empresa;
          this.rubroId = c.rubro_id;
          this.direccion = c.direccion || '';
          this.nombreContacto = c.nombre_contacto;
          this.cargoContacto = c.cargo_contacto || '';
          this.telefono = c.telefono || '';
          this.correo = c.correo || '';
          this.productoOfrecido = c.producto_ofrecido || '';
          this.activo = !!c.activo;
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el cliente'; }
      });
    } else {
      this.cargando = false;
    }
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.nombreEmpresa.trim() || !this.nombreContacto.trim()) {
      this.errorMensaje = 'El nombre de la empresa y el nombre del contacto son obligatorios';
      return;
    }

    this.guardando = true;

    const payload = {
      nombreEmpresa: this.nombreEmpresa.trim(),
      rubroId: this.rubroId || undefined,
      direccion: this.direccion.trim() || undefined,
      nombreContacto: this.nombreContacto.trim(),
      cargoContacto: this.cargoContacto.trim() || undefined,
      telefono: this.telefono.trim() || undefined,
      correo: this.correo.trim() || undefined,
      productoOfrecido: this.productoOfrecido.trim() || undefined
    };

    if (this.esEdicion && this.clienteId) {
      this.clientesService.actualizar(this.clienteId, payload).subscribe({
        next: () => {
          this.clientesService.actualizarEstado(this.clienteId!, this.activo).subscribe();
          this.router.navigate(['/comercial/clientes']);
        },
        error: (err) => this.manejarError(err)
      });
    } else {
      this.clientesService.crear(payload).subscribe({
        next: () => this.router.navigate(['/comercial/clientes']),
        error: (err) => this.manejarError(err)
      });
    }
  }

  private manejarError(err: any): void {
    this.guardando = false;
    this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar el cliente';
  }
}
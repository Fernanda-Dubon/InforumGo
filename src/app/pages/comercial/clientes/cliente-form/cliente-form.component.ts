import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ClientesService } from '../../../../core/clientes.service';
import { SectoresService } from '../../../../core/sectores.service';
import { Sector } from '../../../../core/models/sector.model';
import { AuthService } from '../../../../core/auth.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { MascaraDirective } from '../../../../shared/mascara/mascara.directive';

@Component({
  selector: 'app-cliente-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MascaraDirective],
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
  cargoSeleccionado = '';
  cargoContacto = '';
  telefono = '';
  correo = '';
  productoSeleccionado = '';
  productoOfrecido = '';
  activo = true;

  readonly CARGOS = ['Gerente General', 'Jefe de Operaciones', 'Jefe de IT', 'Finanzas', 'Ventas', 'Otro'];
  readonly PRODUCTOS = ['SAP', 'Lynx', 'Mobily', 'Horas consultoría', 'Otro'];

  sectores: Sector[] = [];

  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private clientesService: ClientesService,
    private sectoresService: SectoresService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {}

  get puedeCambiarEstado(): boolean {
    return this.auth.tienePermiso('clientes.activar') || this.auth.tienePermiso('clientes.inactivar');
  }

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

          // Si el valor guardado coincide con una opción fija, se selecciona
          // esa. Si no coincide con ninguna (texto libre de antes de este
          // cambio), se selecciona "Otro" y se muestra tal cual en el campo.
          if (c.cargo_contacto && this.CARGOS.includes(c.cargo_contacto)) {
            this.cargoSeleccionado = c.cargo_contacto;
            this.cargoContacto = c.cargo_contacto;
          } else if (c.cargo_contacto) {
            this.cargoSeleccionado = 'Otro';
            this.cargoContacto = c.cargo_contacto;
          } else {
            this.cargoSeleccionado = '';
            this.cargoContacto = '';
          }

          this.telefono = c.telefono || '';
          this.correo = c.correo || '';
          
          if(c.producto_ofrecido && this.PRODUCTOS.includes(c.producto_ofrecido)){
            this.productoSeleccionado = c.producto_ofrecido;
            this.productoOfrecido = c.producto_ofrecido;
          }else if (c.producto_ofrecido){
            this.productoSeleccionado = 'Otro';
            this.productoOfrecido = c.producto_ofrecido;
          }else{
            this.productoSeleccionado = '';
            this.productoOfrecido = '';
          }

          this.activo = !!c.activo;
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el cliente'; }
      });
    } else {
      this.cargando = false;
    }
  }

  onCargoChange(): void {
    if (this.cargoSeleccionado !== 'Otro') {
      this.cargoContacto = this.cargoSeleccionado;
    } else {
      this.cargoContacto = ''; // se limpia para que escriban uno nuevo
    }
  }

  onProductoChange(): void {
  if (this.productoSeleccionado !== 'Otro') {
    this.productoOfrecido = this.productoSeleccionado;
  } else {
    this.productoOfrecido = '';
  }
}

  guardar(): void {
    this.errorMensaje = '';

    if (!this.nombreEmpresa.trim() || !this.rubroId || !this.nombreContacto.trim() || !this.correo.trim()) {
      this.errorMensaje = 'La empresa, el rubro, el nombre del contacto y el correo son obligatorios';
      return;
    }

    // Formato estandarizado (igual que en empleados): +504 9999-8888
    if (this.telefono.trim() && !/^\+504 \d{4}-\d{4}$/.test(this.telefono.trim())) {
      this.errorMensaje = 'El teléfono debe tener el formato +504 9999-8888';
      return;
    }

    if (this.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correo.trim())) {
      this.errorMensaje = 'El correo electrónico no es válido';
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
          if (this.puedeCambiarEstado) {
            this.clientesService.actualizarEstado(this.clienteId!, this.activo).subscribe({
              error: (err) => {
                this.alertDialog.alerta(
                  err?.error?.mensaje || 'Los demás datos del cliente se guardaron, pero no se pudo cambiar su estado (activo/inactivo) porque no tienes ese permiso.'
                );
              }
            });
          }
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
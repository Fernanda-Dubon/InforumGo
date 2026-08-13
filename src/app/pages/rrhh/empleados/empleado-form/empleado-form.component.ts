import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmpleadosService } from '../../../../core/empleados.service';
import { DepartamentosService } from '../../../../core/departamentos.service';
import { PuestosService } from '../../../../core/puestos.service';
import { Departamento, Puesto, Genero, EstadoCivil } from '../../../../core/models/empleado.model';

@Component({
  selector: 'app-empleado-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './empleado-form.component.html',
  styleUrl: './empleado-form.component.scss'
})
export class EmpleadoFormComponent implements OnInit {
  esEdicion = false;
  empleadoId: number | null = null;

  // ---- Campos del formulario ----
  codigo = '';
  nombreCompleto = '';
  identidad = '';
  correo = '';
  telefono = '';
  fechaNacimiento = '';
  genero: Genero | '' = '';
  estadoCivil: EstadoCivil | '' = '';
  departamentoId: number | null = null;
  puestoId: number | null = null;
  fechaIngreso = '';
  direccion = '';
  activo = true;

  departamentos: Departamento[] = [];
  puestosFiltrados: Puesto[] = [];

  cargando = true;
  guardando = false;
  errorMensaje = '';

  readonly generos: Genero[] = ['Masculino', 'Femenino'];
  readonly estadosCiviles: EstadoCivil[] = ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Unión libre'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private empleadosService: EmpleadosService,
    private departamentosService: DepartamentosService,
    private puestosService: PuestosService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.empleadoId = idParam ? Number(idParam) : null;

    this.departamentosService.listar().subscribe({
      next: (data) => {
        this.departamentos = data;
        if (this.esEdicion && this.empleadoId) {
          this.cargarEmpleadoExistente(this.empleadoId);
        } else {
          this.cargando = false;
        }
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudieron cargar los departamentos'; }
    });
  }

  cargarEmpleadoExistente(id: number): void {
    this.empleadosService.obtener(id).subscribe({
      next: (emp) => {
        this.codigo = emp.codigo;
        this.nombreCompleto = emp.nombre_completo;
        this.identidad = emp.identidad;
        this.correo = emp.correo || '';
        this.telefono = emp.telefono || '';
        this.fechaNacimiento = emp.fecha_nacimiento ? emp.fecha_nacimiento.substring(0, 10) : '';
        this.genero = emp.genero;
        this.estadoCivil = emp.estado_civil;
        this.departamentoId = emp.departamento_id;
        this.fechaIngreso = emp.fecha_ingreso.substring(0, 10);
        this.direccion = emp.direccion || '';
        this.activo = !!emp.activo;

        this.onDepartamentoChange(() => {
          this.puestoId = emp.puesto_id; // se asigna después de cargar la lista filtrada
        });

        this.cargando = false;
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el empleado'; }
    });
  }

  onDepartamentoChange(callback?: () => void): void {
    if (!this.departamentoId) {
      this.puestosFiltrados = [];
      this.puestoId = null;
      return;
    }

    this.puestosService.listarPorDepartamento(this.departamentoId).subscribe({
      next: (data) => {
        this.puestosFiltrados = data;
        if (callback) callback();
        else this.puestoId = null; // si el usuario cambió de depto manualmente, reinicia el puesto
      }
    });
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.codigo.trim() || !this.nombreCompleto.trim() || !this.identidad.trim() ||
        !this.genero || !this.estadoCivil || !this.departamentoId || !this.puestoId || !this.fechaIngreso) {
      this.errorMensaje = 'Completa todos los campos obligatorios';
      return;
    }

    this.guardando = true;

    const payload = {
      codigo: this.codigo.trim(),
      nombreCompleto: this.nombreCompleto.trim(),
      identidad: this.identidad.trim(),
      correo: this.correo.trim() || undefined,
      telefono: this.telefono.trim() || undefined,
      fechaNacimiento: this.fechaNacimiento || undefined,
      genero: this.genero as Genero,
      estadoCivil: this.estadoCivil as EstadoCivil,
      departamentoId: this.departamentoId,
      puestoId: this.puestoId,
      fechaIngreso: this.fechaIngreso,
      direccion: this.direccion.trim() || undefined
    };

    if (this.esEdicion && this.empleadoId) {
      this.empleadosService.actualizar(this.empleadoId, payload).subscribe({
        next: () => {
          this.empleadosService.actualizarEstado(this.empleadoId!, this.activo).subscribe();
          this.router.navigate(['/rrhh/empleados']);
        },
        error: (err) => this.manejarError(err)
      });
    } else {
      this.empleadosService.crear(payload).subscribe({
        next: () => this.router.navigate(['/rrhh/empleados']),
        error: (err) => this.manejarError(err)
      });
    }
  }

  private manejarError(err: any): void {
    this.guardando = false;
    this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar el empleado';
  }
}
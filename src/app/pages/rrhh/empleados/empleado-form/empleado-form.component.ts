import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; //Permite trabajar con formularios ngmodel
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmpleadosService } from '../../../../core/empleados.service';
import { DepartamentosService } from '../../../../core/departamentos.service';
import { PuestosService } from '../../../../core/puestos.service';
import { Departamento, Puesto, Genero, EstadoCivil, TipoEmpleado } from '../../../../core/models/empleado.model';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { AuthService } from '../../../../core/auth.service';
import { MascaraDirective } from '../../../../shared/mascara/mascara.directive';
import { cambiarPaisTelefono, ejemploTelefono, Pais, PAISES, PAIS_POR_DEFECTO, regexTelefono } from '../../../../core/formato-campos';

@Component({
  selector: 'app-empleado-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MascaraDirective],
  templateUrl: './empleado-form.component.html',
  styleUrl: './empleado-form.component.scss'
})
export class EmpleadoFormComponent implements OnInit {
  esEdicion = false; //indica si el form se está editando o no, si encuentra un id en el url
  empleadoId: number | null = null; //Almacena el id del empleado con valor null o number

  // ---- Campos del formulario ----
  codigo = '';
  nombreCompleto = '';
  identidad = '';
  pais: Pais = PAIS_POR_DEFECTO; // define el código del teléfono: Honduras (+504) o Guatemala (+502)
  correo = '';
  telefono = '';
  fechaNacimiento = '';
  genero: Genero | '' = '';
  estadoCivil: EstadoCivil | '' = '';
  departamentoId: number | null = null; //Guarda el id del departamento
  puestoId: number | null = null; //Guarda el id del puesto
  tipoEmpleado: TipoEmpleado | '' = ''; // planilla o servicio (define sus días de vacaciones)
  fechaIngreso = '';
  direccion = '';
  activo = true;

  departamentos: Departamento[] = []; // arreglo dónde se almacena todos los departamentos
  puestosFiltrados: Puesto[] = []; //arreglo dónde se almacen solo los puestos del departamento.

  cargando = true; //Indica que el componente está cargando información.
  guardando = false;
  errorMensaje = '';
  mostrarExito = false;
  codigoAsignado = '';

  //readonly significa que la referencia no debe modificarse
  readonly paises: Pais[] = PAISES;
  readonly generos: Genero[] = ['Masculino', 'Femenino']; // crea una lista de opciones
  readonly tiposEmpleado: { valor: TipoEmpleado; texto: string }[] = [
    { valor: 'planilla', texto: 'Planilla' },
    { valor: 'servicio', texto: 'Servicio' }
  ];
  readonly estadosCiviles: EstadoCivil[] = ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Unión libre'];

  constructor( //Constructor que recibe los servicios que el componente requiere
    private route: ActivatedRoute,
    private router: Router,
    private empleadosService: EmpleadosService,
    private departamentosService: DepartamentosService,
    private puestosService: PuestosService,
    private alertDialog: AlertDialogService,
    private auth: AuthService
  ) {}

  get puedeCambiarEstado(): boolean {
    return this.auth.tienePermiso('empleados.activar') || this.auth.tienePermiso('empleados.inactivar');
  }

  /** Ejemplo del teléfono según el país, p. ej. +504 9999-8888 o +502 9999-8888 */
  get ejemploTelefono(): string {
    return ejemploTelefono(this.pais);
  }

  /** Al cambiar de país, el teléfono que ya se escribió cambia su código (+504 <-> +502) y conserva los dígitos. */
  cambiarPais(nuevo: Pais): void {
    this.telefono = cambiarPaisTelefono(this.telefono, this.pais, nuevo);
    this.pais = nuevo;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id'); //Busca el parámetro id en la URL.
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
        this.pais = emp.pais || PAIS_POR_DEFECTO;
        this.correo = emp.correo || '';
        this.telefono = emp.telefono || '';
        this.fechaNacimiento = emp.fecha_nacimiento ? emp.fecha_nacimiento.substring(0, 10) : '';
        this.genero = emp.genero;
        this.estadoCivil = emp.estado_civil;
        this.departamentoId = emp.departamento_id;
        this.tipoEmpleado = emp.tipo_empleado;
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

    if (!this.nombreCompleto.trim() || !this.identidad.trim() || !this.pais ||
        !this.genero || !this.estadoCivil || !this.departamentoId || !this.puestoId || !this.tipoEmpleado || !this.fechaIngreso) {
      this.errorMensaje = 'Completa todos los campos obligatorios';
      return;
    }

    // Formatos estandarizados: identidad 1111-2222-33333 (igual en ambos países)
    // y teléfono +504 9999-8888 (Honduras) o +502 9999-8888 (Guatemala)
    if (!/^\d{4}-\d{4}-\d{5}$/.test(this.identidad.trim())) {
      this.alertDialog.alerta('La identidad debe tener el formato 1111-2222-33333');
      return;
    }

    if (this.telefono.trim() && !regexTelefono(this.pais).test(this.telefono.trim())) {
      this.alertDialog.alerta(`El teléfono debe tener el formato ${this.ejemploTelefono}`);
      return;
    }

    if (this.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correo.trim())) {
      this.errorMensaje = 'El correo electrónico no es válido';
      return;
    }

    this.guardando = true;
    
    const payload: any = {
      nombreCompleto: this.nombreCompleto.trim(),
      identidad: this.identidad.trim(),
      pais: this.pais,
      correo: this.correo.trim() || undefined,
      telefono: this.telefono.trim() || undefined,
      fechaNacimiento: this.fechaNacimiento || undefined,
      genero: this.genero as Genero,
      estadoCivil: this.estadoCivil as EstadoCivil,
      departamentoId: this.departamentoId,
      puestoId: this.puestoId,
      tipoEmpleado: this.tipoEmpleado as TipoEmpleado,
      fechaIngreso: this.fechaIngreso,
      direccion: this.direccion.trim() || undefined
    };

    if (this.esEdicion) {
      payload.codigo = this.codigo.trim();
    }
    if (this.esEdicion && this.empleadoId) {
            this.empleadosService.actualizar(this.empleadoId, payload).subscribe({
        next: () => {
          if (this.puedeCambiarEstado) {
            this.empleadosService.actualizarEstado(this.empleadoId!, this.activo).subscribe({
              error: (err) => {
                this.alertDialog.alerta(
                  err?.error?.mensaje || 'Los demás datos del empleado se guardaron, pero no se pudo cambiar su estado (activo/inactivo) porque no tienes ese permiso.'
                );
              }
            });
          }
          this.router.navigate(['/rrhh/empleados']);
        },
        error: (err) => this.manejarError(err)
      });
      } else {
        this.empleadosService.crear(payload).subscribe({
          next: (res: any) => {
            this.guardando = false;
            this.codigoAsignado = res.codigo;
            this.mostrarExito = true;
          },
          error: (err) => this.manejarError(err)
        });
      }
  }

  private manejarError(err: any): void {
    this.guardando = false;
    this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar el empleado';
  }
  aceptarExito(): void {
    this.mostrarExito = false;
    this.router.navigate(['/rrhh/empleados']);
  }
}
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { PerfilEmpleado } from '../../../../core/models/solicitud-permiso.model';
import { TipoIncapacidad } from '../../../../core/models/incapacidad.model';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { CopiarAComponent } from '../../../../shared/copiar-a/copiar-a.component';
import { FeriadosService } from '../../../../core/feriados.service';
import { esFinDeSemana, MENSAJE_FIN_DE_SEMANA , errorFeriado, mapaFeriados, FeriadosPorFecha } from '../../../../core/dia-laboral';

const TIPOS_ACEPTADOS = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const TAMANO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB, debe coincidir con el límite del backend

@Component({
  selector: 'app-incapacidad-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CopiarAComponent],
  templateUrl: './incapacidad-form.component.html',
  styleUrl: './incapacidad-form.component.scss'
})
export class IncapacidadFormComponent implements OnInit {
  perfil: PerfilEmpleado | null = null;

  tiposIncapacidad: TipoIncapacidad[] = ['Enfermedad', 'Accidente laboral', 'Accidente externo', 'Maternidad', 'Otro'];

  tipoIncapacidad: TipoIncapacidad | '' = '';
  tipoOtro = '';   // se escribe cuando el tipo es "Otro"
  numeroIncapacidad = '';
  fechaInicio = '';
  fechaFin = '';
  diagnostico = '';

  archivoSeleccionado: File | null = null;
  copiarA: number[] = [];   // personas a copiar en el correo (solo al crear)
  archivoNombreActual = ''; // solo informativo en edición, cuando aún no se elige uno nuevo

  // Fecha mínima seleccionable en los inputs type="date" (hoy, formato YYYY-MM-DD)
  hoy = new Date().toISOString().substring(0, 10);

  cargando = true;
  guardando = false;
  errorMensaje = '';
  feriadosPorFecha: FeriadosPorFecha = new Map(); // feriados registrados: no se puede solicitar para ellos
  readonly esFinDeSemana = esFinDeSemana; // para marcar las fechas de fin de semana en el formulario

  esEdicion = false;
  incapacidadId: number | null = null;

  constructor(
    private incapacidadesService: IncapacidadesService,
    private router: Router,
    private route: ActivatedRoute,
    private alertDialog: AlertDialogService,
    private feriadosService: FeriadosService
  ) {}

  ngOnInit(): void {
    this.feriadosService.listar().subscribe({ next: (d) => { this.feriadosPorFecha = mapaFeriados(d); }, error: () => {} });
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.incapacidadId = idParam ? Number(idParam) : null;

    if (this.esEdicion && this.incapacidadId) {
      this.incapacidadesService.obtener(this.incapacidadId).subscribe({
        next: (i) => {
          this.perfil = {
            id: i.empleado_id, nombre_completo: i.nombre_completo, codigo: i.codigo,
            departamento_id: 0, departamento_nombre: i.departamento_nombre,
            puesto_id: 0, puesto_nombre: i.puesto_nombre
          };
          this.tipoIncapacidad = i.tipo_incapacidad;
          this.tipoOtro = i.tipo_otro || '';
          this.numeroIncapacidad = i.numero_incapacidad;
          this.fechaInicio = i.fecha_inicio.substring(0, 10);
          this.fechaFin = i.fecha_fin.substring(0, 10);
          this.diagnostico = i.diagnostico;
          this.archivoNombreActual = i.archivo_nombre;
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar la incapacidad'; }
      });
    } else {
      this.incapacidadesService.miPerfilEmpleado().subscribe({
        next: (perfil) => { this.perfil = perfil; this.cargando = false; },
        error: (err) => {
          this.cargando = false;
          this.errorMensaje = err?.error?.mensaje || 'No se pudo cargar tu perfil de empleado';
        }
      });
    }
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.errorMensaje = '';

    if (archivo) {
      if (!TIPOS_ACEPTADOS.includes(archivo.type)) {
        this.errorMensaje = 'Solo se permiten archivos PDF, JPG o PNG';
        input.value = '';
        this.archivoSeleccionado = null;
        return;
      }
      if (archivo.size > TAMANO_MAX_BYTES) {
        this.errorMensaje = 'El archivo no puede pesar más de 5 MB';
        input.value = '';
        this.archivoSeleccionado = null;
        return;
      }
    }

    this.archivoSeleccionado = archivo;
  }

  onTipoChange(): void {
    if (this.tipoIncapacidad !== 'Otro') this.tipoOtro = ''; // el texto solo aplica con "Otro"
  }

  guardar(): void {
    this.errorMensaje = '';

    // El N.º de incapacidad es opcional
    if (!this.tipoIncapacidad || !this.fechaInicio || !this.fechaFin || !this.diagnostico.trim()) {
      this.errorMensaje = 'Todos los campos son obligatorios, excepto el N.º de incapacidad';
      return;
    }
    if (this.tipoIncapacidad === 'Otro' && !this.tipoOtro.trim()) {
      this.errorMensaje = 'Especifica el tipo de incapacidad';
      return;
    }
    if (this.fechaInicio < this.hoy) {
      this.errorMensaje = 'La fecha de inicio no puede ser anterior a hoy';
      return;
    }
    if (this.fechaFin < this.fechaInicio) {
      this.errorMensaje = 'La fecha fin no puede ser anterior a la fecha inicio';
      return;
    }
    if (esFinDeSemana(this.fechaInicio) || esFinDeSemana(this.fechaFin)) {
      this.errorMensaje = MENSAJE_FIN_DE_SEMANA;
      return;
    }
    const errorDeFeriado = errorFeriado(this.fechaInicio, this.fechaFin, this.feriadosPorFecha);
    if (errorDeFeriado) {
      this.errorMensaje = errorDeFeriado;
      return;
    }
    // En creación el archivo es obligatorio; en edición solo si quieres reemplazarlo.
    if (!this.esEdicion && !this.archivoSeleccionado) {
      this.errorMensaje = 'Debes adjuntar la evidencia de la incapacidad (PDF o imagen)';
      return;
    }

    this.guardando = true;
    const payload = {
      tipoIncapacidad: this.tipoIncapacidad,
      tipoOtro: this.tipoIncapacidad === 'Otro' ? this.tipoOtro.trim() : undefined,
      numeroIncapacidad: this.numeroIncapacidad.trim(),
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      diagnostico: this.diagnostico.trim(),
      evidencia: this.archivoSeleccionado,
      copiarA: !this.esEdicion && this.copiarA.length > 0 ? this.copiarA : undefined
    };

    const peticion = this.esEdicion && this.incapacidadId
      ? this.incapacidadesService.actualizar(this.incapacidadId, payload)
      : this.incapacidadesService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/rrhh/incapacidades']),
      error: (err) => {
        this.guardando = false;
        this.alertDialog.alerta(err?.error?.mensaje || 'Ocurrió un error al guardar');
      }
    });
  }
}
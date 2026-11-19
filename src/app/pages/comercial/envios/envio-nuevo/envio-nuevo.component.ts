import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlantillasService } from '../../../../core/plantillas.service';
import { EnviosService } from '../../../../core/envios.service';
import { Plantilla } from '../../../../core/models/plantilla.model';
import { DestinatarioDisponible } from '../../../../core/models/envio.model';
import { FechaHora12Component } from '../../../../shared/fecha-hora-12/fecha-hora-12.component';

@Component({
  selector: 'app-envio-nuevo',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FechaHora12Component],
  templateUrl: './envio-nuevo.component.html',
  styleUrl: './envio-nuevo.component.scss'
})
export class EnvioNuevoComponent implements OnInit {
  plantillas: Plantilla[] = [];
  plantillaId: number | null = null;

  /** La plantilla elegida (para avisar si lleva archivos adjuntos). */
  get plantillaSeleccionada(): Plantilla | undefined {
    return this.plantillas.find(p => p.id === this.plantillaId);
  }

  destinatarios: DestinatarioDisponible[] = [];
  seleccionados = new Set<number>();
  cargandoDestinatarios = false;

  forzarDuplicados = false;
  programarEnvio = false;
  fechaProgramada = '';
  hoy = '';

  guardando = false;
  errorMensaje = '';

  constructor(
    private plantillasService: PlantillasService,
    private enviosService: EnviosService,
    private router: Router
  ) {
    this.hoy = this.aDatetimeLocal(new Date().toISOString());
  }

  ngOnInit(): void {
    this.plantillasService.listar().subscribe({
      next: (data) => { this.plantillas = data.filter(p => p.activa); },
      error: () => {}
    });
  }

  private aDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  onCambiarPlantilla(): void {
    this.seleccionados.clear();
    this.destinatarios = [];
    if (!this.plantillaId) return;

    this.cargandoDestinatarios = true;
    this.enviosService.destinatariosDisponibles(this.plantillaId).subscribe({
      next: (data) => { this.destinatarios = data; this.cargandoDestinatarios = false; },
      error: () => { this.cargandoDestinatarios = false; }
    });
  }

  puedeSeleccionar(d: DestinatarioDisponible): boolean {
    return !d.yaRecibio || this.forzarDuplicados;
  }

  alternarSeleccion(d: DestinatarioDisponible): void {
    if (!this.puedeSeleccionar(d)) return;
    if (this.seleccionados.has(d.id)) {
      this.seleccionados.delete(d.id);
    } else {
      this.seleccionados.add(d.id);
    }
  }

  seleccionarTodosDisponibles(): void {
    this.destinatarios
      .filter(d => this.puedeSeleccionar(d))
      .forEach(d => this.seleccionados.add(d.id));
  }

  limpiarSeleccion(): void {
    this.seleccionados.clear();
  }

  get totalDisponibles(): number {
    return this.destinatarios.filter(d => !d.yaRecibio).length;
  }

  get totalYaRecibieron(): number {
    return this.destinatarios.filter(d => d.yaRecibio).length;
  }

  enviar(): void {
    this.errorMensaje = '';

    if (!this.plantillaId) {
      this.errorMensaje = 'Debes elegir una plantilla';
      return;
    }
    if (this.seleccionados.size === 0) {
      this.errorMensaje = 'Debes seleccionar al menos un cliente';
      return;
    }
    if (this.programarEnvio) {
      if (!this.fechaProgramada) {
        this.errorMensaje = 'Debes indicar la fecha del envío programado';
        return;
      }
      if (this.fechaProgramada < this.hoy) {
        this.errorMensaje = 'No puedes programar un envío en una fecha que ya pasó';
        return;
      }
    }

    this.guardando = true;

    this.enviosService.crear({
      plantillaId: this.plantillaId,
      clienteIds: Array.from(this.seleccionados),
      programadoPara: this.programarEnvio ? new Date(this.fechaProgramada).toISOString() : undefined,
      forzarDuplicados: this.forzarDuplicados
    }).subscribe({
      next: () => this.router.navigate(['/comercial/envios']),
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo crear el envío';
      }
    });
  }
}
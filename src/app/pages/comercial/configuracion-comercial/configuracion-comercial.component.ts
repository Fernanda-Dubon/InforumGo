import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfiguracionComercialService } from '../../../core/configuracion-comercial.service';

@Component({
  selector: 'app-configuracion-comercial',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './configuracion-comercial.component.html',
  styleUrl: './configuracion-comercial.component.scss'
})
export class ConfiguracionComercialComponent implements OnInit {
  dias: number = 15;
  cargando = true;
  guardando = false;
  mensajeExito = '';
  errorMensaje = '';

  constructor(private configuracionService: ConfiguracionComercialService) {}

  ngOnInit(): void {
    this.configuracionService.obtener().subscribe({
      next: (data) => {
        this.dias = data.dias_alerta_sin_seguimiento;
        this.cargando = false;
      },
      error: () => { this.cargando = false; }
    });
  }

  guardar(): void {
    this.errorMensaje = '';
    this.mensajeExito = '';

    if (!this.dias || this.dias < 1) {
      this.errorMensaje = 'El número de días debe ser mayor a 0';
      return;
    }

    this.guardando = true;
    this.configuracionService.actualizar(this.dias).subscribe({
      next: () => {
        this.guardando = false;
        this.mensajeExito = 'Configuración guardada correctamente';
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo guardar la configuración';
      }
    });
  }
}
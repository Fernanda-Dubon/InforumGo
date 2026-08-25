import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FeriadosService } from '../../../core/feriados.service';
import { Feriado } from '../../../core/models/feriado.model';

@Component({
  selector: 'app-feriados',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './feriados.component.html',
  styleUrl: './feriados.component.scss'
})
export class FeriadosComponent implements OnInit {
  feriados: Feriado[] = [];
  cargando = true;

  nuevaFecha = '';
  nuevoNombre = '';
  guardando = false;
  errorMensaje = '';

  constructor(private feriadosService: FeriadosService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.feriadosService.listar().subscribe({
      next: (data) => { this.feriados = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  agregar(): void {
    this.errorMensaje = '';
    if (!this.nuevaFecha || !this.nuevoNombre.trim()) {
      this.errorMensaje = 'La fecha y el nombre son obligatorios';
      return;
    }

    this.guardando = true;
    this.feriadosService.crear(this.nuevaFecha, this.nuevoNombre.trim()).subscribe({
      next: () => {
        this.guardando = false;
        this.nuevaFecha = '';
        this.nuevoNombre = '';
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo agregar el feriado';
      }
    });
  }

  eliminar(f: Feriado): void {
    if (!confirm(`¿Eliminar el feriado "${f.nombre}"?`)) return;
    this.feriadosService.eliminar(f.id).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo eliminar')
    });
  }
}
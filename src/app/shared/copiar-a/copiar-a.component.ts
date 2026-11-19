import { Component, ElementRef, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidatoCopia, CopiasService } from '../../core/copias.service';

/**
 * Selector "Copiar a" de los formularios de permiso, incapacidad y vacaciones.
 * La persona elige a quién copiar en el correo de la solicitud; los copiados podrán ver esa solicitud (solo lectura).
 * Devuelve la lista de ids de usuario con `[(seleccion)]`.
 */
@Component({
  selector: 'app-copiar-a',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './copiar-a.component.html',
  styleUrl: './copiar-a.component.scss'
})
export class CopiarAComponent implements OnInit {
  /** Máximo de personas (el mismo límite que valida el backend). */
  static readonly MAXIMO = 20;

  @Input() seleccion: number[] = [];
  @Output() seleccionChange = new EventEmitter<number[]>();

  candidatos: CandidatoCopia[] = [];
  cargando = true;
  errorCarga = false;
  busqueda = '';
  abierto = false;
  readonly maximo = CopiarAComponent.MAXIMO;

  constructor(private copiasService: CopiasService, private el: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    this.copiasService.candidatos().subscribe({
      next: (lista) => { this.candidatos = lista; this.cargando = false; },
      error: () => { this.cargando = false; this.errorCarga = true; }
    });
  }

  /** Personas elegidas, en el orden en que se eligieron. */
  get elegidos(): CandidatoCopia[] {
    return this.seleccion
      .map(id => this.candidatos.find(c => c.id === id))
      .filter((c): c is CandidatoCopia => !!c);
  }

  /** Personas que aún se pueden elegir y coinciden con lo escrito (nombre, departamento o puesto). */
  get disponibles(): CandidatoCopia[] {
    const texto = this.busqueda.trim().toLowerCase();
    return this.candidatos
      .filter(c => !this.seleccion.includes(c.id))
      .filter(c => !texto || [c.nombre, c.departamento_nombre, c.puesto_nombre].some(v => (v || '').toLowerCase().includes(texto)));
  }

  get llegoAlMaximo(): boolean {
    return this.seleccion.length >= this.maximo;
  }

  agregar(c: CandidatoCopia): void {
    if (this.llegoAlMaximo || this.seleccion.includes(c.id)) return;
    this.emitir([...this.seleccion, c.id]);
    this.busqueda = '';
  }

  quitar(id: number): void {
    this.emitir(this.seleccion.filter(x => x !== id));
  }

  /** Cierra la lista al hacer clic fuera del selector. */
  @HostListener('document:click', ['$event'])
  clicFuera(evento: Event): void {
    if (this.abierto && !this.el.nativeElement.contains(evento.target as Node)) this.abierto = false;
  }

  private emitir(nueva: number[]): void {
    this.seleccion = nueva;
    this.seleccionChange.emit(nueva);
  }
}

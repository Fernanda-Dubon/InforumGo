import { Injectable, NgZone } from '@angular/core';
import { AuthService } from './auth.service';

/**
 * Cierra la sesión cuando la persona lleva 15 minutos sin usar la aplicación (sin mover el mouse,
 * tocar la pantalla, escribir ni hacer scroll).
 *
 * La última actividad se guarda en localStorage para que varias pestañas abiertas cuenten como una sola:
 * si se usa cualquiera de ellas, ninguna se cierra. Además se revisa al volver a la pestaña o despertar el
 * equipo, porque el navegador pausa los temporizadores de las pestañas ocultas.
 */
@Injectable({ providedIn: 'root' })
export class InactividadService {
  /** Tiempo sin actividad antes de cerrar la sesión (15 minutos). */
  tiempoMs = 15 * 60 * 1000;

  private readonly CLAVE = 'ultimaActividad';
  private readonly EVENTOS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click', 'wheel'];
  private readonly REVISAR_CADA_MS = 15 * 1000;
  private readonly GUARDAR_CADA_MS = 5 * 1000;

  private ultima = Date.now();
  private ultimoGuardado = 0;
  private intervalo: ReturnType<typeof setInterval> | null = null;
  private activo = false;

  private readonly alActividad = () => this.registrarActividad();
  private readonly alVolver = () => { if (document.visibilityState === 'visible') this.revisar(); };

  constructor(private auth: AuthService, private zone: NgZone) {}

  /** Empieza a vigilar (si ya estaba vigilando no hace nada). Se llama cuando hay una sesión iniciada. */
  iniciar(): void {
    if (this.activo) return;
    this.activo = true;

    // Sesión que quedó guardada de antes (con el navegador cerrado no hay temporizador): si ya pasó el tiempo, se cierra.
    const guardada = this.leerGuardada();
    if (guardada > 0 && Date.now() - guardada >= this.tiempoMs) {
      this.detener();
      this.zone.run(() => this.auth.cerrarPorInactividad());
      return;
    }

    this.registrarActividad(true);

    // Fuera de Angular: mover el mouse no debe disparar la detección de cambios cada vez.
    this.zone.runOutsideAngular(() => {
      this.EVENTOS.forEach(e => window.addEventListener(e, this.alActividad, { passive: true, capture: true }));
      document.addEventListener('visibilitychange', this.alVolver);
      window.addEventListener('focus', this.alVolver);
      this.intervalo = setInterval(() => this.revisar(), this.REVISAR_CADA_MS);
    });
  }

  /** Deja de vigilar (al cerrar sesión). */
  detener(): void {
    if (!this.activo) return;
    this.activo = false;
    this.EVENTOS.forEach(e => window.removeEventListener(e, this.alActividad, { capture: true }));
    document.removeEventListener('visibilitychange', this.alVolver);
    window.removeEventListener('focus', this.alVolver);
    if (this.intervalo) clearInterval(this.intervalo);
    this.intervalo = null;
  }

  /** Revisa si ya pasó el tiempo sin actividad y, si es así, cierra la sesión. */
  revisar(): void {
    if (!this.activo) return;
    if (!this.auth.estaAutenticado()) { this.detener(); return; }

    const ultimaGlobal = Math.max(this.ultima, this.leerGuardada());
    if (Date.now() - ultimaGlobal >= this.tiempoMs) {
      this.detener();
      this.zone.run(() => this.auth.cerrarPorInactividad());
    }
  }

  private registrarActividad(forzar = false): void {
    const ahora = Date.now();
    this.ultima = ahora;
    // Se guarda como máximo cada pocos segundos (no en cada movimiento del mouse)
    if (forzar || ahora - this.ultimoGuardado >= this.GUARDAR_CADA_MS) {
      this.ultimoGuardado = ahora;
      try { localStorage.setItem(this.CLAVE, String(ahora)); } catch { /* sin almacenamiento: se usa solo la memoria */ }
    }
  }

  private leerGuardada(): number {
    try { return Number(localStorage.getItem(this.CLAVE)) || 0; } catch { return 0; }
  }
}

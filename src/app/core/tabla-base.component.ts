import { Directive, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Base para las pantallas de listado que usan DataTables.
 *
 * Concentra el ciclo destruir/volver a crear la tabla, que tiene dos trampas:
 *
 * 1. DataTables lee las filas directamente del <tbody>, así que hay que
 *    dispararlo cuando Angular ya las pintó. De ahí los dos setTimeout.
 * 2. DataTableDirective.ngOnDestroy llama dtTrigger.unsubscribe(), lo que deja
 *    el Subject inservible. Reutilizarlo hace que el segundo render lance
 *    ObjectUnsubscribedError y la tabla salga sin buscador ni botones, por eso
 *    se crea un Subject nuevo en cada render.
 *
 * Uso en la plantilla:
 *   <table datatable [dtOptions]="dtOptions" [dtTrigger]="dtTrigger"
 *          *ngIf="mostrarTabla" class="tz-table table w-100">
 */
@Directive()
export abstract class TablaBaseComponent implements OnDestroy {
  dtOptions: any = {};
  dtTrigger: Subject<any> = new Subject<any>();
  mostrarTabla = false;

  protected destruido = false;

  ngOnDestroy(): void {
    this.destruido = true;
    // La directiva de angular-datatables ya pudo haber cerrado el Subject.
    if (!this.dtTrigger.closed) {
      this.dtTrigger.complete();
    }
  }

  /** Vuelve a montar la tabla con las filas que haya en ese momento. */
  protected renderizarTabla(): void {
    this.mostrarTabla = false;

    setTimeout(() => {
      if (this.destruido) return;

      this.dtTrigger = new Subject<any>();
      this.mostrarTabla = true;

      setTimeout(() => {
        if (this.destruido || this.dtTrigger.closed) return;
        this.dtTrigger.next(null);
      });
    });
  }
}

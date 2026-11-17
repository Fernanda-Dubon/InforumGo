import { DT_LANG_ES } from './datatables-lang';

/**
 * Limpia el HTML de una celda antes de exportarla.
 *
 * Varias celdas del sistema traen varios <div> (nombre + código + puesto).
 * Sin esto quedarian pegados en un solo texto ilegible dentro del PDF.
 */
function limpiarCelda(data: any): any {
  if (typeof data !== 'string') return data;
  return data
    .replace(/<\/(div|p|tr)>/gi, ' · ')
    .replace(/<br\s*\/?>/gi, ' · ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s*·\s*$/, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface OpcionesTabla {
  /** Título que encabeza el PDF y el Excel exportados (también es el nombre de la hoja de Excel). */
  titulo: string;
  /** Orden inicial. Por defecto: primera columna ascendente. */
  orden?: any[][];
  /** columnDefs adicionales (anchos, alineación, etc.). */
  columnDefs?: any[];
  /** Registros por página. Por defecto 10. */
  pageLength?: number;
  /**
   * false cuando la última columna NO es de acciones, para que siga siendo
   * ordenable, buscable y salga en las exportaciones.
   */
  ultimaColumnaEsAcciones?: boolean;
  /** Orientación del PDF. 'landscape' para tablas anchas. */
  orientacionPdf?: 'portrait' | 'landscape';
}

/**
 * Configuración compartida por todas las tablas del sistema: paginación,
 * buscador, selector de registros y botones de exportación, todo en español.
 *
 * El idioma va como objeto local a propósito. Con `language.url` DataTables
 * espera la respuesta del CDN antes de leer las filas del <tbody> y la tabla
 * puede quedar vacía; ver el comentario de datatables-lang.ts.
 */
// Excel limita el nombre de la hoja a 31 caracteres y no admite  [ ] : * ? / \
function nombreHoja(titulo: string): string {
  return titulo.replace(/[\[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Datos';
}

export function crearDtOptions(op: OpcionesTabla): any {
  const acciones = op.ultimaColumnaEsAcciones !== false;

  const exportOptions = {
    // La columna de acciones sólo tiene botones: no aporta nada al exportar.
    columns: acciones ? ':not(:last-child)' : '',
    format: { body: limpiarCelda }
  };

  return {
    autoWidth: false,
    pagingType: 'full_numbers',
    pageLength: op.pageLength ?? 10,
    lengthMenu: [5, 10, 25, 50],
    order: op.orden ?? [[0, 'asc']],
    language: DT_LANG_ES,
    columnDefs: [
      ...(acciones ? [{ targets: -1, orderable: false, searchable: false }] : []),
      ...(op.columnDefs ?? [])
    ],
    dom: '<"d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3"Bf>rt' +
         '<"d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3"lip>',
    buttons: [
      {
        extend: 'copyHtml5',
        text: '<i class="bi bi-clipboard"></i> Copiar',
        className: 'btn-tz-ghost btn-sm',
        exportOptions
      },
      {
        extend: 'excelHtml5',
        text: '<i class="bi bi-file-earmark-excel"></i> Excel',
        className: 'btn-tz-ghost btn-sm',
        title: op.titulo,
        sheetName: nombreHoja(op.titulo),
        exportOptions
      },
      {
        extend: 'pdfHtml5',
        text: '<i class="bi bi-file-earmark-pdf"></i> PDF',
        className: 'btn-tz-ghost btn-sm',
        orientation: op.orientacionPdf ?? 'portrait',
        title: op.titulo,
        exportOptions
      }
    ]
  };
}

import { Plantilla } from './models/plantilla.model';
import { horaAmPm } from './formato-hora';

/**
 * PDF de una plantilla de correo "como tal": nombre, asunto, estado, quién la creó, el cuerpo tal cual
 * (con sus {{campos}}) y la lista de archivos adjuntos. Sin Angular, para poder probarlo por separado.
 */

const AZUL = '#082A49';
const NARANJA = '#F59F11';
const GRIS = '#69727D';

export interface MetaPlantillaPdf {
  usuario?: string;
  /** Fecha y hora de generación (texto ya formateado). */
  generado: string;
}

function tipoArchivo(mime: string): string {
  if (mime === 'application/pdf') return 'PDF';
  if (mime.startsWith('image/')) return 'Imagen';
  if (mime.includes('sheet') || mime.includes('excel')) return 'Excel';
  return 'Word';
}

function dos(n: number): string {
  return String(n).padStart(2, '0');
}

export function fechaHora(valor: string | Date | null | undefined): string {
  if (!valor) return '';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (isNaN(d.getTime())) return '';
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${horaAmPm(d)}`;
}

/** Documento de pdfmake para la plantilla. */
export function crearDocPdfPlantilla(p: Plantilla, meta: MetaPlantillaPdf): any {
  const archivos = p.archivos ?? [];
  const tieneCampos = /\{\{\s*(nombre_empresa|nombre_contacto)\s*\}\}/.test(`${p.asunto} ${p.cuerpo}`);

  const fila = (etiqueta: string, valor: string) => [
    { text: etiqueta, bold: true, color: AZUL, fontSize: 10, margin: [0, 3, 8, 3] },
    { text: valor || '—', fontSize: 11, margin: [0, 3, 0, 3] }
  ];

  const contenido: any[] = [
    { text: [{ text: 'In', color: NARANJA }, { text: 'forumGo', color: AZUL }], fontSize: 13, bold: true, margin: [0, 0, 0, 10] },
    { text: 'PLANTILLA DE CORREO', fontSize: 9, bold: true, color: '#2563EB', characterSpacing: 1 },
    { text: p.nombre, fontSize: 22, bold: true, color: AZUL, margin: [0, 2, 0, 0] },
    {
      text: `Generado el ${meta.generado}${meta.usuario ? ' por ' + meta.usuario : ''}`,
      fontSize: 9, color: GRIS, margin: [0, 4, 0, 6]
    },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 2, lineColor: NARANJA }], margin: [0, 0, 0, 10] },

    {
      table: {
        widths: [90, '*'],
        body: [
          fila('Asunto', p.asunto),
          fila('Estado', p.activa ? 'Activa' : 'Inactiva'),
          fila('Creada por', p.creado_por_nombre ?? ''),
          fila('Fecha de creación', fechaHora(p.creado_en))
        ]
      },
      layout: { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#D8DEE8' }
    },

    { text: 'Cuerpo del correo', fontSize: 13, bold: true, color: AZUL, margin: [0, 18, 0, 6], keepWithNext: true },
    {
      table: { widths: ['*'], body: [[{ text: p.cuerpo, fontSize: 11, lineHeight: 1.3, margin: [8, 8, 8, 8] }]] },
      layout: { hLineWidth: () => 0.7, vLineWidth: () => 0.7, hLineColor: () => '#D8DEE8', vLineColor: () => '#D8DEE8', fillColor: () => '#F8F9FC' }
    }
  ];

  if (tieneCampos) {
    contenido.push({
      text: 'Los campos {{nombre_empresa}} y {{nombre_contacto}} se reemplazan por los datos de cada cliente al enviarse.',
      fontSize: 9, italics: true, color: GRIS, margin: [0, 6, 0, 0]
    });
  }

  contenido.push({ text: 'Archivos adjuntos', fontSize: 13, bold: true, color: AZUL, margin: [0, 18, 0, 6], keepWithNext: true });
  if (archivos.length === 0) {
    contenido.push({ text: 'Esta plantilla no tiene archivos adjuntos.', italics: true, color: GRIS, fontSize: 10 });
  } else {
    contenido.push({
      ul: archivos.map(a => ({ text: [{ text: a.nombre }, { text: `  (${tipoArchivo(a.mime)})`, color: GRIS, fontSize: 9 }], fontSize: 11 })),
      margin: [0, 0, 0, 4]
    });
    contenido.push({ text: 'Se adjuntan a cada correo que se envía con esta plantilla.', fontSize: 9, italics: true, color: GRIS });
  }

  return {
    info: { title: `Plantilla: ${p.nombre}`, author: 'InforumGo' },
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 50],
    content: contenido,
    defaultStyle: { fontSize: 10 },
    footer: (pagina: number, total: number) => ({
      columns: [
        { text: 'InforumGo', fontSize: 8, color: GRIS, margin: [40, 0, 0, 0] },
        { text: `Página ${pagina} de ${total}`, fontSize: 8, color: GRIS, alignment: 'right', margin: [0, 0, 40, 0] }
      ]
    })
  };
}

/** Genera y descarga el PDF (pdfmake queda registrado en `window` por datatables-setup.ts). */
export function descargarPlantillaPdf(p: Plantilla, usuario?: string): void {
  const pdfMake = (window as any).pdfMake;
  if (!pdfMake) throw new Error('pdfmake no está disponible');

  const ahora = new Date();
  const fecha = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
  const nombre = `InforumGo - Plantilla - ${p.nombre.replace(/[\\/:*?"<>|]/g, ' ')} - ${fecha}`;
  pdfMake.createPdf(crearDocPdfPlantilla(p, { usuario, generado: fechaHora(ahora) })).download(nombre + '.pdf');
}

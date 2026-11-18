import JSZip from 'jszip';

/**
 * Exportación de reportes a PDF y Excel (paneles del dashboard, listados de envíos, etc.).
 *
 * Cada reporte se describe como un "reporte": un título y una lista de bloques; cada bloque es una tabla
 * (indicadores, datos de un gráfico, una lista...). Aquí solo hay lógica de archivos, sin Angular, para
 * poder probarla por separado.
 */

export type Celda = string | number;

export interface BloqueReporte {
  /** Título del bloque (en Excel es el nombre de la hoja, máx. 31 caracteres). */
  nombre: string;
  columnas: string[];
  filas: Celda[][];
}

export interface Reporte {
  titulo: string;
  subtitulo?: string;
  bloques: BloqueReporte[];
}

export interface MetaReporte {
  /** Quién lo descarga. */
  usuario?: string;
  /** Fecha y hora de generación (texto ya formateado). */
  generado: string;
}

const AZUL = '#082A49';
const NARANJA = '#F59F11';
const GRIS = '#69727D';

// ============================================================================
//  PDF
// ============================================================================

/** Documento de pdfmake para el reporte. */
export function crearDocPdf(reporte: Reporte, meta: MetaReporte): any {
  const contenido: any[] = [
    { text: [{ text: 'In', color: NARANJA }, { text: 'forumGo', color: AZUL }], fontSize: 13, bold: true, margin: [0, 0, 0, 10] },
    { text: reporte.titulo, fontSize: 20, bold: true, color: AZUL },
  ];
  if (reporte.subtitulo) contenido.push({ text: reporte.subtitulo, fontSize: 11, color: GRIS, margin: [0, 2, 0, 0] });
  contenido.push({
    text: `Generado el ${meta.generado}${meta.usuario ? ' por ' + meta.usuario : ''}`,
    fontSize: 9, color: GRIS, margin: [0, 4, 0, 6]
  });
  contenido.push({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 2, lineColor: NARANJA }], margin: [0, 0, 0, 6] });

  for (const bloque of reporte.bloques) {
    contenido.push({ text: bloque.nombre, fontSize: 13, bold: true, color: AZUL, margin: [0, 14, 0, 6], keepWithNext: true });

    if (bloque.filas.length === 0) {
      contenido.push({ text: 'Sin datos registrados.', italics: true, color: GRIS, fontSize: 10 });
      continue;
    }

    // Columnas numéricas (excepto la primera, que es la etiqueta): alineadas a la derecha, encabezado incluido
    const numerica = bloque.columnas.map((_, j) =>
      j > 0 && bloque.filas.every(f => typeof f[j] === 'number' || /^[\d.,%\s/—-]+$/.test(String(f[j]))));
    const encabezado = bloque.columnas.map((c, j) => ({
      text: c, bold: true, color: '#FFFFFF', fillColor: AZUL, fontSize: 10, margin: [2, 3, 2, 3],
      alignment: numerica[j] ? 'right' : 'left'
    }));
    const cuerpo = bloque.filas.map((fila, i) =>
      fila.map((valor, j) => ({
        text: String(valor),
        fontSize: 10,
        margin: [2, 3, 2, 3],
        alignment: numerica[j] ? 'right' : 'left',
        fillColor: i % 2 === 1 ? '#F4F6FA' : undefined
      }))
    );

    contenido.push({
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: bloque.columnas.map((_, i) => (i === 0 ? '*' : 'auto')),
        body: [encabezado, ...cuerpo]
      },
      layout: { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#D8DEE8' }
    });
  }

  return {
    info: { title: reporte.titulo, author: 'InforumGo' },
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
export function descargarPdf(reporte: Reporte, meta: MetaReporte, nombreArchivo: string): void {
  const pdfMake = (window as any).pdfMake;
  if (!pdfMake) throw new Error('pdfmake no está disponible');
  pdfMake.createPdf(crearDocPdf(reporte, meta)).download(nombreArchivo + '.pdf');
}

// ============================================================================
//  EXCEL (.xlsx armado a mano con JSZip: una hoja por bloque)
// ============================================================================

const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

function esc(texto: string): string {
  return texto
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 0 -> A, 25 -> Z, 26 -> AA ... */
function letraColumna(indice: number): string {
  let n = indice + 1;
  let letras = '';
  while (n > 0) {
    const resto = (n - 1) % 26;
    letras = String.fromCharCode(65 + resto) + letras;
    n = Math.floor((n - 1) / 26);
  }
  return letras;
}

/** Excel limita el nombre de la hoja a 31 caracteres y no admite  [ ] : * ? / \ ; tampoco repetidos. */
function nombresDeHoja(nombres: string[]): string[] {
  const usados = new Set<string>();
  return nombres.map(nombre => {
    const base = (nombre.replace(/[\[\]:*?/\\]/g, ' ').trim() || 'Datos').slice(0, 31);
    let candidato = base;
    for (let n = 2; usados.has(candidato.toLowerCase()); n++) {
      candidato = base.slice(0, 31 - String(n).length - 1) + ' ' + n;
    }
    usados.add(candidato.toLowerCase());
    return candidato;
  });
}

function celdaTexto(ref: string, texto: string, estilo = 0): string {
  return `<c r="${ref}"${estilo ? ` s="${estilo}"` : ''} t="inlineStr"><is><t xml:space="preserve">${esc(texto)}</t></is></c>`;
}

function celdaValor(ref: string, valor: Celda): string {
  return typeof valor === 'number' && Number.isFinite(valor)
    ? `<c r="${ref}"><v>${valor}</v></c>`
    : celdaTexto(ref, String(valor));
}

function xmlHoja(reporte: Reporte, bloque: BloqueReporte, meta: MetaReporte): string {
  const columnas = Math.max(bloque.columnas.length, 1);
  const filas: string[] = [];

  // 1: título del bloque, 2: título del panel y fecha, 4: encabezados, 5...: datos
  filas.push(`<row r="1" ht="22" customHeight="1">${celdaTexto('A1', bloque.nombre, 1)}</row>`);
  filas.push(`<row r="2">${celdaTexto('A2', `${reporte.titulo} · Generado el ${meta.generado}${meta.usuario ? ' por ' + meta.usuario : ''}`, 3)}</row>`);
  filas.push(`<row r="4" ht="20" customHeight="1">${bloque.columnas.map((c, i) => celdaTexto(`${letraColumna(i)}4`, c, 2)).join('')}</row>`);

  if (bloque.filas.length === 0) {
    filas.push(`<row r="5">${celdaTexto('A5', 'Sin datos registrados.', 3)}</row>`);
  } else {
    bloque.filas.forEach((fila, i) => {
      const r = i + 5;
      filas.push(`<row r="${r}">${fila.map((v, j) => celdaValor(`${letraColumna(j)}${r}`, v)).join('')}</row>`);
    });
  }

  // Ancho de cada columna según su contenido (con tope)
  const anchos = bloque.columnas.map((c, j) => {
    const largo = Math.max(c.length, ...bloque.filas.map(f => String(f[j] ?? '').length), 8);
    return Math.min(largo + 3, 60);
  });
  const cols = anchos.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');

  return XML +
    `<worksheet xmlns="${NS_MAIN}">` +
    `<cols>${cols}</cols>` +
    `<sheetData>${filas.join('')}</sheetData>` +
    (columnas > 1 ? `<mergeCells count="1"><mergeCell ref="A1:${letraColumna(columnas - 1)}1"/></mergeCells>` : '') +
    `</worksheet>`;
}

const ESTILOS = XML +
  `<styleSheet xmlns="${NS_MAIN}">` +
  '<fonts count="4">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="14"/><color rgb="FF082A49"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
  '<font><i/><sz val="10"/><color rgb="FF69727D"/><name val="Calibri"/></font>' +
  '</fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF082A49"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="4">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

/** Arma el archivo .xlsx: una hoja por bloque del reporte. */
export async function crearExcelBlob(reporte: Reporte, meta: MetaReporte): Promise<Blob> {
  const bloques = reporte.bloques.length > 0 ? reporte.bloques : [{ nombre: 'Datos', columnas: [], filas: [] }];
  const nombres = nombresDeHoja(bloques.map(b => b.nombre));
  const zip = new JSZip();

  zip.file('[Content_Types].xml', XML +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    bloques.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>');

  zip.file('_rels/.rels', XML +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>');

  zip.file('xl/workbook.xml', XML +
    `<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}"><sheets>` +
    nombres.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
    '</sheets></workbook>');

  zip.file('xl/_rels/workbook.xml.rels', XML +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    bloques.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
    `<Relationship Id="rId${bloques.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    '</Relationships>');

  zip.file('xl/styles.xml', ESTILOS);
  bloques.forEach((b, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, xmlHoja(reporte, b, meta)));

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    compression: 'DEFLATE'
  });
}

/** Genera y descarga el Excel. */
export async function descargarExcel(reporte: Reporte, meta: MetaReporte, nombreArchivo: string): Promise<void> {
  const blob = await crearExcelBlob(reporte, meta);
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo + '.xlsx';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

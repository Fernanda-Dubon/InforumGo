import $ from 'jquery';
(window as any).$ = $;
(window as any).jQuery = $;

import 'datatables.net-bs5';
import 'datatables.net-buttons-bs5';
import 'datatables.net-buttons/js/buttons.html5';
import 'datatables.net-buttons/js/buttons.print';

import JSZip from 'jszip';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';

// pdfmake 0.3 exporta el VFS directamente y ya no lee `pdfMake.vfs`:
// hay que registrarlo con addVirtualFileSystem() o la exportacion a PDF
// falla con "File 'Roboto-Regular.ttf' not found in virtual file system".
const vfs: any = (pdfFonts as any)?.default ?? pdfFonts;
(pdfMake as any).addVirtualFileSystem(vfs);

(window as any).pdfMake = pdfMake;

// El botón de Excel (excelHtml5) arma el archivo .xlsx con JSZip, que lee de window.
(window as any).JSZip = JSZip;

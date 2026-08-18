import $ from 'jquery';
(window as any).$ = $;
(window as any).jQuery = $;

import 'datatables.net-bs5';
import 'datatables.net-buttons-bs5';
import 'datatables.net-buttons/js/buttons.html5';
import 'datatables.net-buttons/js/buttons.print';

import pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFontsModule from 'pdfmake/build/vfs_fonts';

const pdfFontsAny: any = pdfFontsModule;
const vfs = pdfFontsAny?.pdfMake?.vfs ?? pdfFontsAny?.default?.pdfMake?.vfs ?? pdfFontsAny?.vfs ?? pdfFontsAny?.default?.vfs;

(pdfMake as any).vfs = vfs;
(window as any).pdfMake = pdfMake;
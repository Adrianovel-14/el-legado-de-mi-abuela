/* Crea un .xlsx real sin librerías ni internet.
   hoja: { nombre, titulo, sub, cols: [[título, tipo, sumar]], filas }
   tipos: t texto, s soles, n número, p porcentaje (0 a 1), d día, m mes */
{
const x = (v) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const letra = (i) => String.fromCharCode(65 + i);
const serie = (t) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 25569; };
const EST = { t: 3, s: 4, n: 5, p: 6, d: 7, m: 8 };
const ANCHO = { t: 24, s: 17, n: 13, p: 17, d: 15, m: 18 };
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/', MAIN = NS + 'spreadsheetml/2006/main', REL = NS + 'officeDocument/2006/relationships';

const celda = (ref, tipo, v) => v == null || v === '' ? `<c r="${ref}" s="${EST[tipo]}"/>`
  : tipo === 't' ? `<c r="${ref}" s="3" t="inlineStr"><is><t>${x(v)}</t></is></c>`
  : `<c r="${ref}" s="${EST[tipo]}"><v>${tipo === 'd' || tipo === 'm' ? serie(v) : +(+v).toFixed(6)}</v></c>`;
const texto = (ref, s, v) => `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${x(v)}</t></is></c>`;

function hoja({ titulo, sub, cols, filas }) {
  const ult = letra(cols.length - 1), fin = 4 + filas.length, suma = filas.length && cols.some((c) => c[2]);
  const ancho = cols.map(([t, k], i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(46, Math.max(ANCHO[k], t.length + 5, k === 't' ? Math.max(0, ...filas.map((f) => String(f[i] ?? '').length)) + 3 : 0))}" customWidth="1"/>`).join('');
  return `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${ancho}</cols><sheetData>`
    + `<row r="1" ht="26" customHeight="1">${texto('A1', 1, titulo)}</row><row r="2">${texto('A2', 9, sub)}</row>`
    + `<row r="4" ht="22" customHeight="1">${cols.map(([t, k], i) => texto(letra(i) + 4, k === 't' || k === 'd' || k === 'm' ? 2 : 10, t)).join('')}</row>`
    + filas.map((f, j) => `<row r="${j + 5}">${cols.map((c, i) => celda(letra(i) + (j + 5), c[1], f[i])).join('')}</row>`).join('')
    + (suma ? `<row r="${fin + 1}">${cols.map((c, i) => { const r = letra(i) + (fin + 1); return c[2] ? `<c r="${r}" s="${c[1] === 's' ? 12 : 13}"><f>SUM(${letra(i)}5:${letra(i)}${fin})</f><v>${+filas.reduce((a, f) => a + (+f[i] || 0), 0).toFixed(6)}</v></c>` : i ? `<c r="${r}" s="11"/>` : texto(r, 11, 'Total'); }).join('')}</row>` : '')
    + `</sheetData>${filas.length ? `<autoFilter ref="A4:${ult}${fin}"/>` : ''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${cols.length > 5 ? 'landscape' : 'portrait'}"/></worksheet>`;
}

const xf = (num, font, fill, borde, al = '') => `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${borde}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${al ? ` applyAlignment="1"><alignment ${al}/></xf>` : '/>'}`;
const fuente = (sz, col, b) => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/><color rgb="FF${col}"/><name val="Calibri"/></font>`;
const ESTILOS = `${HEAD}<styleSheet xmlns="${MAIN}"><numFmts count="4"><numFmt numFmtId="164" formatCode="&quot;S/&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="mmmm\\ yyyy"/><numFmt numFmtId="167" formatCode="0.0%"/></numFmts>`
  + `<fonts count="5">${fuente(11, '2E2018')}${fuente(16, '2E2018', 1)}${fuente(11, 'FFFDF8', 1)}${fuente(10, '6D5A4A')}${fuente(11, '2E2018', 1)}</fonts>`
  + '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF35221A"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFE4D2"/></patternFill></fill></fills>'
  + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE2D7C7"/></bottom><diagonal/></border></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="14">'
  + xf(0, 0, 0, 0) + xf(0, 1, 0, 0) + xf(0, 2, 2, 0, 'vertical="center"') + xf(0, 0, 0, 1) + xf(164, 0, 0, 1) + xf(3, 0, 0, 1) + xf(167, 0, 0, 1) + xf(165, 0, 0, 1, 'horizontal="left"') + xf(166, 0, 0, 1, 'horizontal="left"')
  + xf(0, 3, 0, 0) + xf(0, 2, 2, 0, 'horizontal="right" vertical="center"') + xf(0, 4, 3, 0) + xf(164, 4, 3, 0) + xf(3, 4, 3, 0)
  + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/* ZIP sin compresión */
const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = -1; for (const v of b) c = TABLA[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function zip(archivos) {
  const enc = new TextEncoder(), partes = [], dir = []; let pos = 0;
  const cab = (firma, largo, campos) => { const v = new DataView(new ArrayBuffer(largo)); v.setUint32(0, firma, true); for (const [o, n, val] of campos) n === 4 ? v.setUint32(o, val, true) : v.setUint16(o, val, true); return new Uint8Array(v.buffer); };
  for (const [ruta, txt] of archivos) {
    const n = enc.encode(ruta), d = enc.encode(txt), c = crc(d);
    const l = cab(0x04034b50, 30, [[4, 2, 20], [6, 2, 0x800], [12, 2, 33], [14, 4, c], [18, 4, d.length], [22, 4, d.length], [26, 2, n.length]]);
    dir.push(cab(0x02014b50, 46, [[4, 2, 20], [6, 2, 20], [8, 2, 0x800], [14, 2, 33], [16, 4, c], [20, 4, d.length], [24, 4, d.length], [28, 2, n.length], [42, 4, pos]]), n);
    partes.push(l, n, d); pos += l.length + n.length + d.length;
  }
  const td = dir.reduce((s, b) => s + b.length, 0);
  return new Blob([...partes, ...dir, cab(0x06054b50, 22, [[8, 2, archivos.length], [10, 2, archivos.length], [12, 4, td], [16, 4, pos]])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

globalThis.EXCEL = (archivo, hojas) => {
  const nom = (h) => x(h.nombre.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
  const b = zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${hojas.map((h, i) => `<sheet name="${nom(h)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="${NS}package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', ESTILOS], ...hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, hoja(h)]),
  ]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = archivo; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
}

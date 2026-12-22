/* El Legado de Mi Abuela: sistema del restaurante. Versión de demostración: todo vive en este navegador, no hay servidor. */
{
/* Cada versión que usa este código (demo-guia, propuesta) guarda lo suyo aparte */
const CLAVE = `legado-${globalThis.VERSION || 'sistema'}-v2`, MIN = 60000;
/* demo-guia pone GUIA: el aspecto y los reportes tal como el sistema que se usó de guía */
const GUIA = !!globalThis.GUIA;
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const sol = (n) => 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (n, d = 1) => n.toLocaleString('es-PE', { maximumFractionDigits: d });
const hora = (t) => new Date(t).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', hour12: true });
const hace = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / MIN)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
const suma = (a, f) => a.reduce((s, x) => s + f(x), 0);
const total = (its) => suma(its, (i) => i.q * i.pr);
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

/* ---------- Estado ---------- */
let S;
const V = { vista: '', q: '', cat: '', pag: 1, modo: 'fichas', mesa: 0, directa: [], coti: [], hDirecta: { cliente: 0, obs: '' }, hCoti: { cliente: 0, obs: '' }, modal: null, bajo: false, mozo: '', tipo: '', zona: 0, per: 'mes', tema: 'ventas', panel: '', yo: false, desde: '', hasta: '', vDesde: '', vHasta: '', lgU: '', lgMal: '' };

/* Tipo de documento: los clientes de muestra no lo traen y se deduce por el largo */
const tdoc = (c) => c.tdoc || (c.doc.length === 11 ? 'RUC' : 'DNI');
const docTxt = (c) => c.doc ? `${tdoc(c)}: ${c.doc}` : 'Sin documento';
const horaC = (t) => hora(t).replace(/\s*([ap])\.\s*m\./, ' $1m');
const user = () => S.usuarios.find((u) => u.id === S.sesion);
const nom = (id) => S.usuarios.find((u) => u.id === id)?.nombre ?? id;
/* Cómo se nombra cada sitio: "Mesa 5", "LL-1" para llevar, "DE-1" para delivery */
const zona = (n) => PISOS.findIndex(([, a, b]) => n >= a && n <= b);
const corto = (n) => { const [, a, , pre] = PISOS[zona(n)]; return pre ? pre + (n - a + 1) : String(n); };
const sitio = (n) => (PISOS[zona(n)][3] ? '' : 'Mesa ') + corto(n);
const sitioM = (n) => sitio(n).replace('Mesa', 'mesa');
const P = (id) => S.productos.find((p) => p.id === id);
const I = (id) => S.insumos.find((i) => i.id === id);
const esBarra = (p) => DE_BARRA.includes(p.cat);
/* En demo-guia se mira qué lleva el combo: platos, tragos o ambos */
const partes = (p) => GUIA && p.combo ? p.combo.map(([c]) => P(c)) : [p];
const aCocina = (p) => partes(p).some((x) => !esBarra(x)), esCoctel = (p) => partes(p).some((x) => x.cat === 'Cocteles');
const disp = (p) => p.combo ? Math.min(...p.combo.map(([c, q]) => Math.floor(disp(P(c)) / q))) : p.rec ? Math.max(0, Math.floor(Math.min(...p.rec.map(([i, q]) => I(i).stock / q)) + 1e-6)) : p.stock;
const costo = (p) => p.combo ? suma(p.combo, ([c, q]) => costo(P(c)) * q) : p.rec ? suma(p.rec, ([i, q]) => I(i).costo / I(i).tam * q) : p.costo;
const botellas = (i) => i.stock / i.tam;
const nivel = (i) => botellas(i) < i.par * .5 ? 'critico' : botellas(i) < i.par ? 'bajo' : 'ok';
const cant = (i, n = i.stock) => i.un === 'und' ? num(n, 0) + ' und' : Math.abs(n) >= 1000 ? num(n / 1000, 2) + ' L' : num(n, 0) + ' ml';

function log(tipo, texto, x = {}) { S.log.unshift({ id: ++S.n, t: Date.now(), user: S.sesion, tipo, texto, monto: null, mesa: null, ...x }); }
function kardex(item, tipo, q, saldo, motivo) { S.kardex.unshift({ t: Date.now(), user: S.sesion, item, tipo, q, saldo, motivo }); S.kardex.length = Math.min(S.kardex.length, 400); }
/* q negativo devuelve al stock */
function consumir(p, q, tipo, motivo) {
  const s = q > 0 ? '−' : '+';
  if (p.combo) for (const [c, k] of p.combo) consumir(P(c), q * k, tipo, `${motivo} (${p.nombre})`);
  else if (p.rec) for (const [id, c] of p.rec) { const i = I(id); i.stock = Math.max(0, i.stock - q * c); kardex(i.nombre, tipo, s + cant(i, Math.abs(q * c)), cant(i), motivo); }
  else { p.stock = Math.max(0, p.stock - q); kardex(p.nombre, tipo, s + Math.abs(q) + ' und', p.stock + ' und', motivo); }
}
const PREF = { Boleta: 'B001-', Factura: 'F001-', 'Nota de venta': 'NV-' };
const numerar = (t) => PREF[t] + ++S.series[t];
/* Un combo se reparte en lo que trae: así se cuenta el stock y se manda a barra */
const abre = (its) => its.flatMap((i) => { const p = P(i.pid); return p.combo ? p.combo.map(([c, q]) => ({ ...i, pid: c, q: q * i.q, nota: [p.nombre, i.nota].filter(Boolean).join(', '), combo: p.nombre, suya: i.nota })) : [i]; });
const esDelivery = () => V.vista === 'orden' && PISOS[zona(V.mesa)][0] === 'Delivery';
const precioDe = (p) => esDelivery() && p.precio2 ? p.precio2 : p.precio;
const nomCompra = (c) => c.item[0] === 'i' ? I(c.item.slice(2))?.nombre : P(+c.item.slice(2))?.nombre;
const resumen = (its) => its.map((i) => i.q + ' ' + P(i.pid).nombre).join(', ');

function sembrar() {
  const ahora = Date.now(), h = (m) => ahora - m * MIN;
  S = {
    dia: new Date().toDateString(), sesion: null, n: 1000, serie: 482, usuarios: (cuentas() || PERSONAL).map((u) => ({ ...u })), clientes: CLIENTES.map(([nombre, doc, tipo]) => ({ nombre, doc, tipo })), series: { Boleta: 2074, Factura: 311, 'Nota de venta': 1610 },
    insumos: INSUMOS.map(([id, nombre, forma, un, tam, s, par, costo, color]) => ({ id, nombre, forma, un, tam, stock: Math.round(s * tam), par, costo, color })),
    productos: CARTA.map(([nombre, cat, precio, costo, stock, rec], i) => ({ id: i + 1, nombre, cat, precio, precio2: PRECIO2[nombre] || 0, costo, stock, rec: rec || null, combo: null, min: 8, activo: true })),
    mesas: Array.from({ length: PISOS.at(-1)[2] }, (_, i) => ({ n: i + 1, mozo: null, t: null, cuenta: false, items: [], cliente: 0, obs: '' })),
    ventas: [], cotis: [], anul: [], tickets: [], log: [], kardex: [], conteos: [], pedidos: [], compras: [], nc: 340, ncom: 40,
    gastos: [{ t: h(410), texto: 'Leña para el horno', monto: 45, user: 'carmen' }, { t: h(190), texto: 'Hielo', monto: 18, user: 'carmen' }],
    caja: { t: h(430), inicial: 200, cierre: null },
  };
  const pid = (n) => S.productos.find((p) => p.nombre === n).id;
  COMBOS.forEach(([nombre, precio, a]) => S.productos.push({ id: S.productos.length + 1, nombre, cat: 'Combos', precio, precio2: PRECIO2[nombre] || 0, costo: 0, stock: 0, rec: null, combo: a.map(([n, q]) => [pid(n), q]), min: 4, activo: true }));
  S.productos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const its = (a) => a.map(([n, q, nota]) => { const p = P(pid(n)); return { pid: p.id, q, pr: p.precio, nota: nota || '', env: true }; });
  const ev = [];
  for (const [m, mozo, mesa, met, a, cliente = 0] of VENTAS_MUESTRA) {
    const items = its(a), v = { id: ++S.serie, t: h(m), mozo, mesa, met, items, total: total(items), cliente, comp: numerar(S.clientes[cliente].doc.length === 11 ? 'Factura' : S.serie % 4 ? 'Boleta' : 'Nota de venta') };
    S.ventas.unshift(v);
    ev.push({ t: h(m + 30), user: mozo, tipo: 'pedido', texto: 'Envió ' + resumen(items), monto: v.total, mesa }, { t: h(m), user: mozo, tipo: 'cobro', texto: `Cobró con ${met} (${v.comp})`, monto: v.total, mesa });
  }
  for (const [n, mozo, m, cuenta, a] of MESAS_MUESTRA) {
    const items = its(a).map((i) => ({ ...i, imp: true })); Object.assign(S.mesas[n - 1], { mozo, t: h(m), cuenta, items });
    ev.push({ t: h(m), user: mozo, tipo: 'pedido', texto: 'Envió ' + resumen(items), monto: total(items), mesa: n });
    for (const area of ['barra']) {
      const b = abre(items).filter((i) => (area === 'barra') === esBarra(P(i.pid)));
      if (b.length) S.tickets.push({ id: ++S.n, num: ++S.ncom, t: h(m), tListo: h(Math.max(0, m - (area === 'barra' ? 8 : 25))), mozo, mesa: n, area, items: b.map(({ pid, q, nota }) => ({ pid, q, nota })), nota: '', adic: false, estado: m > (area === 'barra' ? 10 : 30) ? 'listo' : m > (area === 'barra' ? 4 : 12) ? 'preparando' : 'nuevo', entregado: m > 45 });
    }
  }
  const an = (m, mozo, mesa, n, q, motivo, estado, modo) => {
    const p = P(pid(n)); S.anul.unshift({ id: ++S.n, t: h(m), mozo, mesa, pid: p.id, q, pr: p.precio, motivo, estado, modo });
    ev.push({ t: h(m), user: mozo, tipo: 'anulacion', texto: `Pidió anular ${q} ${n}: ${motivo.toLowerCase()}`, monto: -q * p.precio, mesa });
  };
  an(350, 'percy', 7, 'Chicharrón de chancho', 1, 'Demora en cocina', 'aprobada', 'merma');
  an(240, 'julio', 11, 'Queso helado', 1, 'Cliente cambió de opinión', 'aprobada', 'devuelto');
  an(120, 'percy', 1, 'Arequipeña 620 ml', 2, 'Error al digitar', 'aprobada', 'devuelto');
  an(18, 'percy', 4, 'Arequipeña 620 ml', 3, 'Cliente cambió de opinión', 'pendiente');
  const it = S.mesas[3].items[1]; it.q = 3; S.mesas[3].items.push({ ...it, q: 3, anul: S.anul[0].id });
  ev.push({ t: h(425), user: 'carmen', tipo: 'precio', texto: 'Cambió el precio de Chupe de camarones de S/ 48.00 a S/ 52.00' }, { t: h(420), user: 'yony', tipo: 'stock', texto: 'Ingresó 24 und de Arequipeña 620 ml: compra a distribuidor' },
    { t: h(205), user: 'yony', tipo: 'merma', texto: 'Registró merma de 120 ml de Pisco Quebranta: botella golpeada' }, { t: h(415), user: 'yony', tipo: 'conteo', texto: 'Cerró el conteo de apertura: faltan S/ 9.12' });
  for (const u of S.usuarios) ev.push({ t: h(432), user: u.id, tipo: 'sesion', texto: 'Inició su turno' });
  S.log = ev.sort((a, b) => b.t - a.t).map((x) => ({ id: ++S.n, monto: null, mesa: null, ...x }));
  S.kardex = [{ t: h(205), user: 'yony', item: 'Pisco Quebranta', tipo: 'Merma', q: '−120 ml', saldo: '2.67 L', motivo: 'Botella golpeada' }, { t: h(420), user: 'yony', item: 'Arequipeña 620 ml', tipo: 'Ingreso', q: '+24 und', saldo: '52 und', motivo: 'Compra a distribuidor' }];
  S.conteos = [{ t: h(415), user: 'yony', turno: 'Apertura', filas: [{ id: 'pisco', teo: 3150, real: 2970 }, { id: 'arequipena', teo: 52, real: 52 }, { id: 'limon', teo: 1500, real: 1500 }] }];
  for (const [m, prov, tipo, met, it, q, tot] of COMPRAS_MUESTRA) {
    const item = it[0] === 'p' ? 'p:' + pid(it.slice(2)) : it, c = { id: ++S.n, t: h(m), user: 'carmen', prov, tipo, comp: (tipo === 'Factura' ? 'F002-' : 'NP-') + ++S.nc, met, item, q, total: tot };
    S.compras.unshift(c); S.log.push({ id: ++S.n, t: c.t, user: 'carmen', tipo: 'stock', texto: `Compró ${q} ${nomCompra(c)} a ${prov} (${met})`, monto: -tot, mesa: null });
    if (it[0] === 'p') S.kardex.push({ t: c.t, user: 'carmen', item: nomCompra(c), tipo: 'Ingreso', q: '+' + q + ' und', saldo: P(+item.slice(2)).stock + ' und', motivo: 'Compra a ' + prov });
  }
  S.log.sort((a, b) => b.t - a.t); S.kardex.sort((a, b) => b.t - a.t);
  S.cotis = [{ id: 118, t: h(150), user: 'rosa', cliente: CLIENTES[1][0], items: its([['Rocoto relleno con pastel', 20], ['Queso helado', 20]]), obs: 'Almuerzo para grupo, sábado' }];
}
const AJUSTES = 'legado-sistema-ajustes';
/* Datos del local guardados aparte: no se borran al volver a los datos de muestra */
let AJ = (() => { try { return JSON.parse(localStorage.getItem(AJUSTES)) || {}; } catch { return {}; } })();
const local = () => ({ ...LOCAL, telefono: '', imprimir: false, ...AJ });
/* Pagos de una venta: [[medio, monto]]. Una venta mixta lleva dos */
const pagos = (v) => v.pagos || [[v.met, v.total]];
const pagado = (v, m) => suma(pagos(v).filter((p) => p[0] === m), (p) => p[1]);
/* Los usuarios y sus claves se guardan aparte para que no vuelvan a los de muestra cada día */
const USUARIOS = 'legado-sistema-usuarios';
function cuentas() { try { return JSON.parse(localStorage.getItem(USUARIOS)); } catch { return null; } }
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); localStorage.setItem(USUARIOS, JSON.stringify(S.usuarios)); } catch {} }
function cargar() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d?.dia === new Date().toDateString()) { S = d; return; } } catch {} sembrar(); }

/* ---------- Navegación ---------- */
const IC = {
  mesas: 'M3 8h18M5 8v11M19 8v11M8 8V5h8v3', pos: 'M4 5h2l2 10h10l2-7H7M9 19h.01M17 19h.01', cotizacion: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', historial: 'M12 7v5l3 2M4 12a8 8 0 1 0 3-6M4 4v4h4',
  resumen: 'M4 20V10M10 20V4M16 20v-7M21 20H3', control: 'M12 5c5 0 8 4 9 7-1 3-4 7-9 7s-8-4-9-7c1-3 4-7 9-7zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', productos: 'M4 4h7l9 9-7 7-9-9zM8 8h.01',
  kardex: 'M4 7h13l-3-3M20 17H7l3 3', repisa: 'M3 20h18M7 20V9l1-2V3h2v4l1 2v11M14 20v-8h5v8', comandas: 'M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2zM9 9h6M9 13h6', conteo: 'M9 4h6v3H9zM6 5h3M15 5h3v16H6V5M9 14l2 2 4-5',
  recetas: 'M5 4h14l-7 9zM12 13v7M8 20h8', barra: 'M5 4h14l-7 9zM12 13v7M8 20h8', caja: 'M3 9h18v11H3zM6 9l2-5h8l2 5M12 13v3', usuarios: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
  doc: 'M3 5h18v14H3zM7 10h4M7 14h7M15 10h2', numeral: 'M9 4L7 20M17 4l-2 16M4 9h16M3 15h16', texto: 'M4 6h16M4 10h10M4 14h16M4 18h10', mapa: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', pin: 'M12 14V9M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 14l-4 6h16l-4-6', sobre: 'M3 5h18v14H3zM3 7l9 6 9-6', fono: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4c0 1-1 2-2 2A16 16 0 0 1 3 5c0-1 1-2 2-2z', personaMas: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-5 3-7 7-7s7 2 7 7M19 8v6M16 11h6', serie: 'M7 20V4L3 8M7 4l4 4M15 4h3v6M15 10h6M16 14h4l-4 6h4',
  cubo: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10', cubos: 'M12 2l4 2v5l-4 2-4-2V4zM7 12l4 2v5l-4 2-4-2v-5zM17 12l4 2v5l-4 2-4-2v-5z', guardarC: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8',
  casa: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', secund: 'M4 4h16v4H4zM4 10h16v4H4zM4 16h16v4H4zM7 6h.01M7 12h.01M7 18h.01', reportes: 'M4 4v16h16M7 15l4-5 3 3 5-7M15 6h4v4', admin: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
  clientes: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6', gastos: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8', cotizaciones: 'M4 4h16v16H4zM8 4v16M11 9h6M11 13h6', vendidos: 'M4 5h2l2 10h10l2-7H7M9 19h.01M17 19h.01M12 3v4M10 5h4', top: 'M8 4v16l-4-4M16 20V4l4 4', orden: 'M4 20l4-1L20 7l-3-3L5 16z',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', imprimir: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', borrar: 'M9 5h11v14H9l-6-7zM12 9l5 6M17 9l-5 6', lista: 'M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12', fichas: 'M4 4h16v16H4zM4 10h16M10 4v16', carpeta: 'M3 6h6l2 2h10v11H3z', volver: 'M9 5L4 10l5 5M4 10h11a5 5 0 0 1 5 5v4', dinero: 'M3 7h18v10H3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', celu: 'M8 3h8v18H8zM11 18h2', tarjeta: 'M3 6h18v12H3zM3 10h18', fecha: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3-7 8-7s8 2 8 7',
  panel: 'M4 4h7v8H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 14h7v6H4z', general: 'M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12', comprados: 'M3 9h18l-2 11H5zM8 9l4-6 4 6M9 13v4M15 13v4',
  ojo: 'M12 5c5 0 8 4 9 7-1 3-4 7-9 7s-8-4-9-7c1-3 4-7 9-7zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', vincular: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  cocina: 'M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7zM2 11h20M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4', ajustes: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1', campana: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', mover: 'M4 7h13l-3-3M20 17H7l3 3',
  bajar: 'M12 4v11M7 11l5 5 5-5M4 20h16', salir: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4', menu: 'M4 6h16M4 12h16M4 18h16', buscar: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', mas: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
};
/* Extras de demo-elegante: FOTOS (por nombre de carta) y EXCEL. Sin ellos se ven los dibujos y las tablas. */
const imagen = (p) => { if (p.combo?.length) return imagen(P(p.combo[0][0])); const f = globalThis.FOTOS?.[CARTA[p.id - 1]?.[0]]; return f ? `<img src="${f}" alt="" loading="lazy" decoding="async">` : dibujo(p.cat); };
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const NOMBRES = { mesas: 'POS (Pedidos - En Curso)', pos: 'POS (Venta Directa)', historial: 'Historial de Ventas', cotizacion: 'Nueva Cotización', cotizaciones: 'Historial de Cotizaciones', productos: 'Productos', clientes: 'Clientes y Proveedores', caja: 'Abrir/Cerrar Caja Chica', gastos: 'Gastos Operativos', vendidos: 'Productos Vendidos', top: 'Más | Menos Vendidos', resumen: 'Mi Negocio', panel: 'Panel Administrativo', general: 'Resumen General', comprados: 'Productos Comprados', control: 'Control de Mozos', kardex: 'Movimientos de Stock', usuarios: 'Usuarios y Permisos', comandas: 'Comandas de Barra', ajustes: 'Datos del Local', repisa: 'Stock de Barra', conteo: 'Conteo de Turno', recetas: 'Recetas' };
const ROL = { mozo: 'Mozo', bartender: 'Bartender', admin: 'Administrador' };
/* Cada icono del riel abre un panel: [id, título, [[sección, [pantallas]]]] */
const SECUND = ['secund', 'Secundarios', [['Cotizaciones', ['cotizacion', 'cotizaciones']]]], REPOR = ['reportes', 'Reportes', [['Reportes de Productos', ['vendidos', 'top']]]];
/* El administrador ve más en el mismo módulo de Reportes */
const REPOR_ADM = ['reportes', 'Reportes', [['Resumen y Estadísticas', ['panel', 'general']], ['Reportes de Productos', ['vendidos', 'comprados', 'top']]]];
const MENU = {
  mozo: [['casa', 'Menú Principal', [['Módulos Principales', ['productos', 'clientes']], ['Ventas (POS)', ['pos', 'mesas', 'historial']]]], SECUND, REPOR],
  bartender: [['barra', 'Barra', [['Barra', ['comandas', 'repisa', 'recetas']], ['Control de Stock', ['conteo', 'kardex']]]]],
  admin: [['casa', 'Menú Principal', [['Módulos Principales', ['productos', 'clientes']], ['Ventas (POS)', ['pos', 'mesas', 'historial']], ['Caja Chica', ['caja']], ['Otros Pagos', ['gastos']]]], SECUND, REPOR_ADM,
    ['barra', 'Barra', [['Barra', ['comandas', 'repisa', 'recetas']], ['Control de Stock', ['conteo', 'kardex']]]],
    ['admin', 'Administración', [['Administración', GUIA ? ['control', 'usuarios', 'ajustes'] : ['resumen', 'control', 'usuarios', 'ajustes']]]]],
};
const inicio = () => ({ mozo: 'mesas', bartender: 'comandas', admin: 'panel' })[user().rol];
const enPanel = ([, , g], v) => g.some(([, a]) => a.includes(v === 'orden' ? 'mesas' : v));
const permitido = (v) => MENU[user().rol].some((p) => enPanel(p, v));
function ir(v) { Object.assign(V, { vista: permitido(v) ? v : inicio(), q: '', cat: '', pag: 1, panel: '', yo: false, modal: null }); render(); $('main').scrollTop = 0; }

/* ---------- Piezas ---------- */
const cab = (t, der = '', sub = '') => `<header class="cab"><h1>${ic(V.vista)}${t}</h1>${sub ? `<p>${sub}</p>` : ''}<div class="fila">${der}</div></header>`;
const tarjeta = (t, der, cuerpo, i = V.vista) => `<section class="tarjeta"><header><h1>${ic(i)}${t}</h1><div class="fila">${der}</div></header><div class="dentro">${cuerpo}</div></section>`;
const buscador = (ph = 'Nombre, Código, Categoría') => `<div class="grupo busca"><span>${ic('buscar')}</span><input id="q" type="search" data-i="q" value="${esc(V.q)}" placeholder="${ph}" aria-label="Buscar"><button class="oscuro" data-a="limpiar" aria-label="Limpiar búsqueda">${ic('borrar')}</button></div>`;
const dinero = (n, cl = '') => `<span class="din ${cl}"><i>S/</i>${sol(n).slice(3)}</span>`;
const fecha = (t) => `<b class="f">${new Date(t).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/[-.]/g, ' ')}</b><small class="f">${hora(t)}</small>`;
const coincide = (...x) => !V.q.trim() || x.join(' ').toLowerCase().includes(V.q.trim().toLowerCase());
const cli = (i) => S.clientes[i] || S.clientes[0];
const pill = (p) => { const d = disp(p); return `<span class="pill ${d <= 0 ? 'critico' : d <= p.min ? 'bajo' : ''}">${d <= 0 ? 'Agotado' : d + (p.cat === 'Cervezas' ? ' bot' : ' und')}</span>`; };
const chip = (c) => `<span class="chip">${esc(c)}</span>`;
const buscar = (ps) => { const q = V.q.trim().toLowerCase(); return ps.filter((p) => (!V.cat || p.cat === V.cat) && (!q || (p.nombre + ' ' + p.cat).toLowerCase().includes(q))); };
const cats = () => `<div class="cats">${CATS.map((c) => `<button data-a="cat" data-v="${V.cat === c ? '' : c}" aria-pressed="${V.cat === c}">${c}</button>`).join('')}</div>`;
/* Un '>' al inicio del título alinea la columna a la derecha */
const tabla = (cs, filas, vacio = 'Todavía no hay nada aquí.', cl = 'stack') => filas.length ? `<div class="scroll"><table class="${cl}"><thead><tr>${cs.map((c) => `<th class="${c[0] === '>' ? 'der' : ''}">${c.replace('>', '')}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>` : `<p class="vacio">${vacio}</p>`;
const barras = (rows, fmt) => { const m = Math.max(...rows.map((r) => r[1]), 1); return `<div class="barras">${rows.map(([n, v, x, y]) => `<div tabindex="0" data-tip="${esc(n)}: ${fmt(v)}${x ? ', ' + x : ''}"><span>${esc(n)}${y ? `<small>${y}</small>` : ''}</span><i><b style="width:${v / m * 100}%"></b></i><strong>${fmt(v)}</strong></div>`).join('')}</div>`; };
const modos = () => `<div class="modos" role="group" aria-label="Ver como"><button data-a="modo" data-v="fichas" aria-label="Fichas" aria-pressed="${V.modo === 'fichas'}">${ic('fichas')}</button><button data-a="modo" data-v="lista" aria-label="Lista" aria-pressed="${V.modo === 'lista'}">${ic('lista')}</button></div>`;

function lista(modo) {
  const ps = buscar(S.productos.filter((p) => p.activo)), fich = modo === 'fichas', pp = fich ? 24 : 15, n = Math.max(1, Math.ceil(ps.length / pp)), pg = Math.min(V.pag, n), de = (pg - 1) * pp, vis = ps.slice(de, de + pp);
  const cuerpo = !ps.length ? '<p class="vacio">Ningún producto coincide con la búsqueda.</p>'
    : fich ? `<div class="fichas">${vis.map((p) => `<button data-a="agregar" data-id="${p.id}" title="${esc(p.nombre)}" ${disp(p) <= 0 ? 'disabled' : ''}><b>${esc(p.nombre)}</b><span class="foto" style="background:${FONDO[p.cat]}">${imagen(p)}</span><span class="pie">${sol(precioDe(p))}<i class="${disp(p) <= 0 ? 'no' : disp(p) <= p.min ? 'poco' : ''}">${disp(p)}</i></span></button>`).join('')}</div>`
    : tabla(['N°', 'Productos', 'Categoría', '>Precio', ''], vis.map((p, i) => `<tr><td><b>${de + i + 1}.</b></td><td>${esc(p.nombre)} ${pill(p)}</td><td>${chip(p.cat)}</td><td class="der">${dinero(precioDe(p))}</td><td class="der"><button class="btn cobre chico" data-a="agregar" data-id="${p.id}" aria-label="Agregar ${esc(p.nombre)}" ${disp(p) <= 0 && V.vista !== 'cotizacion' ? 'disabled' : ''}>${ic('cotizacion')}</button></td></tr>`), '', 'prod');
  const b = (v, t, off, on) => `<button data-a="pag" data-v="${v}" ${off ? 'disabled' : ''} aria-pressed="${!!on}" ${isNaN(t) ? `aria-label="${t === '‹' ? 'Anterior' : 'Siguiente'}"` : ''}>${t}</button>`;
  return `<div class="corre" data-sc="lista">${cuerpo}</div><footer><nav class="pags" aria-label="Páginas">${b(pg - 1, '‹', pg < 2)}${Array.from({ length: n }, (_, i) => b(i + 1, i + 1, false, pg === i + 1)).join('')}${b(pg + 1, '›', pg >= n)}</nav></footer>`;
}

const enMesa = () => V.vista === 'orden' || V.vista === 'mesas';
const ctx = () => enMesa() ? S.mesas[V.mesa - 1].items : V.vista === 'cotizacion' ? V.coti : V.directa;
const estado = (m) => !m.items.length ? 'libre' : m.cuenta ? 'cuenta' : m.items.some((i) => i.env) ? 'ocupada' : 'borrador';
/* Cliente y observaciones de la orden que está en pantalla */
const hoja = () => enMesa() ? S.mesas[V.mesa - 1] : V.vista === 'cotizacion' ? V.hCoti : V.hDirecta;
const EST = { libre: 'Disponible', cuenta: 'Pidió la cuenta', ocupada: 'Ocupada', borrador: 'Sin enviar' };

/* Buscador y lista de clientes. sel y bus son los id: se usa en el pedido y en Finalizar Venta */
const elegirCliente = (h, sel, bus) => `<div class="grupo"><span class="cobre">${ic('buscar')}</span><input id="${bus}" data-i="bcli" data-para="${sel}" placeholder="Buscar..." aria-label="Buscar cliente" autocomplete="off"><button type="button" class="cobre" data-a="modal" data-t="cliente">${ic('personaMas')}Nuevo</button></div>
    <div class="grupo"><span class="oscuro">${ic('persona')}</span><select id="${sel}" data-c="cliente" aria-label="Cliente">${S.clientes.map((c, k) => c.tipo === 'Proveedor' ? '' : `<option value="${k}" ${k === h.cliente ? 'selected' : ''}>${esc(c.nombre)} (${c.doc || 'sin documento'})</option>`).join('')}</select></div>`;

function orden() {
  const its = ctx(), mesa = enMesa() ? S.mesas[V.mesa - 1] : null, coti = V.vista === 'cotizacion', u = user(), h = hoja();
  const nuevos = suma(its.filter((i) => !i.env), (i) => i.q), off = (c) => c ? '' : 'disabled';
  /* En demo-guia la nota se escribe en la misma fila: platos y cocteles. El lápiz abre las notas rápidas */
  const enFila = (p) => GUIA && !coti && (esCoctel(p) || (mesa && aCocina(p)));
  const fila = (i, k) => { const p = P(i.pid), n = esc(p.nombre), fijo = i.env || i.anul, abierta = !fijo && enFila(p), para = aCocina(p) ? 'cocina' : 'barra'; return `<li class="${i.env ? 'env' : ''} ${i.anul ? 'anul' : ''} ${abierta ? 'con-nota' : ''}"><b class="n-it">${k + 1}.</b><span class="mini" style="background:${FONDO[p.cat]}">${imagen(p)}</span><div class="que"><b>${n}</b><span class="pu">${sol(i.pr)}</span>${i.anul ? '<small>Anulación por aprobar</small>' : i.env ? '<small class="ya">Enviado</small>' : abierta ? `<div class="nota-l"><button data-a="nota" data-k="${k}" aria-label="Notas rápidas para ${n}" title="Notas rápidas">${ic('orden')}</button><input id="n-${k}" data-i="nota" data-c="nota" data-k="${k}" maxlength="80" enterkeyhint="done" autocomplete="off" placeholder="Nota para ${para}" aria-label="Nota para ${para}: ${n}" value="${esc(i.nota)}"></div>` : `<button class="nota-b" data-a="nota" data-k="${k}" aria-label="Nota para ${n}">${ic('orden')}${i.nota ? 'Cambiar nota' : 'Nota'}</button>`}${i.nota && !abierta ? `<small class="nota-t">${esc(i.nota)}</small>` : ''}</div>
    <div class="cant">${i.anul ? `<b class="q">${i.q}</b>` : `<button data-a="menos" data-k="${k}" aria-label="${i.env ? 'Anular uno de' : 'Quitar uno de'} ${n}">−</button>${fijo ? `<b class="q">${i.q}</b>` : `<input class="q" id="q-${k}" data-c="cant" data-k="${k}" type="number" min="1" step="1" inputmode="numeric" value="${i.q}" aria-label="Cantidad de ${n}">`}<button data-a="sumar" data-k="${k}" aria-label="Agregar uno de ${n}">+</button>`}</div><strong>${(i.q * i.pr).toFixed(2)}</strong>${i.anul ? '<i></i>' : `<button class="x-it" data-a="quitar" data-k="${k}" aria-label="${i.env ? 'Anular' : 'Quitar'} ${n}" title="${i.env ? 'Anular' : 'Quitar'}">${ic('x')}</button>`}</li>`; };
  const [t, i] = mesa ? [`Pedido (${sitio(mesa.n)})`, 'lista'] : coti ? ['Cotización', 'lista'] : ['Orden de Venta', 'lista'];
  const pie = coti ? `<button class="btn oscuro" data-a="guardarCoti" ${off(its.length)}>Registrar Cotización (F8)</button><button class="btn rojo" data-a="vaciar" ${off(its.length)}>Cancelar Cotización (F9)</button>`
    /* En demo-guia, al editar siempre salen los mismos dos botones: la cuenta y el pago se piden desde la mesa */
    : mesa && GUIA ? `<button class="btn ${its.some((x) => x.env) ? 'cobre' : 'oscuro'}" data-a="enviar">${its.some((x) => x.env) ? 'Actualizar' : 'Registrar'} Pedido</button><button class="btn rojo" data-a="vaciar">Cancelar Pedido (F9)</button>`
    : mesa ? (nuevos || !its.length ? `<button class="btn cobre" data-a="enviar" ${off(nuevos)}>${its.some((x) => x.env) ? 'Actualizar' : 'Registrar'} Pedido</button><button class="btn rojo" data-a="vaciar" ${off(nuevos)}>Cancelar Pedido (F9)</button>` : `<button class="btn oscuro" data-a="cuenta">${ic('imprimir')}${mesa.cuenta ? 'Ver Precuenta' : 'Pedir Cuenta'}</button>${u.cobrar ? '<button class="btn verde" data-a="cobrar">Proceder al Pago</button>' : ''}`)
    : `${u.cobrar ? `<button class="btn oscuro" data-a="cobrar" ${off(its.length)}>Proceder al Pago</button>` : ''}<button class="btn rojo" data-a="vaciar" ${off(its.length)}>Cancelar Venta (F9)</button>`;
  const nota = mesa && nuevos ? `<div class="grupo nota-com"><span class="cobre">${ic('orden')}</span><input id="notaCom" data-i="notaCom" maxlength="80" placeholder="${GUIA ? 'Nota general' : 'Nota para cocina'}" aria-label="${GUIA ? 'Nota general del pedido' : 'Nota para cocina'}" value="${esc(mesa.notaCom || '')}"></div>` : '', quien = mesa?.mozo ? `<p class="quien-m">Atiende ${u.rol === 'admin' ? `<select id="traspaso" data-c="traspaso" aria-label="Mozo de la mesa">${S.usuarios.filter((x) => x.rol === 'mozo' || x.id === mesa.mozo).map((x) => `<option value="${x.id}" ${x.id === mesa.mozo ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>` : `<b>${esc(nom(mesa.mozo))}</b>`}</p>` : '';
  return `<aside class="tarjeta orden" id="orden"><header><h1>${ic(i)}${t}</h1>${mesa && mesa.items.some((x) => x.env) ? `<button class="btn" data-a="modal" data-t="mover" title="Cambiar mesa" aria-label="Cambiar mesa">${ic('mover')}<span>Cambiar mesa</span></button>` : ''}<button class="btn oscuro" data-a="ir" data-v="${coti ? 'cotizaciones' : 'historial'}">${ic(coti ? 'cotizaciones' : 'carpeta')}<span>${coti ? 'Historial de Cotizaciones' : 'Historial de Ventas'}</span></button></header>
    <div class="items" data-sc="orden">${its.length ? `<div class="it-cab"><span>N°</span><span>Productos a vender</span><span>Cantidad</span><span>Importe</span></div><ul>${its.map(fila).join('')}</ul>` : '<p class="nada">¡La orden está vacía, agregue algunos productos!</p>'}</div>
    <div class="pago">${GUIA ? `<div class="cli-q"><label for="bcli">Cliente</label>${quien}</div>` : `${nota}${quien}<label for="bcli">Cliente</label>`}${elegirCliente(h, 'cliente', 'bcli')}
    <div class="tot"><div><p class="tp">Total ${coti ? 'de la Cotización' : mesa ? 'del Pedido' : 'de la Venta'}</p><p class="tv">${sol(total(its))}</p><p>N° de Items <b>${suma(its, (x) => x.q)}</b></p></div><div class="notas">${GUIA ? nota : ''}<div class="grupo"><span class="oscuro">${ic('menu')}</span><textarea id="obs" data-i="obs" placeholder="${mesa && PISOS[zona(mesa.n)][0] === 'Delivery' ? 'Dirección y teléfono...' : mesa && PISOS[zona(mesa.n)][0] === 'Llevar' ? 'Nombre de quien recoge...' : 'Observaciones...'}" aria-label="Observaciones">${esc(h.obs)}</textarea></div></div></div></div>
    <footer>${pie}</footer></aside>`;
}
const venta = (modo, titulo, der) => `<div class="venta"><section class="tarjeta"><header><h1>${ic(V.vista)}${titulo}</h1><div class="fila">${der}${buscador()}</div></header>${V.vista === 'cotizacion' ? '' : cats()}${lista(modo)}</section>${orden()}</div><button class="ver-orden btn cobre" data-a="verOrden">Ver orden: ${sol(total(ctx()))}</button>`;

/* ---------- Pantallas ---------- */
const VISTAS = {
  mesas() {
    const mozo = user().rol === 'mozo';
    const ultima = `<div class="ultima"><b>Última Venta:</b><button class="btn cobre" data-a="ultima" aria-label="Imprimir la última venta" title="Imprimir la última venta">${ic('imprimir')}</button><button class="btn oscuro" data-a="ir" data-v="historial">${ic('carpeta')}<span>Historial de Ventas</span></button></div>`;
    const [z, a, b, pre] = PISOS[V.zona];
    const u = user();
    return `<nav class="zonas" aria-label="Dónde se atiende">${PISOS.map(([t, x, y], k) => { const oc = S.mesas.slice(x - 1, y).filter((m) => m.items.length).length; return `<button data-a="zona" data-k="${k}" ${k === V.zona ? 'aria-current="true"' : ''}>${t}${oc ? `<i title="${oc} en curso" aria-label="${oc} en curso">${oc}</i>` : ''}</button>`; }).join('')}</nav><h2 class="piso">${z}<small>${pre ? `Pedidos ${corto(a)} a ${corto(b)}` : `Mesas ${a} a ${b}`}</small></h2><div class="mesas">${ultima}${S.mesas.slice(a - 1, b).map((m) => { const e = estado(m), ajena = mozo && m.mozo && m.mozo !== S.sesion, s = sitio(m.n);
      const dentro = `<b>${s}${e === 'libre' ? '' : ` <small>(${horaC(m.t)})</small>`}</b><span>${e === 'libre' ? '-' : `${ajena ? '' : `<i>${sol(total(m.items))}</i> | `}${esc(cli(m.cliente).nombre)}`}</span><em>${e === 'libre' ? EST[e] : `${esc(nom(m.mozo))}: ${(pre && e === 'ocupada' ? 'en curso' : EST[e].toLowerCase())}`}</em>`;
      if (e === 'libre' || e === 'borrador' || ajena) return `<button class="mesa ${e}" data-a="mesa" data-n="${m.n}">${dentro}</button>`;
      const b2 = (a2, cl, i, t) => `<button class="${cl}" data-a="${a2}" data-n="${m.n}" aria-label="${t} ${s}" title="${t}">${ic(i)}</button>`;
      return `<div class="mesa ${e} con-acc"><button class="m-top" data-a="comandaMesa" data-n="${m.n}" aria-label="Imprimir comanda de cocina de ${s}" title="Imprimir comanda de cocina">${dentro}</button><div class="m-acc">${u.cobrar ? b2('mPagar', 'a-pag', 'dinero', 'Pagar') : ''}${b2('mesa', 'a-edi', 'orden', 'Editar pedido')}${b2('mCuenta', 'a-pre', 'cotizacion', 'Precuenta')}${b2('mMover', 'a-mov', 'mover', 'Cambiar de mesa')}</div></div>`; }).join('')}</div>`;
  },
  orden: () => venta(V.modo, 'POS', `${modos()}<button class="btn verde" data-a="ir" data-v="mesas">${ic('volver')}Volver</button>`),
  pos: () => venta(V.modo, 'POS', `${modos()}<button class="btn oscuro" data-a="ultima" aria-label="Imprimir la última venta" title="Imprimir la última venta">${ic('imprimir')}</button>`),
  cotizacion: () => venta('lista', 'Nueva Cotización', ''),
  historial() {
    const m = user().rol === 'mozo', vs = S.ventas.filter((v) => (!m || v.mozo === S.sesion) && coincide(nom(v.mozo), cli(v.cliente).nombre, v.comp, v.met));
    return tarjeta(m ? 'Mis Ventas' : 'Historial de Ventas', '', `<div class="fila herr">${buscador('Usuario, Cliente, Comprobante')}<span class="hueco"></span><button class="btn oscuro" data-a="ir" data-v="mesas">${ic('orden')}Nuevo Pedido</button><button class="btn oscuro" data-a="ir" data-v="pos">${ic('pos')}Nueva Venta (POS)</button></div>
      ${tabla(['N°', 'Fecha', 'Usuario', 'Mesa', '>Total', 'Nombre y Documento del Cliente', 'Comprobante', 'Medio de Pago', ''], vs.map((v, i) => `<tr><td><b>${i + 1}.</b></td><td>${fecha(v.t)}</td><td>${esc(nom(v.mozo))}</td><td>${v.mesa ? corto(v.mesa) : 'Directa'}</td><td class="der">${dinero(v.total)}</td><td>${esc(cli(v.cliente).nombre)}<small class="f cob">${docTxt(cli(v.cliente))}</small></td><td><b class="cob">${v.comp}</b></td><td>${pagos(v).map(([m, x]) => `<span class="medio ${m}">${m === 'Tarjeta' ? 'POS' : m}${v.pagos ? ' ' + sol(x) : ''}</span>`).join(' ')}${v.pago ? `<small class="f">Era deuda, pagó ${hora(v.pago)}</small>` : ''}</td><td class="der"><span class="fila fin">${v.met === 'Deuda' && !m ? `<button class="btn verde chico" data-a="modal" data-t="saldar" data-id="${v.id}">${ic('dinero')}Cobrar</button>` : ''}<button class="btn chico" data-a="modal" data-t="ticket" data-id="${v.id}">${ic('imprimir')}Ver</button></span></td></tr>`), 'No hay ventas con esa búsqueda.')}`);
  },
  cotizaciones() {
    const m = user().rol === 'mozo', cs = S.cotis.filter((c) => (!m || c.user === S.sesion) && coincide(c.cliente, c.id));
    return tarjeta('Historial de Cotizaciones', '', `<div class="fila herr">${buscador('Cliente, Número')}<span class="hueco"></span><button class="btn oscuro" data-a="ir" data-v="cotizacion">${ic('mas')}Nueva Cotización</button></div>${tabla(['N°', 'Fecha', 'Usuario', '>Total', 'Cliente', 'Detalle', 'Observaciones'], cs.map((c) => `<tr><td><b>${c.id}</b></td><td>${fecha(c.t)}</td><td>${esc(nom(c.user))}</td><td class="der">${dinero(total(c.items))}</td><td>${esc(c.cliente)}</td><td>${esc(resumen(c.items))}</td><td>${esc(c.obs)}</td></tr>`), 'No hay cotizaciones registradas.')}`);
  },
  clientes: () => tarjeta('Clientes y Proveedores', '', `<div class="fila herr">${buscador('Nombre, Documento')}<span class="hueco"></span><button class="btn oscuro" data-a="modal" data-t="cliente">${ic('mas')}Nuevo Registro</button></div>${tabla(['N°', 'Nombre o Razón Social', 'Documento', 'Dirección', 'Teléfono', 'Tipo'], S.clientes.filter((c) => coincide(c.nombre, c.doc, c.tipo, c.dir, c.tel)).map((c, i) => `<tr><td><b>${i + 1}.</b></td><td>${esc(c.nombre)}</td><td>${docTxt(c)}</td><td>${esc([c.dir, c.dist, c.prov].filter(Boolean).join(', '))}</td><td>${esc(c.tel)}</td><td>${chip(c.tipo)}</td></tr>`))}`),
  vendidos() {
    const h = HOY(), n = new Date(h), Y = n.getFullYear(), M = n.getMonth(), D = n.getDate(), f = (y, m, d) => +new Date(y, m, d), de = (s) => +new Date(s + 'T00:00');
    const R = [['Hoy', h, h], ['Ayer', f(Y, M, D - 1), f(Y, M, D - 1)], ['Últimos 7 días', f(Y, M, D - 6), h], ['Este mes', f(Y, M, 1), h], ['Mes pasado', f(Y, M - 1, 1), f(Y, M, 0)], ['Este año', f(Y, 0, 1), h]];
    const [a, b] = [V.vDesde ? de(V.vDesde) : h, V.vHasta ? de(V.vHasta) : h].sort((x, y) => x - y), elegido = R.find((x) => x[1] === a && x[2] === b)?.[0];
    const dia = (t) => { const d = new Date(t); return `${d.getDate()} de ${MESES[d.getMonth()]}${d.getFullYear() === Y ? '' : ' de ' + d.getFullYear()}`; }, cuando = a === b ? `${SEM[new Date(a).getDay()]} ${dia(a)}` : `del ${dia(a)} al ${dia(b)}`;
    const vs = vendidos(a, b).filter((x) => coincide(x.p.nombre, x.p.cat)), und = suma(vs, (x) => x.q);
    HOJAS = [['Productos vendidos', `Productos vendidos, ${cuando}`, [['Producto', 't'], ['Categoría', 't'], ['Precio de venta', 's'], ['Cant. vendida', 'n', 1], ['Total ventas', 's', 1]], vs.map((z) => [z.p.nombre, z.p.cat, z.p.precio, z.q, z.t])]];
    return tarjeta(user().rol === 'mozo' ? 'Mis Productos Vendidos' : 'Productos Vendidos', globalThis.EXCEL && vs.length ? botonExcel(0) : '', `<div class="fila fechas"><label>Desde<input type="date" id="vDesde" data-c="vDesde" value="${iso(a)}" min="${iso(DIAS()[0].t)}" max="${iso(h)}"></label><label>Hasta<input type="date" id="vHasta" data-c="vHasta" value="${iso(b)}" min="${iso(DIAS()[0].t)}" max="${iso(h)}"></label><div class="periodo" role="group" aria-label="Periodo">${R.map(([t, p, q]) => `<button data-a="vRango" data-a1="${iso(p)}" data-b1="${iso(q)}" aria-pressed="${t === elegido}">${t}</button>`).join('')}</div></div>
      <div class="fila herr">${buscador()}<p class="suma-v" aria-live="polite"><b>${elegido || 'Otras fechas'}</b>, ${cuando}: <b>${num(und, 0)}</b> ${und === 1 ? 'unidad' : 'unidades'} por <b>${sol(suma(vs, (x) => x.t))}</b></p></div>${tabla(['N°', 'Producto', 'Categoría', '>Precio de Venta', '>Cant. Vendida', '>Total Ventas'], vs.map((x, i) => `<tr><td><b>${i + 1}.</b></td><td><span class="mini" style="background:${FONDO[x.p.cat]}">${imagen(x.p)}</span>${esc(x.p.nombre)}</td><td>${chip(x.p.cat)}</td><td class="der">${dinero(x.p.precio)}</td><td class="der"><span class="pill">${num(x.q, 0)} und</span></td><td class="der">${dinero(x.t, 'bien')}</td></tr>`), V.q.trim() ? 'Ningún producto vendido con ese nombre en estas fechas.' : 'No hay ventas en estas fechas.')}`);
  },
  /* Los 10 más vendidos, los 10 más rentables y los 10 menos vendidos del año */
  top() {
    const h = HOY(), Y = new Date(h).getFullYear(), pr = junta(+new Date(Y, 0, 1), h).prod, adm = user().rol === 'admin';
    const ps = S.productos.filter((p) => p.activo && !p.borrado).map((p) => { const [q, v, c] = pr[p.id] || [0, 0, 0]; return { p, q, v, g: v - c }; });
    const mas = ps.filter((x) => x.q).sort((a, b) => b.q - a.q).slice(0, 10), ren = ps.filter((x) => (adm ? x.g : x.v) > 0).sort((a, b) => adm ? b.g - a.g : b.v - a.v).slice(0, 10), menos = [...ps].sort((a, b) => a.q - b.q || a.p.nombre.localeCompare(b.p.nombre, 'es')).slice(0, 10);
    const tonos2 = globalThis.COLORES ? mismos(mas.map((x) => x.p.id), ren.map((x) => x.p.id)) : TONOS2, cs = [['Producto', 't'], ['Categoría', 't'], ['Precio actual', 's'], ['Cant. vendida', 'n', 1]], f = (x) => [x.p.nombre, x.p.cat, x.p.precio, x.q], t2 = adm ? 'Productos más rentables' : 'Productos con más ingreso';
    HOJAS = [['Más vendidos', `Productos más vendidos ${Y}`, cs, mas.map(f)], [adm ? 'Más rentables' : 'Más ingreso', `${t2} ${Y}`, [...cs, [adm ? 'Ganancia' : 'Ventas', 's', 1]], ren.map((x) => [...f(x), adm ? x.g : x.v])], ['Menos vendidos', `Productos menos vendidos ${Y}`, cs, menos.map(f)]];
    const sec = (t, i, info, cuerpo, k, cl = '') => `<section class="tarjeta top-t ${cl}"><header><h1>${ic(i)}${t} ${Y}<span class="info" tabindex="0" data-tip="${info}" aria-label="${info}">${ic('info')}</span></h1>${globalThis.EXCEL && !GUIA ? botonExcel(k, 'Excel') : ''}</header><div class="dentro">${cuerpo}</div></section>`;
    return `<div class="rejilla">${sec('Productos Más Vendidos', 'cubos', 'Los 10 productos más vendidos. (Cantidades)', pastel(mas.map((x) => [x.p.nombre, x.q]), TONOS, 118, (n) => num(n, 0) + ' vendidos'), 0)}${sec(adm ? 'Productos Más Rentables' : 'Productos con Más Ingreso', 'dinero', adm ? 'Los 10 que más ganancia dejan: venta menos insumos. (Totales)' : 'Los 10 que más dinero traen. (Totales)', pastel(ren.map((x) => [x.p.nombre, adm ? x.g : x.v]), tonos2, 0, sol0), 1)}</div>`
      + sec('Productos Menos Vendidos', 'cubo', 'Los 10 productos menos vendidos. (Cantidades)', `<div class="corre-t">${tabla(['N°', 'Producto', '>Precio Actual', '>Cant. Vendida'], menos.map((x, i) => `<tr><td><b>${i + 1}.</b></td><td>${esc(x.p.nombre)}</td><td class="der">${dinero(x.p.precio)}</td><td class="der"><span class="pill nada-v">${x.q} ${x.q === 1 ? 'Item' : 'Items'}</span></td></tr>`), '', '')}</div>`, 2, 'menos-t');
  },
  resumen() {
    HOJAS = [];
    const R = rango(V.per), x = junta(R.a, R.b), y = R.ca ? junta(R.ca, R.cb) : null, dia = R.tipo === 'dia', anio = R.tipo === 'anio';
    const hoy = junta(HOY(), HOY()), pend = S.anul.filter((a) => a.estado === 'pendiente').length, ab = S.mesas.filter((m) => m.items.length);
    const bajos = S.insumos.filter((i) => nivel(i) !== 'ok').length, agot = S.productos.filter((p) => !p.rec && p.activo && p.stock <= p.min).length;
    const kpi = (t, f, val, pie) => { const a = f(x), b = y && y.n ? f(y) : 0, p = b ? (a - b) / b * 100 : null; return `<div><span>${t}</span><b>${val(a)}</b>${p == null ? '' : `<em class="${p < -.5 ? 'baja' : p > .5 ? 'sube' : ''}">${p < -.5 ? '▼' : p > .5 ? '▲' : '='} ${num(Math.abs(p))} % <small>vs ${R.cmp}</small></em>`}${pie ? `<small>${pie(x)}</small>` : ''}</div>`; };
    const per = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['mes', 'Este mes'], ['anterior', 'Mes pasado'], ['anio', 'Últimos 12 meses']];
    const orden = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]), pct = (n, t) => t ? n / t * 100 : 0;
    /* Meses y días */
    const ms = Array.from({ length: 12 }, (_, k) => { const n = new Date(), a = new Date(n.getFullYear(), n.getMonth() - 11 + k, 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 0), z = junta(+a, Math.min(+b, HOY())); return { a: +a, ...z, k: 'm:' + +a, et: MESES[a.getMonth()].slice(0, 3), nom: `${MESES[a.getMonth()]} ${a.getFullYear()}` }; });
    const act = new Date(R.b), en = +new Date(act.getFullYear(), act.getMonth(), 1), mejorM = ms.reduce((a, b) => b.v > a.v ? b : a);
    const ds = DIAS().filter((d) => { const f = new Date(d.t); return +new Date(f.getFullYear(), f.getMonth(), 1) === en; }), mejorD = ds.reduce((a, b) => b.v > a.v ? b : a);
    const largo = (t) => `${SEM[new Date(t).getDay()]} ${new Date(t).getDate()}`, prom = suma(ds, (d) => d.v) / ds.length;
    const cM = `<section class="panel ${anio ? 'ancho' : ''}"><h2>Ventas por mes</h2><p class="dato">${mejorM.nom[0].toUpperCase() + mejorM.nom.slice(1)} fue el mejor mes, con ${sol0(mejorM.v)}. Toca un mes para verlo.</p>${cols(ms.map((m) => ({ k: m.k, et: m.et, v: m.v, tip: `${m.nom}: ${sol0(m.v)}, ${m.n} pedidos`, sel: !anio && m.a === en, top: m === mejorM })))}${enTabla('Ventas por mes', 'Ventas por mes', [['Mes', 'm'], ['Ventas', 's', 1], ['Pedidos', 'n', 1], ['Ticket promedio', 's']], ms.map((m) => [m.a, m.v, m.n, m.v / (m.n || 1)]))}</section>`;
    const cD = anio ? '' : `<section class="panel"><h2>Ventas por día, ${MESES[act.getMonth()]}</h2><p class="dato">El mejor día fue el ${largo(mejorD.t)}, con ${sol0(mejorD.v)}. Toca un día para verlo.</p>${cols(ds.map((d) => ({ k: 'd:' + d.t, et: new Date(d.t).getDate(), v: d.v, tip: `${largo(d.t)}: ${sol0(d.v)}, ${d.n} pedidos${d.t === HOY() ? ', en curso' : ''}`, sel: dia && d.t === R.a, top: d === mejorD })), prom)}${enTabla('Ventas por día', `Ventas por día, ${MESES[act.getMonth()]} ${act.getFullYear()}`, [['Día', 'd'], ['Ventas', 's', 1], ['Pedidos', 'n', 1], ['Ticket promedio', 's']], ds.map((d) => [d.t, d.v, d.n, d.v / (d.n || 1)]))}</section>`;
    /* Pagos y canales */
    const parte = (o, oy) => barras(orden(o).map(([n, v]) => [n, v, `${num(pct(v, x.v))} % de las ventas${oy ? `, antes ${num(pct(oy[n] || 0, y.v))} %` : ''}`, `${num(pct(v, x.v), 0)} %`]), sol0);
    const [m1] = orden(x.met), oy = y && y.n ? y : null, fuera = pct((x.zona.Llevar || 0) + (x.zona.Delivery || 0), x.v), fueraY = oy && pct((oy.zona.Llevar || 0) + (oy.zona.Delivery || 0), oy.v);
    const antes = dia ? R.cmp[0].toUpperCase() + R.cmp.slice(1) : 'En ' + R.cmp;
    const cP = `<section class="panel"><h2>Con qué pagan</h2><p class="dato">${m1 ? `${m1[0]} es lo que más usan: ${num(pct(m1[1], x.v), 0)} % de lo vendido${oy ? `. ${antes} era ${num(pct(oy.met[m1[0]] || 0, oy.v), 0)} %` : ''}.` : 'Sin ventas en este periodo.'}</p>${parte(x.met, oy?.met)}</section>`;
    const cZ = `<section class="panel"><h2>Dónde se vende</h2><p class="dato">Llevar y delivery suman ${num(fuera, 0)} % de lo vendido${oy ? `. ${antes} eran ${num(fueraY, 0)} %` : ''}.</p>${parte(x.zona, oy?.zona)}</section>`;
    /* Días de la semana y reparto de la venta */
    let cS = '', cR = '', cC;
    if (!dia) {
      const w = [1, 2, 3, 4, 5, 6, 0].map((k) => { const e = DIAS().filter((d) => d.t >= R.a && d.t <= R.b && d.t !== HOY() && new Date(d.t).getDay() === k); return { et: SEM[k].slice(0, 3), n: SEM[k], v: e.length ? suma(e, (d) => d.v) / e.length : 0 }; }), con = w.filter((d) => d.v), mx = con.reduce((a, b) => b.v > a.v ? b : a, w[0]), mn = con.reduce((a, b) => b.v < a.v ? b : a, mx);
      cS = `<section class="panel"><h2>Qué día de la semana vende más</h2><p class="dato">${con.length > 1 ? `Un ${mx.n} vende ${num(mx.v / mn.v)} veces lo que un ${mn.n}.` : 'Todavía hay pocos días para comparar.'} Es el promedio de cada día.</p>${cols(w.map((d) => ({ et: d.et, v: d.v, tip: `${d.n}: ${sol0(d.v)} en promedio`, top: d === mx })))}</section>`;
      const queda = x.v - x.c - x.g, ps = [['Insumos', x.c, '#b4532a'], ['Gastos operativos', x.g, '#d99a2b'], ['Queda', Math.max(0, queda), '#0c8a6e']];
      cR = `<section class="panel"><h2>De cada S/ 100 que vendes</h2><p class="dato">${queda >= 0 ? `Te quedan S/ ${num(pct(queda, x.v), 0)} después de insumos y gastos, antes de impuestos` : 'Los insumos y gastos superan lo vendido'}${oy ? `. ${antes} quedaban S/ ${num(pct(oy.v - oy.c - oy.g, oy.v), 0)}` : ''}.</p><div class="reparto">${ps.filter((p) => p[1] > 0).map(([n, v, c]) => `<i tabindex="0" style="flex:${v};background:${c};color:${n === 'Gastos operativos' ? '#2a1a0e' : '#fff'}" data-tip="${n}: ${sol0(v)}">${pct(v, x.v) > 7 ? num(pct(v, x.v), 0) : ''}</i>`).join('')}</div><ul class="clave">${ps.map(([n, v, c]) => `<li><i style="background:${c}"></i>${n}<b>${sol0(v)}</b></li>`).join('')}</ul></section>`;
      const g = platos(x), Q = [['Estrellas', 'Se piden mucho y dejan buena ganancia. Que nunca falten.', 'e'], ['Subir precio o ajustar porción', 'Se piden mucho, pero dejan poco.', 'v'], ['Recomendar más', 'Dejan buena ganancia y casi no los piden.', 'p'], ['Evaluar si siguen en la carta', 'Se piden poco y dejan poco.', 'b']];
      cC = `<section class="panel ancho"><h2>Qué hacer con cada plato</h2><p class="dato">Cada uno se compara con los de su misma categoría. El monto es lo que deja cada unidad después de insumos.</p><div class="cuatro">${Q.map(([t, d, k]) => `<div class="q-${k}"><h3>${t}</h3><p>${d}</p><ul class="simple">${g[k].slice(0, 5).map((z) => `<li><span>${esc(z.p.nombre)}<small>${num(z.q, 0)} vendidos</small></span><b>${sol(z.u)}</b></li>`).join('') || '<li>Ninguno en este periodo.</li>'}</ul>${g[k].length > 5 ? `<small>y ${g[k].length - 5} más</small>` : ''}</div>`).join('')}</div></section>`;
    } else {
      const t = Object.entries(x.prod).map(([k, p]) => [P(+k)?.nombre || 'Producto', p[1] - p[2], `${p[0]} vendidos, ${sol(p[1])}`]).sort((a, b) => b[1] - a[1]).slice(0, 8);
      cC = `<section class="panel ancho"><h2>Lo que más ganancia dejó</h2><p class="dato">Venta menos insumos, por producto.</p>${barras(t, sol0)}</section>`;
    }
    const aviso1 = (n, t, v) => n ? `<button data-a="ir" data-v="${v}"><b>${n}</b> ${t}</button>` : '';
    let cuerpo = `<div class="rejilla">${cM}${cD}${cP}${cZ}${cS}${cR}${cC}</div>`;
    /* En la versión elegante, un tema a la vez; el Excel lleva todo el periodo */
    if (globalThis.EXCEL) {
      const T = [['ventas', 'Ventas', cM + cD], ['pagos', 'Pagos y canales', cP + cZ], ...(dia ? [] : [['semana', 'Días de la semana', cS], ['ganancia', 'Ganancia', cR]]), ['platos', 'Platos', cC]], sel = T.find((t) => t[0] === V.tema) || T[0];
      const cmp = oy ? [[`Antes (${R.cmp})`, 's']] : [], reparto = (nombre, titulo, col, o, a) => [nombre, titulo, [[col, 't'], ['Ventas', 's', 1], ['% de las ventas', 'p'], ...cmp], orden(o).map(([n, v]) => [n, v, x.v ? v / x.v : 0, ...(oy ? [a?.[n] || 0] : [])])];
      PERIODO = R.txt;
      HOJAS.push(
        ['Resumen', 'Mi Negocio', [['Concepto', 't'], ['Monto', 's'], ...cmp], [['Ventas', (z) => z.v], ['Costo de insumos', (z) => z.c], ['Ganancia después de insumos', (z) => z.v - z.c], ['Gastos operativos', (z) => z.g], ['Queda antes de impuestos', (z) => z.v - z.c - z.g], ['Ticket promedio', (z) => z.v / (z.n || 1)]].map(([n, f]) => [n, f(x), ...(oy ? [f(oy)] : [])])],
        reparto('Medios de pago', 'Con qué pagan', 'Medio de pago', x.met, oy?.met), reparto('Canales', 'Dónde se vende', 'Canal', x.zona, oy?.zona),
        ['Productos', 'Ventas y ganancia por producto', [['Producto', 't'], ['Categoría', 't'], ['Vendidos', 'n', 1], ['Ventas', 's', 1], ['Insumos', 's', 1], ['Ganancia', 's', 1], ['Margen', 'p']], Object.entries(x.prod).map(([k, [q, v, c]]) => [P(+k)?.nombre || 'Producto', P(+k)?.cat || '', q, v, c, v - c, v ? (v - c) / v : 0]).sort((a, b) => b[3] - a[3])]);
      cuerpo = `<nav class="temas" aria-label="Tema del reporte">${T.map(([k, t]) => `<button data-a="tema" data-v="${k}" ${k === sel[0] ? 'aria-current="true"' : ''}>${t}</button>`).join('')}</nav><div class="rejilla tema-${sel[0]}">${sel[2]}</div>`;
    }
    return cab('Mi Negocio', globalThis.EXCEL ? botonExcel('todo', 'Exportar todo en Excel', 'verde') : '', R.txt)
      + `<div class="periodo" role="group" aria-label="Periodo">${per.map(([k, t]) => `<button data-a="per" data-k="${k}" aria-pressed="${V.per === k}">${t}</button>`).join('')}</div>
      <div class="ahora"><span>Ahora mismo:</span><span><b>${sol0(hoy.v)}</b> vendidos hoy</span>${aviso1(ab.length, `${ab.length === 1 ? 'pedido abierto' : 'pedidos abiertos'}, ${sol0(suma(ab, (m) => total(m.items)))} por cobrar`, 'mesas')}${aviso1(pend, pend === 1 ? 'anulación por aprobar' : 'anulaciones por aprobar', 'control')}${aviso1(bajos, 'insumos de barra por reponer', 'repisa')}${aviso1(agot, agot === 1 ? 'plato por agotarse' : 'platos por agotarse', 'productos')}</div>
      <div class="kpis">${kpi('Ventas', (z) => z.v, sol0)}${kpi('Ganancia después de insumos', (z) => z.v - z.c, sol0, (z) => `${num(pct(z.v - z.c, z.v), 0)} % de la venta`)}${kpi('Pedidos cobrados', (z) => z.n, (n) => num(n, 0))}${kpi('Ticket promedio', (z) => z.n ? z.v / z.n : 0, sol)}</div>
      ${cuerpo}`;
  },
  control() {
    const pend = S.anul.filter((a) => a.estado === 'pendiente');
    const TIPOS = { pedido: 'Pedidos', cobro: 'Cobros', anulacion: 'Anulaciones', mesa: 'Mesas', cotizacion: 'Cotizaciones', precio: 'Precios', stock: 'Stock', merma: 'Mermas', conteo: 'Conteos', caja: 'Caja', usuario: 'Usuarios', sesion: 'Turnos' };
    const lg = S.log.filter((l) => (!V.mozo || l.user === V.mozo) && (!V.tipo || l.tipo === V.tipo));
    return cab('Control de mozos')
      + (pend.length ? `<section class="panel aviso"><h2>${plural(pend.length, 'anulación espera', 'anulaciones esperan')} tu respuesta</h2>${pend.map((a) => `<div class="pend"><div><b>${a.q} ${esc(P(a.pid).nombre)}, ${sol(a.q * a.pr)}</b><p>${esc(nom(a.mozo))}, ${sitioM(a.mesa)}, hace ${hace(a.t)}. ${esc(a.motivo)}.</p></div><div class="fila"><button class="btn verde" data-a="resolver" data-id="${a.id}" data-v="devuelto">Aprobar y devolver al stock</button><button class="btn" data-a="resolver" data-id="${a.id}" data-v="merma">Aprobar como merma</button><button class="btn" data-a="resolver" data-id="${a.id}" data-v="no">Rechazar</button></div></div>`).join('')}</section>` : '')
      + `<section class="panel">${tabla(['Mozo', '>Vendido', '>Ventas', '>Ticket prom.', '>Pedidos abiertos', '>Anulado', '>% anulado', ''], porMozo().map((m) => `<tr class="${V.mozo === m.u.id ? 'sel' : ''}"><td><b>${esc(m.u.nombre)}</b></td><td class="der num">${sol(m.tot)}</td><td class="der num">${m.n}</td><td class="der num">${sol(m.n ? m.tot / m.n : 0)}</td><td class="der num">${m.ab}</td><td class="der num">${sol(m.an)} (${m.nan})</td><td class="der"><span class="pill ${m.pc > 5 ? 'critico' : ''}">${num(m.pc)} %${m.pc > 5 ? ', revisar' : ''}</span></td><td class="der"><button class="liga" data-a="verMozo" data-v="${m.u.id}">${V.mozo === m.u.id ? 'Ver a todos' : 'Ver movimientos'}</button></td></tr>`))}</section>
      <div class="cab"><h2>${V.mozo ? 'Movimientos de ' + esc(nom(V.mozo)) : 'Todos los movimientos'}</h2><div class="fila"><select id="f-mozo" data-c="mozo" aria-label="Persona"><option value="">Todo el personal</option>${S.usuarios.map((u) => `<option value="${u.id}" ${V.mozo === u.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select><select id="f-tipo" data-c="tipo" aria-label="Tipo de movimiento"><option value="">Todos los tipos</option>${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}" ${V.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
      <section class="panel"><ol class="linea">${lg.slice(0, 100).map((l) => `<li class="${l.tipo}"><time>${hora(l.t)}</time><div><b>${esc(nom(l.user))}</b>${l.mesa ? `, ${sitioM(l.mesa)}` : ''}<p>${esc(l.texto)}</p></div>${l.monto == null ? '' : `<strong>${l.monto < 0 ? '−' : ''}${sol(Math.abs(l.monto))}</strong>`}</li>`).join('') || '<li>Sin movimientos con este filtro.</li>'}</ol></section>`;
  },
  productos() {
    const adm = user().rol === 'admin', ps = buscar(S.productos).filter((p) => !p.borrado && (adm || p.activo) && (!V.bajo || disp(p) <= p.min));
    const herr = `<div class="fila herr">${buscador()}<div class="grupo"><span class="oscuro">${ic('productos')}</span><select id="f-cat" data-c="catsel" aria-label="Categoría"><option value="">Todas las Categorías</option>${CATS.map((c) => `<option ${V.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div><span class="hueco"></span>${adm ? `<button class="btn oscuro" data-a="modal" data-t="producto">${ic('mas')}Registrar Producto</button>` : ''}</div>`;
    const n = (p) => esc(p.nombre), ata = (p) => p.combo ? 'Combo: cambiar lo que trae' : p.rec ? 'Ver receta' : 'Vincular productos (combo)';
    const acc = (p) => `<span class="acc"><button class="a-ver" data-a="modal" data-t="ver" data-id="${p.id}" title="Ver" aria-label="Ver ${n(p)}">${ic('ojo')}</button><button class="a-vin ${p.combo || p.rec ? 'si' : ''}" data-a="modal" data-t="vincular" data-id="${p.id}" title="${ata(p)}" aria-label="${ata(p)}: ${n(p)}">${ic('vincular')}</button><button class="cobre a-edi" data-a="modal" data-t="editar" data-id="${p.id}" title="Editar" aria-label="Editar ${n(p)}">${ic('orden')}</button><button class="peligro" data-a="modal" data-t="eliminar" data-id="${p.id}" title="Eliminar" aria-label="Eliminar ${n(p)}">${ic('basura')}</button></span>`;
    const caja = (p, k, cl, min, step) => `<input class="n ${cl}" id="${k}-${p.id}" type="number" min="${min}" step="${step}" value="${(p[k] || 0).toFixed(2)}" data-c="${k}" data-id="${p.id}" aria-label="${k === 'precio2' ? 'Precio 2' : k[0].toUpperCase() + k.slice(1)} de ${n(p)}">`;
    const fila = (p, i) => `<tr class="${p.activo ? '' : 'inactivo'}"><td><b>${i + 1}.</b></td><td><span class="mini" style="background:${FONDO[p.cat]}">${imagen(p)}</span>${n(p)}${p.combo ? `<small class="trae">${p.combo.map(([c, q]) => q + ' ' + esc(P(c).nombre)).join(' + ')}</small>` : ''}</td><td>${chip(p.cat)}</td><td>${pill(p)}</td>${adm ? `<td class="der">${p.rec || p.combo ? `<span class="v-costo">${costo(p).toFixed(2)}</span>` : caja(p, 'costo', 'v-costo', 0, 0.1)}</td><td class="der">${caja(p, 'precio', 'v-precio', 0, 0.5)}</td><td class="der">${caja(p, 'precio2', 'v-precio2', 0, 0.5)}</td><td class="der margen">${margen(p)}</td><td class="der">${acc(p)}</td>` : `<td class="der"><span class="v-precio">${p.precio.toFixed(2)}</span></td>`}</tr>`;
    HOJAS = adm ? [['Productos', 'Productos', [['Producto', 't'], ['Categoría', 't'], ['Stock', 'n'], ['Costo', 's'], ['Precio', 's'], ['Precio 2', 's'], ['Margen', 'p']], ps.map((p) => [p.nombre, p.cat, disp(p), costo(p), p.precio, p.precio2 || 0, (p.precio - costo(p)) / p.precio])]] : [];
    return tarjeta('Productos', `<label class="check">Filtrar Bajo Stock<input type="checkbox" role="switch" id="f-bajo" data-c="bajo" ${V.bajo ? 'checked' : ''}></label>${adm && globalThis.EXCEL ? botonExcel(0) : ''}`, herr + tabla(adm ? ['N°', 'Producto', 'Categoría', 'Stock', '>Costo (S/)', '>Precio (S/)', GUIA ? '>Precio 2 (S/)' : '>Delivery (S/)', '>Margen', '>Acciones'] : ['N°', 'Producto', 'Categoría', 'Stock', '>Precio (S/)'], ps.map(fila), 'Ningún producto con este filtro.'));
  },
  /* Panel Administrativo: hoy por medio de pago, la semana y el año, como en el sistema de referencia */
  panel() {
    HOJAS = [];
    const hoy = HOY(), d0 = new Date(hoy), Y = d0.getFullYear(), cs = S.compras, por = (a) => a.reduce((o, x) => { for (const [m, v] of pagos(x)) o[m] = (o[m] || 0) + v; return o; }, {});
    const MED = [['Efectivo', 'Efectivo', 'dinero'], ['Yape', 'Yape', 'celu'], ['Plin', 'Plin', 'celu'], ['Transferencia', 'Transf.', 'tarjeta'], ['Deuda', 'Deuda', 'orden'], ['Tarjeta', 'POS', 'tarjeta']];
    const dia = (t, cl, o, pie = '') => { const tot = suma(MED, ([k]) => k === 'Deuda' ? 0 : o[k] || 0); return `<section class="dia ${cl}"><header><h2>${t}</h2><b>${sol(tot)}</b></header>${pie}<ul>${MED.map(([k, n, i]) => { const v = o[k] || 0, p = k !== 'Deuda' && tot ? v / tot * 100 : 0; return `<li class="m-${k}"><span class="cuadro">${ic(i)}</span><div><p><span>${n}</span><b>${sol(v)}</b></p><i class="avance" title="${num(p, 2)} %"><b style="width:${p}%">${p >= 9 ? num(p, 2) + '%' : ''}</b></i>${k === 'Deuda' ? '<small>No suma en el total del día</small>' : ''}</div></li>`; }).join('')}</ul></section>`; };
    const lun = (d0.getDay() + 6) % 7, el = (k) => +new Date(Y, d0.getMonth(), d0.getDate() - lun + k), mapa = new Map(DIAS().map((d) => [d.t, d.v]));
    const sem = Array.from({ length: 7 }, (_, k) => { const t = el(k), n = SEM[(k + 1) % 7]; return { et: n[0].toUpperCase() + n.slice(1), v: t > hoy ? (GUIA ? 0 : null) : mapa.get(t) || 0, a: mapa.get(el(k - 7)) || 0 }; });
    const ms = MESES.map((m, k) => ({ a: +new Date(Y, k, 1), et: m[0].toUpperCase() + m.slice(1, 3), ...junta(+new Date(Y, k, 1), Math.min(+new Date(Y, k + 1, 0), hoy)) })), T = (k) => suma(ms, (m) => typeof k === 'function' ? k(m) : m[k]);
    const tt = (a) => `<p class="totales">${a.map(([n, v]) => `<span>• ${n}: <b>${sol(v)}</b></span>`).join(' | ')}</p>`;
    const sec = (t, i, info, cuerpo) => `<section class="tarjeta bloque"><header><h1>${ic(i)}${t}<span class="info" tabindex="0" title="${info}" aria-label="${info}">${ic('info')}</span></h1></header><div class="dentro">${cuerpo}</div></section>`;
    const fv = (m) => m.cp['Factura'] || 0, bv = (m) => m.cp['Boleta'] || 0, nv = (m) => m.cp['Nota de venta'] || 0, np = (m) => m.k - m.kf;
    const vs = S.ventas.filter((v) => v.met !== 'Deuda'), ant = mapa.get(+new Date(Y, d0.getMonth(), d0.getDate() - 7)) || 0;
    const pieV = true ? '' : `<p class="dato">${plural(S.ventas.length, 'venta', 'ventas')}, ticket promedio ${sol(S.ventas.length ? suma(S.ventas, (v) => v.total) / S.ventas.length : 0)}. El ${SEM[d0.getDay()]} pasado se vendieron ${sol0(ant)} en todo el día.</p>`;
    const pieC = true ? '' : `<p class="dato">${cs.length ? `${plural(cs.length, 'compra', 'compras')} hoy.` : 'Sin compras hoy.'} <button class="liga" data-a="ir" data-v="comprados">Ver o registrar</button></p>`;
    return ''
      + `<div class="adm">${dia('Ventas del día', 'd-ventas', por(S.ventas), pieV)}${dia('Compras del día', 'd-compras', por(cs), pieC)}${sec('Ventas de la semana', 'resumen', GUIA ? 'Ventas de lunes a domingo de esta semana' : 'Ventas de lunes a domingo. La línea punteada es la semana pasada', area(sem))}</div>`
      + sec('Ventas y compras mensuales', 'panel', `Ventas, compras y gastos de cada mes de ${Y}`, tt([['Total Ventas', T('v')], ['Total Compras', T('k')], ['Total Gastos', T('g')]]) + grupos(ms.map((m) => m.et), [{ n: 'Ventas', cl: 's-ventas', v: ms.map((m) => m.v) }, { n: 'Compras', cl: 's-compras', v: ms.map((m) => m.k) }, { n: 'Gastos', cl: 's-gastos', v: ms.map((m) => m.g) }]) + enTabla('Ventas y compras', `Ventas, compras y gastos ${Y}`, [['Mes', 'm'], ['Ventas', 's', 1], ['Compras', 's', 1], ['Gastos', 's', 1]], ms.map((m) => [m.a, m.v, m.k, m.g])))
      + sec('Ventas mensuales | Comprobantes emitidos', 'pos', 'Lo vendido cada mes según el comprobante entregado', tt([['Facturas', T(fv)], ['Boletas', T(bv)], ['Notas de Venta', T(nv)]]) + grupos(ms.map((m) => m.et), [{ n: 'Facturas', cl: 's-fact', v: ms.map(fv) }, { n: 'Boletas', cl: 's-bol', v: ms.map(bv) }, { n: 'Notas de Venta', cl: 's-nv', v: ms.map(nv) }]) + enTabla('Comprobantes', `Ventas por comprobante ${Y}`, [['Mes', 'm'], ['Facturas', 's', 1], ['Boletas', 's', 1], ['Notas de venta', 's', 1]], ms.map((m) => [m.a, fv(m), bv(m), nv(m)])))
      + sec('Compras mensuales | Tipos de compra', 'comprados', 'Compras de cada mes según su comprobante', tt([['Notas de Pedido', T(np)], ['Compras Facturadas', T('kf')]]) + grupos(ms.map((m) => m.et), [{ n: 'Notas de Pedido', cl: 's-np', v: ms.map(np) }, { n: 'Compras Facturadas', cl: 's-cf', v: ms.map((m) => m.kf) }]) + enTabla('Tipos de compra', `Compras por tipo ${Y}`, [['Mes', 'm'], ['Notas de pedido', 's', 1], ['Compras facturadas', 's', 1]], ms.map((m) => [m.a, np(m), m.kf])));
  },
  /* Resumen General: utilidad entre dos fechas */
  general() {
    const h = HOY(), n = new Date(h), m0 = +new Date(n.getFullYear(), n.getMonth(), 1);
    let a = V.desde ? +new Date(V.desde + 'T00:00') : m0, b = V.hasta ? +new Date(V.hasta + 'T00:00') : h; if (b < a) [a, b] = [b, a];
    const x = junta(a, b), deu = x.met.Deuda || 0, vc = x.v - deu, kc = x.k - x.kd, bruta = GUIA ? vc - kc : x.v - x.c, neta = bruta - x.g;
    const R = [['Hoy', h, h], ['Este mes', m0, h], ['Mes pasado', +new Date(n.getFullYear(), n.getMonth() - 1, 1), +new Date(n.getFullYear(), n.getMonth(), 0)], ['Este año', +new Date(n.getFullYear(), 0, 1), h]];
    const info = GUIA ? ['Ventas al contado menos compras al contado', 'Utilidad bruta menos gastos operativos'] : [`Lo vendido (${sol(x.v)}, incluidas las deudas) menos lo que costaron sus insumos (${sol(x.c)})`, 'Utilidad bruta menos gastos operativos. Falta restar IGV y renta'];
    const dt = (t, k) => `<dt>${t}<span class="info" tabindex="0" title="${info[k]}" aria-label="${info[k]}">${ic('info')}</span></dt>`;
    const g = (t, i, cl, v, pie) => `<div class="g-${cl}"><h2>${ic(i)}${t}</h2><b>${sol(v)}</b><small>${pie}</small></div>`;
    return tarjeta('Resumen General', '', `<div class="fila fechas"><label>Desde<input type="date" id="desde" data-c="desde" value="${iso(a)}" max="${iso(h)}"></label><label>Hasta<input type="date" id="hasta" data-c="hasta" value="${iso(b)}" max="${iso(h)}"></label>${GUIA ? '' : `<div class="periodo">${R.map(([t, p, q]) => `<button data-a="rango" data-a1="${iso(p)}" data-b1="${iso(q)}" aria-pressed="${p === a && q === b}">${t}</button>`).join('')}</div>`}</div>
      <div class="general"><div class="heroe"><p class="hola">${ic('persona')}Hola ${GUIA ? 'Administrador' : esc(user().nombre)}</p><dl><div>${dt('Utilidad Bruta', 0)}<dd>${sol(bruta)}</dd></div><div>${dt('Utilidad Neta', 1)}<dd class="${neta < 0 ? 'neg' : ''}">${sol(neta)}</dd></div></dl>${GUIA ? '' : `<p class="margen-g">De cada S/ 100 vendidos quedan S/ ${num(x.v ? neta / x.v * 100 : 0, 0)} antes de impuestos.</p>`}</div>
      <div class="tres-g">${g('Ventas (Contado)', 'pos', 'v', vc, `Por Cobrar: ${sol(deu)}`)}${g('Compras (Contado)', 'comprados', 'k', kc, `Por Pagar: ${sol(x.kd)}`)}${g('Gastos (Contado)', 'gastos', 'g', x.g, 'No hay Crédito.')}</div></div>
      `, 'general');
  },
  comprados() {
    const org = (c) => c.item[0] === 'i' ? 'Barra' : P(+c.item.slice(2))?.cat || '', un = (c) => c.item[0] === 'i' ? (I(c.item.slice(2)).un === 'und' ? 'und' : 'bot.') : 'porc.';
    const cs = S.compras.filter((c) => coincide(nomCompra(c), org(c), c.prov, c.comp, c.tipo, c.met)), g = new Map();
    for (const c of cs) { const z = g.get(c.item) || { c, q: 0, t: 0 }; z.q += c.q; z.t += c.total; if (c.t >= z.c.t) z.c = c; g.set(c.item, z); }
    const gs = [...g.values()].sort((a, b) => b.t - a.t);
    HOJAS = [['Productos comprados', 'Productos comprados', [['Producto', 't'], ['Categoría', 't'], ['Cantidad', 'n', 1], ['Total compras', 's', 1], ['Último proveedor', 't']], gs.map((z) => [nomCompra(z.c), org(z.c), z.q, z.t, z.c.prov])]];
    return tarjeta('Productos Comprados', globalThis.EXCEL && gs.length ? botonExcel(0) : '', `<div class="fila herr">${buscador('Producto, Proveedor, Comprobante')}<span class="hueco"></span><button class="btn oscuro" data-a="modal" data-t="compra">${ic('mas')}Registrar Compra</button></div>${tabla(['N°', 'Producto', 'Categoría', '>Cant. Comprada', '>Total Compras', 'Última Compra'], gs.map((z, i) => `<tr><td><b>${i + 1}.</b></td><td>${esc(nomCompra(z.c))}</td><td>${chip(org(z.c))}</td><td class="der"><span class="pill">${z.q} ${un(z.c)}</span></td><td class="der">${dinero(z.t, 'sale')}</td><td>${esc(z.c.prov)}<small class="f">${hora(z.c.t)}</small></td></tr>`), 'Todavía no hay compras con esa búsqueda.')}`)
      + tarjeta('Compras Registradas', '', tabla(['N°', 'Fecha', 'Usuario', 'Proveedor', 'Comprobante', 'Medio de Pago', 'Detalle', '>Total'], cs.map((c, i) => `<tr><td><b>${i + 1}.</b></td><td>${fecha(c.t)}</td><td>${esc(nom(c.user))}</td><td>${esc(c.prov)}</td><td><b class="cob">${c.comp}</b><small class="f">${c.tipo}</small></td><td><span class="medio ${c.met}">${c.met === 'Deuda' ? 'Por pagar' : c.met}</span></td><td>${c.q} ${un(c)} ${esc(nomCompra(c))}</td><td class="der">${dinero(c.total, 'sale')}</td></tr>`), 'No hay compras registradas.'), 'historial');
  },
  kardex: () => tarjeta('Movimientos de Stock', '', `<div class="fila herr">${buscador('Producto, Usuario, Motivo')}</div>${tabla(['Fecha', 'Producto', 'Movimiento', '>Cantidad', '>Saldo', 'Usuario', 'Motivo'], S.kardex.filter((k) => (user().rol === 'admin' || S.insumos.some((i) => i.nombre === k.item)) && coincide(k.item, k.tipo, k.motivo, nom(k.user))).slice(0, 120).map((k) => `<tr><td>${fecha(k.t)}</td><td>${esc(k.item)}</td><td>${chip(k.tipo)}</td><td class="der num">${esc(k.q)}</td><td class="der num">${esc(k.saldo)}</td><td>${esc(nom(k.user))}</td><td>${esc(k.motivo)}</td></tr>`), 'Sin movimientos con esa búsqueda.')}`),
  repisa() {
    const adm = user().rol === 'admin', falta = S.insumos.filter((i) => nivel(i) !== 'ok'), pp = S.pedidos.find((p) => p.estado === 'pendiente');
    const falt = (i) => Math.ceil(i.par - botellas(i)), un = (i) => i.un === 'und' ? 'und' : 'bot.';
    const celda = (i) => {
      const b = botellas(i), c = Math.floor(b + 1e-6), a = Math.max(0, b - c), s = nivel(i), und = i.un === 'und';
      const t = und ? num(b, 0) + ' und' : a > .01 ? `${c} + ${Math.max(1, Math.round(a * 10))}/10` : c + ' cerradas', n = und || a <= .01 ? (b ? 1 : 0) : a;
      return `<button class="bot ${s}" data-a="modal" data-t="insumo" data-id="${i.id}">${botella(i.id, i.forma, i.color, n)}<span class="tabla-r"></span><b>${esc(i.nombre)}</b><strong>${t}</strong><small>${s === 'ok' ? 'Ideal' : s === 'bajo' ? 'Bajo, ideal' : 'Crítico, ideal'} ${i.par}</small></button>`;
    };
    return cab('Stock de barra', `<button class="btn" data-a="modal" data-t="cortesia">Registrar cortesía</button>${adm ? '' : '<button class="btn cobre" data-a="ir" data-v="conteo">Contar turno</button>'}`, `${adm ? sol(suma(S.insumos, (i) => botellas(i) * i.costo)) + ' en stock al costo. ' : ''}${falta.length ? plural(falta.length, 'insumo está', 'insumos están') + ' bajo el ideal.' : 'Todo está sobre el ideal.'}`)
      + `<h2>Licores e insumos</h2><div class="repisa">${S.insumos.filter((i) => i.un === 'ml').map(celda).join('')}</div><h2>Botellas por unidad</h2><div class="repisa">${S.insumos.filter((i) => i.un === 'und').map(celda).join('')}</div>
      <section class="panel"><h2>Lista de reposición</h2>${pp ? `<p>Pedido enviado por ${esc(nom(pp.user))} a las ${hora(pp.t)}</p><ul class="simple">${pp.filas.map((f) => `<li>${esc(I(f.id).nombre)}<b>${f.q} ${un(I(f.id))}</b></li>`).join('')}</ul>${adm ? '<button class="btn verde" data-a="recibir">Marcar como recibido</button>' : '<p>Esperando que administración lo compre.</p>'}`
        : falta.length ? `<ul class="simple">${falta.map((i) => `<li>${esc(i.nombre)}<b>pedir ${falt(i)} ${un(i)}${adm ? ', ' + sol(falt(i) * i.costo) : ''}</b></li>`).join('')}</ul><button class="btn cobre" data-a="pedir">${adm ? 'Crear pedido' : 'Enviar pedido a administración'}</button>` : '<p>No falta nada por ahora.</p>'}</section>`;
  },
  comandas: () => tablero('barra'),
  conteo() {
    const adm = user().rol === 'admin';
    const hist = S.conteos.map((c) => {
      const f = c.filas.filter((r) => Math.abs(r.real - r.teo) > .5), d = difer(c.filas);
      return `<section class="panel"><div class="cab"><h2>${c.turno}, ${hora(c.t)}</h2><p>Contó ${esc(nom(c.user))}. ${Math.abs(d) < .01 ? 'Cuadró.' : adm ? `${d < 0 ? 'Faltan' : 'Sobran'} ${sol(Math.abs(d))} al costo.` : ''}</p></div>${tabla(['Insumo', '>Debía haber', '>Se contó', '>Diferencia', ...(adm ? ['>Al costo'] : [])], f.map((r) => { const i = I(r.id), x = r.real - r.teo; return `<tr><td><b>${esc(i.nombre)}</b></td><td class="der num">${cant(i, r.teo)}</td><td class="der num">${cant(i, r.real)}</td><td class="der"><span class="pill ${x < 0 ? 'critico' : 'bajo'}">${x < 0 ? '−' : '+'}${cant(i, Math.abs(x))}</span></td>${adm ? `<td class="der num">${sol(Math.abs(x) / i.tam * i.costo)}</td>` : ''}</tr>`; }), 'Sin diferencias.')}</section>`;
    }).join('');
    if (adm) return cab('Conteos de barra') + hist;
    return cab('Conteo de turno')
      + `<form class="panel" data-f="conteo"><label>Momento<select name="turno" id="turno"><option>Cierre</option><option>Cambio de turno</option><option>Apertura</option></select></label><div class="conteo">${S.insumos.map((i) => `<fieldset><legend>${esc(i.nombre)}</legend><label>${i.un === 'und' ? 'Unidades' : 'Cerradas'}<input type="number" min="0" step="1" required name="c-${i.id}" id="k-${i.id}" inputmode="numeric"></label>${i.un === 'ml' ? `<label><span>Abierta: <output>0/10</output></span><input type="range" min="0" max="10" value="0" name="a-${i.id}" id="a-${i.id}" data-i="decimo"></label>` : ''}</fieldset>`).join('')}</div><button class="btn cobre">Registrar conteo</button></form><h2>Conteos de hoy</h2>${hist}`;
  },
  recetas() {
    const adm = user().rol === 'admin';
    return cab('Recetas') + `<div class="recetas">${S.productos.filter((p) => p.cat === 'Cocteles' && !p.borrado).map((p) => { const lim = p.rec.reduce((a, b) => I(a[0]).stock / a[1] <= I(b[0]).stock / b[1] ? a : b); return `<article class="panel"><span class="foto" style="background:${FONDO.Cocteles}">${imagen(p)}</span><h2>${esc(p.nombre)}</h2><ul class="simple">${p.rec.map(([i, q]) => `<li>${esc(I(i).nombre)}<b>${q} ml</b></li>`).join('')}</ul><p>Alcanza para <b>${disp(p)}</b>. Primero se acaba: ${esc(I(lim[0]).nombre)}.</p>${adm ? `<p>Cuesta ${sol(costo(p))}, el ${num(costo(p) / p.precio * 100, 0)} % del precio.</p>` : ''}</article>`; }).join('')}</div>`;
  },
  caja() {
    const de = S.cajaDesde || 0, vc = S.ventas.filter((v) => v.t >= de), by = (m) => suma(vc, (v) => pagado(v, m)), c = S.caja.cierre, dif = c && c.contado - c.esperado, g = suma(S.gastos.filter((x) => x.t >= de), (x) => x.monto), k = suma(S.compras.filter((x) => x.t >= de && x.met === 'Efectivo'), (x) => x.total);
    const li = (i, col, a, b, v, cl = '') => `<li><span class="cuadro" style="background:${col}">${ic(i)}</span><div><b>${a}</b><small>${b}</small></div><strong class="${cl}">${v}</strong></li>`;
    return tarjeta('Caja Chica', '', `<div class="caja"><section><h2>${ic('lista')}Detalle de Caja Chica (Efectivo)</h2><ul>
      ${li('fecha', '#e4d6c5', 'Inicio de Caja', '', fecha(S.caja.t))}${li('dinero', '#e4d6c5', 'Monto Inicial', '', sol(S.caja.inicial))}${li('pos', '#dcebd2', 'Ventas en Efectivo', 'Ingresos', sol(by('Efectivo')) + '<br><button class="liga" data-a="ir" data-v="historial">Ver ventas</button>', 'bien')}${li('gastos', '#fae7bf', 'Gastos Operativos', 'Salidas', sol(g) + '<br><button class="liga" data-a="ir" data-v="gastos">Ver gastos</button>', 'sale')}${k ? li('comprados', '#f3dbd6', 'Compras en Efectivo', 'Salidas', sol(k) + '<br><button class="liga" data-a="ir" data-v="comprados">Ver compras</button>', 'sale') : ''}</ul><ul>${li('dinero', '#e4d6c5', 'Monto Final', 'Total', sol(enCaja()))}${li('caja', '#f3dbd6', 'Estado de Caja Chica', '', c ? 'CERRADA' : 'ABIERTA', c ? 'sale' : 'bien')}</ul>
      ${c ? `<p class="cierre">Cerrada a las ${hora(c.t)}. Se contaron ${sol(c.contado)} y debía haber ${sol(c.esperado)}: ${Math.abs(dif) < .01 ? 'la caja cuadró.' : `${dif < 0 ? 'faltan' : 'sobran'} ${sol(Math.abs(dif))}.`}</p>` : ''}
      <div class="fila centro"><button class="btn oscuro" data-a="abrirCaja" ${c ? '' : 'disabled'}>${ic('orden')}Abrir Caja Chica</button><button class="btn rojo" data-a="modal" data-t="cierre" ${c ? 'disabled' : ''}>${ic('x')}Cerrar Caja Chica</button></div></section>
      <section><h2>${ic('dinero')}Otros Medios de Pago</h2><ul>${[['Yape', 'celu', '#e8dcef'], ['Plin', 'celu', '#d3e8ec'], ['Transferencia', 'tarjeta', '#fae7bf'], ['Tarjeta', 'tarjeta', '#f3dbd6']].map(([m, i, col]) => li(i, col, m === 'Tarjeta' ? 'POS (tarjeta)' : m, 'Ventas', sol(by(m)), 'bien')).join('')}</ul><ul>${li('dinero', '#dcebd2', 'Total sin efectivo', 'Ventas', sol(suma(vc, (v) => v.total - pagado(v, 'Efectivo') - pagado(v, 'Deuda'))), 'bien')}${li('orden', '#f3dbd6', 'Por cobrar (deuda)', 'No entra a caja', sol(by('Deuda')), 'sale')}</ul></section></div>`);
  },
  gastos: () => tarjeta('Gastos Operativos', '', `<div class="fila herr">${buscador('Usuario, Descripción')}<span class="hueco"></span><button class="btn oscuro" data-a="modal" data-t="gasto" ${S.caja.cierre ? 'disabled' : ''}>${ic('mas')}Registrar Gasto</button></div>${tabla(['N°', 'Fecha', 'Usuario', '>Total', 'Descripción del Gasto', 'Medio de Pago'], [...S.gastos].reverse().filter((x) => coincide(x.texto, nom(x.user))).map((x, i) => `<tr><td><b>${i + 1}.</b></td><td>${fecha(x.t)}</td><td>${esc(nom(x.user))}</td><td class="der">${dinero(x.monto, 'sale')}</td><td>${esc(x.texto)}</td><td><span class="medio Efectivo">Efectivo</span></td></tr>`), 'No hay gastos con esa búsqueda.')}`),
  ajustes() {
    const L = local();
    return tarjeta('Datos del Local', '', `<div class="ajustes-g"><form class="ajustes" data-f="ajustes">${campo('Nombre del local', `id="aj-n" name="nombre" required maxlength="60" value="${esc(L.nombre)}"`)}${campo('Giro', `id="aj-g" name="giro" maxlength="60" value="${esc(L.giro)}"`)}<div class="fila dos">${campo('RUC', `id="aj-r" name="ruc" inputmode="numeric" maxlength="11" pattern="[0-9]{11}" title="11 dígitos" value="${/^\d{11}$/.test(L.ruc) ? L.ruc : ''}"`)}${campo('Teléfono', `id="aj-t" name="telefono" maxlength="20" value="${esc(L.telefono)}"`)}</div>${campo('Dirección', `id="aj-d" name="direccion" maxlength="90" value="${esc(L.direccion)}"`)}<label class="check">Imprimir la comanda de cocina al registrar el pedido<input type="checkbox" role="switch" id="aj-i" name="imprimir" ${L.imprimir ? 'checked' : ''}></label><div><button class="btn oscuro">Guardar</button></div></form>${boleta({ tipo: 'Precuenta', t: Date.now(), mesa: 1, mozo: S.sesion, cliente: 0, items: [{ pid: S.productos[1].id, q: 1, pr: S.productos[1].precio }] })}</div>`);
  },
  usuarios() {
    const Q = { mozo: 'Mesas, llevar, delivery, venta directa, cotizaciones y sus propias ventas. No ve costos, caja ni lo que hacen otros.', bartender: 'Comandas, stock, conteo y recetas de barra. No ve costos ni ventas.', admin: 'Todo: precios, stock, caja, control de personal y barra.' };
    return cab('Usuarios', `<button class="btn oscuro" data-a="modal" data-t="usuario">${ic('mas')}Nuevo usuario</button>`) + `<section class="panel">${tabla(['Nombre', 'Usuario', 'Rol', 'Qué puede ver', 'Puede cobrar', 'Contraseña', 'Acceso'], S.usuarios.map((u) => `<tr class="${u.activo ? '' : 'inactivo'}"><td><b>${esc(u.nombre)}</b></td><td>${esc(u.usuario || u.id)}</td><td>${chip(ROL[u.rol])}</td><td>${Q[u.rol]}</td><td>${u.rol === 'mozo' ? `<label class="check"><input type="checkbox" id="co-${u.id}" data-c="cobra" data-id="${u.id}" ${u.cobrar ? 'checked' : ''}>${u.cobrar ? 'Sí' : 'No'}</label>` : u.rol === 'admin' ? 'Sí' : 'No'}</td><td><button class="liga" data-a="modal" data-t="clave" data-id="${u.id}">Cambiar</button></td><td>${u.id === S.sesion ? 'Tu usuario' : `<button class="liga" data-a="acceso" data-id="${u.id}">${u.activo ? 'Suspender' : 'Reactivar'}</button>`}</td></tr>`))}</section>`;
  },
};
/* Comandas de cocina o barra: por preparar, preparando y listas */
function tablero(area) {
  const todas = S.tickets.filter((x) => x.area === area);
  const col = (e, t, acc) => {
    let ts = todas.filter((x) => x.estado === e).sort((a, b) => a.t - b.t); const n = ts.length;
    if (e === 'listo') ts = ts.sort((a, b) => (b.tListo || b.t) - (a.tListo || a.t)).slice(0, 12);
    return `<section class="columna"><h2>${t} <span>${n}</span></h2>${ts.map((x) => { const tarde = e !== 'listo' && Date.now() - x.t > (area === 'cocina' ? 20 : 10) * MIN; return `<article class="papel ${tarde ? 'tarde' : ''} ${x.adic ? 'adic' : ''}"><header><b>${x.mesa ? sitio(x.mesa) : 'Directa'}</b><span>${e === 'listo' ? hora(x.tListo || x.t) : hace(x.t)}</span></header><p class="quien">${esc(nom(x.mozo))}, N° ${x.num}${x.adic ? ' <em>Adicional</em>' : ''}</p><ul>${x.items.map((i) => `<li><b>${i.q}</b><span>${esc(P(i.pid).nombre)}${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</span></li>`).join('')}</ul>${x.nota ? `<p class="nota-c">${esc(x.nota)}</p>` : ''}<footer>${area === 'cocina' ? `<button class="btn chico" data-a="modal" data-t="comanda" data-id="${x.id}" aria-label="Imprimir comanda ${x.num}" title="Imprimir">${ic('imprimir')}</button>` : '<span></span>'}${acc ? `<button class="btn ${e === 'nuevo' ? 'cobre' : 'verde'}" data-a="ticket" data-id="${x.id}">${acc}</button>` : ''}</footer></article>`; }).join('') || '<p class="vacio">Sin comandas.</p>'}</section>`;
  };
  return cab(area === 'cocina' ? 'Comandas de cocina' : 'Comandas de barra') + `<div class="columnas">${col('nuevo', 'Por preparar', 'Preparar')}${col('preparando', 'Preparando', 'Listo')}${col('listo', 'Listas', '')}</div>`;
}
/* Comanda de cocina en ticketera de 80 mm: solo los platos, nunca bebidas. En demo-guia la nota va en su columna, al costado del plato */
function comanda(m, its, adic, copia) {
  const z = PISOS[zona(m.n)], d = new Date(), nota = (i) => i.combo ? i.suya : i.nota, hay = GUIA && its.some(nota);
  return `<div class="boleta comanda"><p class="lugar">${sitio(m.n)}</p><p class="zona-c">${z[3] ? (z[0] === 'Llevar' ? 'Para llevar' : 'Delivery') : z[0]}</p>${z[3] && m.obs ? `<p class="dir">${z[0] === 'Delivery' ? 'Entregar en' : 'Recoge'}: ${esc(m.obs)}</p>` : ''}${adic ? '<p class="adic">ADICIONAL</p>' : copia ? '<p class="adic">COPIA</p>' : ''}
    <p class="fh">${d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })} | ${hora(+d)}</p><p class="fh">Atendió: ${esc(nom(m.mozo))}</p>
    <table><thead><tr><th>Cant.</th><th>Descripción</th>${hay ? '<th>Nota</th>' : ''}</tr></thead><tbody>${its.map((i) => `<tr><td>${i.q}</td><td>${esc(P(i.pid).nombre)}${GUIA ? (i.combo ? `<small>${esc(i.combo)}</small>` : '') : i.nota ? `<small>» ${esc(i.nota)}</small>` : ''}</td>${hay ? `<td>${esc(nota(i) || '')}</td>` : ''}</tr>`).join('')}</tbody></table>
    ${m.notaImp ? `<p class="nota-c">NOTA: ${esc(m.notaImp)}</p>` : ''}</div>`;
}
/* Lo vendido entre dos días (si no se dice, hoy). El mozo solo ve lo suyo */
function vendidos(a = HOY(), b = a) {
  const r = {}, mozo = user().rol === 'mozo';
  for (const d of DIAS()) if (d.t >= a && d.t <= b) for (const [k, [q, t]] of Object.entries(mozo ? d.moz[S.sesion] || {} : d.prod)) { const p = P(+k); if (p) { r[k] ||= { p, q: 0, t: 0 }; r[k].q += q; r[k].t += t; } }
  return Object.values(r).sort((a, b) => b.q - a.q || b.t - a.t);
}
/* Pastel (r0 = 0) o dona (r0 = radio del hueco). El porcentaje es dentro de los que se muestran; el monto sale al pasar el mouse */
/* demo-guia/ pone sus colores en globalThis.COLORES: ahí un producto lleva el mismo color en los dos gráficos */
const TONOS = globalThis.COLORES || ['#008ffb', '#00c98a', '#feb019', '#ff4560', '#775dd0', '#2b5c9e', '#7a9a01', '#f86624', '#c2408f', '#546e7a'], TONOS2 = ['#804848', '#485c80', '#75b0d5', '#248a78', '#0a5939', '#487f5a', '#5f6d67', '#77a54b', '#755f0f', '#d16705'];
function mismos(a, b) { const libres = TONOS.filter((_, i) => !b.includes(a[i])); return b.map((id) => { const i = a.indexOf(id); return i < 0 ? libres.shift() : TONOS[i]; }); }
function pastel(filas, tonos, r0, fmt) {
  if (!filas.length) return '<p class="vacio">Todavía no hay ventas.</p>';
  const tot = suma(filas, (f) => f[1]), R = 180, xy = (a, r) => `${(200 + r * Math.sin(a)).toFixed(2)} ${(200 - r * Math.cos(a)).toFixed(2)}`; let ac = 0;
  const g = filas.map(([n, v], i) => { const p = Math.min(v / tot, .9999), a = ac * 2 * Math.PI, b = (ac + p) * 2 * Math.PI, m = (a + b) / 2, r = r0 ? (R + r0) / 2 : R * .72; ac += p; return { s: `<path d="M${xy(a, r0)}L${xy(a, R)}A${R} ${R} 0 ${p > .5 ? 1 : 0} 1 ${xy(b, R)}L${xy(b, r0)}${r0 ? `A${r0} ${r0} 0 ${p > .5 ? 1 : 0} 0 ${xy(a, r0)}` : ''}Z" fill="${tonos[i]}"><title>${esc(n)}: ${fmt(v)}, ${num(v / tot * 100)} %</title></path>`, t: p > .025 ? `<text x="${xy(m, r).split(' ')[0]}" y="${+xy(m, r).split(' ')[1] + 5}">${(v / tot * 100).toFixed(1)}%</text>` : '' }; });
  return `<div class="pastel"><svg viewBox="0 0 400 400" role="img" aria-label="${esc(filas.map(([n, v]) => `${n} ${num(v / tot * 100)} %`).join(', '))}"><defs><radialGradient id="luz${r0}" gradientUnits="userSpaceOnUse" cx="200" cy="200" r="180"><stop offset="${r0 / 180}" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${g.map((x) => x.s).join('')}<circle cx="200" cy="200" r="${(180 + r0) / 2}" fill="none" stroke="url(#luz${r0})" stroke-width="${180 - r0}" pointer-events="none"/>${g.map((x) => x.t).join('')}</svg><ul>${filas.map(([n, v], i) => `<li title="${esc(n)}: ${fmt(v)}"><i style="background:${tonos[i]}"></i>${esc(n)}</li>`).join('')}</ul></div>`;
}
/* ---------- Gráficos del Panel Administrativo (SVG) ---------- */
/* En la versión guía cada barra lleva su monto y el eje dice S/ 0.00, como el sistema de referencia. En la combinada solo se rotula la más alta: el resto se ve al pasar el mouse o en la tabla */
const pasoEje = (mx) => { const p = 10 ** Math.floor(Math.log10(Math.max(mx, 1))), paso = [.2, .25, .5, 1, 2, 2.5, 5].map((k) => k * p).find((k) => mx / k <= 5); return [paso, Math.max(paso, Math.ceil(mx / paso) * paso)]; };
const ejeY = (v) => GUIA ? 'S/ ' + v.toFixed(2) : v >= 1000 ? num(v / 1000, 1) + ' mil' : num(v, 0);
function grupos(et, ss) {
  const W = 1000, H = 290, iz = GUIA ? 80 : 50, ab = 26, ar = 26, [paso, tope] = pasoEje(Math.max(...ss.flatMap((s) => s.v))), y = (v) => ar + (1 - v / tope) * (H - ab - ar), g = (W - iz - 24) / et.length, bw = Math.min(GUIA ? 24 : 18, g * .8 / ss.length), mx = ss.map((s) => Math.max(...s.v));
  let o = '';
  for (let v = 0; v <= tope + 1e-6; v += paso) o += `<line class="rej" x1="${iz}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ey" x="${iz - 8}" y="${y(v) + 4}">${ejeY(v)}</text>`;
  et.forEach((e, i) => {
    const x0 = iz + g * i + (g - bw * ss.length) / 2;
    ss.forEach((s, k) => { const v = s.v[i], x = x0 + bw * k; o += `<rect class="${s.cl}" x="${x + 1}" y="${y(v)}" width="${bw - 2}" height="${Math.max(0, H - ab - y(v))}" rx="2"><title>${e}, ${s.n}: ${sol(v)}</title></rect>`; if (GUIA || (k === 0 && v > 0 && v === mx[0])) o += `<text class="rot" x="${x + bw / 2}" y="${y(v) - 6}">${GUIA ? v.toFixed(2) : sol0(v)}</text>`; });
    o += `<text class="ex" x="${iz + g * i + g / 2}" y="${H - 6}">${e}</text>`;
  });
  return `<div class="graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${ss.map((s) => s.n).join(', ')} por mes">${o}</svg></div><ul class="ley">${ss.map((s) => `<li><i class="${s.cl}"></i>${s.n}</li>`).join('')}</ul>`;
}
/* Área de la semana. En la combinada los días que no llegan no se dibujan en cero y va la semana pasada punteada */
function area(ds) {
  const W = 640, H = 300, iz = GUIA ? 48 : 46, ab = 30, ar = 36, base = H - ab, [paso, tope] = pasoEje(Math.max(...ds.map((d) => Math.max(d.v || 0, GUIA ? 0 : d.a)))), g = (W - iz - 84) / (ds.length - 1), X = (i) => iz + 42 + g * i, y = (v) => ar + (1 - v / tope) * (base - ar);
  const curva = (Q) => Q.map((p, i) => { if (!i) return `M${p[0]},${p[1]}`; const a = Q[i - 2] || Q[i - 1], b = Q[i - 1], d = Q[i + 1] || p; return `C${b[0] + (p[0] - a[0]) / 6},${Math.min(base, b[1] + (p[1] - a[1]) / 6)} ${p[0] - (d[0] - b[0]) / 6},${Math.min(base, p[1] - (d[1] - b[1]) / 6)} ${p[0]},${p[1]}`; }).join('');
  let o = '';
  for (let v = 0; v <= tope + 1e-6; v += paso) o += `<line class="rej" x1="${iz}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ey" x="${iz - 8}" y="${y(v) + 4}">${GUIA ? num(v, 0) : ejeY(v)}</text>`;
  const Q = ds.map((d, i) => d.v == null ? null : [X(i), y(d.v)]).filter(Boolean);
  if (!GUIA) o += `<path class="antes" d="${curva(ds.map((d, i) => [X(i), y(d.a)]))}"/>`;
  if (Q.length) o += `<path class="area" d="${curva(Q)}L${Q.at(-1)[0]},${base}L${Q[0][0]},${base}Z"/><path class="linea" d="${curva(Q)}"/>`;
  ds.forEach((d, i) => {
    o += `<text class="ex" x="${X(i)}" y="${H - 8}">${d.et}</text>`;
    if (d.v == null) return;
    const t = GUIA ? 'S/ ' + d.v.toFixed(2) : sol0(d.v), w = t.length * 6.6 + 10;
    o += `<circle cx="${X(i)}" cy="${y(d.v)}" r="4"><title>${d.et}: ${sol(d.v)}${GUIA ? '' : `, la semana pasada ${sol(d.a)}`}</title></circle>${GUIA ? `<rect class="eti" x="${X(i) - w / 2}" y="${y(d.v) - 26}" width="${w}" height="18" rx="3"/>` : ''}<text class="rot ${GUIA ? 'en-eti' : ''}" x="${X(i)}" y="${y(d.v) - 13}">${t}</text>`;
  });
  return `<div class="graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas de cada día de esta semana">${o}</svg></div>${GUIA ? '' : '<ul class="ley"><li><i class="s-semana"></i>Esta semana</li><li><i class="s-antes"></i>Semana pasada</li></ul>'}`;
}

/* ---------- Panel del dueño ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const sol0 = (n) => (n < 0 ? '−' : '') + 'S/ ' + Math.abs(Math.round(n)).toLocaleString('es-PE');
const HOY = () => new Date().setHours(0, 0, 0, 0);
/* Fecha como la usa <input type="date"> */
const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let HIST;
/* Cada día: ventas, pedidos, insumos, gastos, medios de pago, canales y productos. Hoy sale de lo cobrado en la demo. */
function DIAS() {
  HIST ||= historia().filter((d) => d.t < HOY());
  const h = { t: HOY(), v: 0, n: 0, c: 0, g: suma(S.gastos, (g) => g.monto), k: 0, kf: 0, kd: 0, met: {}, zona: {}, prod: {}, cp: {}, moz: {} };
  for (const c of S.compras) { h.k += c.total; if (c.tipo === 'Factura') h.kf += c.total; if (c.met === 'Deuda') h.kd += c.total; }
  for (const v of S.ventas) {
    const z = v.mesa ? PISOS[zona(v.mesa)][0] : 'Venta directa';
    const cp = Object.keys(PREF).find((k) => v.comp.startsWith(PREF[k])); h.cp[cp] = (h.cp[cp] || 0) + v.total;
    h.v += v.total; h.n++; for (const [m, x] of pagos(v)) h.met[m] = (h.met[m] || 0) + x; h.zona[z] = (h.zona[z] || 0) + v.total;
    for (const i of v.items) { const c = i.q * costo(P(i.pid)), p = h.prod[i.pid] ||= [0, 0, 0]; p[0] += i.q; p[1] += i.q * i.pr; p[2] += c; h.c += c; const z2 = (h.moz[v.mozo] ||= {})[i.pid] ||= [0, 0]; z2[0] += i.q; z2[1] += i.q * i.pr; }
  }
  return [...HIST, h];
}
function junta(a, b) {
  const r = { v: 0, n: 0, c: 0, g: 0, k: 0, kf: 0, kd: 0, met: {}, zona: {}, prod: {}, cp: {} };
  for (const d of DIAS()) if (d.t >= a && d.t <= b) {
    for (const k of ['v', 'n', 'c', 'g', 'k', 'kf', 'kd']) r[k] += d[k] || 0;
    for (const k of ['met', 'zona', 'cp']) for (const n in d[k]) r[k][n] = (r[k][n] || 0) + d[k][n];
    for (const n in d.prod) { const p = r.prod[n] ||= [0, 0, 0]; d.prod[n].forEach((x, i) => { p[i] += x; }); }
  }
  return r;
}
/* Periodo elegido y con qué se compara: un mes con el anterior (mismos días si va en curso), un día con el mismo día de la semana pasada */
function rango(per) {
  const h = HOY(), n = new Date(h), mes = (a) => {
    const d = new Date(a), fin = +new Date(d.getFullYear(), d.getMonth() + 1, 0), b = Math.min(fin, h), ca = new Date(d.getFullYear(), d.getMonth() - 1, 1), cf = new Date(d.getFullYear(), d.getMonth(), 0), dd = new Date(b).getDate();
    const cb = b < fin ? Math.min(+cf, +new Date(ca.getFullYear(), ca.getMonth(), dd)) : +cf, m = MESES[d.getMonth()], cm = MESES[ca.getMonth()];
    return { tipo: 'mes', a, b, ca: +ca, cb, cmp: cm, txt: b < fin ? `Del 1 al ${dd} de ${m}, comparado con los mismos días de ${cm}.` : `${m[0].toUpperCase() + m.slice(1)} ${d.getFullYear()}, comparado con ${cm}.` };
  }, dia = (a) => { const d = new Date(a), c = +new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7), s = SEM[d.getDay()]; return { tipo: 'dia', a, b: a, ca: c, cb: c, cmp: `el ${s} anterior`, txt: `${s[0].toUpperCase() + s.slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}${a === h ? ', en curso' : ''}, comparado con el ${s} anterior.` }; };
  if (per === 'hoy') return dia(h);
  if (per === 'ayer') return dia(+new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1));
  if (per === 'anterior') return mes(+new Date(n.getFullYear(), n.getMonth() - 1, 1));
  if (per === 'anio') return { tipo: 'anio', a: +new Date(n.getFullYear(), n.getMonth() - 11, 1), b: h, txt: 'Los últimos 12 meses, incluido el que está en curso.' };
  if (per.startsWith('m:')) return mes(+per.slice(2));
  if (per.startsWith('d:')) return dia(+per.slice(2));
  return mes(+new Date(n.getFullYear(), n.getMonth(), 1));
}
/* Popularidad (70 % del promedio de su categoría) y ganancia por unidad (promedio de su categoría) */
function platos(x) {
  const g = { e: [], v: [], p: [], b: [] };
  for (const c of CATS) {
    const ps = S.productos.filter((p) => p.cat === c && p.activo && !p.borrado).map((p) => { const [q, v, k] = x.prod[p.id] || [0, 0, 0]; return { p, q, u: q ? (v - k) / q : p.precio - costo(p) }; }), q = suma(ps, (z) => z.q);
    if (!q) continue;
    const mp = q / ps.length * .7, mu = suma(ps, (z) => z.u * z.q) / q - .005;
    for (const z of ps) g[z.q >= mp ? (z.u >= mu ? 'e' : 'v') : z.u >= mu ? 'p' : 'b'].push(z);
  }
  for (const k in g) g[k].sort((a, b) => k === 'p' ? b.u - a.u : k === 'b' ? a.q - b.q : b.q * b.u - a.q * a.u);
  return g;
}
/* Columnas con eje, promedio opcional y etiqueta solo en la más alta */
function cols(rs, ref) {
  const mx = Math.max(...rs.map((r) => r.v), 1), p = 10 ** Math.floor(Math.log10(mx)), paso = [.25, .5, 1, 2.5].map((k) => k * p).find((k) => mx / k <= 4), tope = Math.ceil(mx * 1.08 / paso) * paso, L = rs.length;
  const mil = (n) => tope >= 10000 ? num(n / 1000) + (n ? ' mil' : '') : num(n, 0);
  return `<div class="cols ${L > 15 ? 'muchas' : ''} ${ref ? 'conref' : ''}"><div class="eje">${Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => `<span style="bottom:${i * paso / tope * 100}%">${mil(i * paso)}</span>`).join('')}${ref ? `<u style="bottom:${ref / tope * 100}%"><s>Promedio<br>${sol0(ref)}</s></u>` : ''}</div><div class="barrasv">${rs.map((r, i) => { const tag = r.k ? 'button' : 'div'; return `<${tag} class="${r.sel ? 'sel' : ''} ${i < L / 4 ? 'iz' : i >= L * .75 ? 'dr' : ''}" ${r.k ? `data-a="per" data-k="${r.k}" aria-pressed="${!!r.sel}"` : 'tabindex="0"'} data-tip="${esc(r.tip)}" aria-label="${esc(r.tip)}"><em><i style="height:${r.v / tope * 100}%">${r.top && L <= 15 ? `<strong>${num(r.v, 0)}</strong>` : ''}</i></em><span>${r.et}</span></${tag}>`; }).join('')}</div></div>`;
}
/* Hojas de lo que está en pantalla: [nombre, título, [[columna, tipo, sumar]], filas]. Los tipos están en excel.js */
let HOJAS = [], PERIODO = '';
const FMT = { t: (v) => v, s: sol, n: (v) => v, p: (v) => num(v * 100) + ' %', d: (v) => `${SEM[new Date(v).getDay()]} ${new Date(v).getDate()}`, m: (v) => `${MESES[new Date(v).getMonth()]} ${new Date(v).getFullYear()}` };
const botonExcel = (k, t = 'Exportar en Excel', cl = '') => `<button class="btn excel ${cl}" data-a="excel" data-k="${k}">${ic('bajar')}${t}</button>`;
function enTabla(nombre, titulo, cs, rs) {
  if (globalThis.EXCEL) { HOJAS.push([nombre, titulo, cs, rs]); return botonExcel(HOJAS.length - 1); }
  return `<details class="entabla"><summary>Ver en tabla</summary>${tabla(cs.map(([t], i) => (i ? '>' : '') + t), rs.map((r) => `<tr>${r.map((c, i) => `<td class="${i ? 'der num' : ''}">${FMT[cs[i][1]](c)}</td>`).join('')}</tr>`), '', '')}</details>`;
}
const margen = (p) => { const m = (p.precio - costo(p)) / p.precio * 100; return `<span class="pill ${m < 55 ? 'bajo' : ''}">${num(m, 0)} %</span>`; };
const difer = (filas) => suma(filas, (r) => (r.real - r.teo) / I(r.id).tam * I(r.id).costo);
const enCaja = () => S.caja.inicial + suma(S.ventas.filter((v) => v.t >= (S.cajaDesde || 0)), (v) => pagado(v, 'Efectivo')) - suma(S.gastos.filter((g) => g.t >= (S.cajaDesde || 0)), (g) => g.monto) - suma(S.compras.filter((c) => c.met === 'Efectivo' && c.t >= (S.cajaDesde || 0)), (c) => c.total);
function porMozo() {
  return S.usuarios.filter((u) => u.rol === 'mozo' || S.ventas.some((v) => v.mozo === u.id)).map((u) => {
    const vs = S.ventas.filter((v) => v.mozo === u.id), as = S.anul.filter((a) => a.mozo === u.id && a.estado !== 'rechazada'), tot = suma(vs, (v) => v.total), an = suma(as, (a) => a.q * a.pr);
    return { u, tot, n: vs.length, an, nan: as.length, ab: S.mesas.filter((m) => m.mozo === u.id).length, pc: tot + an ? an / (tot + an) * 100 : 0 };
  }).sort((a, b) => b.tot - a.tot);
}

/* ---------- Ventanas: cada una devuelve [título, contenido] ---------- */
const campo = (l, x) => `<label>${l}<input ${x}></label>`;
const fin = (t, cl = 'oscuro') => `<div class="fila dos"><button class="btn ${cl}">${t}</button><button type="button" class="btn" data-a="cerrar">Cancelar</button></div>`;
const opciones = (n, a) => `<div class="opciones">${a.map((o, i) => `<label><input type="radio" name="${n}" value="${o}" ${i ? '' : 'checked'}><span>${o}</span></label>`).join('')}</div>`;
const UNI = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIUNO', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
const DEC = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'], CEN = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
function letras(n) {
  if (n < 30) return UNI[n];
  if (n < 100) return DEC[Math.floor(n / 10)] + (n % 10 ? ' Y ' + UNI[n % 10] : '');
  if (n === 100) return 'CIEN';
  if (n < 1000) return (CEN[Math.floor(n / 100)] + ' ' + letras(n % 100)).trim();
  const m = Math.floor(n / 1000); return ((m === 1 ? 'MIL' : letras(m).replace(/VEINTIUNO$/, 'VEINTIÚN').replace(/UNO$/, 'UN') + ' MIL') + ' ' + letras(n % 1000)).trim();
}
/* Comprobante en formato de ticketera de 80 mm */
function boleta({ tipo, numero, t, mesa, mozo, cliente, items, met, pagos: ps, recibe, obs }) {
  const L = local(), tot = total(items), base = tot / (1 + IGV), c = cli(cliente), fiscal = tipo === 'Boleta' || tipo === 'Factura', f = (a, b, cl = '') => `<li class="${cl}"><span>${a}</span><span>${b}</span></li>`;
  return `<div class="boleta"><span class="logo">${MARCA}</span><h3>${esc(L.nombre)}</h3><p>${esc(L.giro)}</p><p>RUC: ${esc(L.ruc)}</p><p>${esc(L.direccion)}</p>${L.telefono ? `<p>Tel. ${esc(L.telefono)}</p>` : ''}
    <h4>${fiscal ? (tipo === 'Factura' ? 'FACTURA' : 'BOLETA DE VENTA') : tipo.toUpperCase()}${numero ? `<br>${numero}` : ''}</h4>
    <ul>${f('Fecha', `${new Date(t).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${hora(t)}`)}${f(mesa ? (PISOS[zona(mesa)][3] ? PISOS[zona(mesa)][0] : 'Mesa') : 'Atención', mesa ? corto(mesa) : 'Venta directa')}${f('Atendió', esc(nom(mozo)))}${f('Cliente', esc(c.nombre))}${c.doc ? f(tdoc(c), c.doc) : ''}${c.dir ? f('Dirección', esc([c.dir, c.dist].filter(Boolean).join(', '))) : ''}${obs ? f('Obs.', esc(obs)) : ''}</ul>
    <table><thead><tr><th>Cant.</th><th>Descripción</th><th>P.U.</th><th>Importe</th></tr></thead><tbody>${items.map((i) => `<tr><td>${i.q}</td><td>${esc(P(i.pid).nombre)}</td><td>${i.pr.toFixed(2)}</td><td>${(i.q * i.pr).toFixed(2)}</td></tr>`).join('')}</tbody></table>
    <ul>${fiscal ? f('Op. gravada', sol(base)) + f(`IGV (${num(IGV * 100)} %)`, sol(tot - base)) : ''}${f('TOTAL', sol(tot), 'gran')}</ul>
    <p class="izq">SON: ${letras(Math.floor(tot + 1e-6))} CON ${String(Math.round((tot % 1) * 100)).padStart(2, '0')}/100 SOLES</p>${met ? `<ul>${(ps || [[met, tot]]).map(([m, x]) => f(m === 'Tarjeta' ? 'POS (tarjeta)' : m, ps ? sol(x) : '')).join('')}${recibe ? f('Recibido en efectivo', sol(recibe[0])) + f('Vuelto', sol(recibe[1])) : ''}</ul>` : ''}
    <p>¡Gracias por su visita!</p><p class="muestra">${fiscal ? 'Documento de muestra, sin validez tributaria' : 'No es comprobante de pago'}</p></div>`;
}
/* Dentro de un marco (claude.ai) el navegador bloquea la impresión */
const suelto = window.top === window;
const pieBoleta = () => `${suelto ? '' : '<p class="ayuda">Desde este enlace no se puede imprimir. Sí funciona al abrir el archivo de la demo en la computadora.</p>'}<div class="fila dos">${suelto ? `<button type="button" class="btn oscuro" data-a="imprimir">${ic('imprimir')}Imprimir</button>` : ''}<button type="button" class="btn" data-a="cerrar">Cerrar</button></div>`;
/* Largo de cada documento y cómo se explica si está mal */
const DOCS = { DNI: [/^\d{8}$/, 'El DNI tiene 8 dígitos'], RUC: [/^(10|15|17|20)\d{9}$/, 'El RUC tiene 11 dígitos y empieza en 10, 15, 17 o 20'], 'Carnet de Extranjería': [/^[A-Za-z0-9]{9,12}$/, 'El carnet tiene de 9 a 12 letras o números'], Pasaporte: [/^[A-Za-z0-9]{6,12}$/, 'El pasaporte tiene de 6 a 12 letras o números'] };
const MEDIOS = [['Efectivo', 'Efectivo'], ['Yape', 'Yape'], ['Plin', 'Plin'], ['Transferencia', 'Transf.'], ['Deuda', 'Deuda'], ['Tarjeta', 'POS']];
/* Cuadra los pagos con el total. Un monto sin escribir cubre lo que falta; solo el efectivo da vuelto */
function cuadre(m, t) {
  const c2 = (n) => Math.round(n * 100) / 100, pg = m.pg.map(([k, x]) => [k, x === '' ? null : Math.max(0, +x || 0)]), v = pg.find((p) => p[1] == null);
  if (v) v[1] = Math.max(0, c2(t - suma(pg, (p) => p[1] || 0)));
  const ef = c2(suma(pg.filter((p) => p[0] === 'Efectivo'), (p) => p[1] || 0)), otros = c2(suma(pg.filter((p) => p[0] !== 'Efectivo'), (p) => p[1] || 0));
  return { pg, ef, otros, falta: Math.max(0, c2(t - ef - otros)), vuelto: Math.max(0, c2(ef + otros - t)) };
}
function saldo(m, t) {
  const c = cuadre(m, t);
  if (c.otros > t) return '<span class="sale">Yape, Plin, POS y transferencia no dan vuelto: baja ese monto</span>';
  return c.falta ? `<span class="sale">Falta ${sol(c.falta)}</span>` : c.vuelto ? `<span class="bien">Vuelto: ${sol(c.vuelto)}</span>` : '';
}
const MODAL = {
  /* m.tipo es el comprobante y m.pg los pagos: [[medio, monto escrito]] */
  cobrar: (m) => {
    const its = ctx(), t = total(its), h = hoja(), deuda = m.pg[0][0] === 'Deuda';
    const seg = (n, acc, a, v, et) => `<div class="seg" role="radiogroup" aria-label="${et}">${a.map(([k, x], i) => `<label><input type="radio" name="${n}" id="cb-${n}${i}" value="${k}" data-c="${acc}" ${k === v ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div>`;
    const monto = ([k, x], i) => `<div class="monto m-${k}">${i ? `<select id="cb-m${i}" data-c="cbOtro" data-k="${i}" aria-label="Medio de pago ${i + 1}">${MEDIOS.filter(([q]) => q !== 'Deuda' && (q === k || !m.pg.some((p) => p[0] === q))).map(([q, y]) => `<option value="${q}" ${q === k ? 'selected' : ''}>${y}</option>`).join('')}</select>` : `<span>${MEDIOS.find((q) => q[0] === k)[1]}</span>`}<input id="cb-v${i}" data-i="cbMonto" data-k="${i}" type="number" min="0" step="any" inputmode="decimal" value="${esc(x)}" aria-label="Monto en ${k}"><button type="button" data-a="cbExacto" data-k="${i}">Monto Exacto</button>${i ? `<button type="button" class="quita" data-a="cbQuita" data-k="${i}" aria-label="Quitar ${k}">${ic('x')}</button>` : ''}</div>`;
    return [`Finalizar Venta (${enMesa() ? sitio(V.mesa) : 'Venta Directa'})`, `<div class="pagar"><div>
      <div class="fila-c"><div><h3>Comprobante</h3>${seg('tipo', 'cbTipo', [['Nota de venta', 'N. VENTA'], ['Boleta', 'BOLETA'], ['Factura', 'FACTURA']], m.tipo, 'Comprobante')}</div><div class="corr"><h3>Correlativo</h3><div class="grupo"><span class="oscuro">${ic('serie')}</span><input value="${S.series[m.tipo] + 1}" readonly tabindex="-1" aria-label="Correlativo"></div></div></div>
      <h3>Medio de Pago</h3>${seg('met', 'cbMet', MEDIOS, m.pg[0][0], 'Medio de pago')}
      ${deuda ? '<p class="ayuda">Queda por cobrar a nombre del cliente. Se cobra después desde el Historial de Ventas.</p>' : `<div class="montos">${m.pg.map(monto).join('')}</div><p id="cb-saldo" aria-live="polite">${saldo(m, t)}</p>${m.pg.length < MEDIOS.length - 1 ? `<button type="button" class="liga mas-m" data-a="cbMas">${ic('guardarC')}Agregar Medio de Pago</button>` : ''}`}
      <h3>Cliente</h3><div class="cli-c">${elegirCliente(h, 'cb-cli', 'cb-bus')}</div>
      <h3>Observaciones</h3><div class="grupo obs-c"><span class="oscuro">${ic('menu')}</span><textarea id="cb-obs" data-i="obs" aria-label="Observaciones">${esc(h.obs)}</textarea></div></div>
      <div class="res-v"><h3>Resumen de Venta</h3><div class="corre-t"><table><thead><tr><th>Descripción</th><th class="der">Cant.</th><th class="der">Importe</th></tr></thead><tbody>${its.map((i) => `<tr><td>${esc(P(i.pid).nombre)}</td><td class="der">${i.q}</td><td class="der">${(i.q * i.pr).toFixed(2)}</td></tr>`).join('')}</tbody><tfoot><tr><td>TOTAL</td><td class="der">${suma(its, (i) => i.q)}</td><td class="der">${t.toFixed(2)}</td></tr></tfoot></table></div></div></div>
      <footer><button class="btn oscuro">Finalizar Venta</button><button type="button" class="btn rojo" data-a="cerrar">Cerrar</button></footer>`, 'ancho', 'lista'];
  },
  cancelar: () => { const m = S.mesas[V.mesa - 1], adm = user().rol === 'admin'; return [`Cancelar el pedido de ${sitio(m.n)}`, `<p>Ya se envió: ${esc(resumen(m.items))}.</p><p>${adm ? 'Se anula todo al instante, vuelve al stock y la mesa queda libre.' : 'Administración debe aprobarlo. Hasta entonces la mesa no se puede cobrar.'}</p><fieldset><legend>Motivo</legend>${opciones('motivo', MOTIVOS)}</fieldset><div class="fila dos"><button class="btn rojo">${adm ? 'Cancelar todo' : 'Pedir que se anule'}</button><button type="button" class="btn" data-a="cerrar" data-foco>Volver</button></div>`]; },
  anular: (m) => { const i = ctx()[m.k], adm = user().rol === 'admin'; return ['Anular ' + P(i.pid).nombre, `<p>${adm ? 'Se anula al instante, vuelve al stock y queda registrado.' : 'Ya se envió, así que administración debe aprobarlo. El pedido no se puede cobrar hasta entonces.'}</p>${campo(`Cantidad (de ${i.q})`, `id="an-q" name="q" type="number" min="1" max="${i.q}" value="${m.q || i.q}" required`)}<fieldset><legend>Motivo</legend>${opciones('motivo', MOTIVOS)}</fieldset>${fin(adm ? 'Anular' : 'Pedir anulación')}`]; },
  saldar: (m) => { const v = S.ventas.find((x) => x.id == m.id); return ['Cobrar deuda ' + v.comp, `<p>${esc(cli(v.cliente).nombre)} debe <b>${sol(v.total)}</b> desde el ${new Date(v.t).toLocaleDateString('es-PE')} a las ${hora(v.t)}.</p><fieldset><legend>Medio de pago</legend>${opciones('met', ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'])}</fieldset>${fin('Registrar pago', 'verde')}`]; },
  nota: (m) => { const i = ctx()[m.k], p = P(i.pid), rap = aCocina(p) ? NOTAS_COCINA : NOTAS_BARRA, ya = i.nota ? i.nota.split(', ') : [];
    return ['Nota para ' + p.nombre, `<div class="chips">${rap.map((x, k) => `<label><input type="checkbox" name="r${k}" value="${x}" ${ya.includes(x) ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div>${campo('Otra indicación', `id="nt" name="nota" maxlength="60" value="${esc(ya.filter((x) => !rap.includes(x)).join(', '))}" placeholder="La mitad sin ají"`)}${fin('Guardar nota')}`]; },
  cuenta: () => { const m = S.mesas[V.mesa - 1]; return ['Precuenta', boleta({ tipo: 'Precuenta', t: Date.now(), mesa: m.n, mozo: m.mozo, cliente: m.cliente, items: m.items }) + pieBoleta()]; },
  ticket: (m) => { const v = S.ventas.find((x) => x.id == m.id); return [v.comp, boleta({ ...v, tipo: Object.keys(PREF).find((k) => v.comp.startsWith(PREF[k])), numero: v.comp }) + pieBoleta()]; },
  comanda: (m) => ['Comanda de cocina', m.html + pieBoleta()],
  mover: () => { const m = S.mesas[V.mesa - 1], ok = S.mesas.filter((x) => x.n !== m.n && (!x.items.length || x.mozo === m.mozo || user().rol === 'admin')); return [`Cambiar ${sitioM(m.n)}`, `<label>Pasar a<select name="a" id="mv-a">${PISOS.map(([z, a, b]) => `<optgroup label="${z}">${ok.filter((x) => x.n >= a && x.n <= b).map((x) => `<option value="${x.n}">${sitio(x.n)}${x.items.length ? ', juntar' : ''}</option>`).join('')}</optgroup>`).join('')}</select></label>${fin('Cambiar')}`]; },
  clave: (m) => { const u = S.usuarios.find((x) => x.id === m.id); return ['Contraseña de ' + u.nombre, campo('Nueva contraseña', 'id="cl-n" name="clave" type="password" required minlength="4" maxlength="40" autocomplete="new-password"') + fin('Guardar')]; },
  cliente: () => {
    const c = (l, i, id, x, cl = '', der = '') => `<div class="cpo ${cl}"><label for="cl-${id}">${l}</label><div class="grupo"><span class="oscuro">${ic(i)}</span>${x}${der}</div></div>`, inp = (id, n, x = '') => `<input id="cl-${id}" name="${n}" autocomplete="off" ${x}>`, sel = (id, n, a, x = '') => `<select id="cl-${id}" name="${n}" ${x}>${a.map((o) => `<option>${o}</option>`).join('')}</select>`;
    return ['Registrar Cliente | Proveedor', `<div class="reg">${c('Tipo', 'doc', 't', sel('t', 'tipo', ['Cliente', 'Proveedor']), 'c3')}${c('Tipo de Documento', 'doc', 'td', sel('td', 'tdoc', ['Sin Documento', ...Object.keys(DOCS)], 'data-c="tdoc"'), 'c4')}${c('Número de Documento', 'numeral', 'd', inp('d', 'doc', 'disabled maxlength="15"'), 'c5', '<button type="button" class="oscuro" id="cl-b" data-a="buscaDoc" disabled>' + ic('buscar') + 'Buscar</button>')}
      ${c('Nombre | Razón Social', 'texto', 'n', inp('n', 'nombre', 'required maxlength="80" data-foco'), 'c12')}${c('Dirección | Domicilio Fiscal', 'casa', 'di', inp('di', 'dir', 'maxlength="100"'), 'c8')}${c('Departamento', 'mapa', 'de', inp('de', 'dep', 'maxlength="40"'), 'c4')}
      ${c('Provincia', 'pin', 'pr', inp('pr', 'prov', 'maxlength="40"'), 'c4')}${c('Distrito', 'pin', 'ds', inp('ds', 'dist', 'maxlength="40"'), 'c4')}${c('Ubigeo', 'mapa', 'u', inp('u', 'ubigeo', 'inputmode="numeric" pattern="[0-9]{6}" maxlength="6" title="6 dígitos"'), 'c4')}
      ${c('Correo Electrónico', 'sobre', 'c', inp('c', 'correo', 'type="email" maxlength="80"'), 'c8')}${c('Teléfono | Celular', 'fono', 'f', inp('f', 'tel', 'type="tel" inputmode="tel" maxlength="20"'), 'c4')}</div>
      <footer><button class="btn oscuro">Registrar Cliente | Proveedor</button><button type="button" class="btn rojo" data-a="cerrar">Cancelar</button></footer>`, 'ancho medio-a', 'guardarC'];
  },
  editar: (m) => { const p = P(+m.id), der = p.rec || p.combo; return ['Editar Producto', `${campo('Nombre', `id="ed-n" name="nombre" required maxlength="50" value="${esc(p.nombre)}"`)}${der ? '' : `<label>Categoría<select name="cat" id="ed-c">${CATS.filter((c) => !DE_BARRA.includes(c)).map((c) => `<option ${c === p.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`}
    <div class="fila tres">${der ? '' : campo('Costo S/', `id="ed-co" name="costo" type="number" min="0" step="any" required value="${p.costo.toFixed(2)}"`)}${campo('Precio S/', `id="ed-p" name="precio" type="number" min="0.1" step="any" required value="${p.precio.toFixed(2)}"`)}${campo('Precio 2 S/', `id="ed-p2" name="precio2" type="number" min="0" step="any" value="${(p.precio2 || 0).toFixed(2)}" title="Delivery y aplicativos. 0 cobra el precio normal"`)}${der ? '' : campo('Stock', `id="ed-s" name="stock" type="number" min="0" step="1" required value="${p.stock}"`)}</div>
    ${p.rec || p.combo ? '' : campo('Motivo, si cambias el stock', 'id="ed-m" name="motivo" maxlength="80" placeholder="Compra del mercado, merma"')}
    <label class="check">Mostrar en la carta<input type="checkbox" role="switch" id="ed-a" name="activo" ${p.activo ? 'checked' : ''}></label>${fin('Guardar cambios')}`]; },
  eliminar: (m) => { const p = P(+m.id); return ['Eliminar Producto', `<p>¿Eliminar <b>${esc(p.nombre)}</b>? Sale de la carta y de esta lista. Las ventas ya hechas se conservan en el historial.</p>${fin('Sí, eliminar', 'rojo')}`]; },
  producto: () => ['Registrar producto', `<fieldset><legend>Tipo</legend>${opciones('tipo', ['Producto', 'Combo'])}</fieldset>${campo('Nombre', 'id="np-n" name="nombre" required maxlength="50"')}<label class="solo-prod">Categoría<select name="cat" id="np-c">${CATS.filter((c) => !DE_BARRA.includes(c) && c !== 'Combos').map((c) => `<option>${c}</option>`).join('')}</select></label><div class="fila tres"><label class="solo-prod">Costo S/<input id="np-co" name="costo" type="number" min="0" step="0.1"></label>${campo('Precio S/', 'id="np-p" name="precio" type="number" min="0.5" step="0.5" required')}${campo('Precio 2 S/', 'id="np-p2" name="precio2" type="number" min="0" step="0.5" placeholder="0.00" title="Delivery y aplicativos. Vacío cobra el precio normal"')}<label class="solo-prod">Stock<input id="np-s" name="stock" type="number" min="0" step="1"></label></div><p class="ayuda solo-combo">Luego eliges qué trae.</p>${fin('Registrar')}`],
  ver: (m) => { const p = P(+m.id), z = vendidos().find((x) => x.p.id === p.id); return [p.nombre, `<span class="foto grande" style="background:${FONDO[p.cat]}">${imagen(p)}</span><ul class="simple"><li>Categoría<b>${chip(p.cat)}</b></li><li>Stock<b>${pill(p)}</b></li><li>Costo<b>${sol(costo(p))}</b></li><li>Precio<b>${sol(p.precio)}</b></li><li>Precio 2 (delivery)<b>${p.precio2 ? sol(p.precio2) : 'Cobra el precio normal'}</b></li><li>Margen<b>${margen(p)}</b></li><li>Vendido hoy<b>${z ? `${z.q} und, ${sol(z.t)}` : 'Nada todavía'}</b></li></ul>${lleva(p)}<div class="fila dos"><button type="button" class="btn" data-a="cerrar">Cerrar</button></div>`]; },
  vincular: (m) => {
    const p = P(+m.id), cerrarB = '<div class="fila dos"><button type="button" class="btn" data-a="cerrar">Cerrar</button></div>';
    if (p.rec) return ['Receta de ' + p.nombre, `${lleva(p)}${cerrarB}`];
    const ps = S.productos.filter((x) => !x.borrado && !x.combo && x.id !== p.id), fs = [...(p.combo || []), ...Array(3).fill([0, 1])];
    return [(p.combo ? 'Combo: ' : 'Vincular: ') + p.nombre, `
      ${fs.map(([id, q], k) => `<div class="fila comp"><select name="p${k}" id="vi-p${k}" aria-label="Producto ${k + 1}"><option value="">Ninguno</option>${ps.map((x) => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${esc(x.nombre)} (${sol(x.precio)})</option>`).join('')}</select><input name="q${k}" id="vi-q${k}" type="number" min="1" step="1" value="${q}" aria-label="Cantidad ${k + 1}"></div>`).join('')}
      ${p.combo ? `<p class="ayuda">Por separado costaría ${sol(suma(p.combo, ([c, q]) => P(c).precio * q))}. El combo cuesta ${sol(p.precio)}.</p>` : ''}${fin(p.combo ? 'Guardar combo' : 'Vincular')}`];
  },
  compra: () => ['Registrar compra', `<label>Proveedor<select name="prov" id="cm-pr">${S.clientes.filter((c) => c.tipo === 'Proveedor').map((c) => `<option>${esc(c.nombre)}</option>`).join('')}</select></label><fieldset><legend>Comprobante</legend>${opciones('tipo', ['Nota de pedido', 'Factura'])}</fieldset>
    <label>Producto o insumo<select name="item" id="cm-it"><optgroup label="Barra">${S.insumos.map((i) => `<option value="i:${i.id}">${esc(i.nombre)}${i.un === 'ml' ? ` (botella de ${cant(i, i.tam)})` : ''}</option>`).join('')}</optgroup><optgroup label="Cocina">${S.productos.filter((x) => !x.rec && !x.combo && !x.borrado).map((x) => `<option value="p:${x.id}">${esc(x.nombre)}</option>`).join('')}</optgroup></select></label>
    <div class="fila dos">${campo('Cantidad', 'id="cm-q" name="q" type="number" min="1" step="1" required')}${campo('Total S/', 'id="cm-t" name="total" type="number" min="0.1" step="0.1" required')}</div><fieldset><legend>Medio de pago</legend>${opciones('met', ['Efectivo', 'Yape', 'Plin', 'Transferencia', 'Tarjeta', 'Deuda'])}</fieldset>${fin('Registrar compra')}`],
  insumo: (m) => { const i = I(m.id), ml = i.un === 'ml'; return [i.nombre, `<p>Hay ${cant(i)}${ml ? `, o ${num(botellas(i))} botellas de ${cant(i, i.tam)}` : ''}. El ideal es ${i.par}.</p>${opciones('op', ['Ingreso', 'Merma'])}${campo(ml ? 'Botellas si ingresa, ml si es merma' : 'Unidades', `id="in-q" name="q" type="number" min="${ml ? .1 : 1}" step="${ml ? 'any' : 1}" required`)}${campo('Motivo', 'id="in-m" name="motivo" required maxlength="80" placeholder="Compra, rotura, derrame"')}${fin('Guardar')}`]; },
  cortesia: () => ['Registrar cortesía', `<p>Sale del stock y no entra a ventas.</p><label>Bebida<select name="pid" id="co-p">${S.productos.filter((p) => !p.borrado && esBarra(p) && disp(p) > 0).map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}</select></label>${campo('Cantidad', 'id="co-q" name="q" type="number" min="1" step="1" value="1" required')}${campo('Quién la autorizó y por qué', 'id="co-m" name="motivo" required maxlength="80"')}${fin('Registrar')}`],
  gasto: () => ['Registrar gasto', campo('Concepto', 'id="ga-t" name="texto" required maxlength="80"') + campo('Monto S/', 'id="ga-m" name="monto" type="number" min="0.1" step="0.1" required') + fin('Registrar gasto')],
  cierre: () => ['Cerrar caja', '<p>Cuenta el efectivo. La diferencia queda registrada.</p>' + campo('Efectivo contado S/', 'id="ci-m" name="contado" type="number" min="0" step="0.1" required') + fin('Cerrar caja')],
  usuario: () => ['Nuevo usuario', campo('Nombre', 'id="us-n" name="nombre" required maxlength="30"') + campo('Usuario', 'id="us-u" name="usuario" required maxlength="20" pattern="[A-Za-z0-9._-]+" title="Letras, números, punto o guion, sin espacios" autocapitalize="none" autocomplete="off"') + campo('Contraseña', 'id="us-p" name="clave" type="password" required minlength="4" maxlength="40" autocomplete="new-password"') + `<label>Rol<select name="rol" id="us-r">${Object.entries(ROL).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>` + fin('Crear usuario')],
};

/* Lo que trae un combo o la receta de una bebida */
const lleva = (p) => p.combo ? `<h3>Trae</h3><ul class="simple">${p.combo.map(([c, q]) => `<li>${q} × ${esc(P(c).nombre)}<b>${pill(P(c))}</b></li>`).join('')}</ul>` : p.rec ? `<h3>Receta</h3><ul class="simple">${p.rec.map(([i, q]) => `<li>${esc(I(i).nombre)}<b>${cant(I(i), q)}</b></li>`).join('')}</ul>` : '';

/* ---------- Dibujar ---------- */
function login() {
  return `<div class="login">${PAISAJE}<main class="entrar"><span class="logo">${MARCA}</span><p class="marca-t"><small>El Legado de</small>Mi Abuela</p><h1>Iniciar sesión</h1>
    <form class="acceso" data-f="login">${campo('Usuario', `id="lg-u" name="usuario" required autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(V.lgU)}"`)}${campo('Contraseña', 'id="lg-c" name="clave" type="password" required autocomplete="current-password"')}${V.lgMal ? `<p class="mal" role="alert">${V.lgMal}</p>` : ''}<button class="btn oscuro">Ingresar</button></form>
    <p class="ayuda">Demo: carmen (administradora), rosa (moza) o yony (bartender), contraseña 1234.</p><button class="liga" data-a="reiniciar">Volver a los datos de muestra</button>${globalThis.FOTOS ? '<p class="cred"><a href="' + (globalThis.CREDITOS || 'creditos.html') + '">Créditos de las fotos</a></p>' : ''}</main></div>`;
}
/* En celular el botón fijo «Ver orden» sobra (y tapa el cobro) cuando el pedido ya está a la vista */
function verPedido() { const o = $('#orden'), b = $('.ver-orden'); if (o && b) b.style.visibility = o.getBoundingClientRect().top < innerHeight - 200 ? 'hidden' : ''; }
function render() {
  const act = document.activeElement, id = act?.id, sel = act?.type === 'search' ? act.selectionStart : null, scs = {};
  for (const s of ['main', '[data-sc=lista]', '[data-sc=orden]']) scs[s] = $(s)?.scrollTop || 0;
  const u = S.sesion && user();
  if (!u) $('#app').innerHTML = login();
  else {
    const n = { control: S.anul.filter((a) => a.estado === 'pendiente').length, comandas: S.tickets.filter((t) => t.area === 'barra' && t.estado === 'nuevo').length };
    const m = V.modal && MODAL[V.modal.t](V.modal), menu = MENU[u.rol], pan = menu.find((p) => p[0] === V.panel);
    const act2 = (v) => V.vista === v || (v === 'mesas' && V.vista === 'orden');
    $('#app').innerHTML = `<div class="marco ${pan || V.yo ? 'abierto' : ''}"><nav class="riel" aria-label="Menú"><button class="pos" data-a="ir" data-v="${inicio()}">POS<br>Legado</button>${menu.map((p) => { const c = p[2].flatMap((g) => g[1]).reduce((s, v) => s + (n[v] || 0), 0); return `<button data-a="panel" data-v="${p[0]}" data-tip="${p[1]}" aria-label="${p[1]}" aria-expanded="${V.panel === p[0]}" class="${V.panel === p[0] || (!pan && enPanel(p, V.vista)) ? 'on' : ''}">${ic(p[0])}${c ? `<i>${c}</i>` : ''}</button>`; }).join('')}<button class="avatar" data-a="yo" aria-label="Usuario: ${esc(u.nombre)}" aria-expanded="${V.yo}">${esc(u.nombre[0])}</button></nav>
      ${pan ? `<div class="flota"><span class="logo">${MARCA}</span><p class="marca-t"><small>El Legado de</small>Mi Abuela</p>${pan[2].map(([g, a]) => `<h2>${g}</h2>${a.map((v) => `<button data-a="ir" data-v="${v}" ${act2(v) ? 'aria-current="page"' : ''}>${ic(v === 'mesas' ? 'orden' : v === 'historial' ? 'carpeta' : v)}<span>${NOMBRES[v]}</span>${n[v] ? `<i>${n[v]}</i>` : ''}</button>`).join('')}`).join('')}</div>` : ''}
      ${V.yo ? `<div class="yo"><b>${esc(u.nombre)}</b><p>${ROL[u.rol]}</p><button class="btn rojo" data-a="salir">${ic('salir')}Cerrar Sesión</button></div>` : ''}
      <button class="velo" data-a="tapar" aria-label="Cerrar menú"></button><div class="cuerpo"><div class="tope"><button data-a="panel" data-v="${menu[0][0]}" aria-label="Abrir menú">${ic('menu')}</button><b>El Legado de Mi Abuela</b></div><main tabindex="-1">${VISTAS[V.vista]()}</main></div></div>
      ${m ? `<div class="fondo-modal"><form class="modal ${m[2] || ''}" role="dialog" aria-modal="true" aria-labelledby="mt" data-f="${V.modal.t}"><header><h2 id="mt">${m[3] ? ic(m[3]) : ''}${esc(m[0])}</h2><button type="button" data-a="cerrar" aria-label="Cerrar">${ic('x')}</button></header>${m[1]}</form></div>` : ''}`;
    for (const s in scs) if ($(s)) $(s).scrollTop = scs[s];
    verPedido();
    const el = id && document.getElementById(id);
    if (el && (!V.modal || el.closest('.modal'))) { el.focus({ preventScroll: true }); if (sel != null) el.setSelectionRange(sel, sel); }
  }
  guardar();
}
let reloj;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.className = 'ver'; clearTimeout(reloj); reloj = setTimeout(() => { a.className = ''; }, 3200); }
/* Desde Finalizar Venta se puede registrar un cliente: al cerrar esa ventana se vuelve al cobro tal como estaba */
function abrir(t, x = {}) { const de = V.modal; V.modal = { ...x, t }; if (t === 'cliente' && de?.t === 'cobrar') V.modal.vuelve = de; render(); ($('.modal [data-foco]') || (matchMedia('(pointer:coarse)').matches && $('.modal input[type=radio]:checked')) || $('.modal input:not([type=radio]):not([readonly]), .modal select, .modal .btn'))?.focus(); }
const cerrar = () => { V.modal = V.modal?.vuelve || null; render(); if (V.modal) $('#cb-cli')?.focus(); };

/* ---------- Acciones ---------- */
/* Lo recién agregado siempre queda a la vista en la lista del pedido */
function verFila(k) {
  const c = $('.items'), f = c?.querySelectorAll('li')[k]; if (!f) return;
  const a = f.getBoundingClientRect(), b = c.getBoundingClientRect(), arr = b.top + 46;
  if (a.bottom > b.bottom) c.scrollTop += a.bottom - b.bottom + 4; else if (a.top < arr) c.scrollTop -= arr - a.top;
}
const liberar = (m) => { for (const t of S.tickets) if (t.mesa === m.n) t.entregado = true; return Object.assign(m, { items: [], mozo: null, t: null, cuenta: false, pidio: false, cliente: 0, obs: '', notaCom: '', notaImp: '' }); };
/* Las bebidas llegan a la pantalla de barra. Los platos salen en la comanda impresa de cocina */
function aTicket(items, mesa, nota = '', adic = false) {
  const its = abre(items), r = {}, mozo = (mesa && S.mesas[mesa - 1].mozo) || S.sesion;
  for (const area of ['barra']) { const b = its.filter((i) => (area === 'barra') === esBarra(P(i.pid))); if (b.length) S.tickets.push(r[area] = { id: ++S.n, num: ++S.ncom, t: Date.now(), mozo, mesa, area, items: b.map(({ pid, q, nota }) => ({ pid, q, nota })), nota, adic, estado: 'nuevo', entregado: false }); }
  return r;
}
/* Devuelve qué falta, sumando los tragos que comparten insumo; vacío si alcanza */
function falta(items) {
  const u = {};
  for (const i of abre(items)) { const p = P(i.pid); for (const [k, q, hay, n] of p.rec ? p.rec.map(([x, q]) => [x, q, I(x).stock, I(x).nombre]) : [['p' + p.id, 1, p.stock, p.nombre]]) { u[k] = (u[k] || 0) + q * i.q; if (u[k] > hay + 1e-6) return n; } }
  return '';
}
function resolverAnul(a, v) {
  const m = S.mesas[a.mesa - 1], k = m.items.findIndex((i) => i.anul === a.id), p = P(a.pid);
  if (v === 'no') { a.estado = 'rechazada'; if (k >= 0) delete m.items[k].anul; }
  else {
    a.estado = 'aprobada'; a.modo = v; if (k >= 0) m.items.splice(k, 1);
    if (v === 'devuelto') consumir(p, -a.q, 'Devolución', `Anulación, ${sitioM(a.mesa)}`);
    else kardex(p.nombre, 'Merma', a.q + ' und', 'ya descontado', `Anulado ya preparado, ${sitioM(a.mesa)}`);
    let q = a.q;
    for (const t of S.tickets) if (t.mesa === a.mesa && t.estado !== 'listo') { for (const i of t.items) if (i.pid === a.pid) { const r = Math.min(q, i.q); i.q -= r; q -= r; } t.items = t.items.filter((i) => i.q > 0); }
    S.tickets = S.tickets.filter((t) => t.items.length);
    if (!m.items.length) liberar(m);
  }
  log('anulacion', `${v === 'no' ? 'Rechazó' : 'Aprobó'} la anulación de ${a.q} ${p.nombre} de ${nom(a.mozo)}${v === 'merma' ? ', como merma' : v === 'devuelto' ? ', con devolución al stock' : ''}`, { mesa: a.mesa });
}
const A = {
  entrar(d) { S.sesion = d.id; log('sesion', 'Entró al sistema'); Object.assign(V, { directa: [], coti: [], mozo: '', tipo: '', hDirecta: { cliente: 0, obs: '' }, hCoti: { cliente: 0, obs: '' } }); ir(inicio()); },
  salir() { log('sesion', 'Salió del sistema'); S.sesion = null; V.panel = ''; V.yo = false; V.modal = null; render(); },
  reiniciar() { try { localStorage.removeItem(USUARIOS); } catch {} sembrar(); render(); aviso('Listo, la demo volvió a sus datos de muestra'); },
  ir: (d) => ir(d.v), panel(d) { V.yo = false; V.panel = V.panel === d.v ? '' : d.v; render(); }, yo() { V.panel = ''; V.yo = !V.yo; render(); }, tapar() { V.panel = ''; V.yo = false; render(); }, cerrar,
  limpiar() { V.q = ''; V.pag = 1; render(); $('#q').focus(); },
  ultima() { const v = S.ventas.find((x) => user().rol === 'admin' || x.mozo === S.sesion); if (!v) return aviso('Todavía no tienes ventas hoy'); abrir('ticket', { id: v.id }); if (suelto) A.imprimir(); },
  abrirCaja() { S.caja = { t: Date.now(), inicial: S.caja.cierre.contado, cierre: null }; S.cajaDesde = Date.now(); log('caja', `Abrió caja con ${sol(S.caja.inicial)}`); render(); aviso('Caja abierta con lo contado en el cierre'); }, modal: (d) => abrir(d.t, d),
  cat(d) { V.cat = d.v; V.pag = 1; render(); }, pag(d) { V.pag = +d.v; render(); }, modo(d) { V.modo = d.v; render(); },
  verOrden: () => $('#orden').scrollIntoView(),
  mesa(d) { const m = S.mesas[d.n - 1]; if (user().rol === 'mozo' && m.mozo && m.mozo !== S.sesion) return aviso(`${sitio(m.n)}: atiende ${nom(m.mozo)}`); V.mesa = m.n; V.zona = zona(m.n); ir('orden'); },
  tema(d) { V.tema = d.v; render(); $('.temas [aria-current]').focus({ preventScroll: true }); },
  excel(d) {
    const todo = d.k === 'todo', hs = todo ? [...HOJAS].sort((a, b) => (b[0] === 'Resumen') - (a[0] === 'Resumen')) : [HOJAS[d.k]], f = new Date(), dos = (n) => String(n).padStart(2, '0');
    const archivo = `${todo ? 'Reporte Mi Negocio' : hs[0][0]} ${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}.xlsx`;
    EXCEL(archivo, hs.map(([nombre, titulo, cols, filas]) => ({ nombre, titulo: `${LOCAL.nombre}: ${titulo}`, sub: `${/^Ventas por/.test(nombre) || !todo ? '' : PERIODO + ' '}Datos de muestra. Exportado el ${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()}.`, cols, filas })));
    aviso(`Se descargó ${archivo}`);
  },
  rango(d) { V.desde = d.a1; V.hasta = d.b1; render(); }, vRango(d) { V.vDesde = d.a1; V.vHasta = d.b1; render(); },
  per(d) { V.per = V.per === d.k && d.k.includes(':') ? 'mes' : d.k; render(); },
  zona(d) { V.zona = +d.k; render(); $('main').scrollTop = 0; $('.zonas [aria-current]').focus({ preventScroll: true }); },
  /* En demo-guia, volver a tocar un plato que ya tiene nota abre otra fila: la nota es solo para el primero */
  agregar(d, fila) {
    const its = ctx(), p = P(+d.id), ex = fila || its.find((i) => i.pid === p.id && !i.env && !(GUIA && i.nota));
    if (V.vista !== 'cotizacion') { const f = falta([...its.filter((i) => !i.env), { pid: p.id, q: 1 }]); if (f) return aviso(`No alcanza el stock de ${f}`); }
    if (ex) ex.q++; else its.push({ pid: p.id, q: 1, pr: precioDe(p), nota: '', env: false });
    if (V.vista === 'orden') { const m = S.mesas[V.mesa - 1]; m.mozo ||= S.sesion; m.t ||= Date.now(); if (m.cuenta) { m.cuenta = false; m.pidio = true; } }
    render(); verFila(its.indexOf(ex || its.at(-1))); if (innerWidth < 1000) aviso('Agregado: ' + p.nombre);
  },
  sumar(d) { const i = ctx()[d.k]; A.agregar({ id: i.pid }, i.env ? null : i); },
  /* Lo ya enviado no se borra: quitar pide una anulación, que administración aprueba */
  menos(d) { const its = ctx(); if (its[d.k].env) return its[d.k].q > 1 ? abrir('anular', { k: +d.k, q: 1 }) : A.anular(d); if (--its[d.k].q < 1) its.splice(d.k, 1); if (V.vista === 'orden' && !its.length) liberar(S.mesas[V.mesa - 1]); render(); },
  quitar(d) { const its = ctx(); if (its[d.k].env) return A.anular(d); its.splice(d.k, 1); if (V.vista === 'orden' && !its.length) liberar(S.mesas[V.mesa - 1]); render(); },
  nota: (d) => abrir('nota', { k: +d.k }), anular: (d) => abrir('anular', { k: +d.k }),
  vaciar() {
    if (V.vista === 'orden') {
      const m = S.mesas[V.mesa - 1], env = m.items.filter((i) => i.env), nv = m.items.length - env.length;
      if (GUIA && env.length && !nv) return env.every((i) => i.anul) && user().rol !== 'admin' ? aviso('Ya pediste anular todo este pedido') : abrir('cancelar');
      m.items = env; if (!env.length) liberar(m); else if (m.pidio) { m.cuenta = true; m.pidio = false; }
      if (GUIA) { m.notaCom = ''; ir('mesas'); if (nv) aviso(env.length ? 'Se quitó lo nuevo. Lo ya enviado sigue igual' : 'Pedido cancelado'); return; }
    }
    else { ctx().length = 0; Object.assign(hoja(), { cliente: 0, obs: '' }); }
    render();
  },
  enviar() {
    const m = S.mesas[V.mesa - 1], nv = m.items.filter((i) => !i.env), f = falta(nv); if (f) return aviso(`No alcanza el stock de ${f}`);
    if (!m.items.length) return aviso('Agrega al menos un producto');
    if (!nv.length) { if (m.pidio) { m.cuenta = true; m.pidio = false; } ir('mesas'); return aviso('Pedido actualizado'); }
    const adic = m.items.some((i) => i.env), nota = (m.notaCom || '').trim();
    for (const i of nv) { consumir(P(i.pid), i.q, 'Venta', sitio(m.n)); i.env = true; }
    aTicket(nv, m.n, nota, adic); if (nota) m.notaImp = [m.notaImp, nota].filter(Boolean).join('. '); m.notaCom = ''; m.cuenta = m.pidio = false; log('pedido', 'Registró ' + resumen(nv) + (nota ? `. Nota: ${nota}` : ''), { monto: total(nv), mesa: m.n });
    ir('mesas'); aviso('Pedido registrado'); if (local().imprimir) A.comandaMesa({ n: m.n });
  },
  cuenta() { const m = S.mesas[V.mesa - 1]; if (!m.cuenta) { m.cuenta = true; log('mesa', 'Pidió la cuenta', { mesa: m.n, monto: total(m.items) }); } abrir('cuenta'); },
  cobrar() { if (S.caja.cierre) return aviso('La caja ya está cerrada'); if (ctx().some((i) => i.anul)) return aviso('Hay una anulación por aprobar en este pedido'); if (!ctx().length) return aviso('El pedido está vacío'); if (enMesa() && ctx().some((i) => !i.env)) return aviso('Hay productos sin enviar: actualiza el pedido antes de cobrar'); const c = cli(hoja().cliente); abrir('cobrar', { tipo: c.doc.length === 11 ? 'Factura' : GUIA ? 'Nota de venta' : 'Boleta', pg: [['Efectivo', '']] }); },
  cbExacto(d) { const m = V.modal, k = +d.k; m.pg[k][1] = Math.max(0, total(ctx()) - suma(m.pg.filter((_, i) => i !== k), (p) => +p[1] || 0)).toFixed(2); render(); },
  cbMas() { const m = V.modal, k = MEDIOS.find(([q]) => q !== 'Deuda' && !m.pg.some((p) => p[0] === q)); m.pg.push([k[0], '']); render(); $('#cb-v' + (m.pg.length - 1)).focus(); },
  cbQuita(d) { V.modal.pg.splice(+d.k, 1); render(); $('#cb-v0').focus(); },
  /* Sin servidor no se puede consultar RENIEC ni SUNAT: busca entre los ya registrados */
  buscaDoc() {
    const d = $('#cl-d').value.trim(), c = d && S.clientes.find((x) => x.doc === d); if (!d) return aviso('Escribe el número de documento');
    if (!c) return aviso('No está registrado. La consulta a RENIEC y SUNAT necesita el servidor: escribe los datos');
    for (const [id, k] of [['n', 'nombre'], ['di', 'dir'], ['de', 'dep'], ['pr', 'prov'], ['ds', 'dist'], ['u', 'ubigeo'], ['c', 'correo'], ['f', 'tel']]) $('#cl-' + id).value = c[k] || ''; aviso('Ya está registrado como ' + c.tipo.toLowerCase());
  },
  guardarCoti() {
    if (!V.coti.length) return;
    const c = { id: 118 + S.cotis.length, t: Date.now(), user: S.sesion, cliente: cli(V.hCoti.cliente).nombre, obs: V.hCoti.obs, items: V.coti };
    S.cotis.unshift(c); log('cotizacion', `Registró la cotización ${c.id} para ${c.cliente}`, { monto: total(c.items) }); V.coti = []; V.hCoti = { cliente: 0, obs: '' }; render(); aviso(`Cotización ${c.id} registrada`);
  },
  verMozo(d) { V.mozo = V.mozo === d.v ? '' : d.v; render(); },
  resolver(d) { resolverAnul(S.anul.find((x) => x.id == d.id), d.v); render(); aviso(d.v === 'no' ? 'Anulación rechazada' : 'Anulación aprobada'); },
  acceso(d) { const u = S.usuarios.find((x) => x.id === d.id); u.activo = !u.activo; log('usuario', `${u.activo ? 'Reactivó' : 'Suspendió'} el acceso de ${u.nombre}`); render(); },
  ticket(d) { const t = S.tickets.find((x) => x.id == d.id); t.estado = t.estado === 'nuevo' ? 'preparando' : 'listo'; if (t.estado === 'listo') { t.tListo = Date.now(); log('pedido', `Terminó ${resumen(t.items)} (${t.area})`, { mesa: t.mesa }); } render(); },
  modal(d) { abrir(d.t, { id: d.id }); },
  /* Botones de la tarjeta de mesa: pagar, precuenta y cambiar de mesa sin entrar al pedido */
  mPagar(d) { V.mesa = +d.n; A.cobrar(); },
  mCuenta(d) { V.mesa = +d.n; A.cuenta(); },
  mMover(d) { V.mesa = +d.n; abrir('mover'); },
  /* Tocar la mesa imprime la comanda de cocina: lo que aún no salió y, si ya salió todo, una copia */
  comandaMesa(d) {
    const m = S.mesas[d.n - 1], cocina = (xs) => abre(xs).filter((i) => !esBarra(P(i.pid)));
    const vale = m.items.filter((i) => i.env && !i.anul), nuevos = vale.filter((i) => !i.imp);
    let its = cocina(nuevos), copia = false;
    if (!its.length) { its = cocina(vale); copia = true; }
    if (!its.length) return aviso(`${sitio(m.n)} no tiene platos de cocina`);
    const adic = !copia && vale.some((i) => i.imp && cocina([i]).length), html = comanda(m, its, adic, copia);
    for (const i of nuevos) i.imp = true;
    log('pedido', `Imprimió la comanda de cocina${copia ? ' (copia)' : ''}`, { mesa: m.n });
    if (suelto) { render(); $('#imprime').innerHTML = html; print(); } else abrir('comanda', { html });
  },
  pedir() { const filas = S.insumos.filter((i) => nivel(i) !== 'ok').map((i) => ({ id: i.id, q: Math.ceil(i.par - botellas(i)) })); S.pedidos.unshift({ t: Date.now(), user: S.sesion, estado: 'pendiente', filas }); log('stock', `Pidió reponer ${plural(filas.length, 'insumo', 'insumos')} de barra`); render(); aviso('Pedido de reposición enviado'); },
  recibir() { const p = S.pedidos.find((x) => x.estado === 'pendiente'), comp = 'NP-' + ++S.nc, prov = S.clientes.find((c) => c.tipo === 'Proveedor')?.nombre || 'Proveedor'; p.estado = 'recibido'; for (const f of p.filas) { const i = I(f.id); i.stock += f.q * i.tam; kardex(i.nombre, 'Ingreso', '+' + cant(i, f.q * i.tam), cant(i), 'Pedido de reposición'); S.compras.unshift({ id: ++S.n, t: Date.now(), user: S.sesion, prov, tipo: 'Nota de pedido', comp, met: 'Deuda', item: 'i:' + i.id, q: f.q, total: +(f.q * i.costo).toFixed(2) }); } log('stock', `Recibió la reposición de barra (${plural(p.filas.length, 'insumo', 'insumos')})`); render(); aviso('Stock de barra actualizado'); },
  imprimir() { $('#imprime').innerHTML = $('.modal .boleta').outerHTML; print(); },
};
/* Formularios: f son los campos, m los datos de la ventana */
const F = {
  cobrar(f, m) {
    const mesa = enMesa() ? S.mesas[V.mesa - 1] : null, items = [...ctx()], t = total(items), h = hoja(), doc = cli(h.cliente).doc, deuda = m.pg[0][0] === 'Deuda', c = cuadre(m, t);
    if (m.tipo === 'Factura' && doc.length !== 11) return aviso('La factura necesita un cliente con RUC');
    if (deuda && doc === '00000000') return aviso('Para dejarlo a deuda, elige al cliente que pagará');
    if (m.tipo === 'Boleta' && t > 700 && (!doc || doc === '00000000')) return aviso('Una boleta de más de S/ 700 necesita el DNI del cliente');
    if (!deuda && c.otros > t) return aviso('Yape, Plin, POS y transferencia no dan vuelto: baja ese monto');
    if (!deuda && c.falta) return aviso('Falta ' + sol(c.falta));
    const ef = Math.round((t - c.otros) * 100) / 100, junto = c.pg.reduce((o, [k, x]) => { if (k !== 'Efectivo' && x > 0) o[k] = Math.round(((o[k] || 0) + x) * 100) / 100; return o; }, {}), cs = deuda ? [['Deuda', t]] : [...Object.entries(junto), ...(ef > 0 ? [['Efectivo', ef]] : [])], mix = cs.length > 1;
    if (!mesa) { const x = falta(items); if (x) return aviso(`No alcanza el stock de ${x}`); for (const i of items) consumir(P(i.pid), i.q, 'Venta', 'Venta directa'); aTicket(items, null); }
    const v = { id: ++S.serie, t: Date.now(), mozo: mesa ? mesa.mozo : S.sesion, mesa: mesa?.n || null, met: mix ? 'Mixto' : cs[0][0], pagos: mix ? cs : null, recibe: !deuda && c.vuelto ? [c.ef, c.vuelto] : null, items, total: t, cliente: h.cliente, obs: h.obs, comp: numerar(m.tipo) };
    S.ventas.unshift(v); log('cobro', `Cobró con ${mix ? cs.map(([a, b]) => `${a} ${sol(b)}`).join(' y ') : v.met} (${v.comp})`, { monto: t, mesa: v.mesa });
    if (mesa) { liberar(mesa); ir('mesas'); } else { V.directa = []; V.hDirecta = { cliente: 0, obs: '' }; }
    abrir('ticket', { id: v.id });
  },
  anular(f, m) {
    const its = ctx(), i = its[m.k], q = Math.min(+f.q, i.q), mesa = S.mesas[V.mesa - 1], a = { id: ++S.n, t: Date.now(), mozo: mesa.mozo, mesa: mesa.n, pid: i.pid, q, pr: i.pr, motivo: f.motivo, estado: 'pendiente' };
    if (q < i.q) { i.q -= q; its.push({ ...i, q, anul: a.id }); } else i.anul = a.id;
    S.anul.unshift(a);
    if (user().rol === 'admin') { resolverAnul(a, 'devuelto'); aviso('Anulado y devuelto al stock'); }
    else { log('anulacion', `Pidió anular ${q} ${P(i.pid).nombre}: ${f.motivo.toLowerCase()}`, { monto: -q * i.pr, mesa: mesa.n }); aviso('Anulación enviada a administración'); }
    cerrar();
  },
  /* Cancela un pedido que ya se envió: administración lo anula al instante; el mozo lo pide */
  cancelar(f) {
    const m = S.mesas[V.mesa - 1], n = m.n, its = m.items.filter((i) => !i.anul), que = resumen(its), monto = total(its);
    for (const i of its) { const a = { id: ++S.n, t: Date.now(), mozo: m.mozo, mesa: n, pid: i.pid, q: i.q, pr: i.pr, motivo: f.motivo, estado: 'pendiente' }; i.anul = a.id; S.anul.unshift(a); }
    const adm = user().rol === 'admin';
    if (adm) for (const a of S.anul.filter((x) => x.mesa === n && x.estado === 'pendiente')) resolverAnul(a, 'devuelto');
    else log('anulacion', `Pidió cancelar todo el pedido (${que}): ${f.motivo.toLowerCase()}`, { monto: -monto, mesa: n });
    ir('mesas'); aviso(adm ? `Pedido cancelado. ${sitio(n)} quedó libre` : 'Se pidió a administración anular todo el pedido');
  },
  nota(f, m) { ctx()[m.k].nota = [...Object.keys(f).filter((k) => /^r\d+$/.test(k)).map((k) => f[k]), f.nota.trim()].filter(Boolean).join(', '); cerrar(); },
  comanda: cerrar,
  login(f) {
    const n = f.usuario.trim().toLowerCase(), u = S.usuarios.find((x) => (x.usuario || x.id).toLowerCase() === n);
    V.lgU = f.usuario.trim();
    V.lgMal = !u || u.clave !== f.clave ? 'Usuario o contraseña incorrectos' : !u.activo ? 'Este usuario está suspendido' : '';
    if (V.lgMal) { render(); return $('#lg-c').focus(); }
    V.lgU = ''; A.entrar({ id: u.id });
  },
  mover(f) {
    const de = S.mesas[V.mesa - 1], a = S.mesas[+f.a - 1], junta = a.items.length;
    if (junta) { a.items.push(...de.items); a.cuenta = false; a.notaCom = [a.notaCom, de.notaCom].filter(Boolean).join('. '); a.notaImp = [a.notaImp, de.notaImp].filter(Boolean).join('. '); }
    else Object.assign(a, { mozo: de.mozo, t: de.t, cuenta: de.cuenta, items: de.items, cliente: de.cliente, obs: de.obs, notaCom: de.notaCom, notaImp: de.notaImp });
    for (const t of S.tickets) if (t.mesa === de.n) t.mesa = a.n;
    for (const x of S.anul) if (x.mesa === de.n && x.estado === 'pendiente') x.mesa = a.n;
    log('mesa', `${junta ? 'Juntó' : 'Pasó'} ${sitioM(de.n)} ${junta ? 'con' : 'a'} ${sitioM(a.n)}`, { mesa: a.n });
    de.items = []; liberar(de); V.mesa = a.n; V.zona = zona(a.n); cerrar(); aviso(`${junta ? 'Juntado con' : 'Ahora en'} ${sitioM(a.n)}`);
  },
  clave(f, m) { const u = S.usuarios.find((x) => x.id === m.id); u.clave = f.clave; log('usuario', `Cambió la contraseña de ${u.nombre}`); cerrar(); aviso('Contraseña guardada'); },
  ajustes(f) { AJ = { nombre: f.nombre.trim(), giro: f.giro.trim(), ruc: f.ruc.trim() || LOCAL.ruc, direccion: f.direccion.trim(), telefono: f.telefono.trim(), imprimir: !!f.imprimir }; try { localStorage.setItem(AJUSTES, JSON.stringify(AJ)); } catch {} log('usuario', 'Cambió los datos del local'); render(); aviso('Datos del local guardados'); }, cuenta: cerrar, ticket: cerrar, ver: cerrar,
  saldar(f, m) {
    if (f.met === 'Efectivo' && S.caja.cierre) return aviso('La caja ya está cerrada');
    const v = S.ventas.find((x) => x.id == m.id); v.met = f.met; v.pagos = null; v.pago = Date.now(); log('cobro', `Cobró la deuda de ${cli(v.cliente).nombre} con ${f.met} (${v.comp})`, { monto: v.total, mesa: v.mesa }); cerrar(); aviso('Deuda cobrada');
  },
  compra(f) {
    const [k, id] = f.item.split(':'), q = +f.q, t = +f.total, c = { id: ++S.n, t: Date.now(), user: S.sesion, prov: f.prov, tipo: f.tipo, comp: (f.tipo === 'Factura' ? 'F002-' : 'NP-') + ++S.nc, met: f.met, item: f.item, q, total: t };
    if (f.met === 'Efectivo' && S.caja.cierre) return aviso('La caja ya está cerrada: no puede salir efectivo');
    if (f.met === 'Efectivo' && t > enCaja()) return aviso(`En caja solo hay ${sol(enCaja())}`);
    if (k === 'i') { const i = I(id); i.stock += q * i.tam; i.costo = +(t / q).toFixed(2); kardex(i.nombre, 'Ingreso', '+' + cant(i, q * i.tam), cant(i), 'Compra a ' + f.prov); }
    else { const p = P(+id); p.stock += q; kardex(p.nombre, 'Ingreso', `+${q} und`, p.stock + ' und', 'Compra a ' + f.prov); }
    S.compras.unshift(c); log('stock', `Compró ${q} ${nomCompra(c)} a ${f.prov} (${f.met})`, { monto: -t }); cerrar(); aviso('Compra registrada y stock actualizado');
  },
  vincular(f, m) {
    const p = P(+m.id), r = new Map();
    for (let k = 0; 'p' + k in f; k++) if (f['p' + k] && +f['q' + k] > 0) r.set(+f['p' + k], (r.get(+f['p' + k]) || 0) + Math.floor(+f['q' + k]));
    if (!r.size) {
      if (!p.combo) return aviso('Elige al menos un producto');
      p.stock = disp(p); p.costo = +costo(p).toFixed(2); p.combo = null; log('precio', `Dejó de armar ${p.nombre} como combo`); cerrar(); return aviso('Ya no es combo: queda con su stock actual');
    }
    const antes = !!p.combo; p.combo = [...r]; log('precio', `${antes ? 'Cambió' : 'Armó'} el combo ${p.nombre}: ${p.combo.map(([c, q]) => q + ' ' + P(c).nombre).join(', ')}`); cerrar(); aviso(`Combo guardado: alcanza para ${disp(p)}`);
  },
  cliente(f, m) {
    const td = f.tdoc in DOCS ? f.tdoc : '', doc = td ? f.doc.trim().toUpperCase() : '', nombre = f.nombre.trim();
    if (!nombre) return aviso('Escribe el nombre o la razón social');
    if (td && !DOCS[td][0].test(doc)) { aviso(DOCS[td][1]); return $('#cl-d').focus(); }
    if (doc && S.clientes.some((c) => c.doc === doc)) return aviso('Ese documento ya está registrado');
    const c = { nombre, doc, tdoc: td, tipo: f.tipo }; for (const k of ['dir', 'dep', 'prov', 'dist', 'ubigeo', 'correo', 'tel']) c[k] = f[k].trim();
    S.clientes.push(c); if (f.tipo === 'Cliente' && (m.vuelve || $('#cliente'))) hoja().cliente = S.clientes.length - 1;
    if (m.vuelve && f.tipo === 'Cliente' && td === 'RUC') m.vuelve.tipo = 'Factura';
    cerrar(); aviso(f.tipo + ' registrado');
  },
  editar(f, m) {
    const p = P(+m.id), an = p.nombre, cam = [], pone = (k, v, t) => { if (v !== p[k]) { cam.push(t(p[k], v)); p[k] = v; } };
    const der = p.rec || p.combo, nombre = f.nombre.trim(), stock = der ? null : +f.stock, a = der ? null : p.stock, motivo = (f.motivo || '').trim();
    if (!nombre) return aviso('Escribe el nombre del producto');
    if (stock !== a && !motivo) { aviso('Escribe el motivo del cambio de stock'); return $('#ed-m').focus(); }
    pone('nombre', nombre, (x, y) => `nombre a ${y}`); pone('precio', +f.precio, (x, y) => `precio de ${sol(x)} a ${sol(y)}`); pone('precio2', +f.precio2 || 0, (x, y) => `precio 2 de ${sol(x || 0)} a ${sol(y)}`); pone('activo', !!f.activo, (x, y) => y ? 'visible en la carta' : 'oculto de la carta');
    if (!der) { pone('cat', f.cat, (x, y) => `categoría a ${y}`); pone('costo', +f.costo, (x, y) => `costo de ${sol(x)} a ${sol(y)}`); }
    if (cam.length) log('precio', `Editó ${an}: ${cam.join(', ')}`);
    if (stock !== a) { const d = stock - a; p.stock = stock; kardex(p.nombre, 'Ajuste', (d < 0 ? '−' : '+') + Math.abs(d) + ' und', stock + ' und', motivo); log('stock', `Movió ${p.nombre} de ${a} a ${stock} und: ${motivo}`); }
    S.productos.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')); cerrar(); aviso('Cambios guardados');
  },
  eliminar(f, m) {
    const p = P(+m.id), en = S.mesas.filter((x) => x.items.some((i) => i.pid === p.id)).map((x) => x.n);
    if (en.length) return aviso(`No se puede: está pedido en ${en.map(sitioM).join(', ')}`);
    const cb = S.productos.find((x) => !x.borrado && x.combo?.some(([c]) => c === p.id)); if (cb) return aviso(`No se puede: es parte del combo ${cb.nombre}`);
    p.borrado = true; p.activo = false; for (const k of ['directa', 'coti']) V[k] = V[k].filter((i) => i.pid !== p.id);
    log('precio', `Eliminó el producto ${p.nombre}`); cerrar(); aviso('Producto eliminado');
  },
  producto(f) {
    const combo = f.tipo === 'Combo', nombre = f.nombre.trim();
    if (!combo && (f.costo === '' || f.stock === '')) return aviso('Escribe el costo y el stock');
    if (S.productos.some((p) => !p.borrado && p.nombre.toLowerCase() === nombre.toLowerCase())) return aviso('Ya hay un producto con ese nombre');
    const p = { id: Math.max(...S.productos.map((x) => x.id)) + 1, nombre, cat: combo ? 'Combos' : f.cat, precio: +f.precio, precio2: +f.precio2 || 0, costo: combo ? 0 : +f.costo, stock: combo ? 0 : +f.stock, rec: null, combo: null, min: combo ? 4 : 8, activo: true };
    S.productos.push(p); S.productos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); log('precio', `Creó ${combo ? 'el combo ' : ''}${nombre} a ${sol(p.precio)}`);
    if (combo) { abrir('vincular', { id: p.id }); return aviso('Ahora elige qué trae el combo'); }
    cerrar(); aviso('Producto creado, ya aparece en la carta');
  },
  insumo(f, m) {
    const i = I(m.id), ent = f.op === 'Ingreso', n = ent ? +f.q * i.tam : +f.q; if (!ent && n > i.stock) return aviso(`Solo hay ${cant(i)}`);
    i.stock += ent ? n : -n; kardex(i.nombre, f.op, (ent ? '+' : '−') + cant(i, n), cant(i), f.motivo); log(ent ? 'stock' : 'merma', `${ent ? 'Ingresó' : 'Registró merma de'} ${cant(i, n)} de ${i.nombre}: ${f.motivo}`); cerrar(); aviso('Stock guardado');
  },
  cortesia(f) { const p = P(+f.pid), q = +f.q; if (q > disp(p)) return aviso(`Solo alcanza para ${disp(p)}`); consumir(p, q, 'Cortesía', f.motivo); log('merma', `Cortesía de ${q} ${p.nombre}: ${f.motivo}`); cerrar(); aviso('Cortesía registrada'); },
  gasto(f) { S.gastos.push({ t: Date.now(), texto: f.texto, monto: +f.monto, user: S.sesion }); log('caja', 'Gasto: ' + f.texto, { monto: -f.monto }); cerrar(); aviso('Gasto registrado'); },
  cierre(f) { const e = enCaja(); S.caja.cierre = { t: Date.now(), contado: +f.contado, esperado: e }; log('caja', `Cerró caja con ${sol(+f.contado)}, debía haber ${sol(e)}`); cerrar(); },
  usuario(f) { const us = f.usuario.trim().toLowerCase(); if (S.usuarios.some((x) => (x.usuario || x.id).toLowerCase() === us)) return aviso('Ese usuario ya existe'); S.usuarios.push({ id: 'u' + ++S.n, usuario: us, nombre: f.nombre.trim(), rol: f.rol, activo: true, cobrar: f.rol === 'mozo' || f.rol === 'admin', clave: f.clave }); log('usuario', `Creó el usuario ${f.nombre.trim()}`); cerrar(); aviso('Usuario creado'); },
  conteo(f) {
    const filas = S.insumos.map((i) => ({ id: i.id, teo: i.stock, real: i.un === 'und' ? +f['c-' + i.id] : (+f['c-' + i.id] + f['a-' + i.id] / 10) * i.tam })), turno = f.turno.toLowerCase(), d = difer(filas);
    for (const r of filas) { const i = I(r.id), x = r.real - r.teo; i.stock = r.real; if (Math.abs(x) > .5) kardex(i.nombre, 'Conteo', (x < 0 ? '−' : '+') + cant(i, Math.abs(x)), cant(i), 'Conteo de ' + turno); }
    S.conteos.unshift({ t: Date.now(), user: S.sesion, turno: f.turno, filas }); log('conteo', `Cerró el conteo de ${turno}: ${Math.abs(d) < .01 ? 'cuadró' : (d < 0 ? 'faltan ' : 'sobran ') + sol(Math.abs(d))}`); render(); aviso('Conteo registrado');
  },
};
/* Precio y costo actualizan solo su fila: redibujar aquí se comería el clic que quitó el foco */
function valor(el, k, min, msg) {
  const p = P(+el.dataset.id), n = +el.value;
  if (el.value === '' || n < min) { el.value = (p[k] || 0).toFixed(2); return aviso(`El ${k} debe ser mayor que cero`); }
  if (n !== (p[k] || 0)) { log('precio', `Cambió el ${k === 'precio2' ? 'precio 2' : k} de ${p.nombre} de ${sol(p[k] || 0)} a ${sol(n)}`); p[k] = n; el.closest('tr').querySelector('.margen').innerHTML = margen(p); guardar(); aviso(msg); }
  el.value = n.toFixed(2);
}
const C = {
  precio: (el) => valor(el, 'precio', .1, 'Precio guardado. Lo ya pedido en mesas mantiene el anterior'), costo: (el) => valor(el, 'costo', .01, 'Costo guardado'), precio2: (el) => valor(el, 'precio2', 0, 'Precio 2 guardado: se cobra en Delivery'),
  desde(el) { V.desde = el.value; render(); }, hasta(el) { V.hasta = el.value; render(); },
  /* Al mover una fecha más allá de la otra, la otra la sigue */
  vDesde(el) { V.vDesde = el.value; if (V.vHasta && V.vHasta < el.value) V.vHasta = el.value; render(); }, vHasta(el) { V.vHasta = el.value; if ((V.vDesde || iso(HOY())) > el.value) V.vDesde = el.value; render(); },
  traspaso(el) { const m = S.mesas[V.mesa - 1], a = nom(m.mozo); m.mozo = el.value; log('mesa', `Pasó el pedido de ${a} a ${nom(m.mozo)}`, { mesa: m.n }); render(); },
  nota(el) { ctx()[el.dataset.k].nota = el.value = el.value.trim(); guardar(); },
  cliente(el) { hoja().cliente = +el.value; guardar(); },
  cant(el) {
    const its = ctx(), i = its[el.dataset.k], q = Math.floor(+el.value), a = i.q; if (!(q >= 1)) { el.value = a; return; }
    i.q = q; const x = V.vista !== 'cotizacion' && falta(its.filter((z) => !z.env)); if (x) { i.q = a; aviso(`No alcanza el stock de ${x}`); } render();
  },
  cbTipo(el) { V.modal.tipo = el.value; render(); },
  cbMet(el) { const m = V.modal; if (el.value === 'Deuda') m.pg = [['Deuda', '']]; else { m.pg = m.pg.filter((p, i) => !i || p[0] !== el.value); m.pg[0] = [el.value, el.value === 'Efectivo' || m.pg.length > 1 ? m.pg[0][1] : '']; } render(); },
  cbOtro(el) { V.modal.pg[el.dataset.k][0] = el.value; render(); },
  tdoc(el) { const si = el.value in DOCS, d = $('#cl-d'); d.disabled = $('#cl-b').disabled = !si; d.required = si; d.inputMode = /DNI|RUC/.test(el.value) ? 'numeric' : 'text'; if (si) d.focus(); else d.value = ''; },
  catsel(el) { V.cat = el.value; render(); }, bajo(el) { V.bajo = el.checked; render(); }, mozo(el) { V.mozo = el.value; render(); }, tipo(el) { V.tipo = el.value; render(); },
  cobra(el) { const u = S.usuarios.find((x) => x.id === el.dataset.id); u.cobrar = el.checked; log('usuario', `${u.cobrar ? 'Permitió' : 'Quitó'} cobrar a ${u.nombre}`); render(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (b.tagName === 'A') e.preventDefault(); A[b.dataset.a](b.dataset); } });
document.addEventListener('scroll', verPedido, true);
document.addEventListener('change', (e) => { const c = e.target.dataset?.c; if (c) C[c](e.target); });
document.addEventListener('input', (e) => {
  const el = e.target, k = el.dataset?.i;
  if (k === 'q') { V.q = el.value; V.pag = 1; render(); }
  if (k === 'obs') { hoja().obs = el.value; guardar(); }
  if (k === 'bcli') { const x = el.value.toLowerCase(), s = document.getElementById(el.dataset.para), o = [...s.options].filter((y) => { y.hidden = !y.text.toLowerCase().includes(x); return !y.hidden; }); if (x && o[0]) { s.value = o[0].value; hoja().cliente = +o[0].value; guardar(); } }
  if (k === 'cbMonto') { V.modal.pg[el.dataset.k][1] = el.value; $('#cb-saldo').innerHTML = saldo(V.modal, total(ctx())); }
  if (k === 'nota') { ctx()[el.dataset.k].nota = el.value; guardar(); }
  if (k === 'notaCom') { S.mesas[V.mesa - 1].notaCom = el.value; guardar(); }
  if (k === 'decimo') $('output', el.closest('label')).textContent = el.value + '/10';
});
document.addEventListener('submit', (e) => { e.preventDefault(); F[e.target.dataset.f](Object.fromEntries(new FormData(e.target)), V.modal); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (V.modal) cerrar(); else if (V.panel || V.yo) A.tapar(); }
  if (e.key === 'Enter' && e.target.dataset?.i === 'nota') e.target.blur();
  if (e.key === 'Tab' && V.modal) { const f = [...document.querySelectorAll('.modal button, .modal input, .modal select')], a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  if (S.sesion && !V.modal) { if (e.key === 'F8' && V.vista === 'cotizacion') { e.preventDefault(); A.guardarCoti(); } if (e.key === 'F9' && ['cotizacion', 'orden', 'pos'].includes(V.vista)) { e.preventDefault(); A.vaciar(); } }
});
/* Cocina, barra y mozos en otras pestañas del mismo equipo ven los cambios al instante; los tiempos se actualizan cada 30 s */
const quieto = () => !V.modal && !document.activeElement?.matches('input, textarea, select');
addEventListener('storage', (e) => { if (e.key === CLAVE && S.sesion && quieto()) { const yo = S.sesion; cargar(); S.sesion = yo; render(); } });
setInterval(() => { if (S.sesion && quieto()) render(); }, 30000);
/* propuesta/ cambia pantallas desde fuera, sin tocar este archivo */
globalThis.CAMBIOS?.({ V, S: () => S, VISTAS, MODAL, A, F, C, IC, MENU, NOMBRES, $, esc, sol, sol0, num, hora, horaC, hace, suma, total, plural, user, nom, zona, corto, sitio, P, esBarra, disp, costo, imagen, ic, ctx, hoja, estado, cli, docTxt, tdoc, junta, DIAS, HOY, pastel, tabla, dinero, tarjeta, cab, chip, pill, cuadre, saldo, elegirCliente, MEDIOS, DOCS, orden, lista, buscador, botonExcel, HOJAS: (h) => { HOJAS = h; }, render, guardar, aviso, abrir, cerrar, log, enMesa, precioDe, ir, MESES, SEM, CATS, FONDO, platos, falta });
cargar();
if (user()?.activo) V.vista = inicio(); else S.sesion = null;
render();
}

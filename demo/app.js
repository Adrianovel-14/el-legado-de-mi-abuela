/* El Legado de Mi Abuela: demo navegable. Todo vive en este navegador, no hay servidor. */
{
const CLAVE = 'legado-demo-v3', MIN = 60000;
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
const V = { vista: '', q: '', cat: '', pag: 1, modo: 'fichas', mesa: 0, directa: [], coti: [], hDirecta: { cliente: 0, obs: '' }, hCoti: { cliente: 0, obs: '' }, modal: null, bajo: false, mozo: '', tipo: '', zona: 0, per: 'mes', tema: 'ventas', panel: '', yo: false };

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
const disp = (p) => p.rec ? Math.max(0, Math.floor(Math.min(...p.rec.map(([i, q]) => I(i).stock / q)) + 1e-6)) : p.stock;
const costo = (p) => p.rec ? suma(p.rec, ([i, q]) => I(i).costo / I(i).tam * q) : p.costo;
const botellas = (i) => i.stock / i.tam;
const nivel = (i) => botellas(i) < i.par * .5 ? 'critico' : botellas(i) < i.par ? 'bajo' : 'ok';
const cant = (i, n = i.stock) => i.un === 'und' ? num(n, 0) + ' und' : Math.abs(n) >= 1000 ? num(n / 1000, 2) + ' L' : num(n, 0) + ' ml';

function log(tipo, texto, x = {}) { S.log.unshift({ id: ++S.n, t: Date.now(), user: S.sesion, tipo, texto, monto: null, mesa: null, ...x }); }
function kardex(item, tipo, q, saldo, motivo) { S.kardex.unshift({ t: Date.now(), user: S.sesion, item, tipo, q, saldo, motivo }); S.kardex.length = Math.min(S.kardex.length, 400); }
/* q negativo devuelve al stock */
function consumir(p, q, tipo, motivo) {
  const s = q > 0 ? '−' : '+';
  if (p.rec) for (const [id, c] of p.rec) { const i = I(id); i.stock = Math.max(0, i.stock - q * c); kardex(i.nombre, tipo, s + cant(i, Math.abs(q * c)), cant(i), motivo); }
  else { p.stock = Math.max(0, p.stock - q); kardex(p.nombre, tipo, s + Math.abs(q) + ' und', p.stock + ' und', motivo); }
}
const PREF = { Boleta: 'B001-', Factura: 'F001-', 'Nota de venta': 'NV-' };
const numerar = (t) => PREF[t] + ++S.series[t];
const resumen = (its) => its.map((i) => i.q + ' ' + P(i.pid).nombre).join(', ');

function sembrar() {
  const ahora = Date.now(), h = (m) => ahora - m * MIN;
  S = {
    dia: new Date().toDateString(), sesion: null, n: 1000, serie: 482, usuarios: PERSONAL.map((u) => ({ ...u })), clientes: CLIENTES.map(([nombre, doc, tipo]) => ({ nombre, doc, tipo })), series: { Boleta: 2074, Factura: 311, 'Nota de venta': 1610 },
    insumos: INSUMOS.map(([id, nombre, forma, un, tam, s, par, costo, color]) => ({ id, nombre, forma, un, tam, stock: Math.round(s * tam), par, costo, color })),
    productos: CARTA.map(([nombre, cat, precio, costo, stock, rec], i) => ({ id: i + 1, nombre, cat, precio, costo, stock, rec: rec || null, min: 8, activo: true })),
    mesas: Array.from({ length: PISOS.at(-1)[2] }, (_, i) => ({ n: i + 1, mozo: null, t: null, cuenta: false, items: [], cliente: 0, obs: '' })),
    ventas: [], cotis: [], anul: [], tickets: [], log: [], kardex: [], conteos: [], pedidos: [],
    gastos: [{ t: h(410), texto: 'Leña para el horno', monto: 45, user: 'carmen' }, { t: h(190), texto: 'Hielo', monto: 18, user: 'carmen' }],
    caja: { t: h(430), inicial: 200, cierre: null },
  };
  const pid = (n) => S.productos.find((p) => p.nombre === n).id;
  const its = (a) => a.map(([n, q, nota]) => { const p = P(pid(n)); return { pid: p.id, q, pr: p.precio, nota: nota || '', env: true }; });
  const ev = [];
  for (const [m, mozo, mesa, met, a] of VENTAS_MUESTRA) {
    const items = its(a), v = { id: ++S.serie, t: h(m), mozo, mesa, met, items, total: total(items), cliente: 0, comp: numerar(S.serie % 4 ? 'Boleta' : 'Nota de venta') };
    S.ventas.unshift(v);
    ev.push({ t: h(m + 30), user: mozo, tipo: 'pedido', texto: 'Envió ' + resumen(items), monto: v.total, mesa }, { t: h(m), user: mozo, tipo: 'cobro', texto: `Cobró con ${met} (${v.comp})`, monto: v.total, mesa });
  }
  for (const [n, mozo, m, cuenta, a] of MESAS_MUESTRA) {
    const items = its(a); Object.assign(S.mesas[n - 1], { mozo, t: h(m), cuenta, items });
    ev.push({ t: h(m), user: mozo, tipo: 'pedido', texto: 'Envió ' + resumen(items), monto: total(items), mesa: n });
    const b = items.filter((i) => esBarra(P(i.pid)));
    if (b.length) S.tickets.push({ id: ++S.n, t: h(m), mozo, mesa: n, items: b.map(({ pid, q, nota }) => ({ pid, q, nota })), estado: m > 30 ? 'listo' : m > 15 ? 'preparando' : 'nuevo' });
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
  S.cotis = [{ id: 118, t: h(150), user: 'rosa', cliente: CLIENTES[1][0], items: its([['Rocoto relleno con pastel', 20], ['Queso helado', 20]]), obs: 'Almuerzo para grupo, sábado' }];
}
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch {} }
function cargar() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d?.dia === new Date().toDateString()) { S = d; return; } } catch {} sembrar(); }

/* ---------- Navegación ---------- */
const IC = {
  mesas: 'M3 8h18M5 8v11M19 8v11M8 8V5h8v3', pos: 'M4 5h2l2 10h10l2-7H7M9 19h.01M17 19h.01', cotizacion: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', historial: 'M12 7v5l3 2M4 12a8 8 0 1 0 3-6M4 4v4h4',
  resumen: 'M4 20V10M10 20V4M16 20v-7M21 20H3', control: 'M12 5c5 0 8 4 9 7-1 3-4 7-9 7s-8-4-9-7c1-3 4-7 9-7zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', productos: 'M4 4h7l9 9-7 7-9-9zM8 8h.01',
  kardex: 'M4 7h13l-3-3M20 17H7l3 3', repisa: 'M3 20h18M7 20V9l1-2V3h2v4l1 2v11M14 20v-8h5v8', comandas: 'M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2zM9 9h6M9 13h6', conteo: 'M9 4h6v3H9zM6 5h3M15 5h3v16H6V5M9 14l2 2 4-5',
  recetas: 'M5 4h14l-7 9zM12 13v7M8 20h8', barra: 'M5 4h14l-7 9zM12 13v7M8 20h8', caja: 'M3 9h18v11H3zM6 9l2-5h8l2 5M12 13v3', usuarios: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
  casa: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', secund: 'M4 4h16v4H4zM4 10h16v4H4zM4 16h16v4H4zM7 6h.01M7 12h.01M7 18h.01', reportes: 'M4 4v16h16M7 15l4-5 3 3 5-7M15 6h4v4', admin: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
  clientes: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 2-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6', gastos: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8', cotizaciones: 'M4 4h16v16H4zM8 4v16M11 9h6M11 13h6', vendidos: 'M4 5h2l2 10h10l2-7H7M9 19h.01M17 19h.01M12 3v4M10 5h4', top: 'M8 4v16l-4-4M16 20V4l4 4', orden: 'M4 20l4-1L20 7l-3-3L5 16z',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', imprimir: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', borrar: 'M9 5h11v14H9l-6-7zM12 9l5 6M17 9l-5 6', lista: 'M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12', fichas: 'M4 4h16v16H4zM4 10h16M10 4v16', carpeta: 'M3 6h6l2 2h10v11H3z', volver: 'M9 5L4 10l5 5M4 10h11a5 5 0 0 1 5 5v4', dinero: 'M3 7h18v10H3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', celu: 'M8 3h8v18H8zM11 18h2', tarjeta: 'M3 6h18v12H3zM3 10h18', fecha: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3-7 8-7s8 2 8 7',
  bajar: 'M12 4v11M7 11l5 5 5-5M4 20h16', salir: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4', menu: 'M4 6h16M4 12h16M4 18h16', buscar: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', mas: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
};
/* Extras de demo-elegante: FOTOS (por nombre de carta) y EXCEL. Sin ellos se ven los dibujos y las tablas. */
const imagen = (p) => { const f = globalThis.FOTOS?.[CARTA[p.id - 1]?.[0]]; return f ? `<img src="${f}" alt="" loading="lazy" decoding="async">` : dibujo(p.cat); };
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const NOMBRES = { mesas: 'POS (Pedidos - En Curso)', pos: 'POS (Venta Directa)', historial: 'Historial de Ventas', cotizacion: 'Nueva Cotización', cotizaciones: 'Historial de Cotizaciones', productos: 'Productos', clientes: 'Clientes y Proveedores', caja: 'Abrir/Cerrar Caja Chica', gastos: 'Gastos Operativos', vendidos: 'Productos Vendidos', top: 'Más | Menos Vendidos', resumen: 'Mi Negocio', control: 'Control de Mozos', kardex: 'Movimientos de Stock', usuarios: 'Usuarios y Permisos', comandas: 'Comandas de Barra', repisa: 'Stock de Barra', conteo: 'Conteo de Turno', recetas: 'Recetas' };
const ROL = { mozo: 'Mozo', bartender: 'Bartender', admin: 'Administrador' };
/* Cada icono del riel abre un panel: [id, título, [[sección, [pantallas]]]] */
const SECUND = ['secund', 'Secundarios', [['Cotizaciones', ['cotizacion', 'cotizaciones']]]], REPOR = ['reportes', 'Reportes', [['Reportes de Productos', ['vendidos', 'top']]]];
const MENU = {
  mozo: [['casa', 'Menú Principal', [['Módulos Principales', ['productos', 'clientes']], ['Ventas (POS)', ['pos', 'mesas', 'historial']]]], SECUND, REPOR],
  bartender: [['barra', 'Barra', [['Barra', ['comandas', 'repisa', 'recetas']], ['Control de Stock', ['conteo', 'kardex']]]]],
  admin: [['casa', 'Menú Principal', [['Módulos Principales', ['productos', 'clientes']], ['Ventas (POS)', ['pos', 'mesas', 'historial']], ['Caja Chica', ['caja']], ['Otros Pagos', ['gastos']]]], SECUND, REPOR,
    ['barra', 'Barra', [['Barra', ['comandas', 'repisa', 'recetas']], ['Control de Stock', ['conteo', 'kardex']]]],
    ['admin', 'Administración', [['Administración', ['resumen', 'control', 'usuarios']]]]],
};
const inicio = () => ({ mozo: 'mesas', bartender: 'comandas', admin: 'resumen' })[user().rol];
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
    : fich ? `<div class="fichas">${vis.map((p) => `<button data-a="agregar" data-id="${p.id}" title="${esc(p.nombre)}" ${disp(p) <= 0 ? 'disabled' : ''}><b>${esc(p.nombre)}</b><span class="foto" style="background:${FONDO[p.cat]}">${imagen(p)}</span><span class="pie">${sol(p.precio)}<i class="${disp(p) <= 0 ? 'no' : disp(p) <= p.min ? 'poco' : ''}">${disp(p)}</i></span></button>`).join('')}</div>`
    : tabla(['N°', 'Productos', 'Categoría', '>Precio', ''], vis.map((p, i) => `<tr><td><b>${de + i + 1}.</b></td><td>${esc(p.nombre)} ${pill(p)}</td><td>${chip(p.cat)}</td><td class="der">${dinero(p.precio)}</td><td class="der"><button class="btn cobre chico" data-a="agregar" data-id="${p.id}" aria-label="Agregar ${esc(p.nombre)}" ${disp(p) <= 0 && V.vista !== 'cotizacion' ? 'disabled' : ''}>${ic('cotizacion')}</button></td></tr>`), '', 'prod');
  const b = (v, t, off, on) => `<button data-a="pag" data-v="${v}" ${off ? 'disabled' : ''} aria-pressed="${!!on}" ${isNaN(t) ? `aria-label="${t === '‹' ? 'Anterior' : 'Siguiente'}"` : ''}>${t}</button>`;
  return `<div class="corre" data-sc="lista">${cuerpo}</div><footer><nav class="pags" aria-label="Páginas">${b(pg - 1, '‹', pg < 2)}${Array.from({ length: n }, (_, i) => b(i + 1, i + 1, false, pg === i + 1)).join('')}${b(pg + 1, '›', pg >= n)}</nav></footer>`;
}

const ctx = () => V.vista === 'orden' ? S.mesas[V.mesa - 1].items : V.vista === 'cotizacion' ? V.coti : V.directa;
const estado = (m) => !m.items.length ? 'libre' : m.cuenta ? 'cuenta' : m.items.some((i) => i.env) ? 'ocupada' : 'borrador';
/* Cliente y observaciones de la orden que está en pantalla */
const hoja = () => V.vista === 'orden' ? S.mesas[V.mesa - 1] : V.vista === 'cotizacion' ? V.hCoti : V.hDirecta;
const EST = { libre: 'Disponible', cuenta: 'Pidió la cuenta', ocupada: 'Ocupada', borrador: 'Sin enviar' };

function orden() {
  const its = ctx(), mesa = V.vista === 'orden' ? S.mesas[V.mesa - 1] : null, coti = V.vista === 'cotizacion', u = user(), h = hoja();
  const nuevos = suma(its.filter((i) => !i.env), (i) => i.q), off = (c) => c ? '' : 'disabled';
  const fila = (i, k) => `<li class="${i.env ? 'env' : ''} ${i.anul ? 'anul' : ''}"><div><b>${esc(P(i.pid).nombre)}</b>${i.anul ? '<small>Anulación por aprobar</small>' : i.env ? '<small>Enviado</small>' : ''}${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</div>
    <div class="cant">${i.env ? `<span>${i.q} × ${sol(i.pr)}</span>` : `<button data-a="menos" data-k="${k}" aria-label="Quitar uno">−</button><b>${i.q}</b><button data-a="sumar" data-k="${k}" aria-label="Agregar uno">+</button>`}</div><strong>${sol(i.q * i.pr)}</strong>${i.env ? (i.anul ? '<i></i>' : `<button class="mini-b rojo" data-a="anular" data-k="${k}" aria-label="Anular ${esc(P(i.pid).nombre)}" title="Anular">${ic('x')}</button>`) : `<button class="mini-b" data-a="nota" data-k="${k}" aria-label="Nota para ${esc(P(i.pid).nombre)}" title="Nota">${ic('orden')}</button>`}</li>`;
  const [t, i] = mesa ? [`Pedido (${sitio(mesa.n)})`, 'lista'] : coti ? ['Cotización', 'lista'] : ['Orden de Venta', 'lista'];
  const pie = coti ? `<button class="btn oscuro" data-a="guardarCoti" ${off(its.length)}>Registrar Cotización (F8)</button><button class="btn rojo" data-a="vaciar" ${off(its.length)}>Cancelar Cotización (F9)</button>`
    : mesa ? (nuevos || !its.length ? `<button class="btn oscuro" data-a="enviar" ${off(nuevos)}>Registrar Pedido</button><button class="btn rojo" data-a="vaciar" ${off(nuevos)}>Cancelar Pedido (F9)</button>` : `<button class="btn oscuro" data-a="cuenta">${ic('imprimir')}${mesa.cuenta ? 'Ver Precuenta' : 'Pedir Cuenta'}</button>${u.cobrar ? '<button class="btn verde" data-a="cobrar">Proceder al Pago</button>' : ''}`)
    : `${u.cobrar ? `<button class="btn oscuro" data-a="cobrar" ${off(its.length)}>Proceder al Pago</button>` : ''}<button class="btn rojo" data-a="vaciar" ${off(its.length)}>Cancelar Venta (F9)</button>`;
  return `<aside class="tarjeta orden" id="orden"><header><h1>${ic(i)}${t}</h1><button class="btn oscuro" data-a="ir" data-v="${coti ? 'cotizaciones' : 'historial'}">${ic(coti ? 'cotizaciones' : 'carpeta')}<span>${coti ? 'Historial de Cotizaciones' : 'Historial de Ventas'}</span></button></header>
    <div class="items" data-sc="orden">${its.length ? `<ul>${its.map(fila).join('')}</ul>` : '<p class="nada">¡La orden está vacía, agregue algunos productos!</p>'}</div>
    <div class="pago">${mesa?.mozo ? `<p class="quien-m">Atiende ${u.rol === 'admin' ? `<select id="traspaso" data-c="traspaso" aria-label="Mozo de la mesa">${S.usuarios.filter((x) => x.rol === 'mozo' || x.id === mesa.mozo).map((x) => `<option value="${x.id}" ${x.id === mesa.mozo ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>` : `<b>${esc(nom(mesa.mozo))}</b>`}</p>` : ''}
    <label for="bcli">Cliente</label><div class="grupo"><span class="cobre">${ic('buscar')}</span><input id="bcli" data-i="bcli" placeholder="Buscar..." aria-label="Buscar cliente"><button class="cobre" data-a="modal" data-t="cliente">${ic('mas')}Nuevo</button></div>
    <div class="grupo"><span class="oscuro">${ic('persona')}</span><select id="cliente" data-c="cliente" aria-label="Cliente">${S.clientes.map((c, k) => c.tipo === 'Proveedor' ? '' : `<option value="${k}" ${k === h.cliente ? 'selected' : ''}>${esc(c.nombre)} (${c.doc})</option>`).join('')}</select></div>
    <div class="tot"><div><p>Total (S/) <b>${sol(total(its)).slice(3)}</b></p><p>N° de Items <b>${suma(its, (x) => x.q)}</b></p></div><div class="grupo"><span class="oscuro">${ic('menu')}</span><textarea id="obs" data-i="obs" placeholder="${mesa && PISOS[zona(mesa.n)][0] === 'Delivery' ? 'Dirección y teléfono...' : mesa && PISOS[zona(mesa.n)][0] === 'Llevar' ? 'Nombre de quien recoge...' : 'Observaciones...'}" aria-label="Observaciones">${esc(h.obs)}</textarea></div></div></div>
    <footer>${pie}</footer></aside>`;
}
const venta = (modo, titulo, der) => `<div class="venta"><section class="tarjeta"><header><h1>${ic(V.vista)}${titulo}</h1><div class="fila">${der}${buscador()}</div></header>${V.vista === 'cotizacion' ? '' : cats()}${lista(modo)}</section>${orden()}</div><button class="ver-orden btn cobre" data-a="verOrden">Ver orden: ${sol(total(ctx()))}</button>`;

/* ---------- Pantallas ---------- */
const VISTAS = {
  mesas() {
    const mozo = user().rol === 'mozo';
    const ultima = `<div class="ultima"><b>Última Venta:</b><button class="btn cobre" data-a="ultima" aria-label="Imprimir la última venta" title="Imprimir la última venta">${ic('imprimir')}</button><button class="btn oscuro" data-a="ir" data-v="historial">${ic('carpeta')}<span>Historial de Ventas</span></button></div>`;
    const [z, a, b, pre] = PISOS[V.zona];
    return `<nav class="zonas" aria-label="Dónde se atiende">${PISOS.map(([t, x, y], k) => { const oc = S.mesas.slice(x - 1, y).filter((m) => m.items.length).length; return `<button data-a="zona" data-k="${k}" ${k === V.zona ? 'aria-current="true"' : ''}>${t}${oc ? `<i title="${oc} en curso" aria-label="${oc} en curso">${oc}</i>` : ''}</button>`; }).join('')}</nav><h2 class="piso">${z}<small>${pre ? `Pedidos ${corto(a)} a ${corto(b)}` : `Mesas ${a} a ${b}`}</small></h2><div class="mesas">${ultima}${S.mesas.slice(a - 1, b).map((m) => { const e = estado(m), ajena = mozo && m.mozo && m.mozo !== S.sesion; return `<button class="mesa ${e}" data-a="mesa" data-n="${m.n}"><b>${sitio(m.n)}</b><span>${e === 'libre' ? '-' : `${ajena ? '' : sol(total(m.items))}<time>${hace(m.t)}</time>`}</span><em>${e === 'libre' ? EST[e] : `${esc(nom(m.mozo))}: ${(pre && e === 'ocupada' ? 'en curso' : EST[e].toLowerCase())}`}</em></button>`; }).join('')}</div>`;
  },
  orden: () => venta(V.modo, 'POS', `${modos()}<button class="btn verde" data-a="ir" data-v="mesas">${ic('volver')}Volver</button>`),
  pos: () => venta(V.modo, 'POS', `${modos()}<button class="btn oscuro" data-a="ultima" aria-label="Imprimir la última venta" title="Imprimir la última venta">${ic('imprimir')}</button>`),
  cotizacion: () => venta('lista', 'Nueva Cotización', ''),
  historial() {
    const m = user().rol === 'mozo', vs = S.ventas.filter((v) => (!m || v.mozo === S.sesion) && coincide(nom(v.mozo), cli(v.cliente).nombre, v.comp, v.met));
    return tarjeta(m ? 'Mis Ventas' : 'Historial de Ventas', '', `<div class="fila herr">${buscador('Usuario, Cliente, Comprobante')}<span class="hueco"></span><button class="btn oscuro" data-a="ir" data-v="mesas">${ic('orden')}Nuevo Pedido</button><button class="btn oscuro" data-a="ir" data-v="pos">${ic('pos')}Nueva Venta (POS)</button></div>
      ${tabla(['N°', 'Fecha', 'Usuario', 'Mesa', '>Total', 'Nombre y Documento del Cliente', 'Comprobante', 'Medio de Pago', ''], vs.map((v, i) => `<tr><td><b>${i + 1}.</b></td><td>${fecha(v.t)}</td><td>${esc(nom(v.mozo))}</td><td>${v.mesa ? corto(v.mesa) : 'Directa'}</td><td class="der">${dinero(v.total)}</td><td>${esc(cli(v.cliente).nombre)}<small class="f cob">${cli(v.cliente).doc.length === 11 ? 'RUC' : 'DNI'}: ${cli(v.cliente).doc}</small></td><td><b class="cob">${v.comp}</b></td><td><span class="medio ${v.met}">${v.met}</span></td><td class="der"><button class="btn chico" data-a="modal" data-t="ticket" data-id="${v.id}">${ic('imprimir')}Ver</button></td></tr>`), 'No hay ventas con esa búsqueda.')}`);
  },
  cotizaciones() {
    const m = user().rol === 'mozo', cs = S.cotis.filter((c) => (!m || c.user === S.sesion) && coincide(c.cliente, c.id));
    return tarjeta('Historial de Cotizaciones', '', `<div class="fila herr">${buscador('Cliente, Número')}<span class="hueco"></span><button class="btn oscuro" data-a="ir" data-v="cotizacion">${ic('mas')}Nueva Cotización</button></div>${tabla(['N°', 'Fecha', 'Usuario', '>Total', 'Cliente', 'Detalle', 'Observaciones'], cs.map((c) => `<tr><td><b>${c.id}</b></td><td>${fecha(c.t)}</td><td>${esc(nom(c.user))}</td><td class="der">${dinero(total(c.items))}</td><td>${esc(c.cliente)}</td><td>${esc(resumen(c.items))}</td><td>${esc(c.obs)}</td></tr>`), 'No hay cotizaciones registradas.')}`);
  },
  clientes: () => tarjeta('Clientes y Proveedores', '', `<div class="fila herr">${buscador('Nombre, Documento')}<span class="hueco"></span><button class="btn oscuro" data-a="modal" data-t="cliente">${ic('mas')}Nuevo Registro</button></div>${tabla(['N°', 'Nombre o Razón Social', 'Documento', 'Tipo'], S.clientes.filter((c) => coincide(c.nombre, c.doc, c.tipo)).map((c, i) => `<tr><td><b>${i + 1}.</b></td><td>${esc(c.nombre)}</td><td>${c.doc.length === 11 ? 'RUC' : 'DNI'}: ${c.doc}</td><td>${chip(c.tipo)}</td></tr>`))}`),
  vendidos() {
    const vs = vendidos().filter((x) => coincide(x.p.nombre, x.p.cat));
    HOJAS = [['Productos vendidos', 'Productos vendidos', [['Producto', 't'], ['Categoría', 't'], ['Precio de venta', 's'], ['Cant. vendida', 'n', 1], ['Total ventas', 's', 1]], vs.map((z) => [z.p.nombre, z.p.cat, z.p.precio, z.q, z.t])]];
    return tarjeta(user().rol === 'mozo' ? 'Mis Productos Vendidos' : 'Productos Vendidos', globalThis.EXCEL && vs.length ? botonExcel(0) : '', `<div class="fila herr">${buscador()}</div>${tabla(['N°', 'Producto', 'Categoría', '>Precio de Venta', '>Cant. Vendida', '>Total Ventas'], vs.map((x, i) => `<tr><td><b>${i + 1}.</b></td><td><span class="mini" style="background:${FONDO[x.p.cat]}">${imagen(x.p)}</span>${esc(x.p.nombre)}</td><td>${chip(x.p.cat)}</td><td class="der">${dinero(x.p.precio)}</td><td class="der"><span class="pill">${x.q} und</span></td><td class="der">${dinero(x.t, 'bien')}</td></tr>`))}`);
  },
  top() {
    const vs = vendidos(), adm = user().rol === 'admin', q = new Map(vs.map((x) => [x.p.id, x.q])), menos = S.productos.filter((p) => p.activo).map((p) => [p, q.get(p.id) || 0]).sort((a, b) => a[1] - b[1]).slice(0, 10);
    const rent = vs.map((x) => [x.p.nombre, x.t - x.q * costo(x.p)]).sort((a, b) => b[1] - a[1]), ing = vs.map((x) => [x.p.nombre, x.t]).sort((a, b) => b[1] - a[1]);
    HOJAS = [['Menos vendidos', 'Productos menos vendidos', [['Producto', 't'], ['Categoría', 't'], ['Cant. vendida', 'n', 1]], menos.map(([p, n]) => [p.nombre, p.cat, n])]];
    return `<div class="rejilla">${tarjeta('Productos Más Vendidos', '', dona(vs.map((x) => [x.p.nombre, x.q]), (n) => num(n, 0) + ' und'), 'recetas')}${tarjeta(adm ? 'Productos Más Rentables' : 'Productos con Más Ingreso', '', dona(adm ? rent : ing, sol), 'dinero')}</div>${tarjeta('Productos Menos Vendidos', globalThis.EXCEL ? botonExcel(0) : '', tabla(['N°', 'Producto', 'Categoría', '>Cant. Vendida'], menos.map(([p, n], i) => `<tr><td><b>${i + 1}.</b></td><td>${esc(p.nombre)}</td><td>${chip(p.cat)}</td><td class="der"><span class="pill ${n ? '' : 'critico'}">${n} und</span></td></tr>`)), 'productos')}`;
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
      cR = `<section class="panel"><h2>De cada S/ 100 que vendes</h2><p class="dato">${queda >= 0 ? `Te quedan S/ ${num(pct(queda, x.v), 0)} después de insumos y gastos, antes de impuestos` : 'Los insumos y gastos superan lo vendido'}${oy ? `. ${antes} quedaban S/ ${num(pct(oy.v - oy.c - oy.g, oy.v), 0)}` : ''}.</p><div class="reparto">${ps.filter((p) => p[1] > 0).map(([n, v, c]) => `<i tabindex="0" style="flex:${v};background:${c};color:${n === 'Gastos operativos' ? '#2a1a0e' : '#fff'}" data-tip="${n}: ${sol0(v)}">${pct(v, x.v) > 7 ? num(pct(v, x.v), 0) : ''}</i>`).join('')}</div><ul class="clave">${ps.map(([n, v, c]) => `<li><i style="background:${c}"></i>${n}<b>${sol0(v)}</b></li>`).join('')}</ul><p class="ayuda">Falta restar el IGV y la renta. Solo descuenta los sueldos si se registran en Gastos Operativos.</p></section>`;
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
    return cab('Control de mozos', '', 'Quién vendió, quién anuló y qué movió cada uno.')
      + (pend.length ? `<section class="panel aviso"><h2>${plural(pend.length, 'anulación espera', 'anulaciones esperan')} tu respuesta</h2>${pend.map((a) => `<div class="pend"><div><b>${a.q} ${esc(P(a.pid).nombre)}, ${sol(a.q * a.pr)}</b><p>${esc(nom(a.mozo))}, ${sitioM(a.mesa)}, hace ${hace(a.t)}. ${esc(a.motivo)}.</p></div><div class="fila"><button class="btn verde" data-a="resolver" data-id="${a.id}" data-v="devuelto">Aprobar y devolver al stock</button><button class="btn" data-a="resolver" data-id="${a.id}" data-v="merma">Aprobar como merma</button><button class="btn" data-a="resolver" data-id="${a.id}" data-v="no">Rechazar</button></div></div>`).join('')}</section>` : '')
      + `<section class="panel">${tabla(['Mozo', '>Vendido', '>Ventas', '>Ticket prom.', '>Pedidos abiertos', '>Anulado', '>% anulado', ''], porMozo().map((m) => `<tr class="${V.mozo === m.u.id ? 'sel' : ''}"><td><b>${esc(m.u.nombre)}</b></td><td class="der num">${sol(m.tot)}</td><td class="der num">${m.n}</td><td class="der num">${sol(m.n ? m.tot / m.n : 0)}</td><td class="der num">${m.ab}</td><td class="der num">${sol(m.an)} (${m.nan})</td><td class="der"><span class="pill ${m.pc > 5 ? 'critico' : ''}">${num(m.pc)} %${m.pc > 5 ? ', revisar' : ''}</span></td><td class="der"><button class="liga" data-a="verMozo" data-v="${m.u.id}">${V.mozo === m.u.id ? 'Ver a todos' : 'Ver movimientos'}</button></td></tr>`))}</section>
      <div class="cab"><h2>${V.mozo ? 'Movimientos de ' + esc(nom(V.mozo)) : 'Todos los movimientos'}</h2><div class="fila"><select id="f-mozo" data-c="mozo" aria-label="Persona"><option value="">Todo el personal</option>${S.usuarios.map((u) => `<option value="${u.id}" ${V.mozo === u.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select><select id="f-tipo" data-c="tipo" aria-label="Tipo de movimiento"><option value="">Todos los tipos</option>${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}" ${V.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
      <section class="panel"><ol class="linea">${lg.slice(0, 100).map((l) => `<li class="${l.tipo}"><time>${hora(l.t)}</time><div><b>${esc(nom(l.user))}</b>${l.mesa ? `, ${sitioM(l.mesa)}` : ''}<p>${esc(l.texto)}</p></div>${l.monto == null ? '' : `<strong>${l.monto < 0 ? '−' : ''}${sol(Math.abs(l.monto))}</strong>`}</li>`).join('') || '<li>Sin movimientos con este filtro.</li>'}</ol></section>`;
  },
  productos() {
    const adm = user().rol === 'admin', ps = buscar(S.productos).filter((p) => !p.borrado && (adm || p.activo) && (!V.bajo || disp(p) <= p.min));
    const herr = `<div class="fila herr">${buscador()}<div class="grupo"><span class="oscuro">${ic('productos')}</span><select id="f-cat" data-c="catsel" aria-label="Categoría"><option value="">Todas las Categorías</option>${CATS.map((c) => `<option ${V.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div><span class="hueco"></span>${adm ? `<button class="btn oscuro" data-a="modal" data-t="producto">${ic('mas')}Nuevo Producto</button>` : ''}</div>`;
    const fila = (p, i) => `<tr class="${p.activo ? '' : 'inactivo'}"><td><b>${i + 1}.</b></td><td><span class="mini" style="background:${FONDO[p.cat]}">${imagen(p)}</span>${esc(p.nombre)}</td><td>${chip(p.cat)}</td><td>${pill(p)}</td>${adm ? `<td class="der">${p.rec ? `<span class="v-costo">${costo(p).toFixed(2)}</span>` : `<input class="n v-costo" id="c-${p.id}" type="number" min="0" step="0.1" value="${p.costo.toFixed(2)}" data-c="costo" data-id="${p.id}" aria-label="Costo de ${esc(p.nombre)}">`}</td><td class="der"><input class="n v-precio" id="p-${p.id}" type="number" min="0" step="0.5" value="${p.precio.toFixed(2)}" data-c="precio" data-id="${p.id}" aria-label="Precio de ${esc(p.nombre)}"></td><td class="der margen">${margen(p)}</td><td class="der"><span class="acc"><button class="cobre" data-a="modal" data-t="editar" data-id="${p.id}" title="Editar" aria-label="Editar ${esc(p.nombre)}">${ic('orden')}</button><button class="peligro" data-a="modal" data-t="eliminar" data-id="${p.id}" title="Eliminar" aria-label="Eliminar ${esc(p.nombre)}">${ic('basura')}</button></span></td>` : `<td class="der"><span class="v-precio">${p.precio.toFixed(2)}</span></td>`}</tr>`;
    return tarjeta('Productos', `<label class="check">Filtrar Bajo Stock<input type="checkbox" role="switch" id="f-bajo" data-c="bajo" ${V.bajo ? 'checked' : ''}></label>`, herr + tabla(adm ? ['N°', 'Producto', 'Categoría', 'Stock', '>Costo (S/)', '>Precio (S/)', '>Margen', '>Acciones'] : ['N°', 'Producto', 'Categoría', 'Stock', '>Precio (S/)'], ps.map(fila), 'Ningún producto con este filtro.'));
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
    return cab('Stock de barra', `<button class="btn" data-a="modal" data-t="cortesia">Registrar cortesía</button>${adm ? '' : '<button class="btn cobre" data-a="ir" data-v="conteo">Contar turno</button>'}`, `${adm ? sol(suma(S.insumos, (i) => botellas(i) * i.costo)) + ' en stock al costo. ' : ''}${falta.length ? plural(falta.length, 'insumo está', 'insumos están') + ' bajo el ideal.' : 'Todo está sobre el ideal.'} Toca una botella para registrar un ingreso o una merma.`)
      + `<h2>Licores e insumos</h2><p class="ayuda">3 + 4/10 son tres botellas cerradas y una abierta con cuatro décimos.</p><div class="repisa">${S.insumos.filter((i) => i.un === 'ml').map(celda).join('')}</div><h2>Botellas por unidad</h2><div class="repisa">${S.insumos.filter((i) => i.un === 'und').map(celda).join('')}</div>
      <section class="panel"><h2>Lista de reposición</h2>${pp ? `<p>Pedido enviado por ${esc(nom(pp.user))} a las ${hora(pp.t)}</p><ul class="simple">${pp.filas.map((f) => `<li>${esc(I(f.id).nombre)}<b>${f.q} ${un(I(f.id))}</b></li>`).join('')}</ul>${adm ? '<button class="btn verde" data-a="recibir">Marcar como recibido</button>' : '<p>Esperando que administración lo compre.</p>'}`
        : falta.length ? `<ul class="simple">${falta.map((i) => `<li>${esc(i.nombre)}<b>pedir ${falt(i)} ${un(i)}${adm ? ', ' + sol(falt(i) * i.costo) : ''}</b></li>`).join('')}</ul><button class="btn cobre" data-a="pedir">${adm ? 'Crear pedido' : 'Enviar pedido a administración'}</button>` : '<p>No falta nada por ahora.</p>'}</section>`;
  },
  comandas() {
    const col = (e, t, acc) => {
      const ts = S.tickets.filter((x) => x.estado === e).sort((a, b) => a.t - b.t);
      return `<section class="columna"><h2>${t} <span>${ts.length}</span></h2>${ts.map((x) => { const tarde = e !== 'listo' && Date.now() - x.t > 15 * MIN; return `<article class="papel ${tarde ? 'tarde' : ''}"><header><b>${x.mesa ? sitio(x.mesa) : 'Venta directa'}</b><span>${e === 'listo' ? hora(x.t) : hace(x.t)}${tarde ? ', demorado' : ''}</span></header><ul>${x.items.map((i) => `<li><b>${i.q}</b><span>${esc(P(i.pid).nombre)}${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</span></li>`).join('')}</ul><footer>${esc(nom(x.mozo))}${acc ? `<button class="btn ${e === 'nuevo' ? 'cobre' : 'verde'}" data-a="ticket" data-id="${x.id}">${acc}</button>` : ''}</footer></article>`; }).join('') || '<p class="vacio">Nada por aquí.</p>'}</section>`;
    };
    return cab('Comandas de barra', '', 'Llegan solas cuando un mozo envía bebidas. El stock se descuenta por receta.') + `<div class="columnas">${col('nuevo', 'Por preparar', 'Preparar')}${col('preparando', 'Preparando', 'Listo')}${col('listo', 'Listas', '')}</div>`;
  },
  conteo() {
    const adm = user().rol === 'admin';
    const hist = S.conteos.map((c) => {
      const f = c.filas.filter((r) => Math.abs(r.real - r.teo) > .5), d = difer(c.filas);
      return `<section class="panel"><div class="cab"><h2>${c.turno}, ${hora(c.t)}</h2><p>Contó ${esc(nom(c.user))}. ${Math.abs(d) < .01 ? 'Cuadró.' : adm ? `${d < 0 ? 'Faltan' : 'Sobran'} ${sol(Math.abs(d))} al costo.` : ''}</p></div>${tabla(['Insumo', '>Debía haber', '>Se contó', '>Diferencia', ...(adm ? ['>Al costo'] : [])], f.map((r) => { const i = I(r.id), x = r.real - r.teo; return `<tr><td><b>${esc(i.nombre)}</b></td><td class="der num">${cant(i, r.teo)}</td><td class="der num">${cant(i, r.real)}</td><td class="der"><span class="pill ${x < 0 ? 'critico' : 'bajo'}">${x < 0 ? '−' : '+'}${cant(i, Math.abs(x))}</span></td>${adm ? `<td class="der num">${sol(Math.abs(x) / i.tam * i.costo)}</td>` : ''}</tr>`; }), 'Sin diferencias.')}</section>`;
    }).join('');
    if (adm) return cab('Conteos de barra', '', 'Lo que debía quedar según ventas y recetas, contra lo que contó el bartender.') + hist;
    return cab('Conteo de turno', '', 'Cuenta lo que ves en la repisa. La diferencia aparece recién al registrar.')
      + `<form class="panel" data-f="conteo"><label>Momento<select name="turno" id="turno"><option>Cierre</option><option>Cambio de turno</option><option>Apertura</option></select></label><div class="conteo">${S.insumos.map((i) => `<fieldset><legend>${esc(i.nombre)}</legend><label>${i.un === 'und' ? 'Unidades' : 'Cerradas'}<input type="number" min="0" step="1" required name="c-${i.id}" id="k-${i.id}" inputmode="numeric"></label>${i.un === 'ml' ? `<label><span>Abierta: <output>0/10</output></span><input type="range" min="0" max="10" value="0" name="a-${i.id}" id="a-${i.id}" data-i="decimo"></label>` : ''}</fieldset>`).join('')}</div><button class="btn cobre">Registrar conteo</button></form><h2>Conteos de hoy</h2>${hist}`;
  },
  recetas() {
    const adm = user().rol === 'admin';
    return cab('Recetas', '', 'La medida que se descuenta por cada trago vendido.') + `<div class="recetas">${S.productos.filter((p) => p.cat === 'Cocteles' && !p.borrado).map((p) => { const lim = p.rec.reduce((a, b) => I(a[0]).stock / a[1] <= I(b[0]).stock / b[1] ? a : b); return `<article class="panel"><span class="foto" style="background:${FONDO.Cocteles}">${imagen(p)}</span><h2>${esc(p.nombre)}</h2><ul class="simple">${p.rec.map(([i, q]) => `<li>${esc(I(i).nombre)}<b>${q} ml</b></li>`).join('')}</ul><p>Alcanza para <b>${disp(p)}</b>. Primero se acaba: ${esc(I(lim[0]).nombre)}.</p>${adm ? `<p>Cuesta ${sol(costo(p))}, el ${num(costo(p) / p.precio * 100, 0)} % del precio.</p>` : ''}</article>`; }).join('')}</div>`;
  },
  caja() {
    const de = S.cajaDesde || 0, vc = S.ventas.filter((v) => v.t >= de), by = (m) => suma(vc.filter((v) => v.met === m), (v) => v.total), c = S.caja.cierre, dif = c && c.contado - c.esperado, g = suma(S.gastos.filter((x) => x.t >= de), (x) => x.monto);
    const li = (i, col, a, b, v, cl = '') => `<li><span class="cuadro" style="background:${col}">${ic(i)}</span><div><b>${a}</b><small>${b}</small></div><strong class="${cl}">${v}</strong></li>`;
    return tarjeta('Caja Chica', '', `<div class="caja"><section><h2>${ic('lista')}Detalle de Caja Chica (Efectivo)</h2><ul>
      ${li('fecha', '#e4d6c5', 'Inicio de Caja', '', fecha(S.caja.t))}${li('dinero', '#e4d6c5', 'Monto Inicial', '', sol(S.caja.inicial))}${li('pos', '#dcebd2', 'Ventas en Efectivo', 'Ingresos', sol(by('Efectivo')) + '<br><button class="liga" data-a="ir" data-v="historial">Ver ventas</button>', 'bien')}${li('gastos', '#fae7bf', 'Gastos Operativos', 'Salidas', sol(g) + '<br><button class="liga" data-a="ir" data-v="gastos">Ver gastos</button>', 'sale')}</ul><ul>${li('dinero', '#e4d6c5', 'Monto Final', 'Total', sol(enCaja()))}${li('caja', '#f3dbd6', 'Estado de Caja Chica', '', c ? 'CERRADA' : 'ABIERTA', c ? 'sale' : 'bien')}</ul>
      ${c ? `<p class="cierre">Cerrada a las ${hora(c.t)}. Se contaron ${sol(c.contado)} y debía haber ${sol(c.esperado)}: ${Math.abs(dif) < .01 ? 'la caja cuadró.' : `${dif < 0 ? 'faltan' : 'sobran'} ${sol(Math.abs(dif))}.`}</p>` : ''}
      <div class="fila centro"><button class="btn oscuro" data-a="abrirCaja" ${c ? '' : 'disabled'}>${ic('orden')}Abrir Caja Chica</button><button class="btn rojo" data-a="modal" data-t="cierre" ${c ? 'disabled' : ''}>${ic('x')}Cerrar Caja Chica</button></div></section>
      <section><h2>${ic('dinero')}Otros Medios de Pago</h2><ul>${[['Yape', 'celu', '#e8dcef'], ['Plin', 'celu', '#d3e8ec'], ['Transferencia', 'tarjeta', '#fae7bf'], ['Tarjeta', 'tarjeta', '#f3dbd6']].map(([m, i, col]) => li(i, col, m === 'Tarjeta' ? 'POS (tarjeta)' : m, 'Ventas', sol(by(m)), 'bien')).join('')}</ul><ul>${li('dinero', '#dcebd2', 'Total sin efectivo', 'Ventas', sol(suma(vc.filter((v) => v.met !== 'Efectivo'), (v) => v.total)), 'bien')}</ul></section></div>`);
  },
  gastos: () => tarjeta('Gastos Operativos', '', `<div class="fila herr">${buscador('Usuario, Descripción')}<span class="hueco"></span><button class="btn oscuro" data-a="modal" data-t="gasto" ${S.caja.cierre ? 'disabled' : ''}>${ic('mas')}Registrar Gasto</button></div>${tabla(['N°', 'Fecha', 'Usuario', '>Total', 'Descripción del Gasto', 'Medio de Pago'], [...S.gastos].reverse().filter((x) => coincide(x.texto, nom(x.user))).map((x, i) => `<tr><td><b>${i + 1}.</b></td><td>${fecha(x.t)}</td><td>${esc(nom(x.user))}</td><td class="der">${dinero(x.monto, 'sale')}</td><td>${esc(x.texto)}</td><td><span class="medio Efectivo">Efectivo</span></td></tr>`), 'No hay gastos con esa búsqueda.')}`),
  usuarios() {
    const Q = { mozo: 'Mesas, llevar, delivery, venta directa, cotizaciones y sus propias ventas. No ve costos, caja ni lo que hacen otros.', bartender: 'Comandas, stock, conteo y recetas de barra. No ve costos ni ventas.', admin: 'Todo: precios, stock, caja, control de personal y barra.' };
    return cab('Usuarios', `<button class="btn oscuro" data-a="modal" data-t="usuario">${ic('mas')}Nuevo usuario</button>`) + `<section class="panel">${tabla(['Nombre', 'Rol', 'Qué puede ver', 'Puede cobrar', 'Acceso'], S.usuarios.map((u) => `<tr class="${u.activo ? '' : 'inactivo'}"><td><b>${esc(u.nombre)}</b></td><td>${chip(ROL[u.rol])}</td><td>${Q[u.rol]}</td><td>${u.rol === 'mozo' ? `<label class="check"><input type="checkbox" id="co-${u.id}" data-c="cobra" data-id="${u.id}" ${u.cobrar ? 'checked' : ''}>${u.cobrar ? 'Sí' : 'No'}</label>` : u.rol === 'admin' ? 'Sí' : 'No'}</td><td>${u.id === S.sesion ? 'Tu usuario' : `<button class="liga" data-a="acceso" data-id="${u.id}">${u.activo ? 'Suspender' : 'Reactivar'}</button>`}</td></tr>`))}</section>`;
  },
};
function vendidos() {
  const r = {}; for (const v of S.ventas) if (user().rol !== 'mozo' || v.mozo === S.sesion) for (const i of v.items) { r[i.pid] ||= { p: P(i.pid), q: 0, t: 0 }; r[i.pid].q += i.q; r[i.pid].t += i.q * i.pr; }
  return Object.values(r).sort((a, b) => b.q - a.q || b.t - a.t);
}
/* Dona con los 5 primeros y el resto junto; la leyenda repite valor y porcentaje */
function dona(filas, fmt) {
  if (!filas.length) return '<p class="vacio">Todavía no hay ventas.</p>';
  const tot = suma(filas, (f) => f[1]), r = filas.slice(0, 5), o = suma(filas.slice(5), (f) => f[1]); if (o > 0) r.push(['Otros', o]);
  const L = 2 * Math.PI * 38; let ac = 0;
  return `<div class="dona"><svg viewBox="0 0 120 120" role="img" aria-label="Participación por producto">${r.map(([n, v], i) => { const p = v / tot, s = `<circle cx="60" cy="60" r="38" fill="none" stroke="${DONA[n === 'Otros' ? 5 : i]}" stroke-width="22" stroke-dasharray="${Math.max(0, p * L - 1.2)} ${L}" stroke-dashoffset="${-ac * L}" transform="rotate(-90 60 60)"><title>${esc(n)}: ${fmt(v)}</title></circle>`; ac += p; return s; }).join('')}</svg><ul>${r.map(([n, v], i) => `<li><i style="background:${DONA[n === 'Otros' ? 5 : i]}"></i><span>${esc(n)}</span><b>${num(v / tot * 100)} %</b><small>${fmt(v)}</small></li>`).join('')}</ul></div>`;
}
/* ---------- Panel del dueño ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const sol0 = (n) => (n < 0 ? '−' : '') + 'S/ ' + Math.abs(Math.round(n)).toLocaleString('es-PE');
const HOY = () => new Date().setHours(0, 0, 0, 0);
let HIST;
/* Cada día: ventas, pedidos, insumos, gastos, medios de pago, canales y productos. Hoy sale de lo cobrado en la demo. */
function DIAS() {
  HIST ||= historia().filter((d) => d.t < HOY());
  const h = { t: HOY(), v: 0, n: 0, c: 0, g: suma(S.gastos, (g) => g.monto), met: {}, zona: {}, prod: {} };
  for (const v of S.ventas) {
    const z = v.mesa ? PISOS[zona(v.mesa)][0] : 'Venta directa';
    h.v += v.total; h.n++; h.met[v.met] = (h.met[v.met] || 0) + v.total; h.zona[z] = (h.zona[z] || 0) + v.total;
    for (const i of v.items) { const c = i.q * costo(P(i.pid)), p = h.prod[i.pid] ||= [0, 0, 0]; p[0] += i.q; p[1] += i.q * i.pr; p[2] += c; h.c += c; }
  }
  return [...HIST, h];
}
function junta(a, b) {
  const r = { v: 0, n: 0, c: 0, g: 0, met: {}, zona: {}, prod: {} };
  for (const d of DIAS()) if (d.t >= a && d.t <= b) {
    for (const k of ['v', 'n', 'c', 'g']) r[k] += d[k];
    for (const k of ['met', 'zona']) for (const n in d[k]) r[k][n] = (r[k][n] || 0) + d[k][n];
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
const DONA = ['#b4532a', '#0c8a6e', '#d99a2b', '#6b4a8c', '#5b8f2f', '#a89a8c'];
const margen = (p) => { const m = (p.precio - costo(p)) / p.precio * 100; return `<span class="pill ${m < 55 ? 'bajo' : ''}">${num(m, 0)} %</span>`; };
const difer = (filas) => suma(filas, (r) => (r.real - r.teo) / I(r.id).tam * I(r.id).costo);
const enCaja = () => S.caja.inicial + suma(S.ventas.filter((v) => v.met === 'Efectivo' && v.t >= (S.cajaDesde || 0)), (v) => v.total) - suma(S.gastos.filter((g) => g.t >= (S.cajaDesde || 0)), (g) => g.monto);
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
function boleta({ tipo, numero, t, mesa, mozo, cliente, items, met }) {
  const tot = total(items), base = tot / (1 + IGV), c = cli(cliente), fiscal = tipo === 'Boleta' || tipo === 'Factura', f = (a, b, cl = '') => `<li class="${cl}"><span>${a}</span><span>${b}</span></li>`;
  return `<div class="boleta"><span class="logo">${MARCA}</span><h3>${esc(LOCAL.nombre)}</h3><p>${esc(LOCAL.giro)}</p><p>RUC: ${esc(LOCAL.ruc)}</p><p>${esc(LOCAL.direccion)}</p>
    <h4>${fiscal ? (tipo === 'Factura' ? 'FACTURA' : 'BOLETA DE VENTA') : tipo.toUpperCase()}${numero ? `<br>${numero}` : ''}</h4>
    <ul>${f('Fecha', `${new Date(t).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${hora(t)}`)}${f(mesa ? (PISOS[zona(mesa)][3] ? PISOS[zona(mesa)][0] : 'Mesa') : 'Atención', mesa ? corto(mesa) : 'Venta directa')}${f('Atendió', esc(nom(mozo)))}${f('Cliente', esc(c.nombre))}${f(c.doc.length === 11 ? 'RUC' : 'DNI', c.doc)}</ul>
    <table><thead><tr><th>Cant.</th><th>Descripción</th><th>P.U.</th><th>Importe</th></tr></thead><tbody>${items.map((i) => `<tr><td>${i.q}</td><td>${esc(P(i.pid).nombre)}</td><td>${i.pr.toFixed(2)}</td><td>${(i.q * i.pr).toFixed(2)}</td></tr>`).join('')}</tbody></table>
    <ul>${fiscal ? f('Op. gravada', sol(base)) + f(`IGV (${num(IGV * 100)} %)`, sol(tot - base)) : ''}${f('TOTAL', sol(tot), 'gran')}</ul>
    <p class="izq">SON: ${letras(Math.floor(tot + 1e-6))} CON ${String(Math.round((tot % 1) * 100)).padStart(2, '0')}/100 SOLES</p>${met ? `<ul>${f('Medio de pago', met)}</ul>` : ''}
    <p>¡Gracias por su visita!</p><p class="muestra">${fiscal ? 'Documento de muestra, sin validez tributaria' : 'No es comprobante de pago'}</p></div>`;
}
/* Dentro de un marco (claude.ai) el navegador bloquea la impresión */
const suelto = window.top === window;
const pieBoleta = () => `${suelto ? '' : '<p class="ayuda">Desde este enlace no se puede imprimir. Sí funciona al abrir el archivo de la demo en la computadora.</p>'}<div class="fila dos">${suelto ? `<button type="button" class="btn oscuro" data-a="imprimir">${ic('imprimir')}Imprimir</button>` : ''}<button type="button" class="btn" data-a="cerrar">Cerrar</button></div>`;
const MODAL = {
  cobrar: () => { const t = total(ctx()); return ['Cobrar ' + sol(t), `<fieldset><legend>Comprobante</legend>${opciones('tipo', ['Boleta', 'Factura', 'Nota de venta'])}</fieldset><p class="ayuda">Cliente: ${esc(cli(hoja().cliente).nombre)} (${cli(hoja().cliente).doc})</p><fieldset><legend>Medio de pago</legend>${opciones('met', ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'])}</fieldset><div class="solo-ef">${campo('Recibe en efectivo', `id="recibe" name="recibe" type="number" step="0.1" min="0" inputmode="decimal" data-i="vuelto" data-t="${t}" placeholder="${t.toFixed(2)}"`)}<p class="vuelto" id="vuelto">Vuelto: ${sol(0)}</p></div>${fin('Confirmar cobro', 'verde')}`]; },
  anular: (m) => { const i = ctx()[m.k], adm = user().rol === 'admin'; return ['Anular ' + P(i.pid).nombre, `<p>${adm ? 'Se anula al instante, vuelve al stock y queda registrado.' : 'Ya se envió, así que administración debe aprobarlo. El pedido no se puede cobrar hasta entonces.'}</p>${campo(`Cantidad (de ${i.q})`, `id="an-q" name="q" type="number" min="1" max="${i.q}" value="${i.q}" required`)}<fieldset><legend>Motivo</legend>${opciones('motivo', MOTIVOS)}</fieldset>${fin(adm ? 'Anular' : 'Pedir anulación')}`]; },
  nota: (m) => ['Nota para ' + P(ctx()[m.k].pid).nombre, campo('Indicación', `id="nt" name="nota" maxlength="60" value="${esc(ctx()[m.k].nota)}" placeholder="Sin ají, término medio"`) + fin('Guardar nota')],
  cuenta: () => { const m = S.mesas[V.mesa - 1]; return ['Precuenta', boleta({ tipo: 'Precuenta', t: Date.now(), mesa: m.n, mozo: m.mozo, cliente: m.cliente, items: m.items }) + pieBoleta()]; },
  ticket: (m) => { const v = S.ventas.find((x) => x.id == m.id); return [v.comp, boleta({ ...v, tipo: Object.keys(PREF).find((k) => v.comp.startsWith(PREF[k])), numero: v.comp }) + pieBoleta()]; },
  cliente: () => ['Nuevo Cliente o Proveedor', opciones('tipo', ['Cliente', 'Proveedor']) + campo('Nombre o razón social', 'id="cl-n" name="nombre" required maxlength="60"') + campo('DNI o RUC', 'id="cl-d" name="doc" required inputmode="numeric" pattern="[0-9]{8}|[0-9]{11}" title="8 dígitos para DNI u 11 para RUC"') + fin('Agregar')],
  editar: (m) => { const p = P(+m.id); return ['Editar Producto', `${campo('Nombre', `id="ed-n" name="nombre" required maxlength="50" value="${esc(p.nombre)}"`)}${p.rec ? '' : `<label>Categoría<select name="cat" id="ed-c">${CATS.filter((c) => !DE_BARRA.includes(c)).map((c) => `<option ${c === p.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`}
    <div class="fila tres">${p.rec ? '' : campo('Costo S/', `id="ed-co" name="costo" type="number" min="0" step="any" required value="${p.costo.toFixed(2)}"`)}${campo('Precio S/', `id="ed-p" name="precio" type="number" min="0.1" step="any" required value="${p.precio.toFixed(2)}"`)}${p.rec ? '' : campo('Stock', `id="ed-s" name="stock" type="number" min="0" step="1" required value="${p.stock}"`)}</div>
    ${p.rec ? '<p class="ayuda">El costo y el stock de esta bebida salen de Stock de Barra.</p>' : campo('Motivo, si cambias el stock', 'id="ed-m" name="motivo" maxlength="80" placeholder="Compra del mercado, merma"')}
    <label class="check">Mostrar en la carta<input type="checkbox" role="switch" id="ed-a" name="activo" ${p.activo ? 'checked' : ''}></label>${fin('Guardar cambios')}`]; },
  eliminar: (m) => { const p = P(+m.id); return ['Eliminar Producto', `<p>¿Eliminar <b>${esc(p.nombre)}</b>? Sale de la carta y de esta lista. Las ventas ya hechas se conservan en el historial.</p>${fin('Sí, eliminar', 'rojo')}`]; },
  producto: () => ['Nuevo producto', `${campo('Nombre', 'id="np-n" name="nombre" required maxlength="50"')}<label>Categoría<select name="cat" id="np-c">${CATS.filter((c) => !DE_BARRA.includes(c)).map((c) => `<option>${c}</option>`).join('')}</select></label><div class="fila tres">${campo('Costo S/', 'id="np-co" name="costo" type="number" min="0" step="0.1" required')}${campo('Precio S/', 'id="np-p" name="precio" type="number" min="0.5" step="0.5" required')}${campo('Stock', 'id="np-s" name="stock" type="number" min="0" step="1" required')}</div>${fin('Crear producto')}`],
  insumo: (m) => { const i = I(m.id), ml = i.un === 'ml'; return [i.nombre, `<p>Hay ${cant(i)}${ml ? `, o ${num(botellas(i))} botellas de ${cant(i, i.tam)}` : ''}. El ideal es ${i.par}.</p>${opciones('op', ['Ingreso', 'Merma'])}${campo(ml ? 'Botellas si ingresa, ml si es merma' : 'Unidades', `id="in-q" name="q" type="number" min="${ml ? .1 : 1}" step="${ml ? 'any' : 1}" required`)}${campo('Motivo', 'id="in-m" name="motivo" required maxlength="80" placeholder="Compra, rotura, derrame"')}${fin('Guardar')}`]; },
  cortesia: () => ['Registrar cortesía', `<p>Sale del stock y no entra a ventas.</p><label>Bebida<select name="pid" id="co-p">${S.productos.filter((p) => !p.borrado && esBarra(p) && disp(p) > 0).map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}</select></label>${campo('Cantidad', 'id="co-q" name="q" type="number" min="1" step="1" value="1" required')}${campo('Quién la autorizó y por qué', 'id="co-m" name="motivo" required maxlength="80"')}${fin('Registrar')}`],
  gasto: () => ['Registrar gasto', campo('Concepto', 'id="ga-t" name="texto" required maxlength="80"') + campo('Monto S/', 'id="ga-m" name="monto" type="number" min="0.1" step="0.1" required') + fin('Registrar gasto')],
  cierre: () => ['Cerrar caja', '<p>Cuenta el efectivo. La diferencia queda registrada.</p>' + campo('Efectivo contado S/', 'id="ci-m" name="contado" type="number" min="0" step="0.1" required') + fin('Cerrar caja')],
  usuario: () => ['Nuevo usuario', campo('Nombre', 'id="us-n" name="nombre" required maxlength="30"') + `<label>Rol<select name="rol" id="us-r">${Object.entries(ROL).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>` + fin('Crear usuario')],
};

/* ---------- Dibujar ---------- */
function login() {
  return `<div class="login">${PAISAJE}<main class="entrar"><span class="logo">${MARCA}</span><p class="marca-t"><small>El Legado de</small>Mi Abuela</p><p>Restaurante Campestre</p><h1>¡Bienvenido de vuelta!</h1>
    ${Object.entries(ROL).map(([r, t]) => `<section><h2>${t}</h2><div class="fila">${S.usuarios.filter((u) => u.rol === r && u.activo).map((u) => `<button class="btn oscuro" data-a="entrar" data-id="${u.id}">${ic('persona')}${esc(u.nombre)}</button>`).join('')}</div></section>`).join('')}
    <p class="ayuda">Demo sin contraseña. Carta, precios y personal son de muestra.</p><button class="liga" data-a="reiniciar">Volver a los datos de muestra</button>${globalThis.FOTOS ? '<p class="cred"><a href="creditos.html">Créditos de las fotos</a></p>' : ''}</main></div>`;
}
function render() {
  const act = document.activeElement, id = act?.id, sel = act?.type === 'search' ? act.selectionStart : null, scs = {};
  for (const s of ['main', '[data-sc=lista]', '[data-sc=orden]']) scs[s] = $(s)?.scrollTop || 0;
  const u = S.sesion && user();
  if (!u) $('#app').innerHTML = login();
  else {
    const n = { control: S.anul.filter((a) => a.estado === 'pendiente').length, comandas: S.tickets.filter((t) => t.estado === 'nuevo').length };
    const m = V.modal && MODAL[V.modal.t](V.modal), menu = MENU[u.rol], pan = menu.find((p) => p[0] === V.panel);
    const act2 = (v) => V.vista === v || (v === 'mesas' && V.vista === 'orden');
    $('#app').innerHTML = `<div class="marco ${pan || V.yo ? 'abierto' : ''}"><nav class="riel" aria-label="Menú"><button class="pos" data-a="ir" data-v="${inicio()}">POS<br>Legado</button>${menu.map((p) => { const c = p[2].flatMap((g) => g[1]).reduce((s, v) => s + (n[v] || 0), 0); return `<button data-a="panel" data-v="${p[0]}" data-tip="${p[1]}" aria-label="${p[1]}" aria-expanded="${V.panel === p[0]}" class="${V.panel === p[0] || (!pan && enPanel(p, V.vista)) ? 'on' : ''}">${ic(p[0])}${c ? `<i>${c}</i>` : ''}</button>`; }).join('')}<button class="avatar" data-a="yo" aria-label="Usuario: ${esc(u.nombre)}" aria-expanded="${V.yo}">${esc(u.nombre[0])}</button></nav>
      ${pan ? `<div class="flota"><span class="logo">${MARCA}</span><p class="marca-t"><small>El Legado de</small>Mi Abuela</p>${pan[2].map(([g, a]) => `<h2>${g}</h2>${a.map((v) => `<button data-a="ir" data-v="${v}" ${act2(v) ? 'aria-current="page"' : ''}>${ic(v === 'mesas' ? 'orden' : v === 'historial' ? 'carpeta' : v)}<span>${NOMBRES[v]}</span>${n[v] ? `<i>${n[v]}</i>` : ''}</button>`).join('')}`).join('')}</div>` : ''}
      ${V.yo ? `<div class="yo"><b>${esc(u.nombre)}</b><p>${ROL[u.rol]}</p><button class="btn rojo" data-a="salir">${ic('salir')}Cerrar Sesión</button></div>` : ''}
      <button class="velo" data-a="tapar" aria-label="Cerrar menú"></button><div class="cuerpo"><div class="tope"><button data-a="panel" data-v="${menu[0][0]}" aria-label="Abrir menú">${ic('menu')}</button><b>El Legado de Mi Abuela</b></div><main tabindex="-1">${VISTAS[V.vista]()}</main></div></div>
      ${m ? `<div class="fondo-modal"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" data-f="${V.modal.t}"><header><h2 id="mt">${esc(m[0])}</h2><button type="button" data-a="cerrar" aria-label="Cerrar">${ic('x')}</button></header>${m[1]}</form></div>` : ''}`;
    for (const s in scs) if ($(s)) $(s).scrollTop = scs[s];
    const el = id && !V.modal && document.getElementById(id);
    if (el) { el.focus({ preventScroll: true }); if (sel != null) el.setSelectionRange(sel, sel); }
  }
  guardar();
}
let reloj;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.className = 'ver'; clearTimeout(reloj); reloj = setTimeout(() => { a.className = ''; }, 3200); }
function abrir(t, x = {}) { V.modal = { ...x, t }; render(); $('.modal input:not([type=radio]), .modal select, .modal .btn')?.focus(); }
const cerrar = () => { V.modal = null; render(); };

/* ---------- Acciones ---------- */
const liberar = (m) => Object.assign(m, { items: [], mozo: null, t: null, cuenta: false, cliente: 0, obs: '' });
function aTicket(items, mesa) { const b = items.filter((i) => esBarra(P(i.pid))); if (b.length) S.tickets.push({ id: ++S.n, t: Date.now(), mozo: S.sesion, mesa, items: b.map(({ pid, q, nota }) => ({ pid, q, nota })), estado: 'nuevo' }); return b.length; }
/* Devuelve qué falta, sumando los tragos que comparten insumo; vacío si alcanza */
function falta(items) {
  const u = {};
  for (const i of items) { const p = P(i.pid); for (const [k, q, hay, n] of p.rec ? p.rec.map(([x, q]) => [x, q, I(x).stock, I(x).nombre]) : [['p' + p.id, 1, p.stock, p.nombre]]) { u[k] = (u[k] || 0) + q * i.q; if (u[k] > hay + 1e-6) return n; } }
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
  reiniciar() { sembrar(); render(); aviso('Listo, la demo volvió a sus datos de muestra'); },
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
  per(d) { V.per = V.per === d.k && d.k.includes(':') ? 'mes' : d.k; render(); },
  zona(d) { V.zona = +d.k; render(); $('main').scrollTop = 0; $('.zonas [aria-current]').focus({ preventScroll: true }); },
  agregar(d) {
    const its = ctx(), p = P(+d.id), ex = its.find((i) => i.pid === p.id && !i.env);
    if (V.vista !== 'cotizacion') { const f = falta([...its.filter((i) => !i.env), { pid: p.id, q: 1 }]); if (f) return aviso(`No alcanza el stock de ${f}`); }
    if (ex) ex.q++; else its.push({ pid: p.id, q: 1, pr: p.precio, nota: '', env: false });
    if (V.vista === 'orden') { const m = S.mesas[V.mesa - 1]; m.mozo ||= S.sesion; m.t ||= Date.now(); m.cuenta = false; }
    render(); if (innerWidth < 1000) aviso('Agregado: ' + p.nombre);
  },
  sumar: (d) => A.agregar({ id: ctx()[d.k].pid }),
  menos(d) { const its = ctx(); if (--its[d.k].q < 1) its.splice(d.k, 1); if (V.vista === 'orden' && !its.length) liberar(S.mesas[V.mesa - 1]); render(); },
  nota: (d) => abrir('nota', { k: +d.k }), anular: (d) => abrir('anular', { k: +d.k }),
  vaciar() {
    if (V.vista === 'orden') { const m = S.mesas[V.mesa - 1]; m.items = m.items.filter((i) => i.env); if (!m.items.length) liberar(m); }
    else { ctx().length = 0; Object.assign(hoja(), { cliente: 0, obs: '' }); }
    render();
  },
  enviar() {
    const m = S.mesas[V.mesa - 1], nv = m.items.filter((i) => !i.env), f = falta(nv); if (f) return aviso(`No alcanza el stock de ${f}`);
    for (const i of nv) { consumir(P(i.pid), i.q, 'Venta', sitio(m.n)); i.env = true; }
    const b = aTicket(nv, m.n); log('pedido', 'Envió ' + resumen(nv), { monto: total(nv), mesa: m.n }); render();
    aviso(b === nv.length ? 'Comanda enviada a barra' : b ? 'Comanda enviada a cocina y barra' : 'Comanda enviada a cocina');
  },
  cuenta() { const m = S.mesas[V.mesa - 1]; if (!m.cuenta) { m.cuenta = true; log('mesa', 'Pidió la cuenta', { mesa: m.n, monto: total(m.items) }); } abrir('cuenta'); },
  cobrar() { if (S.caja.cierre) return aviso('La caja ya está cerrada'); if (ctx().some((i) => i.anul)) return aviso('Hay una anulación por aprobar en este pedido'); abrir('cobrar'); },
  guardarCoti() {
    if (!V.coti.length) return;
    const c = { id: 118 + S.cotis.length, t: Date.now(), user: S.sesion, cliente: cli(V.hCoti.cliente).nombre, obs: V.hCoti.obs, items: V.coti };
    S.cotis.unshift(c); log('cotizacion', `Registró la cotización ${c.id} para ${c.cliente}`, { monto: total(c.items) }); V.coti = []; V.hCoti = { cliente: 0, obs: '' }; render(); aviso(`Cotización ${c.id} registrada`);
  },
  verMozo(d) { V.mozo = V.mozo === d.v ? '' : d.v; render(); },
  resolver(d) { resolverAnul(S.anul.find((x) => x.id == d.id), d.v); render(); aviso(d.v === 'no' ? 'Anulación rechazada' : 'Anulación aprobada'); },
  acceso(d) { const u = S.usuarios.find((x) => x.id === d.id); u.activo = !u.activo; log('usuario', `${u.activo ? 'Reactivó' : 'Suspendió'} el acceso de ${u.nombre}`); render(); },
  ticket(d) { const t = S.tickets.find((x) => x.id == d.id); t.estado = t.estado === 'nuevo' ? 'preparando' : 'listo'; if (t.estado === 'listo') log('pedido', 'Terminó ' + resumen(t.items), { mesa: t.mesa }); render(); },
  pedir() { const filas = S.insumos.filter((i) => nivel(i) !== 'ok').map((i) => ({ id: i.id, q: Math.ceil(i.par - botellas(i)) })); S.pedidos.unshift({ t: Date.now(), user: S.sesion, estado: 'pendiente', filas }); log('stock', `Pidió reponer ${plural(filas.length, 'insumo', 'insumos')} de barra`); render(); aviso('Pedido de reposición enviado'); },
  recibir() { const p = S.pedidos.find((x) => x.estado === 'pendiente'); p.estado = 'recibido'; for (const f of p.filas) { const i = I(f.id); i.stock += f.q * i.tam; kardex(i.nombre, 'Ingreso', '+' + cant(i, f.q * i.tam), cant(i), 'Pedido de reposición'); } log('stock', `Recibió la reposición de barra (${plural(p.filas.length, 'insumo', 'insumos')})`); render(); aviso('Stock de barra actualizado'); },
  imprimir() { $('#imprime').innerHTML = $('.modal .boleta').outerHTML; print(); },
};
/* Formularios: f son los campos, m los datos de la ventana */
const F = {
  cobrar(f) {
    const mesa = V.vista === 'orden' ? S.mesas[V.mesa - 1] : null, items = [...ctx()], t = total(items);
    if (f.met === 'Efectivo' && f.recibe && +f.recibe < t) return aviso('El efectivo recibido no alcanza');
    const h = hoja(), doc = cli(h.cliente).doc;
    if (f.tipo === 'Factura' && doc.length !== 11) return aviso('La factura necesita un cliente con RUC');
    if (f.tipo === 'Boleta' && t > 700 && doc === '00000000') return aviso('Una boleta de más de S/ 700 necesita el DNI del cliente');
    if (!mesa) { const x = falta(items); if (x) return aviso(`No alcanza el stock de ${x}`); for (const i of items) consumir(P(i.pid), i.q, 'Venta', 'Venta directa'); aTicket(items, null); }
    const v = { id: ++S.serie, t: Date.now(), mozo: mesa ? mesa.mozo : S.sesion, mesa: mesa?.n || null, met: f.met, items, total: t, cliente: h.cliente, comp: numerar(f.tipo) };
    S.ventas.unshift(v); log('cobro', `Cobró con ${f.met} (${v.comp})`, { monto: t, mesa: v.mesa });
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
  nota(f, m) { ctx()[m.k].nota = f.nota.trim(); cerrar(); }, cuenta: cerrar, ticket: cerrar,
  cliente(f) {
    if (S.clientes.some((c) => c.doc === f.doc)) return aviso('Ese documento ya está registrado');
    S.clientes.push({ nombre: f.nombre.trim(), doc: f.doc, tipo: f.tipo }); if (f.tipo === 'Cliente' && $('#cliente')) hoja().cliente = S.clientes.length - 1; cerrar(); aviso('Registro agregado');
  },
  editar(f, m) {
    const p = P(+m.id), an = p.nombre, cam = [], pone = (k, v, t) => { if (v !== p[k]) { cam.push(t(p[k], v)); p[k] = v; } };
    const nombre = f.nombre.trim(), stock = p.rec ? null : +f.stock, a = p.stock, motivo = (f.motivo || '').trim();
    if (!nombre) return aviso('Escribe el nombre del producto');
    if (stock !== a && !motivo) { aviso('Escribe el motivo del cambio de stock'); return $('#ed-m').focus(); }
    pone('nombre', nombre, (x, y) => `nombre a ${y}`); pone('precio', +f.precio, (x, y) => `precio de ${sol(x)} a ${sol(y)}`); pone('activo', !!f.activo, (x, y) => y ? 'visible en la carta' : 'oculto de la carta');
    if (!p.rec) { pone('cat', f.cat, (x, y) => `categoría a ${y}`); pone('costo', +f.costo, (x, y) => `costo de ${sol(x)} a ${sol(y)}`); }
    if (cam.length) log('precio', `Editó ${an}: ${cam.join(', ')}`);
    if (stock !== a) { const d = stock - a; p.stock = stock; kardex(p.nombre, 'Ajuste', (d < 0 ? '−' : '+') + Math.abs(d) + ' und', stock + ' und', motivo); log('stock', `Movió ${p.nombre} de ${a} a ${stock} und: ${motivo}`); }
    S.productos.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')); cerrar(); aviso('Cambios guardados');
  },
  eliminar(f, m) {
    const p = P(+m.id), en = S.mesas.filter((x) => x.items.some((i) => i.pid === p.id)).map((x) => x.n);
    if (en.length) return aviso(`No se puede: está pedido en ${en.map(sitioM).join(', ')}`);
    p.borrado = true; p.activo = false; for (const k of ['directa', 'coti']) V[k] = V[k].filter((i) => i.pid !== p.id);
    log('precio', `Eliminó el producto ${p.nombre}`); cerrar(); aviso('Producto eliminado');
  },
  producto(f) { S.productos.push({ id: Math.max(...S.productos.map((p) => p.id)) + 1, nombre: f.nombre.trim(), cat: f.cat, precio: +f.precio, costo: +f.costo, stock: +f.stock, rec: null, min: 8, activo: true }); S.productos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); log('precio', `Creó ${f.nombre.trim()} a ${sol(+f.precio)}`); cerrar(); aviso('Producto creado, ya aparece en la carta'); },
  insumo(f, m) {
    const i = I(m.id), ent = f.op === 'Ingreso', n = ent ? +f.q * i.tam : +f.q; if (!ent && n > i.stock) return aviso(`Solo hay ${cant(i)}`);
    i.stock += ent ? n : -n; kardex(i.nombre, f.op, (ent ? '+' : '−') + cant(i, n), cant(i), f.motivo); log(ent ? 'stock' : 'merma', `${ent ? 'Ingresó' : 'Registró merma de'} ${cant(i, n)} de ${i.nombre}: ${f.motivo}`); cerrar(); aviso('Stock guardado');
  },
  cortesia(f) { const p = P(+f.pid), q = +f.q; if (q > disp(p)) return aviso(`Solo alcanza para ${disp(p)}`); consumir(p, q, 'Cortesía', f.motivo); log('merma', `Cortesía de ${q} ${p.nombre}: ${f.motivo}`); cerrar(); aviso('Cortesía registrada'); },
  gasto(f) { S.gastos.push({ t: Date.now(), texto: f.texto, monto: +f.monto, user: S.sesion }); log('caja', 'Gasto: ' + f.texto, { monto: -f.monto }); cerrar(); aviso('Gasto registrado'); },
  cierre(f) { const e = enCaja(); S.caja.cierre = { t: Date.now(), contado: +f.contado, esperado: e }; log('caja', `Cerró caja con ${sol(+f.contado)}, debía haber ${sol(e)}`); cerrar(); },
  usuario(f) { S.usuarios.push({ id: 'u' + ++S.n, nombre: f.nombre.trim(), rol: f.rol, activo: true, cobrar: f.rol !== 'bartender' }); log('usuario', `Creó el usuario ${f.nombre.trim()}`); cerrar(); aviso('Usuario creado'); },
  conteo(f) {
    const filas = S.insumos.map((i) => ({ id: i.id, teo: i.stock, real: i.un === 'und' ? +f['c-' + i.id] : (+f['c-' + i.id] + f['a-' + i.id] / 10) * i.tam })), turno = f.turno.toLowerCase(), d = difer(filas);
    for (const r of filas) { const i = I(r.id), x = r.real - r.teo; i.stock = r.real; if (Math.abs(x) > .5) kardex(i.nombre, 'Conteo', (x < 0 ? '−' : '+') + cant(i, Math.abs(x)), cant(i), 'Conteo de ' + turno); }
    S.conteos.unshift({ t: Date.now(), user: S.sesion, turno: f.turno, filas }); log('conteo', `Cerró el conteo de ${turno}: ${Math.abs(d) < .01 ? 'cuadró' : (d < 0 ? 'faltan ' : 'sobran ') + sol(Math.abs(d))}`); render(); aviso('Conteo registrado');
  },
};
/* Precio y costo actualizan solo su fila: redibujar aquí se comería el clic que quitó el foco */
function valor(el, k, min, msg) {
  const p = P(+el.dataset.id), n = +el.value;
  if (el.value === '' || n < min) { el.value = p[k].toFixed(2); return aviso(`El ${k} debe ser mayor que cero`); }
  if (n !== p[k]) { log('precio', `Cambió el ${k} de ${p.nombre} de ${sol(p[k])} a ${sol(n)}`); p[k] = n; el.closest('tr').querySelector('.margen').innerHTML = margen(p); guardar(); aviso(msg); }
  el.value = n.toFixed(2);
}
const C = {
  precio: (el) => valor(el, 'precio', .1, 'Precio guardado. Lo ya pedido en mesas mantiene el anterior'), costo: (el) => valor(el, 'costo', .01, 'Costo guardado'),
  traspaso(el) { const m = S.mesas[V.mesa - 1], a = nom(m.mozo); m.mozo = el.value; log('mesa', `Pasó el pedido de ${a} a ${nom(m.mozo)}`, { mesa: m.n }); render(); },
  cliente(el) { hoja().cliente = +el.value; guardar(); },
  catsel(el) { V.cat = el.value; render(); }, bajo(el) { V.bajo = el.checked; render(); }, mozo(el) { V.mozo = el.value; render(); }, tipo(el) { V.tipo = el.value; render(); },
  cobra(el) { const u = S.usuarios.find((x) => x.id === el.dataset.id); u.cobrar = el.checked; log('usuario', `${u.cobrar ? 'Permitió' : 'Quitó'} cobrar a ${u.nombre}`); render(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (b.tagName === 'A') e.preventDefault(); A[b.dataset.a](b.dataset); } });
document.addEventListener('change', (e) => { const c = e.target.dataset?.c; if (c) C[c](e.target); });
document.addEventListener('input', (e) => {
  const el = e.target, k = el.dataset?.i;
  if (k === 'q') { V.q = el.value; V.pag = 1; render(); }
  if (k === 'obs') { hoja().obs = el.value; guardar(); }
  if (k === 'bcli') { const x = el.value.toLowerCase(), o = [...$('#cliente').options].filter((y) => { y.hidden = !y.text.toLowerCase().includes(x); return !y.hidden; }); if (x && o[0]) { $('#cliente').value = o[0].value; hoja().cliente = +o[0].value; guardar(); } }
  if (k === 'vuelto') $('#vuelto').textContent = 'Vuelto: ' + sol(Math.max(0, el.value - el.dataset.t));
  if (k === 'decimo') $('output', el.closest('label')).textContent = el.value + '/10';
});
document.addEventListener('submit', (e) => { e.preventDefault(); F[e.target.dataset.f](Object.fromEntries(new FormData(e.target)), V.modal); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (V.modal) cerrar(); else if (V.panel || V.yo) A.tapar(); }
  if (e.key === 'Tab' && V.modal) { const f = [...document.querySelectorAll('.modal button, .modal input, .modal select')], a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  if (S.sesion && !V.modal) { if (e.key === 'F8' && V.vista === 'cotizacion') { e.preventDefault(); A.guardarCoti(); } if (e.key === 'F9' && ['cotizacion', 'orden', 'pos'].includes(V.vista)) { e.preventDefault(); A.vaciar(); } }
});
cargar();
if (user()?.activo) V.vista = inicio(); else S.sesion = null;
render();
}

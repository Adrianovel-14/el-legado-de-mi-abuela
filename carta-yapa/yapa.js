/* Carta con yapa: pedido por WhatsApp, mesa servida, repetir pedidos y premio para el que vuelve.
   Platos y precios: ../web/carta.js. Yapa, fotos y antojos: ajustes.js. Dibujos: dibujos.js.
   Todo lo del cliente se guarda solo en su navegador. Con ?ver=cliente se ve como la vería alguien que ya pidió 4 veces, sin guardar nada. */
{
const $ = (s, r = document) => r.querySelector(s), esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sol = (n) => 'S/ ' + n.toFixed(2), llano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const y = (v) => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + (/^h?i/i.test(llano(v.at(-1))) ? ' e ' : ' y ') + v.at(-1);
const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const AQUI = new URL('.', document.currentScript.src).href; // las fotos están junto a este archivo
const CLAVE = 'legado-yapa', LUGAR = 'Comer en el local', ANCHO = matchMedia('(min-width:961px)'), MAX = 50, DEMO = new URLSearchParams(location.search).get('ver') === 'cliente';
const LIQUIDOS = ['chichas', 'licores'], COMIDA = [];

/* Cada plato se reconoce por su nombre, así el historial sigue sirviendo aunque cambien el orden o los precios de la carta */
const TODOS = {}, POR_F = {};
for (const c of CARTA) for (const p of c.platos) { p.id = llano(p.n).replace(/[^a-z0-9]+/g, '-'); p.cat = c; TODOS[p.id] = p; POR_F[p.f] ??= p; if (!LIQUIDOS.includes(c.id)) COMIDA.push(p); }
const opciones = (p) => p.t ? p.t.map((x) => x[0]) : p.o || [];
const precio = (p, o) => p.t ? p.t.find((x) => x[0] === o)[1] : p.p;
const desde = (p) => p.t ? 'Desde ' + sol(Math.min(...p.t.map((x) => x[1]))) : sol(p.p);
const clave = (p, o = opciones(p)[0] ?? '') => p.id + '|' + o;
function linea(k, q = P.items[k]) { const [id, o] = k.split('|'), p = Object.hasOwn(TODOS, id) && TODOS[id]; return p && (opciones(p).length ? opciones(p).includes(o) : !o) ? { k, p, o, q, pr: precio(p, o) } : null; }
const lineasDe = (items) => Object.entries(items || {}).map(([k, q]) => linea(k, q)).filter(Boolean), lineas = () => lineasDe(P.items);
const suma = (ls) => ls.reduce((s, l) => s + l.pr * l.q, 0), cuantos = (items) => Object.values(items).reduce((s, q) => s + q, 0);
const nombre = (l) => l.p.n + (l.o ? ` (${l.o})` : '');

/* ---------- Lo que se recuerda del cliente ---------- */
let P = { items: {}, notas: {}, modo: 'Delivery', nombre: '', dir: '', hora: '', pago: 'Yape', nota: '', entre: 1, pedidos: [], n: 0, espera: null };
if (DEMO) {
  const dia = (d) => Date.now() - d * 864e5, k = (f, o) => clave(POR_F[f], o);
  P = { ...P, nombre: 'Carmen', dir: 'Calle de ejemplo, segundo piso', n: 4, pedidos: [{ f: dia(9), items: { [k('rocoto')]: 2, [k('chancho', 'Grande')]: 1, [k('chicha', 'Jarra')]: 1 }, notas: {} }, { f: dia(23), items: { [k('americano')]: 2, [k('chicha', 'Caporal')]: 2 }, notas: {} }, { f: dia(41), items: { [k('estofado')]: 1, [k('locro')]: 1 }, notas: {} }] };
} else try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.items) P = { ...P, ...g }; } catch {}
for (const k in P.items) if (!linea(k)) delete P.items[k];
const guarda = () => { if (!DEMO) try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch {} };
const primerNombre = () => esc(P.nombre.trim().split(/\s+/)[0]);
const fecha = (t) => new Date(t).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
const ultimaVez = (p) => P.pedidos.find((x) => Object.keys(x.items).some((k) => k.startsWith(p.id + '|')))?.f;
const V = { q: '', editar: false, nuevo: '', llega: null, ver: null, notas: new Set() }, G = { n: 4, a: 0, v: 0, items: null };
const completo = () => P.nombre.trim() && (P.modo !== 'Delivery' || P.dir.trim()) && (P.modo !== LUGAR || P.hora.trim());
V.editar = !completo();

/* ---------- La yapa ---------- */
const ORDEN = { 2: 'segundo', 3: 'tercer', 4: 'cuarto', 5: 'quinto', 6: 'sexto', 7: 'séptimo', 8: 'octavo', 9: 'noveno', 10: 'décimo' };
const hechos = () => P.n % YAPA.cada, leToca = () => YAPA.activa && hechos() === YAPA.cada - 1, alQuinto = ORDEN[YAPA.cada] ? `Al ${ORDEN[YAPA.cada]} pedido` : `Al pedido ${YAPA.cada}`;
const nivel = (n) => Math.max(.05, n / YAPA.cada);
const textoYapa = () => leToca() ? `<b>Te toca la yapa.</b> Con tu próximo pedido va ${YAPA.premio}, por la casa.` : `<b>Tu yapa: ${hechos()} de ${YAPA.cada} pedidos.</b> ${alQuinto} va ${YAPA.premio}, por la casa.`;
const cajaYapa = (n, t) => YAPA.activa ? `<div class="yapa">${vaso({ nivel: nivel(n), marcas: YAPA.cada })}<p>${t}</p></div>` : '';

/* ---------- Imágenes ---------- */
const foto = (p, chica) => CON_FOTO.includes(p.f) ? `${AQUI}fotos/${chica ? 'chicas/' : ''}${FOTO_DE[p.f] || p.f}.webp` : '';
const GASEOSA = { 'Inca Kola': 'inca', 'Coca Cola': 'coca', 'Kola Escocesa': 'kola' };
const bebida = (p, o, nv = .84) => vaso({ nivel: nv, color: BEBIDA[p.f + '|' + o] || BEBIDA[GASEOSA[o]] || BEBIDA[p.f], tipo: /jarra/i.test(p.n + o) ? 'jarra' : p.f === 'vino' ? 'copa' : 'vaso' });
/* En la mesa: plato con su foto, vaso con su color o plato con su nombre si aún no hay foto */
function servido(p, o) {
  if (LIQUIDOS.includes(p.cat.id)) return `<span class="copa-mesa">${bebida(p, o)}</span>`;
  const f = foto(p, 1) || (EN_MESA[p.f] && `${AQUI}fotos/chicas/${EN_MESA[p.f]}.webp`);
  return `<span class="loza">${f ? `<img src="${f}" alt="" decoding="async">` : `<em>${esc(p.n)}</em>`}</span>`;
}

/* ---------- La carta ---------- */
const paso = (k, q, n) => `<span class="paso"><button data-a="menos" data-k="${esc(k)}" aria-label="Quitar uno de ${esc(n)}">${ICONO.menos}</button><b>${q}</b><button data-a="mas" data-k="${esc(k)}" aria-label="Agregar uno de ${esc(n)}">${ICONO.mas}</button></span>`;
const botonK = (k, n) => P.items[k] ? paso(k, P.items[k], n) : `<button class="mas" data-a="mas" data-k="${esc(k)}" aria-label="Agregar ${esc(n)}">${ICONO.mas}</button>`;
function boton(p) {
  if (!opciones(p).length) return botonK(clave(p), p.n);
  const q = opciones(p).reduce((s, o) => s + (P.items[clave(p, o)] || 0), 0);
  return `<button class="mas ${q ? 'lleno' : ''}" data-a="ver" data-id="${p.id}" aria-label="Elegir ${esc(p.n)}${q ? `, ya hay ${q} en tu mesa` : ''}">${q || ICONO.mas}</button>`;
}
const titulo = (p) => `<h3><button class="abre" data-a="ver" data-id="${p.id}">${esc(p.n)}</button></h3>`;
const yaLoPidio = (p) => { const f = ultimaVez(p); return f ? `<p class="ya">Lo pediste el ${fecha(f)}</p>` : ''; };
function ficha(p, clase = '') {
  const f = foto(p, clase === '');
  return `<article class="plato ${clase} ${f ? '' : 'sin'}" id="${p.id}">${f ? `<div class="foto"><img src="${f}" alt="" width="${clase ? 960 : 300}" height="${clase ? 720 : 300}" loading="lazy" decoding="async"></div>` : ''}<div class="txt">${titulo(p)}<p class="d">${esc((clase === 'trago' && opciones(p).join(', ')) || p.d || '')}</p>${yaLoPidio(p)}<p class="precio">${desde(p)}</p></div><div class="acc" data-de="${p.id}">${boton(p)}</div></article>`;
}
const surtido = (p) => { const s = SURTIDOS[p.f]; return `<article class="surtido plato" id="${p.id}"><div class="txt">${titulo(p)}<p class="d">${s.con}</p>${yaLoPidio(p)}<p class="precio">${desde(p)}</p></div><ul class="trozos" aria-label="${esc(p.n)} trae">${TROZOS.map(([f, n], i) => s.trae[i] ? `<li><img src="${AQUI}fotos/chicas/${f}.webp" alt="" width="220" height="220" loading="lazy"><span>${n}</span></li>` : '<li class="no" aria-hidden="true"></li>').join('')}</ul><div class="acc" data-de="${p.id}">${boton(p)}</div></article>`; };
const chicha = (p) => `<article class="chicha" id="${p.id}"><div><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p></div><div class="vasos">${p.t.map(([o, s], i) => `<div style="--alto:${[92, 128, 150][i] || 128}px">${bebida(p, o)}<b>${esc(o)}</b><span class="precio">${sol(s)}</span><span class="acc" data-dek="${esc(clave(p, o))}">${botonK(clave(p, o), `${p.n}, ${o}`)}</span></div>`).join('')}</div></article>`;

function pintaCarta() {
  const q = llano(V.q.trim());
  $('#abuela').hidden = !!q;
  if (q) {
    const r = Object.values(TODOS).filter((p) => llano([p.n, p.d || '', p.cat.nombre, ...opciones(p)].join(' ')).includes(q));
    $('#platos').innerHTML = r.length ? `<section><h2>${cuenta(r.length, 'plato', 'platos')}</h2><div class="lista">${r.map((p) => ficha(p)).join('')}</div></section>` : `<div class="vacio"><p>No hay nada con “${esc(V.q.trim())}”.</p><button class="btn linea" data-a="limpia">Ver toda la carta</button></div>`;
    return;
  }
  $('#platos').innerHTML = CARTA.map((c) => {
    let h = '', ps = c.platos;
    const sr = ps.filter((p) => SURTIDOS[p.f]), pr = ps.find((p) => p.f === PRINCIPAL[c.id]);
    if (sr.length) h += `<div class="surtidos"><p class="guia">El americano, el picante, el triple y el doble traen varias cosas en un plato. Compara y elige el que te provoque.</p>${sr.map(surtido).join('')}</div><div class="tarjetas">${ps.filter((p) => !SURTIDOS[p.f]).map((p) => ficha(p, 'tarjeta')).join('')}</div>`;
    else {
      if (pr) { h += ficha(pr, 'lider'); ps = ps.filter((p) => p !== pr); }
      if (c.id === 'chichas') { h += chicha(ps[0]); ps = ps.slice(1); }
      h += `<div class="lista ${LIQUIDOS.includes(c.id) ? 'tragos' : ''}">${ps.map((p) => ficha(p, LIQUIDOS.includes(c.id) ? 'trago' : '')).join('')}</div>`;
    }
    return `<section id="${c.id}"><h2>${c.nombre}</h2>${c.nota ? `<p class="guia">${c.nota}</p>` : ''}${h}</section>` + (sr.length && !P.pedidos.length && YAPA.activa ? `<div class="aviso-yapa">${cajaYapa(0, `<b>La yapa de la casa.</b> Pide por aquí y cada pedido llena el vaso. ${alQuinto} va ${YAPA.premio}.`)}</div>` : '');
  }).join('');
}

/* ---------- Saludo: el que vuelve encuentra su último pedido ---------- */
function pintaSaludo() {
  const u = P.pedidos[0], ls = u ? lineasDe(u.items) : [];
  $('#inicio').classList.toggle('vuelve', !!ls.length);
  $('#saludo').innerHTML = ls.length ? `<div class="deNuevo"><h2>Qué gusto verte otra vez${P.nombre ? ', ' + primerNombre() : ''}</h2><p>La última vez pediste ${esc(y(ls.map((l) => (l.q > 1 ? l.q + ' x ' : '') + nombre(l))))}.</p>
    <div class="acciones"><button class="btn rojo" data-a="repite" data-i="0">Pedir lo mismo, ${sol(suma(ls))}</button><button class="btn linea" data-a="historial">Mis pedidos</button></div>${cajaYapa(hechos(), textoYapa())}</div>`
    : `<p>Comida arequipeña en la avenida Dolores, frente a Rústica. Abre desde las 10 a. m.</p><div class="acciones"><a class="btn rojo" href="#carta">Ver la carta</a><a class="btn linea" id="reserva" target="_blank" rel="noopener" href="${esc(enlace('Hola, quiero reservar una mesa. Somos ___ personas, para el día ___ a las ___.'))}">Reservar mesa</a></div>`;
}

/* ---------- La abuela arma la mesa: un plato para cada uno, algo para picar y chicha ---------- */
function arma() {
  const { n, a, v } = G, r = {}, pon = (p, o) => { const k = clave(p, o); r[k] = (r[k] || 0) + 1; }, pool = ANTOJOS[a][1].map((f) => POR_F[f]).filter(Boolean), pica = PARA_PICAR.map((f) => POR_F[f]).filter(Boolean);
  const tipos = Math.min(pool.length, n < 5 ? n : Math.ceil(n / 2) + 1), ini = (v * tipos) % pool.length;
  for (let i = 0; i < n; i++) pon(pool[(ini + i % tipos) % pool.length]);
  if (n > 1) for (let i = 0; i < Math.max(1, Math.round(n / 4)); i++) pon(pica[(v + i) % pica.length]);
  if (n > 1) for (let i = 0; i < Math.ceil(n / 3); i++) pon(POR_F.chicha, 'Jarra'); else pon(POR_F.chicha, 'Caporal');
  return r;
}
function pintaAbuela() {
  const ls = G.items ? lineasDe(G.items) : [], t = suma(ls);
  $('#abuela').classList.toggle('con', !!ls.length);
  $('#abuela').innerHTML = `<div class="pide"><div class="quien"><span class="marca">${MARCA}</span><h2 id="t-abuela">La abuela te arma la mesa</h2><p>Dile cuántos son y qué les provoca.</p></div><div class="que">
    <div class="cuantos"><span id="l-gente">Somos</span><span class="paso" role="group" aria-labelledby="l-gente"><button data-a="gente" data-k="-1" aria-label="Una persona menos">${ICONO.menos}</button><b aria-live="polite">${G.n}</b><button data-a="gente" data-k="1" aria-label="Una persona más">${ICONO.mas}</button></span></div>
    <div class="ops" role="radiogroup" aria-label="Qué les provoca">${radios('g-a', 'antojo', ANTOJOS.map((x) => x[0]), ANTOJOS[G.a][0])}</div>
    ${ls.length ? '' : '<button class="btn claro" data-a="arma">Armar la mesa</button>'}</div></div>`
    + (ls.length ? `<div class="armada"><ul>${ls.map((l) => `<li>${servido(l.p, l.o)}<span><b>${l.q > 1 ? l.q + ' x ' : ''}${esc(l.p.n)}</b>${l.o ? `<small>${esc(l.o)}</small>` : ''}</span><strong>${sol(l.pr * l.q)}</strong></li>`).join('')}</ul>
    <p class="total"><span>Total</span><span>${sol(t)}</span></p>${G.n > 1 ? `<p class="chica">Sale a ${sol(Math.ceil(t / G.n * 100) / 100)} por persona. Un plato para cada uno, algo para picar y chicha.</p>` : ''}
    <div class="acciones"><button class="btn rojo" data-a="acepta">Pedir esta mesa</button><button class="btn linea" data-a="otra">${ICONO.otra}Otra idea</button></div></div>` : '');
}

/* ---------- La mesa servida ---------- */
function mantel() {
  const ls = lineas(), vis = ls.slice(0, 12), n = vis.length, prop = 16 / 10;
  if (!n) return '<div class="tabla vacia"><p><b>Tu mesa está lista</b>Agrega un plato y se sirve aquí.</p></div>';
  let fil = 1; while (Math.ceil(n / fil) > (fil + (fil > 1 ? .5 : 1)) * prop) fil++;
  const col = Math.ceil(n / fil), base = Math.floor(n / fil), extra = n % fil, lado = Math.min(90 / col, 90 / fil / prop, 52), h = [];
  for (let f = 0, i = 0; f < fil; f++) {
    const m = base + (f < extra ? 1 : 0);
    for (let c = 0; c < m; c++, i++) { const l = vis[i], liq = LIQUIDOS.includes(l.p.cat.id); h.push(`<div class="puesto ${V.nuevo === l.k ? 'nuevo' : ''}" style="left:${(50 + (c - (m - 1) / 2) * 96 / col).toFixed(1)}%;top:${((f + .5) / fil * 100).toFixed(1)}%;width:${(lado * (liq ? .62 : 1)).toFixed(1)}%">${servido(l.p, l.o)}${l.q > 1 ? `<i>${l.q}</i>` : ''}</div>`); }
  }
  return `<div class="tabla" role="img" aria-label="Tu mesa: ${esc(y(ls.map((l) => `${l.q} ${nombre(l)}`)))}">${h.join('')}</div>`;
}

/* La mesa viaja en el enlace: plato.opción.cantidad, separados por _ */
const enlaceMesa = () => location.href.split(/[?#]/)[0] + '#mesa=' + lineas().map((l) => `${l.p.id}.${Math.max(0, opciones(l.p).indexOf(l.o))}.${l.q}`).join('_');
const textoMesa = () => `Esta es nuestra mesa en ${LOCAL.nombre}: ${cuenta(cuantos(P.items), 'pedido', 'pedidos')}, ${sol(suma(lineas()))}. Ábrela, agrega lo tuyo y pásala: ${enlaceMesa()}`;
function lee(t) {
  const r = {};
  for (const x of t.split('_').slice(0, 60)) { const [id, i, q] = x.split('.'), p = Object.hasOwn(TODOS, id) && TODOS[id], n = Math.min(MAX, Math.floor(+q)); if (p && n > 0) { const k = clave(p, opciones(p)[+i]); r[k] = Math.min(MAX, (r[k] || 0) + n); } }
  return r;
}
// el enlace se queda hasta que la persona decide: si recarga, la oferta sigue
const limpia = () => history.replaceState(null, '', location.pathname + location.search);
function recibe() {
  const m = location.hash.match(/^#mesa=([\w.-]+)/); if (!m) return;
  const r = lee(m[1]); if (!cuantos(P.items) || !cuantos(r)) limpia();
  if (!cuantos(r)) return;
  if (cuantos(P.items)) V.llega = r; else { P.items = r; guarda(); avisa(`Te pasaron una mesa con ${cuenta(cuantos(r), 'pedido', 'pedidos')}. Agrega lo tuyo`); }
  refresca(); abreMesa();
}

/* ---------- El pedido ---------- */
const enlace = (t) => `https://wa.me/${LOCAL.whatsapp}?text=${encodeURIComponent(t)}`;
function mensaje() {
  const ls = lineas(), m = [`*Pedido para ${LOCAL.nombre}*`, ''];
  for (const l of ls) { m.push(`${l.q} x ${nombre(l)}: ${sol(l.pr * l.q)}`); if (P.notas[l.k]?.trim()) m.push(`   Nota: ${P.notas[l.k].trim()}`); }
  if (leToca()) m.push(`1 x Yapa: ${YAPA.premio}, por la casa`);
  m.push('', `*Total: ${sol(suma(ls))}*${P.modo === 'Delivery' ? ' (sin el envío)' : ''}`, '', `Nombre: ${P.nombre.trim()}`, `Para: ${P.modo}`);
  if (P.modo === 'Delivery') m.push(`Dirección: ${P.dir.trim()}`);
  if (P.hora.trim()) m.push(`${P.modo === LUGAR ? 'Día, hora y personas' : 'Hora'}: ${P.hora.trim()}`);
  m.push(`Pago: ${P.pago}`);
  if (P.nota.trim()) m.push(`Nota: ${P.nota.trim()}`);
  if (YAPA.activa) m.push('', leToca() ? `Este es mi pedido ${YAPA.cada} de ${YAPA.cada}: me toca la yapa.` : `Yapa: pedido ${hechos() + 1} de ${YAPA.cada}`);
  return m.join('\n');
}
function radios(id, nm, vs, v) { return vs.map((x, i) => `<label><input type="radio" id="${id}${i}" name="${nm}" value="${esc(x)}" ${x === v ? 'checked' : ''}><span>${esc(x)}</span></label>`).join(''); }
const tapa = (t) => `<header class="tapa"><h2>${t}</h2><button class="redondo" data-a="cerrar" aria-label="Cerrar">${ICONO.cerrar}</button></header>`;
const cada = () => P.entre > 1 ? `Sale a ${sol(Math.ceil(suma(lineas()) / P.entre * 100) / 100)} por persona.` : '';

function datos() {
  const env = P.modo === 'Delivery', loc = P.modo === LUGAR, manda = `<p class="chica">Se abre WhatsApp con el pedido escrito. Envíalo ahí y espera la confirmación.${env ? ' El restaurante te dice cuánto cuesta el envío.' : ''}</p>`;
  if (!V.editar) return `<form id="datos" novalidate><div class="resumen"><p><b>${esc(P.nombre)}</b>${env ? `Delivery a ${esc(P.dir)}` : esc(P.modo)}${P.hora.trim() ? ', ' + esc(P.hora) : ''}. Paga con ${esc(P.pago)}.</p><button type="button" class="texto" data-a="editar">Cambiar</button></div>${manda}</form>`;
  return `<form id="datos" novalidate><h3>¿Cómo lo quieres?</h3><div class="ops" role="radiogroup" aria-label="Cómo lo quieres">${radios('f-modo', 'modo', ['Delivery', 'Recojo', LUGAR], P.modo)}</div>
    <label for="f-nombre">Tu nombre<input id="f-nombre" name="nombre" autocomplete="name" value="${esc(P.nombre)}"></label>
    ${env ? `<label for="f-dir">Dirección y referencia<input id="f-dir" name="dir" autocomplete="street-address" value="${esc(P.dir)}"></label>` : ''}
    <label for="f-hora">${loc ? 'Día, hora y cuántos son' : 'Hora (opcional)'}<input id="f-hora" name="hora" autocomplete="off" placeholder="${loc ? 'Domingo 1 p. m., 6 personas' : 'Lo antes posible'}" value="${esc(P.hora)}"></label>
    <fieldset><legend>¿Cómo pagas?</legend><div class="ops">${radios('f-pago', 'pago', ['Yape', 'Efectivo', 'Tarjeta', 'Transferencia'], P.pago)}</div></fieldset>
    <label for="f-nota">Algo más (opcional)<textarea id="f-nota" name="nota" rows="2" placeholder="Con cubiertos, tocar el timbre">${esc(P.nota)}</textarea></label>${manda}</form>`;
}
function pintaPedido() {
  const n = cuantos(P.items), foco = document.activeElement?.id, caja = $('#hoja-pedido'), arriba = caja.scrollTop, ls = lineas();
  caja.innerHTML = tapa('Tu mesa') + mantel()
    + (V.llega ? `<div class="llega"><p>Te pasaron otra mesa con ${cuenta(cuantos(V.llega), 'pedido', 'pedidos')}.</p><button class="chico" data-a="junta">Juntarla con la mía</button><button class="chico" data-a="cambia">Usar solo esa</button><button class="chico" data-a="deja">Dejar la mía</button></div>` : '')
    + (n ? `<ul class="items">${ls.map((l) => `<li><div><b>${esc(l.p.n)}</b><small>${l.o ? esc(l.o) + ', ' : ''}${sol(l.pr)}</small></div>${paso(l.k, l.q, nombre(l))}<strong>${sol(l.pr * l.q)}</strong>${P.notas[l.k] || V.notas.has(l.k) ? `<input class="nota" data-nota="${esc(l.k)}" id="n-${esc(l.k)}" aria-label="Nota para ${esc(l.p.n)}" placeholder="Sin rocoto, bien dorado" value="${esc(P.notas[l.k])}">` : LIQUIDOS.includes(l.p.cat.id) ? '' : `<button class="texto" data-a="anota" data-k="${esc(l.k)}">Agregar nota</button>`}</li>`).join('')}
      ${leToca() ? `<li class="regalo"><div><b>Tu yapa</b><small>${esc(YAPA.premio)}</small></div><strong>Va por la casa</strong></li>` : ''}</ul>
      <div class="entre"><span>Dividir entre</span><span class="paso"><button data-a="entre" data-k="-1" aria-label="Una persona menos">${ICONO.menos}</button><b>${P.entre}</b><button data-a="entre" data-k="1" aria-label="Una persona más">${ICONO.mas}</button></span><output>${cada()}</output></div>
      ${leToca() ? cajaYapa(YAPA.cada, `<b>El vaso está lleno.</b> Este pedido trae ${YAPA.premio}, por la casa.`) : cajaYapa(hechos() + 1, `<b>Con este pedido llegas a ${hechos() + 1} de ${YAPA.cada}.</b> ${alQuinto} va ${YAPA.premio}, por la casa.`)}
      ${datos()}
      <a class="btn linea ancho" target="_blank" rel="noopener" href="${esc('https://wa.me/?text=' + encodeURIComponent(textoMesa()))}">Pasar la mesa a mi familia</a><p class="chica">Les llega esta mesa por WhatsApp y cada uno agrega lo suyo.</p>
      <button class="texto" data-a="vaciar">Levantar la mesa</button>
      <div class="manda"><p class="error" id="error" role="alert"></p><p class="total"><span>Total</span><span>${sol(suma(ls))}</span></p><a class="btn verde" id="enviar" target="_blank" rel="noopener" href="${esc(enlace(mensaje()))}">Enviar por WhatsApp</a></div>`
      : cajaYapa(hechos(), P.n ? textoYapa() : `<b>La yapa de la casa.</b> Cada pedido llena el vaso. ${alQuinto} va ${YAPA.premio}.`));
  V.nuevo = ''; caja.scrollTop = arriba; if (/^[fn]-/.test(foco || '')) document.getElementById(foco)?.focus({ preventScroll: true });
  const b = $('#barra'); b.hidden = !n; b.innerHTML = `<span class="cuenta">${n}</span><span>Ver mi mesa</span><strong>${sol(suma(ls))}</strong>`;
  if (!n && !V.llega && $('#pedido').matches(':modal')) $('#pedido').close();
}

/* ---------- Ventanas ---------- */
const abreVentana = (h, clase = '') => { const v = $('#ventana'); v.className = clase; $('#hoja-ventana').innerHTML = h; v.setAttribute('aria-label', $('h2', v).textContent); $('#hoja-ventana').scrollTop = 0; if (!v.open) v.showModal(); };
const cierra = () => { const v = $('#ventana'), p = $('#pedido'); if (v.open) v.close(); else if (p.matches(':modal')) p.close(); };
function abreMesa() { const p = $('#pedido'); if (ANCHO.matches) return scrollY < innerHeight / 2 && $('#carta').scrollIntoView(); if (!p.open) p.showModal(); }
function acomoda() { const p = $('#pedido'); if (p.matches(':modal')) p.close(); p.toggleAttribute('open', ANCHO.matches); }

const AL_LADO = { entradas: ['rocoto', 'chicha'], nada: ['escribano', 'chicha'] };
function pintaPlato() {
  const { p, o, q, nota } = V.ver, f = foto(p), s = SURTIDOS[p.f], liq = LIQUIDOS.includes(p.cat.id), al = liq ? [] : (AL_LADO[p.cat.id] || AL_LADO.nada).map((x) => POR_F[x]).filter((x) => x && x !== p).map((x) => linea(clave(x, x.f === 'chicha' ? 'Caporal' : undefined), 1)).filter(Boolean);
  const arriba = $('#hoja-ventana').scrollTop, foco = document.activeElement?.id;
  abreVentana(`<div class="vista ${f || s || liq ? '' : 'sola'}">${s ? `<ul class="trozos">${TROZOS.filter((_, i) => s.trae[i]).map(([t, n]) => `<li><img src="${AQUI}fotos/chicas/${t}.webp" alt=""><span>${n}</span></li>`).join('')}</ul>` : f ? `<img src="${f}" alt="" width="960" height="720">` : liq ? `<div class="barraVaso">${bebida(p, o)}</div>` : ''}</div>
    <button class="redondo fuera" data-a="cerrar" aria-label="Cerrar">${ICONO.cerrar}</button>
    <div class="detalle"><h2>${esc(p.n)}</h2>${p.d ? `<p>${esc(p.d)}</p>` : ''}
    ${opciones(p).length ? `<div class="elige" role="radiogroup" aria-label="Opciones de ${esc(p.n)}">${opciones(p).map((x, i) => `<label><input type="radio" id="o-${i}" name="opcion" value="${esc(x)}" ${x === o ? 'checked' : ''}><span>${esc(x)}</span><b>${sol(precio(p, x))}</b></label>`).join('')}</div>` : ''}
    ${liq ? '' : `<label for="v-nota">Nota para la cocina (opcional)<input id="v-nota" name="notaPlato" autocomplete="off" placeholder="Sin rocoto, bien dorado" value="${esc(nota)}"></label>`}
    ${al.length ? `<div class="lado"><h3>Va bien con</h3>${al.map((l) => `<div><span>${esc(l.p.n)}${l.o ? `, ${esc(l.o.toLowerCase())}` : ''}</span><b>${sol(l.pr)}</b><span class="acc" data-dek="${esc(l.k)}">${botonK(l.k, nombre(l))}</span></div>`).join('')}</div>` : ''}</div>
    <div class="pone"><span class="paso"><button data-a="cant" data-k="-1" aria-label="Uno menos">${ICONO.menos}</button><b aria-live="polite">${q}</b><button data-a="cant" data-k="1" aria-label="Uno más">${ICONO.mas}</button></span><button class="btn rojo" data-a="pon">Agregar, ${sol(precio(p, o) * q)}</button></div>`, 'de-plato');
  $('#hoja-ventana').scrollTop = arriba; if (foco?.startsWith('v-')) document.getElementById(foco)?.focus({ preventScroll: true });
}
function historial() {
  abreVentana(tapa('Mis pedidos') + cajaYapa(hechos(), textoYapa()) + `<ul class="pasados">${P.pedidos.map((x, i) => { const ls = lineasDe(x.items); return ls.length ? `<li><div><b>${fecha(x.f)}</b><p>${esc(y(ls.map((l) => (l.q > 1 ? l.q + ' x ' : '') + nombre(l))))}</p></div><button class="btn linea" data-a="repite" data-i="${i}">Pedir lo mismo, ${sol(suma(ls))}</button></li>` : ''; }).join('')}</ul>${instalar()}<p class="chica">Tus pedidos se guardan solo en este teléfono, con los precios de hoy.</p><button class="texto" data-a="olvida">Borrar mis datos</button>`);
}
/* WhatsApp no avisa si el mensaje salió, así que se le pregunta al cliente cuando regresa */
function pregunta() {
  if (!P.espera || $('#ventana').open) return;
  abreVentana(`${tapa('¿Enviaste tu pedido?')}<p>Si ya lo mandaste por WhatsApp, lo guardamos para que lo repitas cuando quieras${YAPA.activa ? ' y suma para tu yapa' : ''}.</p><div class="acciones"><button class="btn rojo" data-a="enviado">Sí, ya lo envié</button><button class="btn linea" data-a="falta">Todavía no</button></div>`, 'corta');
}
function gracias() {
  const antes = hechos(), toca = leToca(), e = P.espera;
  P.pedidos = [{ f: Date.now(), items: e.items, notas: e.notas }, ...P.pedidos].slice(0, 12); P.n++;
  Object.assign(P, { items: {}, notas: {}, nota: '', hora: '', entre: 1, espera: null }); V.notas.clear(); V.editar = !completo(); guarda(); refresca();
  const sin = COMIDA.filter((p) => foto(p) && !ultimaVez(p)), pr = [0, 1, 2].map((i) => sin[(P.n * 5 + i * 4) % sin.length]).filter((p, i, v) => p && v.indexOf(p) === i);
  abreVentana(`${tapa('Gracias' + (P.nombre ? ', ' + primerNombre() : ''))}<p>El restaurante te confirma por WhatsApp.</p>${YAPA.activa ? `<div class="llena">${vaso({ nivel: nivel(antes), marcas: YAPA.cada })}<p>${toca ? `<b>Vaso lleno.</b> Con este pedido va ${YAPA.premio}, por la casa.` : `<b>${antes + 1} de ${YAPA.cada}</b>${leToca() ? `Tu próximo pedido trae ${YAPA.premio}.` : `${alQuinto} va ${YAPA.premio}, por la casa.`}`}</p></div>` : ''}
    ${pr.length ? `<h3>Para la próxima, aún no pruebas</h3><ul class="prueba">${pr.map((p) => `<li><button data-a="ver" data-id="${p.id}"><img src="${foto(p, 1)}" alt="" width="300" height="300"><b>${esc(p.n)}</b><span>${desde(p)}</span></button></li>`).join('')}</ul>` : ''}${instalar()}`, 'gracias');
  const nv = $('.llena .nivel'); if (nv) setTimeout(() => { nv.closest('.vaso').classList.add('sirviendo'); const m = document.createElement('div'); m.innerHTML = vaso({ nivel: nivel(antes + 1) }); nv.style.transform = $('.nivel', m).style.transform; }, 450);
}
let instala = null;
const instalar = () => instala ? '<button class="btn linea ancho" data-a="instala">Guardar la carta en mi celular</button>' : '';
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instala = e; });

let reloj;
function avisa(t) { const a = $('#aviso'); a.textContent = t; if (a.showPopover) { a.popover = 'manual'; try { a.hidePopover(); } catch {} a.showPopover(); } a.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => { a.classList.remove('ver'); setTimeout(() => { try { a.hidePopover(); } catch {} }, 220); }, 2400); }
function botones() { for (const e of document.querySelectorAll('[data-de]')) e.innerHTML = boton(TODOS[e.dataset.de]); for (const e of document.querySelectorAll('[data-dek]')) { const l = linea(e.dataset.dek, 1); e.innerHTML = botonK(l.k, nombre(l)); } }
function cambia(k, d) {
  const q = (P.items[k] || 0) + d, l = linea(k, 1);
  if (q < 1) { delete P.items[k]; delete P.notas[k]; V.notas.delete(k); } else P.items[k] = Math.min(q, MAX);
  if (d > 0) V.nuevo = k;
  guarda(); botones(); pintaPedido();
  if (d > 0 && q === d && !ANCHO.matches && !$('#pedido').matches(':modal')) avisa(`${l.p.n}, en tu mesa`);
}
function junta(items, notas = {}) { for (const k in items) if (linea(k, 1)) { P.items[k] = Math.min(MAX, (P.items[k] || 0) + items[k]); if (notas[k]) P.notas[k] = notas[k]; } guarda(); botones(); pintaPedido(); }
function refresca() { pintaSaludo(); pintaCarta(); pintaPedido(); mira(); }

/* ---------- Acciones ---------- */
const A = {
  mas: (d) => cambia(d.k, 1), menos: (d) => cambia(d.k, -1), mesa: abreMesa, cerrar: cierra,
  ver(d) { const p = TODOS[d.id], k = clave(p); V.ver = { p, o: opciones(p)[0] ?? '', q: 1, nota: P.notas[k] || '' }; pintaPlato(); $('#hoja-ventana').scrollTop = 0; },
  cant(d) { V.ver.q = Math.min(MAX, Math.max(1, V.ver.q + +d.k)); pintaPlato(); },
  pon() { const { p, o, q, nota } = V.ver, k = clave(p, o); if (nota.trim()) P.notas[k] = nota.trim(); $('#ventana').close(); cambia(k, q); },
  anota(d) { V.notas.add(d.k); pintaPedido(); document.getElementById('n-' + d.k)?.focus(); },
  entre(d) { P.entre = Math.min(40, Math.max(1, P.entre + +d.k)); guarda(); pintaPedido(); },
  gente(d) { G.n = Math.min(20, Math.max(1, G.n + +d.k)); if (G.items) G.items = arma(); pintaAbuela(); },
  arma() { G.items = arma(); pintaAbuela(); $('.armada').scrollIntoView({ block: 'nearest' }); }, otra() { G.v++; G.items = arma(); pintaAbuela(); },
  acepta() { junta(G.items); G.items = null; pintaAbuela(); if (ANCHO.matches) avisa('La mesa está servida'); abreMesa(); },
  repite(d) { const x = P.pedidos[+d.i], antes = Object.keys(x.items).length, hay = lineasDe(x.items).length; if ($('#ventana').open) $('#ventana').close(); junta(x.items, x.notas); abreMesa(); if (hay < antes) avisa('Un plato de ese pedido ya no está en la carta'); else if (ANCHO.matches) avisa('Tu pedido está en la mesa'); },
  historial, enviado: gracias, falta() { P.espera = null; guarda(); cierra(); abreMesa(); }, editar() { V.editar = true; pintaPedido(); $('#f-nombre')?.focus(); },
  buscar() { $('.busca').scrollIntoView({ block: 'center' }); $('#q').focus({ preventScroll: true }); }, limpia() { V.q = $('#q').value = ''; pintaCarta(); mira(); },
  junta() { const r = V.llega; V.llega = null; limpia(); junta(r); }, cambia() { P.items = V.llega; P.notas = {}; V.llega = null; limpia(); guarda(); botones(); pintaPedido(); }, deja() { V.llega = null; limpia(); pintaPedido(); },
  vaciar() { P.items = {}; P.notas = {}; V.notas.clear(); guarda(); botones(); pintaPedido(); avisa('Mesa levantada'); },
  olvida(d, b) { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Toca otra vez para borrar tus pedidos y tu yapa'; return; } Object.assign(P, { pedidos: [], n: 0, nombre: '', dir: '', espera: null }); V.editar = true; guarda(); cierra(); refresca(); avisa('Datos borrados'); },
  async instala() { const i = instala; instala = null; if (i) { await i.prompt(); cierra(); } },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b) {
    const { a, k } = b.dataset, z = b.closest('#hoja-pedido, #hoja-ventana, #abuela, #platos'); A[a](b.dataset, b);
    if (z && k && !document.contains(b)) { const bs = [...z.querySelectorAll('[data-k]')].filter((x) => x.dataset.k === k); (bs.find((x) => x.dataset.a === a) || bs[0])?.focus({ preventScroll: true }); }
    return;
  }
  if (e.target.tagName === 'DIALOG' && e.target.matches(':modal')) return e.target.close();
  if (e.target.id !== 'enviar') return;
  const falta = !P.nombre.trim() ? ['nombre', 'Escribe tu nombre para el pedido.'] : P.modo === 'Delivery' && !P.dir.trim() ? ['dir', 'Escribe la dirección para el delivery.'] : P.modo === LUGAR && !P.hora.trim() ? ['hora', 'Dinos el día, la hora y cuántos son.'] : null;
  $('#error').textContent = falta ? falta[1] : '';
  if (falta) { e.preventDefault(); const c = $('#f-' + falta[0]); c.setAttribute('aria-invalid', 'true'); return c.focus(); }
  e.target.href = enlace(mensaje()); P.espera = { f: Date.now(), items: { ...P.items }, notas: { ...P.notas } }; guarda();
  setTimeout(() => document.visibilityState === 'visible' && pregunta(), 3000);
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(pregunta, 350); });
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { V.q = t.value; pintaCarta(); mira(); }
  else if (t.name === 'antojo') { G.a = ANTOJOS.findIndex((x) => x[0] === t.value); G.v = 0; if (G.items) { G.items = arma(); } pintaAbuela(); $('#g-a' + G.a).focus({ preventScroll: true }); }
  else if (t.name === 'opcion') { V.ver.o = t.value; const i = t.id; pintaPlato(); document.getElementById(i).focus({ preventScroll: true }); }
  else if (t.name === 'notaPlato') V.ver.nota = t.value;
  else if (t.dataset.nota) { P.notas[t.dataset.nota] = t.value; guarda(); $('#enviar').href = enlace(mensaje()); }
  else if (t.closest('#datos')) { P[t.name] = t.value; t.removeAttribute('aria-invalid'); guarda(); if (t.name === 'modo') pintaPedido(); else { $('#error').textContent = ''; $('#enviar').href = enlace(mensaje()); } }
});
document.addEventListener('submit', (e) => { e.preventDefault(); $('#enviar').click(); });

/* La hoja se baja con el dedo desde su cabecera */
for (const d of [$('#pedido'), $('#ventana')]) {
  let y0 = null, dy = 0, t0 = 0;
  const h = $('.hoja', d);
  d.addEventListener('pointerdown', (e) => { if (ANCHO.matches || !d.matches(':modal') || e.target.closest('button,a,input') || !(e.target.closest('.tapa,.vista'))) return; y0 = e.clientY; t0 = e.timeStamp; dy = 0; d.setPointerCapture(e.pointerId); h.style.transition = 'none'; });
  d.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); h.style.transform = `translateY(${dy}px)`; });
  const suelta = (e) => { if (y0 === null) return; y0 = null; h.style.transition = ''; const sale = dy > 130 || dy / (e.timeStamp - t0) > .6; if (sale) d.close(); h.style.transform = ''; };
  d.addEventListener('pointerup', suelta); d.addEventListener('pointercancel', suelta);
}

/* Marca la categoría que se está leyendo */
let ojo;
function mira() {
  const f = $('#cats'); ojo?.disconnect();
  ojo = new IntersectionObserver((es) => { const v = es.find((e) => e.isIntersecting); if (!v) return; for (const a of f.children) if (a.hash === '#' + v.target.id) { a.setAttribute('aria-current', 'true'); f.scrollTo({ left: a.offsetLeft - f.offsetLeft - f.clientWidth / 2 + a.offsetWidth / 2 }); } else a.removeAttribute('aria-current'); if (v.target.id === 'abuela') f.scrollTo({ left: 0 }); }, { rootMargin: '-25% 0px -70%' });
  document.querySelectorAll('#abuela, #platos section[id]').forEach((s) => ojo.observe(s));
}

$('#cats').innerHTML = CARTA.map((c) => `<a href="#${c.id}">${c.nombre}</a>`).join('');
$('#cats').addEventListener('click', () => V.q && A.limpia());
for (const m of document.querySelectorAll('.marca')) m.innerHTML = MARCA;
$('.tira .redondo').innerHTML = ICONO.lupa;
$('#dir').textContent = LOCAL.direccion; $('#tel').textContent = LOCAL.telefono;
for (const [id, href] of [['mapa', LOCAL.mapa], ['wa', enlace('Hola, quiero hacer una consulta.')]]) Object.assign($('#' + id), { href, target: '_blank', rel: 'noopener' });
ANCHO.addEventListener('change', acomoda); addEventListener('hashchange', recibe);
pintaAbuela(); refresca(); acomoda(); recibe(); if (P.espera) setTimeout(pregunta, 600);
}

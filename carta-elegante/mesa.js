/* Carta, mesa servida, mesa compartida y pedido por WhatsApp.
   Los platos y precios salen de ../web/carta.js; las fotos, de fotos.js (por la clave f de cada plato). */
{
const $ = (s, r = document) => r.querySelector(s), esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sol = (n) => 'S/ ' + n.toFixed(2), CLAVE = 'legado-mesa', LUGAR = 'Comer en el local', MOVIL = matchMedia('(max-width:960px)');
const llano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const platos = (n) => `${n} ${n === 1 ? 'pedido' : 'pedidos'}`;
const TODOS = {}; for (const c of CARTA) c.platos.forEach((p, i) => { p.id = c.id + '-' + i; p.cat = c; TODOS[p.id] = p; });
const V = { q: '', elige: {} }, BEBIDAS = ['chichas', 'licores'];
/* items: clave "plato|opción" y su cantidad. Se guarda solo en el navegador del cliente. */
let P = { items: {}, modo: 'Delivery', nombre: '', dir: '', hora: '', pago: 'Yape', nota: '', entre: 1 }, llega = null, nuevo = '';

const opciones = (p) => p.t ? p.t.map((x) => x[0]) : p.o || [];
const elegida = (p) => V.elige[p.id] ?? opciones(p)[0] ?? '';
const precio = (p, o) => p.t ? p.t.find((x) => x[0] === o)[1] : p.p;
function linea(k) { const [id, o] = k.split('|'), p = TODOS[id]; if (!p || (opciones(p).length ? !opciones(p).includes(o) : o)) return null; return { k, p, o, pr: precio(p, o), q: P.items[k] }; }
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.items) P = { ...P, ...g }; } catch {}
for (const k in P.items) if (!linea(k)) delete P.items[k];
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch {} };
const lineas = () => Object.keys(P.items).map(linea);
const total = () => lineas().reduce((s, l) => s + l.pr * l.q, 0), cuantos = (o = P.items) => Object.values(o).reduce((s, q) => s + q, 0);

/* FOTOS: { clave: archivo } o { 'clave|opción': archivo }. Sin foto se usa el dibujo del plato. */
const foto = (p, o = '') => { const f = FOTOS[p.f + '|' + o] || FOTOS[p.f]; return `<div class="loza">${f ? `<img src="${f}" alt="" loading="lazy" decoding="async">` : dibujo(p.f)}</div>`; };
const paso = (k, q, n) => `<span class="paso"><button data-a="menos" data-k="${esc(k)}" aria-label="Quitar uno de ${esc(n)}">−</button><b>${q}</b><button data-a="mas" data-k="${esc(k)}" aria-label="Agregar uno de ${esc(n)}">+</button></span>`;
const pie = (p) => { const o = elegida(p), k = p.id + '|' + o, q = P.items[k]; return `<span class="precio">${sol(precio(p, o))}</span>${q ? paso(k, q, p.n) : `<button class="mas" data-a="mas" data-k="${esc(k)}" aria-label="Agregar ${esc(p.n)}">Agregar</button>`}`; };
const radios = (id, nm, vs, v) => vs.map((x, i) => `<label><input type="radio" id="${id}${i}" name="${nm}" value="${esc(x)}" ${x === v ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('');
const ficha = (p) => `<article class="plato" id="${p.id}">${foto(p, elegida(p))}<div class="cuerpo"><h3>${esc(p.n)}</h3>${p.d ? `<p class="d">${esc(p.d)}</p>` : ''}${opciones(p).length ? `<div class="ops" role="radiogroup" aria-label="Opciones de ${esc(p.n)}">${radios(p.id + '-o', p.id, opciones(p), elegida(p))}</div>` : ''}<div class="abajo">${pie(p)}</div></div></article>`;

function pintaCarta() {
  const q = llano(V.q.trim());
  const s = CARTA.map((c) => [c, c.platos.filter((p) => !q || llano([p.n, p.d || '', c.nombre, ...opciones(p)].join(' ')).includes(q))]).filter((x) => x[1].length);
  $('#platos').innerHTML = s.map(([c, ps]) => `<section id="${c.id}"><h2>${c.nombre}</h2>${c.nota ? `<p>${c.nota}</p>` : ''}<div class="lista">${ps.map(ficha).join('')}</div></section>`).join('') || '<p class="vacio">No encontramos ese plato. Prueba con otra palabra.</p>';
}

/* Reparte los platos en filas centradas, con un leve giro para que se vean servidos a mano */
function mantel() {
  const ls = lineas(), vis = ls.slice(0, 12), n = vis.length, prop = 4 / 3;
  if (!n) return '<div class="mantel"><div class="puesto"><p><b>Tu mesa espera</b>Agrega un plato y se sirve aquí.</p></div></div>';
  let fil = 1; while (Math.ceil(n / fil) > (fil + (fil > 1 ? .5 : 1)) * prop) fil++;
  const col = Math.ceil(n / fil), base = Math.floor(n / fil), extra = n % fil, lado = Math.min(94 / col, 94 / fil / prop, 70 / prop), h = [];
  for (let f = 0, i = 0; f < fil; f++) {
    const m = base + (f < extra ? 1 : 0);
    for (let c = 0; c < m; c++, i++) {
      const l = vis[i], w = lado * (BEBIDAS.includes(l.p.cat.id) ? .76 : 1);
      h.push(`<div class="servido ${nuevo === l.k ? 'nuevo' : ''}" style="left:${(50 + (c - (m - 1) / 2) * 97 / col).toFixed(1)}%;top:${((f + .5) / fil * 100).toFixed(1)}%;width:${w.toFixed(1)}%;--g:${[-7, 5, -3, 8, -5, 3][i % 6]}deg">${foto(l.p, l.o)}${l.q > 1 ? `<i>${l.q}</i>` : ''}</div>`);
    }
  }
  return `<div class="mantel" role="img" aria-label="Tu mesa: ${esc(ls.map((l) => `${l.q} ${l.p.n}`).join(', '))}">${h.join('')}</div>${ls.length > 12 ? `<p class="chica">En la mesa se ven los primeros 12. La lista está completa.</p>` : ''}`;
}

/* La mesa viaja en el enlace: categoría-plato.opción.cantidad, separados por _ */
const enlaceMesa = () => location.href.split('#')[0] + '#mesa=' + lineas().map((l) => `${l.p.id}.${Math.max(0, opciones(l.p).indexOf(l.o))}.${l.q}`).join('_');
const textoMesa = () => `Esta es nuestra mesa en ${LOCAL.nombre}: ${platos(cuantos())}, ${sol(total())}. Ábrela, agrega lo tuyo y pásala: ${enlaceMesa()}`;
function lee(t) {
  const r = {};
  for (const x of t.split('_').slice(0, 60)) {
    const [id, i, q] = x.split('.'), p = Object.hasOwn(TODOS, id) && TODOS[id], n = Math.min(50, Math.floor(+q));
    if (p && n > 0) { const k = p.id + '|' + (opciones(p)[+i] ?? opciones(p)[0] ?? ''); r[k] = Math.min(50, (r[k] || 0) + n); }
  }
  return r;
}
function recibe() {
  const m = location.hash.match(/^#mesa=([\w.-]+)/); if (!m) return;
  const r = lee(m[1]); history.replaceState(null, '', location.pathname + location.search);
  if (!cuantos(r)) return;
  if (cuantos()) llega = r; else { P.items = r; guarda(); avisa(`Te pasaron una mesa con ${platos(cuantos(r))}. Agrega lo tuyo`); }
  pintaCarta(); pintaPedido(); if (MOVIL.matches) abre(true); else $('#carta').scrollIntoView({ behavior: 'instant' });
}

function mensaje() {
  const m = [`*Pedido para ${LOCAL.nombre}*`, '', ...lineas().map((l) => `${l.q} x ${l.p.n}${l.o ? ` (${l.o})` : ''}: ${sol(l.pr * l.q)}`), '', `*Total: ${sol(total())}*${P.modo === 'Delivery' ? ' (sin el envío)' : ''}`, '', `Nombre: ${P.nombre.trim()}`, `Para: ${P.modo}`];
  if (P.modo === 'Delivery') m.push(`Dirección: ${P.dir.trim()}`);
  if (P.hora.trim()) m.push(`Hora: ${P.hora.trim()}`);
  m.push(`Pago: ${P.pago}`);
  if (P.nota.trim()) m.push(`Nota: ${P.nota.trim()}`);
  return m.join('\n');
}
const enlace = (t) => `https://wa.me/${LOCAL.whatsapp}?text=${encodeURIComponent(t)}`;
const cada = () => P.entre > 1 ? `Sale a ${sol(Math.ceil(total() / P.entre * 100) / 100)} por persona.` : 'Suma personas para dividir la cuenta.';

function pintaPedido() {
  const n = cuantos(), foco = document.activeElement?.id, hoja = $('.hoja'), y = hoja.scrollTop, env = P.modo === 'Delivery', loc = P.modo === LUGAR;
  hoja.innerHTML = `<header><h2>Tu mesa</h2><button class="cerrar" data-a="cerrar" aria-label="Cerrar la mesa">×</button></header>${mantel()}`
    + (llega ? `<div class="llega"><p>Te pasaron otra mesa con ${platos(cuantos(llega))}.</p><div><button class="chico" data-a="junta">Juntarla con la mía</button><button class="chico" data-a="cambia">Usar solo esa</button><button class="chico" data-a="deja">Dejar la mía</button></div></div>` : '')
    + (n ? `<ul class="items">${lineas().map((l) => `<li><span><b>${esc(l.p.n)}</b><small>${l.o ? esc(l.o) + ', ' : ''}${sol(l.pr)}</small></span>${paso(l.k, l.q, l.p.n)}<strong>${sol(l.pr * l.q)}</strong></li>`).join('')}</ul>
    <p class="total"><span>Total</span><span>${sol(total())}</span></p>
    <div class="entre"><span>¿Entre cuántos?</span><span class="paso"><button data-a="gente" data-k="-1" aria-label="Una persona menos">−</button><b>${P.entre}</b><button data-a="gente" data-k="1" aria-label="Una persona más">+</button></span><output>${cada()}</output></div>
    <a class="familia" id="familia" target="_blank" rel="noopener" href="${esc('https://wa.me/?text=' + encodeURIComponent(textoMesa()))}">Pasar la mesa a mi familia</a>
    <p class="chica">Les llega esta misma mesa por WhatsApp para que cada uno agregue lo suyo.</p>
    <form id="datos" novalidate><h3>Pedir al restaurante</h3><fieldset><legend>¿Cómo lo quieres?</legend><div class="ops">${radios('f-modo', 'modo', ['Delivery', 'Recojo', LUGAR], P.modo)}</div></fieldset>
    ${env ? '<p class="chica">El costo del envío te lo confirma el restaurante.</p>' : ''}
    <label for="f-nombre">Tu nombre<input id="f-nombre" name="nombre" autocomplete="name" value="${esc(P.nombre)}"></label>
    ${env ? `<label for="f-dir">Dirección y referencia<input id="f-dir" name="dir" autocomplete="street-address" value="${esc(P.dir)}"></label>` : ''}
    <label for="f-hora">${loc ? 'Día, hora y cuántos son' : 'Hora (opcional)'}<input id="f-hora" name="hora" placeholder="${loc ? 'Domingo 1 p. m., 6 personas' : 'Lo antes posible'}" value="${esc(P.hora)}"></label>
    <fieldset><legend>¿Cómo pagas?</legend><div class="ops">${radios('f-pago', 'pago', ['Yape', 'Efectivo', 'Tarjeta', 'Transferencia'], P.pago)}</div></fieldset>
    <label for="f-nota">Algo más (opcional)<textarea id="f-nota" name="nota" rows="2" placeholder="Sin rocoto, con cubiertos">${esc(P.nota)}</textarea></label>
    <p class="error" id="error" role="alert"></p>
    <a class="btn enviar" id="enviar" target="_blank" rel="noopener" href="${esc(enlace(mensaje()))}">Enviar por WhatsApp</a>
    <p class="chica">Se abre WhatsApp con el pedido escrito. Envíalo ahí y espera la confirmación.</p>
    <button type="button" class="vaciar" data-a="vaciar">Levantar la mesa</button></form>` : '');
  nuevo = ''; hoja.scrollTop = y; if (foco?.startsWith('f-')) document.getElementById(foco)?.focus({ preventScroll: true });
  const b = $('#barra'); b.hidden = !n; b.innerHTML = `<span class="pila">${lineas().slice(-3).map((l) => foto(l.p, l.o)).join('')}</span><span>Ver mi mesa (${n})</span><strong>${sol(total())}</strong>`;
  if (!n && !llega) abre(false);
}
function abre(si) { $('#pedido').classList.toggle('abierto', si); document.body.classList.toggle('quieto', si); }
let reloj;
function avisa(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ver'), 2600); }
function cambia(k, d) {
  const q = (P.items[k] || 0) + d, p = TODOS[k.split('|')[0]], f = document.getElementById(p.id);
  if (q < 1) delete P.items[k]; else P.items[k] = Math.min(q, 50);
  if (d > 0) nuevo = k;
  guarda(); if (f) $('.abajo', f).innerHTML = pie(p); pintaPedido(); if (d > 0 && q === 1 && MOVIL.matches) avisa(`${p.n}, servido en tu mesa`);
}
const otra = (r) => { P.items = r; llega = null; guarda(); pintaCarta(); pintaPedido(); mira(); };
const A = {
  mas: (d) => cambia(d.k, 1), menos: (d) => cambia(d.k, -1), cerrar: () => abre(false),
  gente(d) { P.entre = Math.min(40, Math.max(1, P.entre + +d.k)); guarda(); pintaPedido(); },
  junta() { const r = { ...P.items }; for (const k in llega) r[k] = Math.min(50, (r[k] || 0) + llega[k]); otra(r); },
  cambia: () => otra(llega), deja() { llega = null; pintaPedido(); },
  vaciar() { otra({}); avisa('Mesa levantada'); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b) {
    const { a, k } = b.dataset, z = b.closest('.hoja') ? '.hoja' : '#platos'; A[a](b.dataset);
    if (['mas', 'menos', 'gente'].includes(a)) { const bs = [...document.querySelectorAll(`${z} [data-k]`)].filter((x) => x.dataset.k === k); (bs.find((x) => x.dataset.a === a) || bs[0])?.focus({ preventScroll: true }); }
    return;
  }
  if (e.target.id === 'pedido') return abre(false);
  if (e.target.id !== 'enviar') return;
  const falta = !P.nombre.trim() ? ['nombre', 'Escribe tu nombre para el pedido.'] : P.modo === 'Delivery' && !P.dir.trim() ? ['dir', 'Escribe la dirección para el delivery.'] : P.modo === LUGAR && !P.hora.trim() ? ['hora', 'Dinos el día, la hora y cuántos son.'] : null;
  $('#error').textContent = falta ? falta[1] : '';
  if (falta) { e.preventDefault(); $('#f-' + falta[0]).focus(); } else e.target.href = enlace(mensaje());
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { V.q = t.value; pintaCarta(); mira(); }
  else if (t.closest('#platos')) { const p = TODOS[t.name], f = document.getElementById(p.id); V.elige[p.id] = t.value; $('.abajo', f).innerHTML = pie(p); $('.loza', f).outerHTML = foto(p, t.value); }
  else if (t.closest('#datos')) { P[t.name] = t.value; guarda(); if (t.name === 'modo') pintaPedido(); else { $('#error').textContent = ''; $('#enviar').href = enlace(mensaje()); } }
});
document.addEventListener('submit', (e) => { e.preventDefault(); $('#enviar').click(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abre(false); });
$('#barra').addEventListener('click', () => { abre(true); $('.cerrar').focus(); });
addEventListener('hashchange', recibe);
MOVIL.addEventListener('change', () => { abre(false); pintaPedido(); });

/* Marca la categoría que se está leyendo */
$('#cats').innerHTML = CARTA.map((c) => `<a href="#${c.id}">${c.nombre}</a>`).join('');
$('#cats').addEventListener('click', () => { if (V.q) { V.q = $('#q').value = ''; pintaCarta(); mira(); } });
let ojo;
function mira() {
  const f = $('#cats'); ojo?.disconnect();
  ojo = new IntersectionObserver((es) => {
    const v = es.find((e) => e.isIntersecting); if (!v) return;
    for (const a of f.children) if (a.hash === '#' + v.target.id) { a.setAttribute('aria-current', 'true'); f.scrollTo({ left: a.offsetLeft - f.offsetLeft - f.clientWidth / 2 + a.offsetWidth / 2 }); } else a.removeAttribute('aria-current');
  }, { rootMargin: '-25% 0px -70%' });
  document.querySelectorAll('#platos section').forEach((s) => ojo.observe(s));
}

$('#abuela').innerHTML = ABUELA;
$('#dir').textContent = LOCAL.direccion; $('#tel').textContent = LOCAL.telefono;
for (const [id, href] of [['mapa', LOCAL.mapa], ['wa', enlace('Hola, quiero hacer una consulta.')], ['reserva', enlace('Hola, quiero reservar una mesa. Somos ___ personas, para el día ___ a las ___.')]]) Object.assign($('#' + id), { href, target: '_blank', rel: 'noopener' });
pintaCarta(); pintaPedido(); mira(); recibe();
}

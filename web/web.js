/* Carta, pedido y mensaje de WhatsApp */
{
const $ = (s, r = document) => r.querySelector(s), esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sol = (n) => 'S/ ' + n.toFixed(2), CLAVE = 'legado-web-pedido';
const llano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const TODOS = {}; for (const c of CARTA) c.platos.forEach((p, i) => { p.id = c.id + '-' + i; p.cat = c; TODOS[p.id] = p; });
const V = { cat: '', q: '', elige: {} };
/* items: clave "plato|opción" y su cantidad. Se guarda solo en el navegador del cliente. */
let P = { items: {}, modo: 'Delivery', nombre: '', dir: '', hora: '', pago: 'Yape', nota: '' };

const opciones = (p) => p.t ? p.t.map((x) => x[0]) : p.o || [];
const elegida = (p) => V.elige[p.id] ?? opciones(p)[0] ?? '';
const precio = (p, o) => p.t ? p.t.find((x) => x[0] === o)[1] : p.p;
function linea(k) { const [id, o] = k.split('|'), p = TODOS[id]; if (!p || (opciones(p).length ? !opciones(p).includes(o) : o)) return null; return { k, p, o, pr: precio(p, o), q: P.items[k] }; }
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.items) P = { ...P, ...g }; } catch {}
for (const k in P.items) if (!linea(k)) delete P.items[k];
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch {} };
const lineas = () => Object.keys(P.items).map(linea);
const total = () => lineas().reduce((s, l) => s + l.pr * l.q, 0), cuantos = () => lineas().reduce((s, l) => s + l.q, 0);

const paso = (k, q, n) => `<span class="paso"><button data-a="menos" data-k="${esc(k)}" aria-label="Quitar uno de ${esc(n)}">−</button><b>${q}</b><button data-a="mas" data-k="${esc(k)}" aria-label="Agregar uno de ${esc(n)}">+</button></span>`;
const pie = (p) => { const o = elegida(p), k = p.id + '|' + o, q = P.items[k]; return `<span class="precio">${sol(precio(p, o))}</span>${q ? paso(k, q, p.n) : `<button class="mas" data-a="mas" data-k="${esc(k)}" aria-label="Agregar ${esc(p.n)}">Agregar</button>`}`; };
const radios = (id, nm, vs, v) => vs.map((x, i) => `<label><input type="radio" id="${id}${i}" name="${nm}" value="${esc(x)}" ${x === v ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('');
const ficha = (p) => `<article class="plato" id="${p.id}"><div class="foto" style="--c:${p.cat.color}">${dibujo(p.f)}</div><div class="cuerpo"><h3>${esc(p.n)}</h3>${p.d ? `<p>${esc(p.d)}</p>` : ''}${opciones(p).length ? `<div class="ops" role="radiogroup" aria-label="Opciones de ${esc(p.n)}">${radios(p.id + '-o', p.id, opciones(p), elegida(p))}</div>` : ''}<div class="abajo">${pie(p)}</div></div></article>`;

function pintaCarta() {
  const q = llano(V.q.trim());
  $('#cats').innerHTML = [{ id: '', nombre: 'Toda la carta' }, ...CARTA].map((c) => `<button data-a="cat" data-k="${c.id}" aria-pressed="${!q && V.cat === c.id}">${c.nombre}</button>`).join('');
  const s = CARTA.filter((c) => q || !V.cat || c.id === V.cat).map((c) => [c, c.platos.filter((p) => !q || llano([p.n, p.d || '', c.nombre, ...opciones(p)].join(' ')).includes(q))]).filter((x) => x[1].length);
  $('#platos').innerHTML = s.map(([c, ps]) => `<section><h2>${c.nombre}</h2>${c.nota ? `<p>${c.nota}</p>` : ''}<div class="rejilla">${ps.map(ficha).join('')}</div></section>`).join('') || '<p class="vacio">No encontramos ese plato. Prueba con otra palabra.</p>';
}

const LUGAR = 'Comer en el local';
function mensaje() {
  const m = [`*Pedido para ${LOCAL.nombre}*`, '', ...lineas().map((l) => `${l.q} x ${l.p.n}${l.o ? ` (${l.o})` : ''}: ${sol(l.pr * l.q)}`), '', `*Total: ${sol(total())}*${P.modo === 'Delivery' ? ' (sin el envío)' : ''}`, '', `Nombre: ${P.nombre.trim()}`, `Para: ${P.modo}`];
  if (P.modo === 'Delivery') m.push(`Dirección: ${P.dir.trim()}`);
  if (P.hora.trim()) m.push(`Hora: ${P.hora.trim()}`);
  m.push(`Pago: ${P.pago}`);
  if (P.nota.trim()) m.push(`Nota: ${P.nota.trim()}`);
  return m.join('\n');
}
const enlace = (t) => `https://wa.me/${LOCAL.whatsapp}?text=${encodeURIComponent(t)}`;

function pintaPedido() {
  const n = cuantos(), foco = document.activeElement?.id, pap = $('.papel'), y = pap.scrollTop, env = P.modo === 'Delivery', loc = P.modo === LUGAR;
  pap.innerHTML = `<h2>Tu pedido<button class="cerrar" data-a="cerrar" aria-label="Cerrar el pedido">×</button></h2>` + (n ? `<ul>${lineas().map((l) => `<li><span><b>${esc(l.p.n)}</b><small>${l.o ? esc(l.o) + ', ' : ''}${sol(l.pr)} c/u</small></span>${paso(l.k, l.q, l.p.n)}<span></span><strong>${sol(l.pr * l.q)}</strong></li>`).join('')}</ul>
    <p class="total"><span>Total</span><span>${sol(total())}</span></p>
    <form id="datos" novalidate><fieldset><legend>¿Cómo lo quieres?</legend><div class="ops">${radios('f-modo', 'modo', ['Delivery', 'Recojo', LUGAR], P.modo)}</div></fieldset>
    ${env ? '<p class="chica">El costo del envío te lo confirma el restaurante.</p>' : ''}
    <label for="f-nombre">Tu nombre<input id="f-nombre" name="nombre" autocomplete="name" value="${esc(P.nombre)}"></label>
    ${env ? `<label for="f-dir">Dirección y referencia<input id="f-dir" name="dir" autocomplete="street-address" value="${esc(P.dir)}"></label>` : ''}
    <label for="f-hora">${loc ? 'Día, hora y cuántos son' : 'Hora (opcional)'}<input id="f-hora" name="hora" placeholder="${loc ? 'Domingo 1 p. m., 6 personas' : 'Lo antes posible'}" value="${esc(P.hora)}"></label>
    <fieldset><legend>¿Cómo pagas?</legend><div class="ops">${radios('f-pago', 'pago', ['Yape', 'Efectivo', 'Tarjeta', 'Transferencia'], P.pago)}</div></fieldset>
    <label for="f-nota">Algo más (opcional)<textarea id="f-nota" name="nota" rows="2" placeholder="Sin rocoto, con cubiertos">${esc(P.nota)}</textarea></label>
    <p class="error" id="error" role="alert"></p>
    <a class="btn enviar" id="enviar" target="_blank" rel="noopener" href="${esc(enlace(mensaje()))}">Enviar por WhatsApp</a>
    <p class="chica">Se abre WhatsApp con el pedido escrito. Envíalo ahí y espera la confirmación.</p>
    <button type="button" class="vaciar" data-a="vaciar">Vaciar el pedido</button></form>` : '<p class="nada">Todavía no eliges nada. Toca Agregar en los platos que se te antojen.</p>');
  pap.scrollTop = y; if (foco?.startsWith('f-')) document.getElementById(foco)?.focus({ preventScroll: true });
  const b = $('#barra'); b.hidden = !n; b.innerHTML = `<span>Ver pedido (${n})</span><span>${sol(total())}</span>`;
  if (!n) abre(false);
}
function abre(si) { $('#pedido').classList.toggle('abierto', si); document.body.classList.toggle('quieto', si); }
let reloj;
const avisa = (t) => { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ver'), 1900); };
function cambia(k, d) {
  const q = (P.items[k] || 0) + d, p = TODOS[k.split('|')[0]], f = document.getElementById(p.id);
  if (q < 1) delete P.items[k]; else P.items[k] = Math.min(q, 50);
  guarda(); if (f) $('.abajo', f).innerHTML = pie(p); pintaPedido(); if (d > 0 && q === 1) avisa(`${p.n} agregado`);
}
const A = {
  cat(d) {
    V.cat = d.k; V.q = $('#q').value = ''; pintaCarta(); const f = $('#cats'), b = $('[aria-pressed=true]', f); b.focus({ preventScroll: true });
    f.scrollLeft = b.offsetLeft - f.offsetLeft - f.clientWidth / 2 + b.offsetWidth / 2;
    const y = $('main').offsetTop - f.offsetHeight; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' });
  },
  mas: (d) => cambia(d.k, 1), menos: (d) => cambia(d.k, -1), cerrar: () => abre(false),
  vaciar() { P.items = {}; guarda(); pintaCarta(); pintaPedido(); avisa('Pedido vacío'); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b) {
    const { a, k } = b.dataset, z = b.closest('.papel') ? '.papel' : '#platos'; A[a](b.dataset);
    if (a === 'mas' || a === 'menos') { const bs = [...document.querySelectorAll(`${z} [data-k]`)].filter((x) => x.dataset.k === k); (bs.find((x) => x.dataset.a === a) || bs[0])?.focus({ preventScroll: true }); }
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
  if (t.id === 'q') { V.q = t.value; pintaCarta(); } else if (t.closest('#platos')) { V.elige[t.name] = t.value; $('.abajo', document.getElementById(t.name)).innerHTML = pie(TODOS[t.name]); } else if (t.closest('#datos')) { P[t.name] = t.value; guarda(); if (t.name === 'modo') pintaPedido(); else { $('#error').textContent = ''; $('#enviar').href = enlace(mensaje()); } }
});
document.addEventListener('submit', (e) => { e.preventDefault(); $('#enviar').click(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abre(false); });
$('#barra').addEventListener('click', () => { abre(true); $('.cerrar').focus(); });
/* Al exportar la página sale la carta completa, no solo la categoría abierta */
addEventListener('claude:export', (e) => e.detail.setRows('#platos', CARTA.flatMap((c) => c.platos.map((p) => ({ Categoría: c.nombre, Plato: p.n, Descripción: p.d || '', Precio: p.t ? p.t.map(([o, x]) => `${o} ${sol(x)}`).join(', ') : sol(p.p), Opciones: (p.o || []).join(', ') })))));

$('#abuela').innerHTML = ABUELA;
$('#mesa').innerHTML = [['americano', 'left:-4%;top:-9%'], ['cuy', 'right:-3%;top:-11%'], ['chancho', 'left:3%;bottom:-15%'], ['rocoto', 'right:1%;bottom:-13%']].map(([k, s]) => `<div style="${s}">${dibujo(k)}</div>`).join('') + ['left:26%;top:5%', 'right:26%;bottom:6%'].map((s) => `<div class="v" style="${s}">${VASO}</div>`).join('');
$('#dir').innerHTML = `${esc(LOCAL.direccion)}<br>${esc(LOCAL.referencia)}`; $('#tel').textContent = LOCAL.telefono;
for (const [id, href] of [['mapa', LOCAL.mapa], ['wa', enlace('Hola, quiero hacer una consulta.')]]) Object.assign($('#' + id), { href, target: '_blank', rel: 'noopener' });
pintaCarta(); pintaPedido();
}

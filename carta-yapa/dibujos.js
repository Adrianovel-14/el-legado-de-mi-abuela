/* La marca, los íconos y los vasos. El vaso es el mismo para las bebidas y para la yapa: cambia de tamaño, color y nivel. */
const MARCA = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M28 52c-6 10-9 24-5 40l9-1c-3-13-2-25 4-35z" fill="#cfc6bb"/><path d="M72 52c6 10 9 24 5 40l-9-1c3-13 2-25-4-35z" fill="#cfc6bb"/><path d="M24 66l9 3M22 76l9 2M22 86l9 1M76 66l-9 3M78 76l-9 2M78 86l-9 1" stroke="#978b7d" stroke-width="2"/><path d="M34 78h32l8 22H26z" fill="#b02a1c"/><path d="M42 78h16l-8 12z" fill="#fffefb"/><ellipse cx="50" cy="59" rx="20" ry="22" fill="#c98a5c"/><path d="M50 37c14 0 20 9 20 22-3-9-9-13-20-15-11 2-17 6-20 15 0-13 6-22 20-22z" fill="#cfc6bb"/><path d="M38 59q4-4 8 0M54 59q4-4 8 0M44 69q6 6 12 0" fill="none" stroke="#4a2c18" stroke-width="2.4" stroke-linecap="round"/><circle cx="37" cy="67" r="3.4" fill="#b8643f"/><circle cx="63" cy="67" r="3.4" fill="#b8643f"/><ellipse cx="50" cy="40" rx="46" ry="10" fill="#c79a4b"/><ellipse cx="50" cy="37.5" rx="46" ry="9.5" fill="#f0cf85"/><path d="M29 36c0-22 6-31 21-31s21 9 21 31c-9 5-33 5-42 0z" fill="#f5dc9c"/><path d="M58 6c9 3 13 12 13 30-4 2-8 3-13 3z" fill="#dfb866"/><path d="M29 28c10 5 32 5 42 0v9c-10 5-32 5-42 0z" fill="#4a2c18"/></svg>';

const trazo = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICONO = { mas: trazo('M12 5v14M5 12h14'), menos: trazo('M5 12h14'), cerrar: trazo('M6 6l12 12M18 6 6 18'), lupa: trazo('M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21'), otra: trazo('M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5'), listo: trazo('M5 12.500l4.500 4.500L19 7.500') };

const OLA = 'M-100 0q12.500-5 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0V170H-100z';
let nVaso = 0;
/* nivel: de 0 a 1. marcas: rayas que dividen el vaso (los pedidos de la yapa). tipo: vaso, jarra o copa */
function vaso({ nivel = .8, color = BEBIDA.chicha, marcas = 0, tipo = 'vaso' } = {}) {
  const id = 'v' + ++nVaso, [liq, esp] = color, f = {
    vaso: { d: 'M10 6 20 138q.6 6 7 6h46q6.400 0 7-6L90 6z', y0: 138, y1: 14, asa: '' },
    jarra: { d: 'M18 8c0 26-10 34-10 66 0 38 8 62 14 68 2 2 4 2 7 2h42c3 0 5 0 7-2 6-6 14-30 14-68 0-32-10-40-10-66z', y0: 140, y1: 22, asa: '<path d="M86 40c30-8 38 12 32 38-4 20-16 32-30 34" fill="none" stroke="#d9b3bf" stroke-width="9" stroke-linecap="round"/>' },
    copa: { d: 'M22 6c-6 40 2 72 28 74 26-2 34-34 28-74z', y0: 80, y1: 16, asa: '<path d="M50 78v56M28 140q22-8 44 0" fill="none" stroke="#d9b3bf" stroke-width="6" stroke-linecap="round"/>' },
  }[tipo], alto = f.y0 - f.y1, y = f.y0 - alto * nivel;
  const rayas = marcas ? Array.from({ length: marcas - 1 }, (_, i) => { const r = f.y0 - alto * (i + 1) / marcas; return `<path d="M${tipo === 'vaso' ? 62 : 66} ${r.toFixed(1)}h40" stroke="#dba7b8" stroke-width="2.5"/>`; }).join('') : '';
  return `<svg class="vaso ${tipo}" viewBox="0 0 ${tipo === 'jarra' ? 126 : 100} 148" aria-hidden="true"><clipPath id="${id}"><path d="${f.d}"/></clipPath>${f.asa}<path d="${f.d}" fill="#fff" stroke="#c995a6" stroke-width="2.5"/><g clip-path="url(#${id})"><g class="nivel" style="transform:translateY(${y.toFixed(1)}px)"><path class="ola" d="${OLA}" fill="${esp}" transform="translate(0 -7)"/><path class="ola dos" d="${OLA}" fill="${liq}"/></g>${rayas}<path d="M${tipo === 'jarra' ? 20 : 24} 0 32 150" stroke="#fff" stroke-opacity=".28" stroke-width="7"/></g></svg>`;
}

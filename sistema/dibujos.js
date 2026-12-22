/* Ilustraciones propias en SVG: marca provisional, platos por categoría, botellas y paisaje. */

const MARCA = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <path d="M28 52c-6 10-9 24-5 40l9-1c-3-13-2-25 4-35z" fill="#cfc6bb"/><path d="M72 52c6 10 9 24 5 40l-9-1c3-13 2-25-4-35z" fill="#cfc6bb"/>
  <path d="M24 66l9 3M22 76l9 2M22 86l9 1M76 66l-9 3M78 76l-9 2M78 86l-9 1" stroke="#978b7d" stroke-width="2"/>
  <path d="M34 78h32l8 22H26z" fill="#b02a1c"/><path d="M42 78h16l-8 12z" fill="#fffefb"/>
  <ellipse cx="50" cy="59" rx="20" ry="22" fill="#c98a5c"/><path d="M50 37c14 0 20 9 20 22-3-9-9-13-20-15-11 2-17 6-20 15 0-13 6-22 20-22z" fill="#cfc6bb"/>
  <path d="M38 59q4-4 8 0M54 59q4-4 8 0M44 69q6 6 12 0" fill="none" stroke="#4a2c18" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="37" cy="67" r="3.4" fill="#b8643f"/><circle cx="63" cy="67" r="3.4" fill="#b8643f"/>
  <ellipse cx="50" cy="40" rx="46" ry="10" fill="#c79a4b"/><ellipse cx="50" cy="37.5" rx="46" ry="9.5" fill="#f0cf85"/>
  <path d="M29 36c0-22 6-31 21-31s21 9 21 31c-9 5-33 5-42 0z" fill="#f5dc9c"/><path d="M58 6c9 3 13 12 13 30-4 2-8 3-13 3z" fill="#dfb866"/>
  <path d="M29 28c10 5 32 5 42 0v9c-10 5-32 5-42 0z" fill="#4a2c18"/></svg>`;

const plato = (c) => `<ellipse cx="50" cy="66" rx="42" ry="15" fill="#0002"/><ellipse cx="50" cy="60" rx="42" ry="17" fill="#fffefb"/><ellipse cx="50" cy="58" rx="31" ry="11" fill="#eadfce"/>${c}`;
const DIB = {
  Entradas: plato(`<path d="M24 57c5-15 17-20 27-19 13 0 22 8 25 19-12 8-40 8-52 0z" fill="#e5a823"/><circle cx="38" cy="50" r="5" fill="#fffefb"/><circle cx="60" cy="52" r="5" fill="#fffefb"/><path d="M44 42l8 10M64 43l-7 6" stroke="#4f6b2a" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="55" r="4" fill="#4a1c2c"/>`),
  Fondos: plato(`<path d="M30 56c-4-20 6-30 18-30s22 10 18 30c-8 6-28 6-36 0z" fill="#b02a1c"/><path d="M56 28c8 5 12 14 10 28-4 3-8 4-12 4 5-10 6-20 2-32z" fill="#8a1d12"/><path d="M36 33c6-6 19-6 24 0l-4 5c-5-3-11-3-16 0z" fill="#f3d58c"/><path d="M48 27c-1-6 1-9 6-11" stroke="#4f6b2a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M66 58l4-13 14 2 1 9c-5 4-13 5-19 2z" fill="#e8b34b"/>`),
  Chupes: `<ellipse cx="50" cy="83" rx="34" ry="7" fill="#0002"/><path d="M12 48h76c0 24-14 36-38 36S12 72 12 48z" fill="#8b4a26"/><path d="M62 82c16-4 26-15 26-34H74c0 16-4 26-12 34z" fill="#6d3519"/><ellipse cx="50" cy="48" rx="38" ry="11" fill="#a65c32"/><ellipse cx="50" cy="48" rx="32" ry="8" fill="#e98a3a"/><path d="M34 46c4-8 15-8 18-1-5-2-9-1-12 4z" fill="#c43a1f"/><circle cx="62" cy="48" r="4" fill="#fffefb"/><path d="M38 32c-5-7 5-9 0-17M54 32c-5-7 5-9 0-17" stroke="#fffefb" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  Fritos: plato(`<path d="M22 56c2-16 16-26 30-22 10 3 13 12 8 20-6 9-30 10-38 2z" fill="#9c5220"/><path d="M28 50c5-8 13-12 22-10" stroke="#d48a45" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M57 42l18-13" stroke="#f4ead9" stroke-width="7" stroke-linecap="round"/><circle cx="77" cy="26" r="5" fill="#f4ead9"/><path d="M60 58c3-9 16-9 20-1-4 5-15 6-20 1z" fill="#e8c26a"/>`),
  Guarniciones: plato(`<path d="M26 56c2-14 12-20 24-20s22 6 24 20c-10 7-38 7-48 0z" fill="#f7e6b5"/><g fill="#e5a823"><circle cx="38" cy="48" r="4"/><circle cx="48" cy="43" r="4"/><circle cx="58" cy="48" r="4"/><circle cx="48" cy="54" r="4"/><circle cx="66" cy="54" r="4"/></g>`),
  Postres: `<ellipse cx="50" cy="86" rx="22" ry="5" fill="#0002"/><path d="M47 60h6v20h-6z" fill="#e6ddcf"/><ellipse cx="50" cy="82" rx="18" ry="5" fill="#fffefb"/><circle cx="39" cy="35" r="12" fill="#fbf0cf"/><circle cx="61" cy="35" r="12" fill="#f3e2b0"/><circle cx="50" cy="25" r="12" fill="#fff8e2"/><path d="M42 20l6 6M55 17l4 7M35 30l5 4M60 30l5 4" stroke="#a0531f" stroke-width="2.5" stroke-linecap="round"/><path d="M24 40h52c0 16-10 24-26 24S24 56 24 40z" fill="#fffefb"/>`,
  Refrescos: `<ellipse cx="50" cy="88" rx="24" ry="5" fill="#0002"/><path d="M28 18h44l-6 70H34z" fill="#fffefb"/><path d="M30.5 34h39l-5 51H35z" fill="#7a2140"/><path d="M58 34h11.5l-5 51H56z" fill="#5c1530"/><ellipse cx="50" cy="34" rx="19.5" ry="5" fill="#e6a9b8"/>`,
  Cervezas: `<ellipse cx="50" cy="93" rx="17" ry="4" fill="#0002"/><path d="M43 8h14v20c0 6 8 9 8 20v40c0 3-2 5-5 5H40c-3 0-5-2-5-5V48c0-11 8-14 8-20z" fill="#8a4a12"/><path d="M57 28c0 6 8 9 8 20v40c0 3-2 5-5 5h-6V28z" fill="#6b350a"/><path d="M42 5h16v7H42z" fill="#e5a823"/><path d="M35 54h30v24H35z" fill="#f7ead0"/><path d="M39 72l8-11 5 6 4-4 5 9z" fill="#b02a1c"/>`,
  Cocteles: `<ellipse cx="50" cy="90" rx="20" ry="5" fill="#0002"/><path d="M47 58h6v28h-6z" fill="#e6ddcf"/><ellipse cx="50" cy="87" rx="17" ry="4" fill="#fffefb"/><path d="M26 22h48c0 24-8 38-24 38S26 46 26 22z" fill="#fffefb"/><path d="M29 32h42c-2 16-9 24-21 24S31 48 29 32z" fill="#e3c95c"/><path d="M27 23h46v10H27z" fill="#fff8e6"/><g fill="#8a3a1c"><circle cx="44" cy="28" r="2.2"/><circle cx="51" cy="27" r="2.2"/><circle cx="58" cy="29" r="2.2"/></g>`,
};
const FONDO = { Combos: '#d6b48a', Entradas: '#d9c08a', Fondos: '#c99b66', Chupes: '#c8a78a', Fritos: '#d2a873', Guarniciones: '#bfc59a', Postres: '#d9b9a0', Refrescos: '#cf9f9f', Cervezas: '#dcb871', Cocteles: '#b3c0a0' };
const dibujo = (cat) => `<svg viewBox="0 0 100 100" aria-hidden="true">${DIB[cat]}</svg>`;

/* Botella con el nivel real de la que está abierta. nivel: 0 a 1 */
function botella(id, forma, color, nivel) {
  const [d, y0, y1] = {
    botella: ['M40 6h20v26c0 9 14 12 14 26v70c0 6-4 9-9 9H35c-5 0-9-3-9-9V58c0-14 14-17 14-26z', 44, 135],
    cerveza: ['M42 6h16v34c0 10 12 14 12 28v60c0 6-3 9-8 9H38c-5 0-8-3-8-9V68c0-14 12-18 12-28z', 30, 135],
    chomba: ['M34 24h32v12c18 8 27 26 27 48 0 30-14 53-29 53H36C21 137 7 114 7 84c0-22 9-40 27-48z', 34, 135],
  }[forma];
  const y = y1 - (y1 - y0) * nivel, barro = forma === 'chomba';
  return `<svg viewBox="0 0 100 140" aria-hidden="true"><clipPath id="b-${id}"><path d="${d}"/></clipPath>
    <g clip-path="url(#b-${id})"><path d="M0 0h100v140H0z" fill="${barro ? '#c98d62' : '#fbf8f1'}"/><path d="M0 ${y}h100v140H0z" fill="${color}"/>
    ${nivel > 0 ? `<path d="M0 ${y}h100v2.5H0z" fill="#fff7"/>` : ''}<path d="M33 0h7v140h-7z" fill="#fff5"/><path d="M66 0h34v140H66z" fill="#0001"/></g>
    <path d="${d}" fill="none" stroke="#4a2c18" stroke-width="2.5"/>${barro ? '<path d="M30 22h40v7H30z" fill="#8b4a26"/>' : '<path d="M39 2h22v10H39z" fill="#4a2c18"/>'}</svg>`;
}

const PAISAJE = `<svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="cielo" x2="0" y2="1"><stop stop-color="#5f9fc4"/><stop offset="1" stop-color="#f3dfbd"/></linearGradient>
  <linearGradient id="monte" x2="0" y2="1"><stop stop-color="#8d6f6a"/><stop offset="1" stop-color="#c99f7d"/></linearGradient></defs>
  <path d="M0 0h800v900H0z" fill="url(#cielo)"/>
  <path d="M-40 590l90-90 50 20 60-60 60 40 50-30 90 70 100 70z" fill="#b99a94"/><path d="M160 460l60 40 50-30 30 24-40 6-40-10-30 20z" fill="#f4efe9"/>
  <path d="M560 610c70-60 120-90 160-80l100 30v80z" fill="#c4a79b"/>
  <path d="M110 640C250 590 340 470 400 406c14-12 44-12 58 0 62 66 160 200 290 244z" fill="url(#monte)"/>
  <path d="M458 406c62 66 160 200 290 244H520c-20-90-50-170-62-244z" fill="#6f5150" opacity=".45"/>
  <path d="M400 406c14-12 44-12 58 0l40 46-22-6-14 26-18-22-20 30-18-28-24 16-16-12z" fill="#fbf7f1"/>
  <path d="M0 620c160-40 300-20 420 0s260 10 380-20v300H0z" fill="#8fa253"/>
  <path d="M0 655c180-30 320 0 460 10s240-10 340-30v265H0z" fill="#73893f"/>
  <path d="M0 700c200-40 340 0 500 14s220-10 300-24v210H0z" fill="#a6ad54"/>
  <path d="M0 748c200-36 380 0 520 14s200-6 280-20v158H0z" fill="#5d7534"/>
  <path d="M0 804c220-30 400 4 540 12s180-4 260-14v98H0z" fill="#46602a"/>
  <g fill="none" stroke="#e9dfc4" stroke-width="5" opacity=".75"><path d="M0 655c180-30 320 0 460 10s240-10 340-30M0 700c200-40 340 0 500 14s220-10 300-24M0 748c200-36 380 0 520 14s200-6 280-20M0 804c220-30 400 4 540 12s180-4 260-14"/></g>
  <g fill="#3c5426"><path d="M92 710c-20-60-8-130 10-168 18 40 28 108 8 168zM140 722c-16-46-6-96 8-126 14 32 22 82 6 126zM704 700c-16-50-6-110 10-142 15 34 22 92 6 142z"/></g></svg>`;

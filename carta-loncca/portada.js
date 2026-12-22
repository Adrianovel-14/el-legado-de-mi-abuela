/* Arma el plato de la portada con un video corto. Si algo falla o demora, sale la foto de siempre. */
(() => {
  const foto = document.querySelector('.plato-grande');
  if (!document.documentElement.classList.contains('arma')) return;
  const muestra = () => { foto.classList.remove('espera'); foto.classList.add('listo'); };
  // sin plato a la vista (cliente que vuelve en celular, enlace a una categoría) o con ahorro de datos no se baja nada
  if (!foto.offsetWidth || foto.getBoundingClientRect().bottom < 80 || document.querySelector('dialog:modal') || navigator.connection?.saveData) return muestra();
  const celular = matchMedia('(max-width:760px)'), v = document.createElement('video');
  Object.assign(v, { className: 'armado', muted: true, playsInline: true, preload: 'auto', disableRemotePlayback: true, width: celular.matches ? 936 : 1060, height: celular.matches ? 804 : 920 });
  v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
  let reloj, fin = false;
  const termina = () => {
    if (fin) return; fin = true; clearTimeout(reloj); muestra();
    foto.addEventListener('animationend', () => { v.classList.add('sale'); setTimeout(() => { v.remove(); v.removeAttribute('src'); v.load(); }, 400); }, { once: true });
  };
  const espera = (ms) => { clearTimeout(reloj); if (!fin) reloj = setTimeout(termina, ms); };
  v.addEventListener('playing', () => { v.classList.add('va'); espera((v.duration - v.currentTime) * 1000 + 1500); });
  v.addEventListener('waiting', () => espera(1500));
  v.addEventListener('ended', termina); v.addEventListener('error', termina);
  celular.addEventListener('change', termina, { once: true });
  foto.classList.add('espera'); foto.before(v); espera(3000);
  v.src = `plato/armado-${celular.matches ? 'alta' : 'ancha'}.mp4`; v.play().catch(termina);
})();

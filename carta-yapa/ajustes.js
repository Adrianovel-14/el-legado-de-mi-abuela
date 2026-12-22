/* Lo que se puede cambiar sin tocar el código. Los platos, precios y datos del local están en ../web/carta.js */

/* La yapa: premio para el cliente que vuelve. PROPUESTA: el dueño confirma cada cuántos pedidos y qué se regala.
   activa: false la quita de toda la carta. */
const YAPA = { activa: true, cada: 5, premio: 'una jarra de chicha de guiñapo' };

/* Fotos en fotos/ (4:3, 960 x 720) y fotos/chicas/ (cuadrada, 300 x 300), con el nombre de la clave f del plato.
   El plato que no está en la lista se muestra sin foto. Para poner una: agrega los dos archivos y su clave aquí. */
const CON_FOTO = ['doble', 'pato', 'lechon', 'choclo', 'torrejitas', 'pastelpapa', 'tallarin', 'locro', 'estofado', 'rocoto', 'chancho', 'costillar', 'malaya', 'pollo', 'ubre', 'cuy', 'patita', 'senca', 'chcerdo', 'chres', 'plancha'];
const FOTO_DE = { senca: 'zarza' };
/* Fotos chicas que solo se usan en la mesa servida */
const EN_MESA = { americano: 'americano', picante: 'picante', triple: 'triple', patita2: 'patita', mixta: 'patita', chzarza: 'chancho' };

/* El plato que abre cada categoría, en grande */
const PRINCIPAL = { guisos: 'rocoto', chicharrones: 'cuy', zarzas: 'patita', chuletas: 'chcerdo' };

/* Los surtidos se comparan por lo que traen, según la descripción de la carta */
const TROZOS = [['t-rocoto', 'Rocoto relleno'], ['t-pastel', 'Pastel de papa'], ['t-estofado', 'Estofado'], ['t-guiso', 'Guiso del día'], ['t-chicharron', 'Chicharrón'], ['t-zarza', 'Zarza de patitas']];
const SURTIDOS = {
  americano: { trae: [1, 1, 1, 1, 1, 1], con: 'Con arroz, choclo y torrejitas' },
  picante: { trae: [0, 0, 1, 1, 1, 1], con: 'Con arroz, choclo y torrejita' },
  triple: { trae: [1, 1, 0, 0, 1, 1], con: 'Con camote y canchita' },
  doble: { trae: [1, 1, 0, 0, 1, 0], con: 'Con camote, canchita y zarza criolla' },
};

/* "La abuela te arma la mesa": de dónde escoge según el antojo (claves f) */
const ANTOJOS = [
  ['De todo', ['americano', 'chancho', 'rocoto', 'pato', 'triple', 'cuy', 'estofado', 'doble', 'costillar', 'locro']],
  ['Crocante', ['chancho', 'cuy', 'costillar', 'malaya', 'chpollo', 'pollo', 'ubre']],
  ['De olla', ['rocoto', 'estofado', 'locro', 'pato', 'pastelpapa', 'tallarin']],
  ['Parrilla', ['chcerdo', 'chres', 'plancha', 'costillar']],
];
const PARA_PICAR = ['escribano', 'choclo', 'torrejitas', 'habas'];

/* Color de cada bebida: [líquido, espuma] */
const BEBIDA = {
  chicha: ['#6a1a3f', '#e8a9bd'], limonada: ['#dfe8a4', '#f6f9dc'], morada: ['#4a1440', '#9a4a86'], 'morada|Maracuyá': ['#e9a53a', '#f8dc9a'], agua: ['#cfe6ee', '#eef8fb'],
  inca: ['#f2c61f', '#fdeea0'], kola: ['#8a1020', '#d98a92'], coca: ['#3a1710', '#a98270'], cerveza: ['#e0a02a', '#fff6e0'], negra: ['#c98a22', '#fff6e0'], 'negra|Negra': ['#2d160c', '#e2c9a4'], trigo: ['#e4b65a', '#fffaf0'],
  vino: ['#6d0d24', '#8f2a40'], pisco: ['#eef0e2', '#fbfcf4'], anis: ['#e4eee6', '#f7fbf8'],
};

/* Datos de muestra de la demo. Carta, precios, personal y ventas son inventados: reemplazar por los reales. */

const CATS = ['Entradas', 'Chupes', 'Fondos', 'Fritos', 'Guarniciones', 'Postres', 'Refrescos', 'Cervezas', 'Cocteles', 'Combos'];
const DE_BARRA = ['Refrescos', 'Cervezas', 'Cocteles'];

/* Insumos de barra. ml: botella que se sirve por medida. und: se vende entera.
   id, nombre, forma, unidad, tamaño, stock (en botellas o unidades), stock ideal, costo por botella, color del líquido */
const INSUMOS = [
  ['pisco', 'Pisco Quebranta', 'botella', 'ml', 750, 3.4, 4, 38, '#e9d9a6'],
  ['acholado', 'Pisco Acholado', 'botella', 'ml', 750, 2.6, 2, 42, '#efe3bd'],
  ['anis', 'Anís Nájar', 'botella', 'ml', 750, 1.3, 3, 36, '#dfe8e2'],
  ['ron', 'Ron rubio', 'botella', 'ml', 750, 2.7, 2, 40, '#c77f2c'],
  ['algarrobina', 'Algarrobina', 'botella', 'ml', 500, 0.4, 1, 18, '#3a1c0c'],
  ['goma', 'Jarabe de goma', 'botella', 'ml', 1000, 2.5, 2, 9, '#f0e2b4'],
  ['limon', 'Zumo de limón', 'botella', 'ml', 1000, 1.2, 2, 14, '#cfd36a'],
  ['maracuya', 'Pulpa de maracuyá', 'botella', 'ml', 1000, 1.7, 1, 16, '#eda31d'],
  ['ginger', 'Ginger ale 1.5 L', 'botella', 'ml', 1500, 4.5, 4, 7, '#d9a94f'],
  ['guinapo', 'Chicha de guiñapo', 'chomba', 'ml', 20000, 1.3, 1, 60, '#7a2140'],
  ['arequipena', 'Arequipeña 620 ml', 'cerveza', 'und', 1, 36, 24, 5.8, '#8a4a12'],
  ['cusquena', 'Cusqueña Dorada 620 ml', 'cerveza', 'und', 1, 14, 24, 6.2, '#a86a1a'],
  ['negra', 'Cusqueña Negra 310 ml', 'cerveza', 'und', 1, 5, 12, 3.6, '#2d160c'],
  ['kola', 'Kola Escocesa 500 ml', 'cerveza', 'und', 1, 22, 18, 1.9, '#b3202c'],
  ['inca', 'Inca Kola 500 ml', 'cerveza', 'und', 1, 30, 24, 2.1, '#f1c21b'],
  ['agua', 'Agua mineral 625 ml', 'cerveza', 'und', 1, 26, 24, 1.3, '#b9dbe6'],
];

/* nombre, categoría, precio, costo, stock (null = se calcula con la receta), receta [[insumo, cantidad]] */
const CARTA = [
  ['Adobo arequipeño', 'Fondos', 30, 12, 24],
  ['Agua mineral', 'Refrescos', 4, 1.3, null, [['agua', 1]]],
  ['Algarrobina', 'Cocteles', 22, 0, null, [['pisco', 60], ['algarrobina', 30], ['goma', 15]]],
  ['Anís Nájar (copa)', 'Cocteles', 12, 0, null, [['anis', 60]]],
  ['Arequipeña 620 ml', 'Cervezas', 13, 5.8, null, [['arequipena', 1]]],
  ['Arroz graneado', 'Guarniciones', 6, 1.5, 60],
  ['Buñuelos con miel', 'Postres', 12, 3.5, 18],
  ['Chaque de tripas', 'Chupes', 26, 9, 12],
  ['Chicha de guiñapo (jarra)', 'Refrescos', 18, 0, null, [['guinapo', 1000]]],
  ['Chicha de guiñapo (vaso)', 'Refrescos', 6, 0, null, [['guinapo', 300]]],
  ['Chicharrón de chancho', 'Fritos', 38, 16, 15],
  ['Chilcano clásico', 'Cocteles', 20, 0, null, [['pisco', 60], ['ginger', 150], ['limon', 15]]],
  ['Chilcano de anís', 'Cocteles', 20, 0, null, [['anis', 60], ['ginger', 150], ['limon', 15]]],
  ['Chupe de camarones', 'Chupes', 52, 24, 9],
  ['Costillar frito', 'Fritos', 45, 19, 11],
  ['Cusqueña Dorada 620 ml', 'Cervezas', 13, 6.2, null, [['cusquena', 1]]],
  ['Cusqueña Negra 310 ml', 'Cervezas', 9, 3.6, null, [['negra', 1]]],
  ['Cuy chactado', 'Fritos', 58, 27, 6],
  ['Ensalada de la chacra', 'Guarniciones', 10, 3, 25],
  ['Escribano', 'Entradas', 14, 4, 20],
  ['Inca Kola 500 ml', 'Refrescos', 6, 2.1, null, [['inca', 1]]],
  ['Kola Escocesa 500 ml', 'Refrescos', 6, 1.9, null, [['kola', 1]]],
  ['Locro de pecho', 'Fondos', 32, 13, 14],
  ['Malaya frita', 'Fritos', 40, 17, 10],
  ['Maracuyá sour', 'Cocteles', 22, 0, null, [['pisco', 60], ['maracuya', 45], ['goma', 25]]],
  ['Mote con queso', 'Guarniciones', 12, 4, 22],
  ['Ocopa arequipeña', 'Entradas', 18, 5.5, 21],
  ['Pastel de papa', 'Guarniciones', 14, 4.5, 16],
  ['Pisco sour', 'Cocteles', 22, 0, null, [['acholado', 75], ['limon', 25], ['goma', 25]]],
  ['Queso helado', 'Postres', 10, 3, 32],
  ['Rocoto relleno con pastel', 'Fondos', 35, 13, 19],
  ['Ron con ginger', 'Cocteles', 20, 0, null, [['ron', 60], ['ginger', 150]]],
  ['Solterito de queso', 'Entradas', 20, 6, 23],
  ['Té piteado', 'Cocteles', 14, 0, null, [['anis', 45], ['limon', 10], ['goma', 15]]],
  ['Trucha frita', 'Fritos', 34, 14, 4],
  ['Zarza de patitas', 'Entradas', 20, 6.5, 13],
];

/* Combos: nombre, precio, [[producto, cantidad]]. Su stock y su costo salen de los productos que traen */
const COMBOS = [
  ['2x1 Pisco sour', 22, [['Pisco sour', 2]]],
  ['Combo Campestre', 48, [['Rocoto relleno con pastel', 1], ['Chicha de guiñapo (vaso)', 1], ['Queso helado', 1]]],
  ['Combo Familiar', 112, [['Chicharrón de chancho', 1], ['Adobo arequipeño', 1], ['Rocoto relleno con pastel', 1], ['Chicha de guiñapo (jarra)', 1]]],
  ['Balde de 6 Arequipeñas', 70, [['Arequipeña 620 ml', 6]]],
];
/* Precio 2: el de delivery y aplicativos. Los que no están aquí cobran su precio normal */
const PRECIO2 = { 'Rocoto relleno con pastel': 38, 'Adobo arequipeño': 33, 'Chicharrón de chancho': 42, 'Combo Campestre': 52 };

/* usuario y clave para entrar. Se cambian en Usuarios y Permisos */
const PERSONAL = [
  { id: 'rosa', usuario: 'rosa', nombre: 'Rosa', rol: 'mozo', activo: true, cobrar: true, clave: '1234' },
  { id: 'julio', usuario: 'julio', nombre: 'Julio', rol: 'mozo', activo: true, cobrar: true, clave: '1234' },
  { id: 'percy', usuario: 'percy', nombre: 'Percy', rol: 'mozo', activo: true, cobrar: true, clave: '1234' },
  { id: 'yony', usuario: 'yony', nombre: 'Yony', rol: 'bartender', activo: true, cobrar: false, clave: '1234' },
  { id: 'carmen', usuario: 'carmen', nombre: 'Carmen', rol: 'admin', activo: true, cobrar: true, clave: '1234' },
];
/* Notas que el mozo marca con un toque al pedir */
const NOTAS_COCINA = ['Sin ají', 'Poco ají', 'Sin cebolla', 'Sin sal', 'Término medio', 'Bien cocido', 'Sin cremas', 'Para llevar', 'Para compartir', 'Sale primero'];
const NOTAS_BARRA = ['Sin hielo', 'Con hielo', 'Helada', 'Al tiempo', 'Poco dulce', 'Sin azúcar', 'Para llevar'];

/* nombre, primer número, último número, prefijo. Llevar y Delivery siguen la numeración por dentro y se muestran LL-1, DE-1 */
const PISOS = [['Piso 1', 1, 12], ['Piso 2', 13, 40], ['Llevar', 41, 60, 'LL-'], ['Delivery', 61, 80, 'DE-']];

/* Datos que salen en la boleta: completar con los reales */
const LOCAL = { nombre: 'El Legado de Mi Abuela', giro: 'Restaurante Campestre', ruc: '(por completar)', direccion: 'Arequipa, Perú' };
const IGV = 0.18;

/* hace cuántos minutos, mozo, mesa, medio de pago, [producto, cantidad], cliente (posición en CLIENTES, si no es CLIENTES VARIOS) */
const VENTAS_MUESTRA = [
  [395, 'rosa', 3, 'Efectivo', [['Adobo arequipeño', 4], ['Té piteado', 2], ['Inca Kola 500 ml', 2]]],
  [372, 'julio', 12, 'Yape', [['Adobo arequipeño', 2], ['Agua mineral', 2]]],
  [340, 'percy', 7, 'Efectivo', [['Escribano', 2], ['Arequipeña 620 ml', 3]]],
  [322, 'rosa', 5, 'Tarjeta', [['Rocoto relleno con pastel', 3], ['Solterito de queso', 1], ['Chicha de guiñapo (jarra)', 1]]],
  [301, 'julio', 19, 'Yape', [['Cuy chactado', 2], ['Ocopa arequipeña', 1], ['Arequipeña 620 ml', 4]]],
  [288, 'rosa', 14, 'Tarjeta', [['Chupe de camarones', 4], ['Pisco sour', 4]]],
  [274, 'percy', 2, 'Efectivo', [['Chicharrón de chancho', 2], ['Kola Escocesa 500 ml', 2]]],
  [262, 'julio', 20, 'Tarjeta', [['Costillar frito', 2], ['Malaya frita', 2], ['Zarza de patitas', 1], ['Cusqueña Dorada 620 ml', 4]]],
  [251, 'rosa', 8, 'Yape', [['Rocoto relleno con pastel', 2], ['Queso helado', 2], ['Chicha de guiñapo (vaso)', 2]]],
  [236, 'julio', 11, 'Plin', [['Locro de pecho', 2], ['Pastel de papa', 1], ['Inca Kola 500 ml', 2]]],
  [224, 'rosa', 21, 'Tarjeta', [['Cuy chactado', 3], ['Solterito de queso', 2], ['Chilcano clásico', 3], ['Queso helado', 3]]],
  [213, 'percy', 6, 'Yape', [['Trucha frita', 2], ['Agua mineral', 2]]],
  [198, 'julio', 16, 'Efectivo', [['Chaque de tripas', 3], ['Arequipeña 620 ml', 2]]],
  [184, 'rosa', 4, 'Transferencia', [['Chupe de camarones', 2], ['Ocopa arequipeña', 2], ['Maracuyá sour', 2]]],
  [160, 'rosa', 22, 'Deuda', [['Chicharrón de chancho', 4], ['Combo Campestre', 4], ['Chicha de guiñapo (jarra)', 2]], 1],
  [165, 'percy', 9, 'Tarjeta', [['Costillar frito', 2], ['Arequipeña 620 ml', 3]]],
  [148, 'julio', 23, 'Yape', [['Chicharrón de chancho', 3], ['Mote con queso', 1], ['Chicha de guiñapo (jarra)', 2]]],
  [131, 'rosa', 10, 'Efectivo', [['Malaya frita', 2], ['Solterito de queso', 1], ['Cusqueña Dorada 620 ml', 2]]],
  [112, 'percy', 1, 'Efectivo', [['Zarza de patitas', 1], ['Arequipeña 620 ml', 4]]],
  [94, 'julio', 13, 'Tarjeta', [['Rocoto relleno con pastel', 4], ['Buñuelos con miel', 2], ['Pisco sour', 2]]],
  [71, 'rosa', 18, 'Yape', [['Queso helado', 4], ['Anís Nájar (copa)', 3]]],
  [38, 'julio', 5, 'Efectivo', [['Escribano', 1], ['Ron con ginger', 3]]],
];

/* mesa, mozo, minutos abierta, pidió la cuenta, [producto, cantidad, nota] */
const MESAS_MUESTRA = [
  [2, 'rosa', 52, true, [['Rocoto relleno con pastel', 2], ['Pisco sour', 2], ['Queso helado', 2]]],
  [4, 'percy', 64, false, [['Chicharrón de chancho', 2], ['Arequipeña 620 ml', 6], ['Costillar frito', 1]]],
  [7, 'julio', 23, false, [['Chupe de camarones', 3, 'Uno sin leche'], ['Chicha de guiñapo (jarra)', 1]]],
  [12, 'rosa', 12, false, [['Solterito de queso', 1], ['Ocopa arequipeña', 1], ['Chilcano clásico', 3]]],
  [15, 'julio', 41, false, [['Cuy chactado', 2], ['Pastel de papa', 2], ['Cusqueña Dorada 620 ml', 4]]],
  [28, 'percy', 28, false, [['Adobo arequipeño', 3], ['Algarrobina', 2, 'Poca azúcar'], ['Kola Escocesa 500 ml', 2]]],
  [33, 'julio', 6, false, [['Zarza de patitas', 2], ['Arequipeña 620 ml', 3]]],
  [41, 'rosa', 14, false, [['Adobo arequipeño', 2], ['Queso helado', 1]]],
  [42, 'julio', 5, false, [['Pastel de papa', 2]]],
  [61, 'percy', 19, false, [['Rocoto relleno con pastel', 2], ['Inca Kola 500 ml', 2]]],
];

const CLIENTES = [['CLIENTES VARIOS', '00000000', 'Cliente'], ['AGENCIA DE VIAJES (MUESTRA)', '20000000001', 'Cliente'], ['ASOCIACIÓN DE REGANTES (MUESTRA)', '20000000002', 'Cliente'], ['DISTRIBUIDORA DE BEBIDAS (MUESTRA)', '20000000003', 'Proveedor'], ['MERCADO SAN CAMILO (MUESTRA)', '10000000004', 'Proveedor']];
/* hace cuántos minutos, proveedor, comprobante, medio de pago, insumo de barra (i:id) o plato (p:nombre), cantidad, total */
const COMPRAS_MUESTRA = [
  [420, 'DISTRIBUIDORA DE BEBIDAS (MUESTRA)', 'Factura', 'Transferencia', 'i:arequipena', 24, 139.2],
  [380, 'MERCADO SAN CAMILO (MUESTRA)', 'Nota de pedido', 'Efectivo', 'p:Cuy chactado', 6, 150],
  [250, 'MERCADO SAN CAMILO (MUESTRA)', 'Nota de pedido', 'Yape', 'p:Chupe de camarones', 5, 110],
];
const MOTIVOS = ['Cliente cambió de opinión', 'Error al digitar', 'Demora en cocina', 'Plato devuelto'];

/* Ventas de los 13 meses anteriores a hoy, inventadas pero siempre iguales, para que el panel del dueño tenga qué comparar.
   Cada día: v ventas, n pedidos, c insumos de lo vendido, g gastos, k compras (kf facturadas, kd a deuda), cp ventas por comprobante.
   En el sistema real saldrán de las ventas cobradas, las compras y los gastos registrados. */
function historia() {
  let r = 20261, r2 = 7331, r3 = 4127; const azar3 = () => (r3 = (r3 * 16807) % 2147483647) / 2147483647, azar = () => (r = (r * 16807) % 2147483647) / 2147483647, azar2 = () => (r2 = (r2 * 48271) % 2147483647) / 2147483647;
  const elige = (pares) => { let x = azar() * pares.reduce((s, p) => s + p[1], 0); for (const [k, w] of pares) if ((x -= w) <= 0) return k; return pares[0][0]; };
  const cu = CARTA.map(([, , , c, , rec]) => rec ? rec.reduce((s, [id, q]) => { const i = INSUMOS.find((x) => x[0] === id); return s + i[7] / i[4] * q; }, 0) : c);
  /* Los combos van después de la carta, en el mismo orden que sus id */
  const todo = [...CARTA, ...COMBOS]; for (const [, , a] of COMBOS) cu.push(a.reduce((s, [n, q]) => s + cu[CARTA.findIndex((c) => c[0] === n)] * q, 0));
  const PIDEN = { 'Rocoto relleno con pastel': 16, 'Adobo arequipeño': 13, 'Chicharrón de chancho': 12, 'Chupe de camarones': 8, 'Cuy chactado': 7, 'Queso helado': 15, 'Pisco sour': 9, 'Arequipeña 620 ml': 14, 'Chicha de guiñapo (jarra)': 10, 'Solterito de queso': 9, 'Ocopa arequipeña': 7, 'Inca Kola 500 ml': 8, 'Kola Escocesa 500 ml': 7, 'Costillar frito': 6, 'Pastel de papa': 6, 'Zarza de patitas': 2, 'Malaya frita': 2, 'Trucha frita': 3, 'Escribano': 5, 'Cusqueña Negra 310 ml': 2, 'Anís Nájar (copa)': 2, 'Ensalada de la chacra': 1, '2x1 Pisco sour': 3, 'Combo Campestre': 4, 'Combo Familiar': 1.5, 'Balde de 6 Arequipeñas': 1.2 };
  const pesos = todo.map(([n], i) => [i, PIDEN[n] || 4]), precios = todo.map((x) => typeof x[1] === 'number' ? x[1] : x[2]);
  const SEMANA = [1.95, .6, .68, .74, .85, 1.15, 1.65], MES = [.95, .84, .9, .98, 1.04, 1, 1.16, 1.26, .97, 1, .98, 1.12];
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0); const dias = [];
  for (const d = new Date(hoy.getFullYear(), hoy.getMonth() - 12, 1); d < hoy; d.setDate(d.getDate() + 1)) {
    const k = 1 - (hoy - d) / 34e9, x = { t: +d, v: 0, n: 0, c: 0, g: Math.round(560 + azar() * 260), k: 0, kf: 0, kd: 0, met: {}, zona: {}, prod: {}, cp: {}, moz: {} };
    const n = Math.round(21 * SEMANA[d.getDay()] * MES[d.getMonth()] * (.92 + .12 * k) * (.86 + azar() * .28));
    for (let j = 0; j < n; j++) {
      const met = elige([['Yape', .22 + .13 * k], ['Tarjeta', .29], ['Efectivo', .35 - .14 * k], ['Plin', .08], ['Transferencia', .05]]);
      const zona = elige([['Piso 1', .37], ['Piso 2', .42 - .05 * k], ['Llevar', .1 + .02 * k], ['Delivery', .05 + .08 * k]]);
      let tot = 0; const a3 = azar3(), mz = x.moz[a3 < .38 ? 'rosa' : a3 < .72 ? 'julio' : 'percy'] ||= {};
      for (let l = zona[0] === 'P' ? 4 : 2; l--;) {
        const i = elige(pesos), q = 1 + Math.floor(azar() * 2.3), pr = precios[i], p = x.prod[i + 1] ||= [0, 0, 0];
        p[0] += q; p[1] += q * pr; p[2] += q * cu[i]; tot += q * pr; x.c += q * cu[i]; const m = mz[i + 1] ||= [0, 0]; m[0] += q; m[1] += q * pr;
      }
      const cp = azar2() < .08 ? 'Factura' : azar2() < .6 ? 'Boleta' : 'Nota de venta'; x.cp[cp] = (x.cp[cp] || 0) + tot;
      x.v += tot; x.n++; x.met[met] = (x.met[met] || 0) + tot; x.zona[zona] = (x.zona[zona] || 0) + tot;
    }
    x.k = Math.round(x.c * (.8 + azar2() * .4)); x.kf = Math.round(x.k * (.45 + azar2() * .25));
    dias.push(x);
  }
  return dias;
}

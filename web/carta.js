/* Todo lo que cambia seguido está aquí: datos del local, platos y precios.
   Precios tomados de la carta fotografiada en mayo de 2024: confirmar antes de publicar. */
const LOCAL = {
  nombre: 'El Legado de Mi Abuela',
  whatsapp: '51989097655', telefono: '989 097 655',
  direccion: 'Urb. Primavera A-3, José Luis Bustamante y Rivero, Arequipa', referencia: 'Frente a Rústica, avenida Dolores',
  mapa: 'https://maps.app.goo.gl/VvtiDuDvrCvmAPkN8',
};

/* n: nombre del plato. d: descripción. p: precio. t: tamaños con su precio. o: opciones del mismo precio.
   f: dibujo (se arma en dibujos.js) */
const CARTA = [
  { id: 'especiales', nombre: 'Especiales del día', color: '#f2c14e', platos: [
    { n: 'Americano', d: 'El surtido completo: rocoto relleno, pastel de papa, estofado, guiso del día, chicharrón, zarza de patitas, arroz, choclo y torrejitas.', p: 55, f: 'americano' },
    { n: 'Picante simple', d: 'Estofado de res, guiso del día, chicharrón y zarza de patitas, con arroz, choclo y torrejita.', p: 45, f: 'picante' },
    { n: 'Triple', d: 'Rocoto relleno, pastel de papa y chicharrón, más zarza de patitas, camote y canchita.', p: 50, f: 'triple' },
    { n: 'Doble', d: 'Rocoto relleno con pastel de papa y chicharrón, camote, canchita y zarza criolla.', p: 45, f: 'doble' },
    { n: 'Arroz con pato', d: 'Pato guisado sobre arroz verde con un toque de cerveza negra y zarza criolla.', p: 45, f: 'pato' },
    { n: 'Lechón al horno', d: 'Lechón tierno con choclo, pastel al horno y ensalada.', p: 50, f: 'lechon' },
  ] },
  { id: 'entradas', nombre: 'Entradas', color: '#cfdc9a', platos: [
    { n: 'Escribano', d: 'Papa sancochada con tomate, rocoto y vinagreta arequipeña.', p: 15, f: 'escribano' },
    { n: 'Choclo con queso', d: 'Choclo sancochado y trozos de queso.', p: 15, f: 'choclo' },
    { n: 'Mote de habas', d: 'Habas sancochadas, en su punto de sal.', p: 15, f: 'habas' },
    { n: 'Torrejitas de verduras', d: 'Torrejitas fritas de verduras surtidas.', p: 18, f: 'torrejitas' },
  ] },
  { id: 'guisos', nombre: 'Guisos y pasteles', color: '#efb98a', platos: [
    { n: 'Pastel de papa', d: 'Capas de papa y queso, al horno.', p: 25, f: 'pastelpapa' },
    { n: 'Pastel de tallarín', d: 'Capas de tallarín y queso, al horno.', p: 25, f: 'tallarin' },
    { n: 'Locro arequipeño', d: 'Guiso con tripas y carne de pecho, servido con arroz blanco.', p: 35, f: 'locro' },
    { n: 'Estofado a lo antaño', d: 'Carne de res guisada en concho de chicha de guiñapo, con arroz blanco.', p: 35, f: 'estofado' },
    { n: 'Rocoto relleno con pastel de papa', d: 'Rocoto con guiso de carne y su pastel de papa y queso al horno.', p: 40, f: 'rocoto' },
  ] },
  { id: 'chicharrones', nombre: 'Chicharrones y frituras', color: '#f4d58d', platos: [
    { n: 'Chicharrón de chancho', d: 'Trozos crocantes con zarza criolla, papas doradas, camote y canchita.', t: [['Medio', 38], ['Grande', 60]], f: 'chancho' },
    { n: 'Chicharrón de pollo', d: 'Pollo en trozos crocantes, papas doradas, arroz y ensalada.', p: 42, f: 'chpollo' },
    { n: 'Chicharrón con zarza de patitas', d: 'Chicharrón de chancho y zarza de patitas, con camote, papas doradas y canchita.', p: 62, o: ['Patitas de cordero', 'Patitas de cerdo'], f: 'chzarza' },
    { n: 'Costillar dorado', d: 'Costillar de cordero, papas doradas, choclo y zarza criolla.', p: 42, f: 'costillar' },
    { n: 'Malaya dorada', d: 'Carne de res dorada, papas doradas, choclo y zarza criolla.', p: 42, f: 'malaya' },
    { n: 'Pollo dorado', d: 'Un cuarto de pollo con papas doradas, arroz blanco y ensalada.', p: 42, f: 'pollo' },
    { n: 'Ubre arrebozada', d: 'Ubre de res con papas doradas y zarza criolla.', p: 38, f: 'ubre' },
    { n: 'Cuy chactado', d: 'Cuy bien crocante con choclo, papa sancochada y zarza criolla.', p: 59, f: 'cuy' },
  ] },
  { id: 'zarzas', nombre: 'Zarzas', color: '#e8b4c0', platos: [
    { n: 'Patita de cordero', d: 'Con papa sancochada y zarza criolla.', p: 40, f: 'patita' },
    { n: 'Patita de cerdo', d: 'Con papa sancochada y zarza criolla.', p: 35, f: 'patita2' },
    { n: 'Mixta de patitas', d: 'De cordero y de cerdo, con papa sancochada y zarza criolla.', p: 49, f: 'mixta' },
    { n: 'Senca', d: 'Senca de res con papa sancochada y zarza criolla.', t: [['Media', 30], ['Entera', 45]], f: 'senca' },
  ] },
  { id: 'chuletas', nombre: 'Chuletas y parrillas', color: '#e3a07c', platos: [
    { n: 'Chuleta de cerdo', d: 'Con pastel de papa y ensalada.', p: 38, f: 'chcerdo' },
    { n: 'Chuleta de res', d: 'Con pastel de papa y ensalada.', p: 38, f: 'chres' },
    { n: 'Pollo a la plancha', d: 'Con pastel de papa y ensalada.', p: 38, f: 'plancha' },
  ] },
  { id: 'chichas', nombre: 'Chichas y refrescos', color: '#d9a5b5', platos: [
    { n: 'Chicha de guiñapo', d: 'De maíz morado fermentado, la bebida de las picanterías.', t: [['Cogollo', 5], ['Caporal', 10], ['Jarra', 14]], f: 'chicha' },
    { n: 'Jarra de limonada', p: 16, f: 'limonada' },
    { n: 'Jarra de refresco', p: 16, o: ['Chicha morada', 'Maracuyá'], f: 'morada' },
    { n: 'Agua mineral', d: 'Botella de 600 ml.', p: 3, f: 'agua' },
    { n: 'Gaseosa personal', d: 'Botella de 500 ml.', p: 5, o: ['Inca Kola', 'Coca Cola'], f: 'inca' },
    { n: 'Kola Escocesa', d: 'Botella de 600 ml.', p: 6, f: 'kola' },
    { n: 'Gaseosa de 1 litro', p: 8, o: ['Inca Kola', 'Coca Cola'], f: 'coca' },
    { n: 'Gaseosa de 1.5 litros', p: 13, o: ['Kola Escocesa', 'Inca Kola', 'Coca Cola', 'Nectarín'], f: 'kola' },
  ] },
  { id: 'licores', nombre: 'Cervezas y licores', color: '#d6c08a', nota: 'Solo para mayores de 18 años.', platos: [
    { n: 'Cerveza', p: 11, o: ['Arequipeña', 'Pilsen'], f: 'cerveza' },
    { n: 'Cusqueña', p: 12, o: ['Dorada', 'Negra'], f: 'negra' },
    { n: 'Cusqueña de trigo', p: 13, f: 'trigo' },
    { n: 'Vino Señorío Nájar', t: [['Copa', 10], ['Botella', 38]], f: 'vino' },
    { n: 'Pisco acholado', d: 'Botella.', p: 38, f: 'pisco' },
    { n: 'Anís Nájar', d: 'La copa es de etiqueta indio y la botella, de etiqueta verde.', t: [['Copa', 5], ['Botella', 52]], f: 'anis' },
  ] },
];

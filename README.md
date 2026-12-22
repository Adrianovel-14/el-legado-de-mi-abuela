# El Legado de Mi Abuela, Restaurante Campestre

- `web/`: carta en línea con pedidos por WhatsApp. Platos, precios y datos del local se cambian en `web/carta.js`.
- `carta-elegante/`: la misma carta con fotos y la mesa servida: lo que el cliente pide aparece sobre el mantel, la mesa se comparte por WhatsApp para que la familia agregue lo suyo y la cuenta se divide. Lee los platos y precios de `web/carta.js`. Las fotos están en `fotos/` (autores en `creditos.html`).
- `carta-yapa/`: la carta pensada para que el cliente vuelva. Recuerda el último pedido y lo repite con un toque, la abuela arma una mesa según cuántos son y qué les provoca, y cada pedido llena un vaso: al quinto va la yapa. Lee los platos y precios de `web/carta.js`; la yapa (premio, cada cuántos pedidos, o apagarla) se cambia en `ajustes.js`. El historial se guarda en el teléfono del cliente. Con `?ver=cliente` se ve como la ve alguien que ya pidió. Las fotos son referenciales (autores en `creditos.html`).
- `carta-loncca/`: `carta-yapa/` con otra letra, más rústica. El nombre y los títulos usan una letra propia dibujada a partir del azulejo de la calle Puente Bolognesi (`letra/hacer-letra.py` la genera). Usa el código, las fotos y los ajustes de `carta-yapa/`; solo agrega `letra.css` y las fuentes.
- `demo/`: demo visual del sistema del restaurante (mozo, bartender y administrador). Las ventas y personas son de ejemplo.
- `demo-elegante/`: el mismo sistema con un aspecto más sobrio. Usa el código y los datos de `demo/`; agrega su aspecto (`elegante.css`), las fotos de los productos (`fotos/`, autores en `creditos.html`) y la exportación a Excel (`excel.js`).

HTML, CSS y JavaScript, sin compilación.

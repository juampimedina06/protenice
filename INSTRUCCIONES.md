# Web de PROTENICE: instrucciones para construirla

PROTENICE vende helado proteico artesanal en Córdoba Capital, Argentina. No tiene local: se retira en la puerta o va por delivery. El sitio va en protenice.com.ar. Todo el texto va en español rioplatense (vos).

Tu tarea: convertir este diseño en un sitio real que funcione, fiel a las capturas, primero pensado para celular.

## Qué hay en la carpeta

- `capturas/`: cómo tiene que verse. Es la referencia visual. El fondo gris y los rótulos en inglés no son parte del diseño.
- `diseno/Main.dc.html`: la página y todo el flujo de pedido, con textos, medidas, estilos y lógica. Los demás archivos de `diseno/` solo muestran una pantalla puntual de `Main`.
- `imagenes/`: logo, personajes, potes y fondo, en PNG transparente. Usalas tal cual, no las redibujes.

`Main.dc.html` no se abre solo en el navegador: le falta el programa que lo dibuja. Leelo como código fuente: `{{x}}` es un valor que devuelve `renderVals()`, `<sc-if>` es una condición y `<sc-for>` es una repetición. Pasalo a componentes normales de la tecnología que uses.

## Estilo

- Celeste hielo `#6FD6FF` y amarillo anaranjado `#FFB51F` son los colores que tienen que sobresalir. Fondo de página `#0A1626`, texto oscuro sobre tarjetas `#0A1F3A`.
- Tarjetas de helado: degradé `#D9F3FF` a `#9AD8F8`, borde inferior `#4E9FCB`. Tarjetas amarillas: `#FFDB85` a `#FFB92E`, borde inferior `#B8720C`.
- Botones: fondo casi negro `#020A12`, brillo celeste adentro, texto `#B5EAFF` e ícono pixelado.
- Tipografías de Google Fonts: Jersey 10 (títulos de estilo juego), Space Grotesk (títulos y precios), Inter (texto).
- Lo que el dueño ya rechazó: tarjetas negras, marcos de hielo literales con estalactitas y nieve, y títulos genéricos. Tiene que sentirse como una heladería con toques de juego, no como un juego. Siempre se ve el pote de telgopor con el personaje al costado.
- Color de tarjetas: usar la opción A (celeste y amarillo), salvo que el dueño diga otra. B y C están en las capturas.
- El juego es propio, inspirado en los de hielo. No uses imágenes, nombres ni sonidos de Bad Ice Cream.

## Página principal, en orden

1. Portada: "Helado con músculo", "30 g" en bloques de hielo, personajes y potes.
2. Elegí tu sabor: sabor, tamaño, los dos precios y agregar al pedido.
3. Combos.
4. Votá el próximo sabor: Pistacho, Nutella, Dulce de leche y Menta granizada.
5. Minijuego: juntar todas las cerezas sin que te agarre la Fiaca, congelando y rompiendo hielo. Teclado y botones táctiles. El mapa y las reglas están en `Main.dc.html`.
6. Qué tiene adentro y Cómo lo recibís.

## Precios (pesos argentinos)

| Producto | Retiro en puerta, efectivo | Delivery y apps |
|---|---|---|
| 1/4 kg | $9.360 | $12.960 |
| 1/2 kg | $15.120 | $19.440 |

| Combo | Contenido | Precio con retiro, efectivo |
|---|---|---|
| Pack Degustación | 1 Chocolate y 1 Cookies & Cream de 1/4 kg | $16.800 |
| Pack Semana Fit | 2 potes de 1/2 kg, sabores a elección | $27.200 |
| Protenice Club | 8 potes de 1/4 kg por mes, entrega semanal, sabores a elección | $67.400 |

A la venta: Chocolate y Cookies & Cream. Frutilla se muestra como "Próximamente" y no se puede comprar. Los combos no tienen precio de delivery definido: se muestra "El envío de los combos se coordina por mensaje". Guardá los precios en un solo lugar fácil de editar.

## Pedido ("Mi pedido")

Es una pantalla aparte, como una app, no una sección de la página.

1. Elegir retiro o delivery. Al cambiar, se actualizan los precios de los helados, también en el carrito.
2. Tocar un producto y elegir variantes: tamaño y cantidad en helados; reparto de potes entre sabores en Semana Fit y Club (siempre suma el total del combo).
3. Carrito: al costado en computadora, barra fija abajo en celular. Se puede sumar, restar y quitar. Tiene que mantenerse si se recarga la página.
4. Datos: nombre, WhatsApp (mínimo 8 números), dirección solo si es delivery, nota opcional. Errores debajo de cada campo.
5. Confirmación con el detalle y el total.

En el diseño, confirmar no envía nada. En el sitio real:

- Guardá cada pedido en una base de datos con número, fecha, productos, forma de entrega, datos, total y estado (nuevo, preparando, entregado, cancelado).
- Calculá el total en el servidor con los precios guardados. No confíes en el total que manda el navegador.
- Mostrá "¡Pedido confirmado!" solo cuando el pedido quedó guardado. Si falla, avisá y no borres el carrito.
- Evitá pedidos duplicados por doble toque y limitá los envíos automáticos.
- Los datos de clientes son privados: solo los ve el dueño, con contraseña.
- Guardá los votos en la base de datos y limitá los repetidos.

No hay pago online en el diseño: retiro se paga en efectivo y el pago del delivery se coordina por WhatsApp. No lo agregues sin preguntar.

## Preguntale al dueño antes de publicar

1. ¿Dónde quiere recibir los pedidos: un panel con la lista (recomendado), WhatsApp o los dos?
2. ¿Cuál es el número de WhatsApp? No inventes uno. Instagram es @protenice.
3. ¿Usa 30 g o 35 g de whey por pote de 1/4? De eso depende que "30 g de proteína" sea correcto.
4. ¿Son correctas las 290 kcal por pote de 1/4 y los alérgenos (leche; gluten en Cookies & Cream)?
5. ¿El precio del Club incluye el envío?
6. ¿Deja el nombre "Nutella" en la votación? Es una marca registrada; "avellanas y cacao" evita el problema.
7. ¿Cumple siempre "El más votado es el próximo que hacemos"?
8. ¿El personaje rosa es Frutilla?

No agregues "0% azúcar", "sin culpa", "100% proteico", reseñas ni datos que no estén acá.

## Está terminado cuando

- Se puede hacer un pedido completo desde un celular y llega a donde el dueño eligió.
- Control de cuentas: 1 Cookies & Cream de 1/2 kg más 2 Chocolate de 1/4 kg da $33.840 con retiro y $45.360 con delivery.
- Se ve bien a 390 px y a 1360 px, sin desplazamiento horizontal.
- Se usa con teclado, las imágenes tienen texto alternativo y las animaciones respetan "reducir movimiento".

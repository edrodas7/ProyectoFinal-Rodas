# ChirhoStore — Simulador de Compra

Proyecto Final — Simulador de e-commerce desarrollado con HTML, CSS y JavaScript vanilla. Implementa el flujo completo de compra: catálogo dinámico, carrito persistente, cupones de descuento, cálculo de IVA y confirmación de pedido.

## Cómo ejecutar el proyecto

Este proyecto carga sus datos con `fetch()` desde un archivo JSON local, por lo que **necesita correrse desde un servidor web** (no se puede abrir el `index.html` con doble click debido a la política CORS del navegador).

### Opción 1 — Python (recomendada, ya viene en macOS y Linux)

```bash
cd ProyectoFinal+Rodas
python3 -m http.server 8000
```

Luego abrir en el navegador: **http://localhost:8000**

Para detener el servidor: `Ctrl + C` en la terminal.

### Opción 2 — VS Code Live Server

1. Instalar la extensión **Live Server** (de Ritwick Dey).
2. Click derecho en `index.html` → **"Open with Live Server"**.

### Opción 3 — Node.js

```bash
cd ProyectoFinal+Rodas
npx serve
```

## Estructura del proyecto

```
ProyectoFinal+Rodas/
├── index.html           Esqueleto HTML (todo el contenido dinámico se genera con JS)
├── css/
│   └── styles.css       Estilos del simulador
├── js/
│   └── simulador.js     Lógica completa del simulador
└── data/
    └── productos.json   Información estática del catálogo (10 productos)
```

## Funcionalidades

- **Catálogo dinámico** cargado de forma asíncrona desde `data/productos.json` con `fetch` + `async/await`.
- **Filtros por categoría** (Periféricos, Monitores, Audio, Accesorios) y **buscador en tiempo real** por nombre o descripción.
- **Carrito de compras** con control de cantidad por ítem (botones `−` / `+`), control de stock y persistencia en `localStorage`.
- **Sistema de cupones de descuento** con validación de monto mínimo.
- **Cálculo automático** de subtotal, descuento, IVA (12%) y total.
- **Validación de datos del cliente** en tiempo real.
- **Confirmación de compra** con modal interactivo y número de orden generado.
- **Notificaciones** al agregar, eliminar o aplicar cupones.
- **Diseño responsive** adaptado a escritorio y móvil.
- **Persistencia**: el carrito sobrevive a recargas de página.

## Cupones disponibles

| Código | Descuento | Mínimo de compra |
|--------|-----------|------------------|
| `DIE10` | 10% | Sin mínimo |
| `DIE20` | 20% | Q500 |
| `BIENVENIDO` | Q50 fijos | Q100 |

## Tecnologías y herramientas

### JavaScript
- **Clases ES6** (`Producto`, `Carrito`)
- **`fetch` API** + **`async / await`** para datos remotos
- **`Promise`** y manejo de errores con `try / catch`
- **`localStorage`** para persistencia
- **Métodos funcionales**: `map`, `filter`, `reduce`, `find`, `flatMap`
- **Event delegation** para optimizar eventos
- **`Intl.NumberFormat`** para formato de moneda (GTQ)
- **`Set`** y spread operator

### Librerías externas (vía CDN)
- **[SweetAlert2](https://sweetalert2.github.io/)** — Modales de confirmación e información
- **[Toastify](https://apvarun.github.io/toastify-js/)** — Notificaciones tipo toast
- **[AOS](https://michalsnik.github.io/aos/)** — Animaciones al hacer scroll

### CSS
- Variables CSS (`:root`)
- Grid y Flexbox responsive
- Media queries para móvil

## Cómo probar el simulador

1. **Ingresar el nombre** del cliente en la sección "Datos del Cliente".
2. **Filtrar o buscar** productos en el catálogo.
3. **Agregar productos** al carrito (verás cómo el stock se descuenta).
4. **Ajustar cantidades** con los botones `−` y `+` en el carrito.
5. **Aplicar un cupón** escribiendo el código y presionando Enter o "Aplicar".
6. **Confirmar la compra** y ver el resumen con el número de orden.
7. **Recargar la página** para ver que el carrito persiste en localStorage.

## Cumplimiento de objetivos

- ✅ Simulador interactivo (e-commerce)
- ✅ Datos remotos simulados con archivo JSON local
- ✅ HTML interactivo generado dinámicamente desde JS
- ✅ Uso de las herramientas más importantes de JS
- ✅ Librerías externas integradas (SweetAlert2, Toastify, AOS)
- ✅ 100% funcional con lógica de negocio completa (carrito, cupones, IVA, stock)

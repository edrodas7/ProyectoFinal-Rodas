// =========================================================
//  ChirhoStore — Simulador de Compra
//  Proyecto Final
// =========================================================

// === CONSTANTES DE NEGOCIO ===
const URL_PRODUCTOS = "data/productos.json";
const IVA_PORCENTAJE = 0.12;
const STORAGE_KEY = "chirhostore_carrito";

// Cupones de descuento (lógica de negocio)
const CUPONES = {
    "DIE10": {
        tipo: "porcentaje",
        valor: 10,
        minimo: 0,
        descripcion: "10% de descuento"
    },
    "DIE20": {
        tipo: "porcentaje",
        valor: 20,
        minimo: 500,
        descripcion: "20% de descuento (mínimo Q500)"
    },
    "BIENVENIDO": {
        tipo: "fijo",
        valor: 50,
        minimo: 100,
        descripcion: "Q50 de descuento (mínimo Q100)"
    }
};

// =========================================================
//  CLASES
// =========================================================

class Producto {
    constructor({ id, nombre, precio, descripcion, imagen, categoria, stock }) {
        this.id = id;
        this.nombre = nombre;
        this.precio = precio;
        this.descripcion = descripcion;
        this.imagen = imagen;
        this.categoria = categoria;
        this.stock = stock;
    }
}

class Carrito {
    constructor() {
        this.items = [];
        this.cliente = "";
        this.cuponAplicado = null;
    }

    agregar(producto) {
        const existente = this.items.find(item => item.id === producto.id);
        const enCarrito = existente?.cantidad ?? 0;

        if (enCarrito >= producto.stock) {
            return false;
        }

        if (existente) {
            existente.cantidad++;
        } else {
            this.items.push({
                id: producto.id,
                nombre: producto.nombre,
                precio: producto.precio,
                imagen: producto.imagen,
                stock: producto.stock,
                cantidad: 1
            });
        }
        this.guardar();
        return true;
    }

    incrementar(id) {
        const item = this.items.find(i => i.id === id);
        if (!item) return false;
        if (item.cantidad >= item.stock) return false;
        item.cantidad++;
        this.guardar();
        return true;
    }

    decrementar(id) {
        const item = this.items.find(i => i.id === id);
        if (!item) return;
        item.cantidad--;
        if (item.cantidad <= 0) {
            this.eliminar(id);
            return;
        }
        this.guardar();
    }

    eliminar(id) {
        this.items = this.items.filter(item => item.id !== id);
        this.guardar();
    }

    vaciar() {
        this.items = [];
        this.cuponAplicado = null;
        this.guardar();
    }

    cantidadTotal() {
        return this.items.reduce((sum, item) => sum + item.cantidad, 0);
    }

    calcularSubtotal() {
        return this.items.reduce(
            (sum, item) => sum + item.precio * item.cantidad,
            0
        );
    }

    calcularDescuento() {
        if (!this.cuponAplicado) return 0;
        const cupon = CUPONES[this.cuponAplicado];
        if (!cupon) return 0;

        const subtotal = this.calcularSubtotal();
        if (subtotal < cupon.minimo) return 0;

        if (cupon.tipo === "porcentaje") {
            return subtotal * (cupon.valor / 100);
        }
        return cupon.valor;
    }

    calcularIva() {
        const base = this.calcularSubtotal() - this.calcularDescuento();
        return base * IVA_PORCENTAJE;
    }

    calcularTotal() {
        return (
            this.calcularSubtotal() -
            this.calcularDescuento() +
            this.calcularIva()
        );
    }

    aplicarCupon(codigo) {
        const upper = codigo.trim().toUpperCase();
        const cupon = CUPONES[upper];

        if (!cupon) {
            return { ok: false, mensaje: "Cupón inválido." };
        }
        if (this.calcularSubtotal() < cupon.minimo) {
            return {
                ok: false,
                mensaje: `Requiere subtotal mínimo de ${formatearMoneda(cupon.minimo)}.`
            };
        }
        this.cuponAplicado = upper;
        this.guardar();
        return { ok: true, mensaje: cupon.descripcion };
    }

    quitarCupon() {
        this.cuponAplicado = null;
        this.guardar();
    }

    guardar() {
        const datos = {
            items: this.items,
            cliente: this.cliente,
            cupon: this.cuponAplicado
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(datos));
    }

    cargar() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        try {
            const datos = JSON.parse(raw);
            this.items = datos.items ?? [];
            this.cliente = datos.cliente ?? "";
            this.cuponAplicado = datos.cupon ?? null;
        } catch (e) {
            console.warn("Error al cargar carrito desde localStorage:", e);
        }
    }
}

// =========================================================
//  ESTADO GLOBAL
// =========================================================

let productos = [];
let filtroCategoria = "todas";
let busqueda = "";
const carrito = new Carrito();

// =========================================================
//  UTILIDADES
// =========================================================

const $ = id => document.getElementById(id);

const formateadorMoneda = new Intl.NumberFormat("es-GT", {
    style: "currency",
    currency: "GTQ",
    minimumFractionDigits: 2
});

function formatearMoneda(valor) {
    return formateadorMoneda.format(valor);
}

function notificar(mensaje, tipo = "info") {
    const colores = {
        success: "linear-gradient(to right, #16a34a, #15803d)",
        error: "linear-gradient(to right, #dc2626, #b91c1c)",
        info: "linear-gradient(to right, #2563eb, #1d4ed8)",
        warning: "linear-gradient(to right, #f59e0b, #d97706)"
    };
    Toastify({
        text: mensaje,
        duration: 2500,
        gravity: "top",
        position: "right",
        stopOnFocus: true,
        style: { background: colores[tipo] || colores.info }
    }).showToast();
}

function stockDisponible(producto) {
    const enCarrito = carrito.items.find(i => i.id === producto.id);
    return producto.stock - (enCarrito?.cantidad ?? 0);
}

// =========================================================
//  DATOS REMOTOS (fetch + async/await sobre archivo JSON)
// =========================================================

async function cargarProductos() {
    try {
        const res = await fetch(URL_PRODUCTOS);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const datos = await res.json();
        return datos.map(d => new Producto(d));
    } catch (e) {
        console.error("Error al cargar productos:", e);
        Swal.fire({
            icon: "error",
            title: "Error al cargar el catálogo",
            html: `
                <p>No se pudieron cargar los productos.</p>
                <p style="font-size:0.9rem; margin-top:0.5rem">
                    <strong>Causa probable:</strong> abrir el HTML directamente con <code>file://</code>.
                </p>
                <p style="font-size:0.9rem">
                    Inicia un servidor local con:<br>
                    <code>python3 -m http.server</code><br>
                    y abrí <code>http://localhost:8000</code>
                </p>
            `
        });
        return [];
    }
}

// =========================================================
//  FILTRADO Y BÚSQUEDA
// =========================================================

function obtenerProductosFiltrados() {
    const termino = busqueda.trim().toLowerCase();
    return productos.filter(p => {
        const matchCategoria =
            filtroCategoria === "todas" || p.categoria === filtroCategoria;
        const matchBusqueda =
            termino === "" ||
            p.nombre.toLowerCase().includes(termino) ||
            p.descripcion.toLowerCase().includes(termino);
        return matchCategoria && matchBusqueda;
    });
}

// =========================================================
//  RENDERIZADO
// =========================================================

function renderizarFiltros() {
    const categorias = ["todas", ...new Set(productos.map(p => p.categoria))];
    $("filtros-categoria").innerHTML = categorias
        .map(
            cat => `
            <button class="btn-filtro ${filtroCategoria === cat ? "activo" : ""}" data-categoria="${cat}">
                ${cat === "todas" ? "Todas" : cat}
            </button>
        `
        )
        .join("");
}

function renderizarCatalogo() {
    const lista = obtenerProductosFiltrados();
    const cont = $("catalogo");
    const sinResultados = $("sin-resultados");

    if (lista.length === 0) {
        cont.innerHTML = "";
        sinResultados.classList.remove("oculto");
        return;
    }
    sinResultados.classList.add("oculto");

    cont.innerHTML = lista
        .map(prod => {
            const disponible = stockDisponible(prod);
            const sinStock = disponible <= 0;
            return `
            <article class="tarjeta-producto" data-aos="fade-up">
                <span class="badge-categoria">${prod.categoria}</span>
                <span class="emoji">${prod.imagen}</span>
                <h3>${prod.nombre}</h3>
                <p class="descripcion">${prod.descripcion}</p>
                <p class="precio">${formatearMoneda(prod.precio)}</p>
                <p class="stock ${sinStock ? "agotado" : ""}">
                    ${sinStock ? "Agotado" : `Stock disponible: ${disponible}`}
                </p>
                <button class="btn btn-agregar" data-id="${prod.id}" ${sinStock ? "disabled" : ""}>
                    ${sinStock ? "Sin stock" : "Agregar al carrito"}
                </button>
            </article>
        `;
        })
        .join("");
}

function renderizarCarrito() {
    const cuerpo = $("cuerpo-carrito");
    const tabla = $("tabla-carrito");
    const vacio = $("carrito-vacio");
    const acciones = $("acciones-carrito");
    const cupones = $("cupones-area");
    const totales = $("totales");

    if (carrito.items.length === 0) {
        cuerpo.innerHTML = "";
        tabla.classList.add("oculto");
        acciones.classList.add("oculto");
        cupones.classList.add("oculto");
        totales.classList.add("oculto");
        vacio.classList.remove("oculto");
        renderizarCatalogo();
        return;
    }

    vacio.classList.add("oculto");
    tabla.classList.remove("oculto");
    acciones.classList.remove("oculto");
    cupones.classList.remove("oculto");
    totales.classList.remove("oculto");

    cuerpo.innerHTML = carrito.items
        .map(item => {
            const subtotal = item.precio * item.cantidad;
            const max = item.cantidad >= item.stock;
            return `
            <tr>
                <td>${item.imagen} ${item.nombre}</td>
                <td>${formatearMoneda(item.precio)}</td>
                <td>
                    <div class="control-cantidad">
                        <button class="btn-cant btn-decrementar" data-id="${item.id}" aria-label="Disminuir">−</button>
                        <span class="cantidad">${item.cantidad}</span>
                        <button class="btn-cant btn-incrementar" data-id="${item.id}" ${max ? "disabled" : ""} aria-label="Aumentar">+</button>
                    </div>
                </td>
                <td>${formatearMoneda(subtotal)}</td>
                <td><button class="btn btn-peligro btn-eliminar" data-id="${item.id}">Eliminar</button></td>
            </tr>
        `;
        })
        .join("");

    $("subtotal").textContent = formatearMoneda(carrito.calcularSubtotal());
    $("descuento").textContent = "-" + formatearMoneda(carrito.calcularDescuento());
    $("iva").textContent = formatearMoneda(carrito.calcularIva());
    $("total").textContent = formatearMoneda(carrito.calcularTotal());

    const mensajeCupon = $("mensaje-cupon");
    if (carrito.cuponAplicado) {
        const desc = CUPONES[carrito.cuponAplicado]?.descripcion ?? "";
        mensajeCupon.innerHTML = `Cupón <strong>${carrito.cuponAplicado}</strong> aplicado — ${desc}. <button id="btn-quitar-cupon" class="btn-link">Quitar</button>`;
        mensajeCupon.className = "mensaje-cupon exito";
    } else {
        mensajeCupon.textContent = "";
        mensajeCupon.className = "mensaje-cupon";
    }

    renderizarCatalogo();
}

// =========================================================
//  VALIDACIÓN
// =========================================================

function validarNombre() {
    const input = $("nombre-cliente");
    const error = $("error-nombre");
    const valor = input.value.trim();

    if (valor === "") {
        input.classList.add("invalido");
        input.classList.remove("valido");
        error.classList.remove("oculto");
        return false;
    }
    input.classList.remove("invalido");
    input.classList.add("valido");
    error.classList.add("oculto");
    carrito.cliente = valor;
    carrito.guardar();
    return true;
}

// =========================================================
//  FLUJO DE COMPRA
// =========================================================

async function confirmarCompra() {
    if (!validarNombre()) {
        $("nombre-cliente").focus();
        notificar("Ingresa tu nombre antes de confirmar.", "warning");
        return;
    }
    if (carrito.items.length === 0) {
        notificar("Tu carrito está vacío.", "warning");
        return;
    }

    const listaHTML = carrito.items
        .map(
            item =>
                `<li>${item.imagen} ${item.nombre} × ${item.cantidad} — ${formatearMoneda(item.precio * item.cantidad)}</li>`
        )
        .join("");

    const result = await Swal.fire({
        title: "¿Confirmar compra?",
        html: `
            <div style="text-align:left; font-size:0.95rem">
                <p><strong>Cliente:</strong> ${carrito.cliente}</p>
                <ul style="margin:0.6rem 0; padding-left:1.2rem; list-style:none">${listaHTML}</ul>
                <hr style="margin:0.5rem 0; border:none; border-top:1px solid #e2e8f0">
                <p>Subtotal: <strong>${formatearMoneda(carrito.calcularSubtotal())}</strong></p>
                <p style="color:#16a34a">Descuento: <strong>-${formatearMoneda(carrito.calcularDescuento())}</strong></p>
                <p>IVA (12%): <strong>${formatearMoneda(carrito.calcularIva())}</strong></p>
                <p style="font-size:1.15rem; margin-top:0.5rem; color:#2563eb">
                    <strong>Total: ${formatearMoneda(carrito.calcularTotal())}</strong>
                </p>
            </div>
        `,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, confirmar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#2563eb",
        cancelButtonColor: "#64748b"
    });

    if (!result.isConfirmed) return;

    const totalPagado = formatearMoneda(carrito.calcularTotal());
    const cliente = carrito.cliente;

    await Swal.fire({
        icon: "success",
        title: "¡Compra realizada!",
        html: `
            <p>Gracias por tu compra, <strong>${cliente}</strong>.</p>
            <p style="margin-top:0.5rem">Total pagado: <strong>${totalPagado}</strong></p>
            <p style="font-size:0.85rem; color:#64748b; margin-top:0.5rem">
                N° de orden: #${Date.now().toString().slice(-8)}
            </p>
        `,
        confirmButtonColor: "#16a34a"
    });

    carrito.vaciar();
    renderizarCarrito();
}

// =========================================================
//  EVENTOS
// =========================================================

function configurarEventos() {
    // Catálogo: agregar al carrito
    $("catalogo").addEventListener("click", e => {
        const btn = e.target.closest(".btn-agregar");
        if (!btn) return;
        const id = Number(btn.dataset.id);
        const producto = productos.find(p => p.id === id);
        if (!producto) return;

        const ok = carrito.agregar(producto);
        if (!ok) {
            notificar("No hay más stock disponible.", "error");
            return;
        }
        notificar(`${producto.nombre} agregado al carrito.`, "success");
        renderizarCarrito();
    });

    // Carrito: incrementar / decrementar / eliminar
    $("cuerpo-carrito").addEventListener("click", e => {
        const target = e.target;

        if (target.classList.contains("btn-incrementar")) {
            const id = Number(target.dataset.id);
            if (!carrito.incrementar(id)) {
                notificar("No hay más stock disponible.", "error");
                return;
            }
            renderizarCarrito();
        } else if (target.classList.contains("btn-decrementar")) {
            const id = Number(target.dataset.id);
            carrito.decrementar(id);
            renderizarCarrito();
        } else if (target.classList.contains("btn-eliminar")) {
            const id = Number(target.dataset.id);
            const item = carrito.items.find(i => i.id === id);
            carrito.eliminar(id);
            if (item) notificar(`${item.nombre} eliminado del carrito.`, "info");
            renderizarCarrito();
        }
    });

    // Filtros de categoría
    $("filtros-categoria").addEventListener("click", e => {
        const btn = e.target.closest(".btn-filtro");
        if (!btn) return;
        filtroCategoria = btn.dataset.categoria;
        renderizarFiltros();
        renderizarCatalogo();
    });

    // Buscador
    $("buscador").addEventListener("input", e => {
        busqueda = e.target.value;
        renderizarCatalogo();
    });

    // Validación nombre cliente
    const inputNombre = $("nombre-cliente");
    inputNombre.addEventListener("blur", validarNombre);
    inputNombre.addEventListener("input", () => {
        if (inputNombre.value.trim() !== "") validarNombre();
    });

    // Vaciar carrito (con confirmación)
    $("btn-vaciar").addEventListener("click", async () => {
        const result = await Swal.fire({
            title: "¿Vaciar carrito?",
            text: "Se eliminarán todos los productos del carrito.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, vaciar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b"
        });
        if (!result.isConfirmed) return;
        carrito.vaciar();
        renderizarCarrito();
        notificar("Carrito vaciado.", "info");
    });

    // Confirmar compra
    $("btn-confirmar").addEventListener("click", confirmarCompra);

    // Aplicar cupón
    $("btn-aplicar-cupon").addEventListener("click", () => {
        const codigo = $("input-cupon").value;
        if (!codigo.trim()) {
            notificar("Ingresa un código de cupón.", "warning");
            return;
        }
        const result = carrito.aplicarCupon(codigo);
        if (result.ok) {
            notificar(`Cupón aplicado: ${result.mensaje}`, "success");
            $("input-cupon").value = "";
        } else {
            notificar(result.mensaje, "error");
        }
        renderizarCarrito();
    });

    // Aplicar cupón con Enter
    $("input-cupon").addEventListener("keydown", e => {
        if (e.key === "Enter") {
            e.preventDefault();
            $("btn-aplicar-cupon").click();
        }
    });

    // Quitar cupón (event delegation sobre el mensaje)
    $("mensaje-cupon").addEventListener("click", e => {
        if (e.target.id === "btn-quitar-cupon") {
            carrito.quitarCupon();
            notificar("Cupón removido.", "info");
            renderizarCarrito();
        }
    });
}

// =========================================================
//  INICIALIZACIÓN
// =========================================================

async function inicializar() {
    // Animaciones AOS
    if (typeof AOS !== "undefined") {
        AOS.init({ duration: 600, once: true });
    }

    // Cargar datos remotos
    productos = await cargarProductos();
    if (productos.length === 0) return;

    // Restaurar carrito desde localStorage
    carrito.cargar();

    // Restaurar nombre del cliente
    if (carrito.cliente) {
        $("nombre-cliente").value = carrito.cliente;
        $("nombre-cliente").classList.add("valido");
    }

    // Render inicial
    renderizarFiltros();
    renderizarCatalogo();
    renderizarCarrito();

    // Wire-up de eventos
    configurarEventos();
}

document.addEventListener("DOMContentLoaded", inicializar);

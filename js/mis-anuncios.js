/* ==========================================================================
   mis-anuncios.js — Página "Mis anuncios" (mis-anuncios.html)
   --------------------------------------------------------------------------
   Lista los anuncios del usuario con su estado y permite editarlos,
   renovarlos (si caducaron), marcarlos como vendidos o eliminarlos.
   ========================================================================== */

// montarLayout() pinta la cabecera y devuelve el usuario con sesión (o null).
const usuarioMisAnuncios = montarLayout("mis-anuncios");

// Orden de la lista: primero disponibles, luego caducados y al final vendidos.
const ORDEN_ESTADOS = { Disponible: 0, Caducado: 1, Vendido: 2 };

// Anuncios del usuario ordenados por estado y, dentro de cada estado,
// del más reciente al más antiguo (el || aplica el segundo criterio
// solo cuando el primero da empate, es decir, 0).
function misProductos(usuario) {
  return obtenerProductos()
    .filter((producto) => producto.vendedorId === usuario.id)
    .sort(
      (a, b) =>
        ORDEN_ESTADOS[estadoVisible(a).texto] -
          ORDEN_ESTADOS[estadoVisible(b).texto] ||
        (b.fechaCreacion || "").localeCompare(a.fechaCreacion || ""),
    );
}

// Botones de cada anuncio según su estado:
// caducado -> Renovar + Eliminar ; vendido -> Editar + Eliminar ;
// disponible -> Editar + Marcar como vendido + Eliminar.
function accionesHTML(producto, estado) {
  const id = escaparHTML(producto.id);
  const enlaceEditar = `publicar.html?editar=${encodeURIComponent(producto.id)}`;
  const eliminar = `<button type="button" class="anuncio__accion anuncio__accion--peligro" data-accion="eliminar" data-id="${id}">Eliminar</button>`;

  if (estado === "Caducado") {
    return `<a class="anuncio__accion" href="${enlaceEditar}">Renovar</a>${eliminar}`;
  }
  const editar = `<a class="anuncio__accion" href="${enlaceEditar}">Editar</a>`;
  if (estado === "Vendido") return editar + eliminar;
  return (
    editar +
    `<button type="button" class="anuncio__accion" data-accion="vendido" data-id="${id}">Marcar como vendido</button>` +
    eliminar
  );
}

// Tarjeta horizontal de un anuncio con foto, datos, estado y acciones.
function anuncioHTML(producto) {
  const estado = estadoVisible(producto).texto;
  const textoFecha = estado === "Caducado" ? "Caducó el" : "Expira el";
  return `
    <article class="anuncio anuncio--${estado.toLowerCase()}">
      <img class="anuncio__imagen" src="${escaparHTML(rutaImagen(producto.imagen))}" alt="" />
      <div class="anuncio__info">
        <h2 class="anuncio__titulo">${escaparHTML(producto.titulo)}</h2>
        <p>${escaparHTML(producto.zona)}</p>
        <p>Precio: ${formatearPrecio(producto.precio)}</p>
        <span class="estado-etiqueta estado-etiqueta--${estado.toLowerCase()}">${estado}</span>
        ${estado === "Vendido" ? "" : `<p class="anuncio__fecha">${textoFecha} ${formatearFecha(fechaDeBaja(producto))}</p>`}
      </div>
      <div class="anuncio__acciones">${accionesHTML(producto, estado)}</div>
    </article>`;
}

if (usuarioMisAnuncios) {
  const lista = document.getElementById("lista-anuncios");
  const total = document.getElementById("total-anuncios");
  const sinAnuncios = document.getElementById("sin-anuncios");
  const dialogo = document.getElementById("dialogo-eliminar");
  const textoDialogo = document.getElementById("dialogo-texto");
  let idPorEliminar = null;

  // Pinta la lista completa o el mensaje de "no tienes anuncios".
  function renderizar() {
    const productos = misProductos(usuarioMisAnuncios);
    total.textContent = `(${productos.length} ${productos.length === 1 ? "anuncio publicado" : "anuncios publicados"})`;
    lista.innerHTML = productos.map(anuncioHTML).join("");
    lista.hidden = productos.length === 0;
    sinAnuncios.hidden = productos.length > 0;
  }

  // Comprobación de seguridad: solo se actúa sobre anuncios del propio usuario.
  function productoPropio(id) {
    const producto = obtenerProductoPorId(id);
    return producto && producto.vendedorId === usuarioMisAnuncios.id
      ? producto
      : null;
  }

  // Delegación de eventos: un único listener para todos los botones de la lista.
  lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-accion]");
    if (!boton) return;
    const producto = productoPropio(boton.dataset.id);
    if (!producto) return;

    if (boton.dataset.accion === "vendido") {
      cambiarEstadoProducto(producto.id, "Vendido", usuarioMisAnuncios.id);
      mostrarNotificacion("Anuncio marcado como vendido");
      renderizar();
    }

    if (boton.dataset.accion === "eliminar") {
      idPorEliminar = producto.id;
      textoDialogo.textContent = `«${producto.titulo}» se borrará de forma permanente y sus conversaciones dejarán de estar disponibles.`;
      dialogo.showModal();
    }
  });

  // El <dialog> de confirmación devuelve en returnValue el botón pulsado.
  dialogo.addEventListener("close", () => {
    if (dialogo.returnValue === "eliminar" && productoPropio(idPorEliminar)) {
      // eliminarProducto() ya borra también los mensajes de ese anuncio.
      eliminarProducto(idPorEliminar);
      mostrarNotificacion("Anuncio eliminado");
      renderizar();
    }
    idPorEliminar = null;
    dialogo.returnValue = "";
  });

  // Si una foto no carga (por ejemplo, una URL externa caída), se cambia por
  // el placeholder. "error" no burbujea: se escucha en fase de captura (true).
  lista.addEventListener(
    "error",
    (evento) => {
      const imagen = evento.target;
      if (imagen.tagName === "IMG" && !imagen.dataset.respaldo) {
        imagen.dataset.respaldo = "1";
        imagen.src = "img/placeholder.svg";
      }
    },
    true,
  );

  // Si los datos cambian en otra pestaña, se vuelve a pintar la lista.
  window.addEventListener("storage", renderizar);

  renderizar();
}

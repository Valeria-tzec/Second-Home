const usuarioMisAnuncios = montarLayout("mis-anuncios");

const ORDEN_ESTADOS = { Disponible: 0, Caducado: 1, Vendido: 2 };

function estadoVisible(producto) {
  if (producto.estado === "Vendido") return "Vendido";
  return estaCaducado(producto) ? "Caducado" : "Disponible";
}

function misProductos(usuario) {
  return obtenerProductos()
    .filter((producto) => producto.vendedorId === usuario.id)
    .sort(
      (a, b) =>
        ORDEN_ESTADOS[estadoVisible(a)] - ORDEN_ESTADOS[estadoVisible(b)] ||
        (b.fechaCreacion || "").localeCompare(a.fechaCreacion || ""),
    );
}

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

function anuncioHTML(producto) {
  const estado = estadoVisible(producto);
  const textoFecha = estado === "Caducado" ? "Caducó el" : "Expira el";
  return `
    <article class="anuncio anuncio--${estado.toLowerCase()}">
      <img class="anuncio__imagen" src="${escaparHTML(rutaImagen(producto.imagen))}" alt="" />
      <div class="anuncio__info">
        <h2 class="anuncio__titulo">${escaparHTML(producto.titulo)}</h2>
        <p>${escaparHTML(producto.zona)}</p>
        <p>Precio: ${formatearPrecio(producto.precio)}</p>
        <span class="estado-etiqueta estado-etiqueta--${estado.toLowerCase()}">${estado}</span>
        ${estado === "Vendido" ? "" : `<p class="anuncio__fecha">${textoFecha} ${formatearFecha(producto.disponibleHasta)}</p>`}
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

  function renderizar() {
    const productos = misProductos(usuarioMisAnuncios);
    total.textContent = `(${productos.length} ${productos.length === 1 ? "anuncio publicado" : "anuncios publicados"})`;
    lista.innerHTML = productos.map(anuncioHTML).join("");
    lista.hidden = productos.length === 0;
    sinAnuncios.hidden = productos.length > 0;
  }

  function productoPropio(id) {
    const producto = obtenerProductoPorId(id);
    return producto && producto.vendedorId === usuarioMisAnuncios.id ? producto : null;
  }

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

  dialogo.addEventListener("close", () => {
    if (dialogo.returnValue === "eliminar" && productoPropio(idPorEliminar)) {
      eliminarProducto(idPorEliminar);
      guardarMensajes(obtenerMensajes().filter((mensaje) => mensaje.productoId !== idPorEliminar));
      mostrarNotificacion("Anuncio eliminado");
      renderizar();
    }
    idPorEliminar = null;
    dialogo.returnValue = "";
  });

  window.addEventListener("storage", renderizar);

  renderizar();
}
/* -- Datos -- */
function estadoParaAdmin(producto) {
  const estado = estadoVisible(producto);
  if (estado.clase === "caducado") {
    //igual ve cuando caducó
    estado.texto += " " + formatearFecha(producto.disponibleHasta);
  }
  return estado;
}

function contarResumen() {
  const productos = obtenerProductos();
  return {
    activos: productos.filter(
      (p) => p.estado === "Disponible" && !estaCaducado(p),
    ).length,
    caducados: productos.filter(estaCaducado).length,
    usuarios: obtenerUsuarios().length,
  };
}

function coincide(textoBuscado, ...campos) {
  const contenido = normalizarTexto(campos.filter(Boolean).join(" "));
  return normalizarTexto(textoBuscado)
    .split(/\s+/)
    .filter(Boolean)
    .every((palabra) => contenido.includes(palabra));
}

function productosVisibles(vista, texto) {
  let lista = obtenerProductos();
  if (vista === "caducados") {
    // Los que caducaron hace más tiempo, primero.
    lista = lista
      .filter(estaCaducado)
      .sort((a, b) => a.disponibleHasta.localeCompare(b.disponibleHasta));
  } else {
    lista = lista.sort((a, b) =>
      (b.fechaCreacion || "").localeCompare(a.fechaCreacion || ""),
    );
  }
  return lista.filter((producto) => {
    const vendedor = obtenerUsuarioPorId(producto.vendedorId);
    return coincide(
      texto,
      producto.titulo,
      producto.zona,
      producto.categoria,
      vendedor?.nombre,
    );
  });
}

function usuariosVisibles(texto) {
  return obtenerUsuarios()
    .filter((u) => coincide(texto, u.nombre, u.correo, u.universidad))
    .sort((a, b) =>
      a.rol === "administrador" ? -1 : b.rol === "administrador" ? 1 : 0,
    );
}

function obtenerConversacion(productoId, compradorId) {
  return obtenerMensajes()
    .filter(
      (mensaje) =>
        mensaje.productoId === productoId &&
        mensaje.compradorId === compradorId,
    )
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
}

function agregarMensaje(mensaje) {
  const lista = obtenerMensajes();
  mensaje.id = generarId("msg");
  mensaje.fechaHora = new Date().toISOString();
  lista.push(mensaje);
  return guardarMensajes(lista) ? mensaje : null;
}
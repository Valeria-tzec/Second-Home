const REGEX_CORREO = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;

function esCorreoInstitucional(correo) {
  if (!REGEX_CORREO.test(correo)) return false;
  const dominio = correo.split("@")[1].toLowerCase();
  return obtenerCatalogos().dominiosPermitidos.some(
    (d) => dominio === d || dominio.endsWith("." + d),
  );
}

function iniciarSesionEstudiante(nombre, correo) {
  nombre = nombre.trim();
  correo = correo.trim().toLowerCase();

  if (nombre.length < 2)
    return { ok: false, error: "Escribe tu nombre completo." };
  if (!esCorreoInstitucional(correo)) {
    return {
      ok: false, error: "Usa tu correo institucional universitario (nombre@alum.uses).",
    };
  }

  const usuarios = obtenerUsuarios();
  let usuario = usuarios.find((u) => u.correo === correo);

  if (usuario && usuario.rol === "administrador") {
    return {
      ok: false, error:
        "Esta cuenta es de administrador. Usa «Ingresar como administrador».",
    };
  }

  if (!usuario) {
    usuario = {
      id: generarId("usr"),
      nombre,
      correo,
      password: "",
      universidad: "",
      periodoIntercambio: "",
      zonaPreferida: "",
      rol: "estudiante",
    };
    usuarios.push(usuario);
    if (!guardarUsuarios(usuarios))
      return { ok: false, error: "No se pudo guardar tu usuario." };
  }

  establecerUsuarioActivo(usuario.id);
  return { ok: true, usuario };
}

function iniciarSesionAdmin(correo, password) {
  correo = correo.trim().toLowerCase();
  const admin = obtenerUsuarios().find(
    (u) =>
      u.correo === correo &&
      u.rol === "administrador" &&
      u.password === password,
  );
  if (!admin)
    return {
      ok: false, error: "Correo o contraseña de administrador incorrectos.",
    };
  establecerUsuarioActivo(admin.id);
  return { ok: true, usuario: admin };
}

function cambiarUsuarioDemo(id) {
  if (!obtenerUsuarioPorId(id)) return false;
  return establecerUsuarioActivo(id);
}

function requerirSesion() {
  const usuario = obtenerUsuarioActivo();
  if (!usuario) {
    window.location.href = "login.html";
    return null;
  }
  return usuario;
}

function cerrarSesionYSalir() {
  cerrarSesion();
  window.location.href = "login.html";
}
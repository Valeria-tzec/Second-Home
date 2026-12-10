/* ==========================================================================
   auth.js — Inicio de sesión y control de acceso
   --------------------------------------------------------------------------
   Valida el correo institucional, crea o recupera al estudiante, valida al
   administrador y protege las páginas que requieren sesión.
   Al final del archivo está el código que solo corre en login.html.
   ========================================================================== */

// Formato básico de correo: texto@dominio.algo (sin espacios).
const REGEX_CORREO = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;

// Comprueba que el dominio del correo sea de una universidad permitida
// (o un subdominio de ella, p. ej. "alum.us.es" termina en ".us.es").
function esCorreoInstitucional(correo) {
  if (!REGEX_CORREO.test(correo)) return false;
  const dominio = correo.split("@")[1].toLowerCase();
  return obtenerCatalogos().dominiosPermitidos.some(
    (d) => dominio === d || dominio.endsWith("." + d),
  );
}

// Login de estudiante con nombre + correo institucional.
// Si el correo no existe, se registra automáticamente un usuario nuevo.
// Devuelve { ok: true, usuario } o { ok: false, error } para que la página
// muestre el mensaje adecuado.
function iniciarSesionEstudiante(nombre, correo) {
  nombre = nombre.trim();
  correo = correo.trim().toLowerCase();

  if (nombre.length < 3)
    return { ok: false, error: "Escribe tu nombre completo." };
  if (!esCorreoInstitucional(correo)) {
    return {
      ok: false,
      error: "Usa tu correo institucional universitario (nombre@alum.us.es).",
    };
  }

  const usuarios = obtenerUsuarios();
  let usuario = usuarios.find((u) => u.correo === correo);

  // El dominio del equipo (@secondhome.es) está reservado al administrador:
  // nadie puede crear un estudiante con él ni entrar como admin por aquí.
  if (correo.endsWith("@secondhome.es") && usuario?.rol !== "administrador") {
    return {
      ok: false,
      error: "Usa tu correo institucional universitario (nombre@alum.us.es).",
    };
  }
  if (usuario && usuario.rol === "administrador") {
    return {
      ok: false,
      error:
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

// Login del administrador: correo + contraseña y rol "administrador".
// (Al ser una demo sin servidor, la contraseña está en los datos semilla.)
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
      ok: false,
      error: "Correo o contraseña de administrador incorrectos.",
    };
  establecerUsuarioActivo(admin.id);
  return { ok: true, usuario: admin };
}

// Cambia la sesión a otro usuario existente (botones de demostración).
function cambiarUsuarioDemo(id) {
  if (!obtenerUsuarioPorId(id)) return false;
  return establecerUsuarioActivo(id);
}

// Protege las páginas internas: sin sesión, redirige al login.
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

/* ---------- Código de la página login.html ---------- */

// auth.js se carga en todas las páginas, pero este bloque solo se ejecuta
// si existe el formulario de estudiante, es decir, en login.html.
const formEstudiante = document.getElementById("form-estudiante");

if (formEstudiante) {
  inicializarDatos();

  const formAdmin = document.getElementById("form-admin");
  const inputCorreo = document.getElementById("correo");
  const inputNombre = document.getElementById("nombre");
  const checkRecordar = document.getElementById("recordar");

  // "Recordarme": si se guardó antes, se rellenan nombre y correo.
  const recordado = obtenerRecordado();
  if (recordado) {
    inputCorreo.value = recordado.correo;
    inputNombre.value = recordado.nombre;
    checkRecordar.checked = true;
  }

  formEstudiante.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const resultado = iniciarSesionEstudiante(
      inputNombre.value,
      inputCorreo.value,
    );
    if (!resultado.ok) return mostrarNotificacion(resultado.error, "error");

    if (checkRecordar.checked) {
      guardarRecordado({
        nombre: resultado.usuario.nombre,
        correo: resultado.usuario.correo,
      });
    } else {
      olvidarRecordado();
    }
    window.location.href = "index.html";
  });

  formAdmin.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const resultado = iniciarSesionAdmin(
      document.getElementById("correo-admin").value,
      document.getElementById("password-admin").value,
    );
    if (!resultado.ok) return mostrarNotificacion(resultado.error, "error");
    window.location.href = "admin.html";
  });

  // Enlace para alternar entre el formulario de estudiante y el de administrador.
  document.querySelectorAll("[data-alternar-login]").forEach((enlace) => {
    enlace.addEventListener("click", (evento) => {
      evento.preventDefault();
      formEstudiante.hidden = !formEstudiante.hidden;
      formAdmin.hidden = !formAdmin.hidden;
    });
  });

  // Botones de acceso rápido con los usuarios de prueba.
  document.querySelectorAll("[data-usuario]").forEach((boton) => {
    boton.addEventListener("click", () => {
      cambiarUsuarioDemo(boton.dataset.usuario);
      window.location.href = "index.html";
    });
  });
}

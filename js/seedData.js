/* ==========================================================================
   seedData.js — Datos de ejemplo (semilla)
   --------------------------------------------------------------------------
   Datos con los que arranca la aplicación la primera vez que se abre:
   catálogos, usuarios de prueba, anuncios y mensajes. storage.js los copia
   a LocalStorage una sola vez (ver inicializarDatos()). Es el primer script
   que se carga en todas las páginas.
   ========================================================================== */

// Devuelve la fecha de hoy + N días (o - N si es negativo) en formato AAAA-MM-DD.
// Así los anuncios de ejemplo siempre tienen fechas relativas a hoy y la demo
// no se queda "vieja" con el paso del tiempo.
function fechaEnDias(dias) {
  const f = new Date();
  f.setDate(f.getDate() + dias);

  //fecha local
  const mes = String(f.getMonth() + 1).padStart(2, "0");
  const dia = String(f.getDate()).padStart(2, "0");
  return `${f.getFullYear()}-${mes}-${dia}`;
}

// Construye la dirección de una foto de Wikimedia Commons a partir del nombre
// del archivo. Special:FilePath redirige a la imagen y ?width=640 pide una
// versión reducida (carga más rápido que la original).
function imagenWikimedia(nombreArchivo) {
  return (
    "https://commons.wikimedia.org/wiki/Special:FilePath/" +
    encodeURIComponent(nombreArchivo) +
    "?width=640"
  );
}

// Listas fijas que alimentan los selects y filtros de la aplicación.
// dominiosPermitidos: solo se puede entrar con correos de estas universidades.
const CATALOGOS_SEMILLA = {
  zonasSevilla: [
    "Nervión",
    "Reina Mercedes",
    "Triana",
    "Macarena",
    "Centro",
    "Los Remedios",
    "Cartuja",
  ],
  categorias: ["Muebles", "Electrónica", "Cocina", "Ropa de cama"],
  etiquetas: [
    "Disponible hasta fecha",
    "Pack de mudanza completo",
    "Donación/Regalo",
  ],
  estados: ["Disponible", "Vendido"],
  dominiosPermitidos: [
    "alum.us.es",
    "us.es",
    "alu.upo.es",
    "upo.es",
    "secondhome.es",
  ],
};

// Usuarios de prueba. La contraseña solo la usa el administrador;
// los estudiantes entran con nombre y correo institucional.
const USUARIOS_SEMILLA = [
  {
    id: "usr_01",
    nombre: "Nicole Perez",
    correo: "nicole@alum.us.es",
    password: "demo123",
    universidad: "Universidad de Sevilla",
    periodoIntercambio: "1 semestre",
    zonaPreferida: "Reina Mercedes",
    rol: "estudiante",
  },
  {
    id: "usr_02",
    nombre: "Helena Gómez",
    correo: "helena@alu.upo.es",
    password: "demo123",
    universidad: "Universidad Pablo de Olavide",
    periodoIntercambio: "1 semestre",
    zonaPreferida: "Nervión",
    rol: "estudiante",
  },
  {
    id: "usr_admin",
    nombre: "Admin de Second Home",
    correo: "admin@secondhome.es",
    password: "demo123",
    universidad: "Equipo Gestor de SecondHome",
    periodoIntercambio: "N/A",
    zonaPreferida: "Centro",
    rol: "administrador",
  },
];

// Anuncios de ejemplo. Las fotos son imágenes con licencia libre de
// Wikimedia Commons (autores y licencias en img/CREDITOS.md).
// El último (perchero) tiene disponibleHasta en el pasado para poder
// probar la caducidad automática.
const PRODUCTOS_SEMILLA = [
  {
    id: "prod_101",
    vendedorId: "usr_01",
    titulo: "Escritorio y silla ergonómica",
    descripcion: "En perfecto estado, los usé solo un cuatrimestre.",
    precio: 25,
    categoria: "Muebles",
    zona: "Reina Mercedes",
    etiquetaModalidad: "Pack de mudanza completo",
    disponibleHasta: fechaEnDias(38),
    estado: "Disponible",
    imagen: imagenWikimedia("22_West_-_home_office.jpg"),
    fechaCreacion: fechaEnDias(-5),
  },
  {
    id: "prod_102",
    vendedorId: "usr_01",
    titulo: "Pack de cocina completo",
    descripcion:
      "Ollas, sartenes, platos, vasos y cubiertos para dos personas.",
    precio: 30,
    categoria: "Cocina",
    zona: "Reina Mercedes",
    etiquetaModalidad: "Pack de mudanza completo",
    disponibleHasta: fechaEnDias(20),
    estado: "Disponible",
    imagen: imagenWikimedia("All-Clad_Copper_Core_pots.jpeg"),
    fechaCreacion: fechaEnDias(-3),
  },
  {
    id: "prod_103",
    vendedorId: "usr_01",
    titulo: "Ventilador de pie",
    descripcion: "Funciona perfecto. Me voy y lo regalo a quien lo necesite.",
    precio: 0,
    categoria: "Electrónica",
    zona: "Triana",
    etiquetaModalidad: "Donación/Regalo",
    disponibleHasta: fechaEnDias(4),
    estado: "Disponible",
    imagen: imagenWikimedia("Hatari_standing_fan.jpg"),
    fechaCreacion: fechaEnDias(-1),
  },
  {
    id: "prod_104",
    vendedorId: "usr_02",
    titulo: "Edredón y sábanas (cama 90)",
    descripcion: "Lavados y listos para usar. Sirven para cama individual.",
    precio: 15,
    categoria: "Ropa de cama",
    zona: "Nervión",
    etiquetaModalidad: "Disponible hasta fecha",
    disponibleHasta: fechaEnDias(45),
    estado: "Disponible",
    imagen: imagenWikimedia("Bed_in_Seattle_hotel.jpg"),
    fechaCreacion: fechaEnDias(-10),
  },
  {
    id: "prod_105",
    vendedorId: "usr_02",
    titulo: "Microondas 800W",
    descripcion: "Pequeño, perfecto para un piso de estudiantes.",
    precio: 30,
    categoria: "Cocina",
    zona: "Nervión",
    etiquetaModalidad: "Disponible hasta fecha",
    disponibleHasta: fechaEnDias(15),
    estado: "Vendido",
    imagen: imagenWikimedia("Panasonic_NN-SD69LS_20220410.jpg"),
    fechaCreacion: fechaEnDias(-12),
  },
  {
    id: "prod_106",
    vendedorId: "usr_02",
    titulo: "Lámpara de escritorio LED",
    descripcion: "Brazo flexible y tres niveles de luz.",
    precio: 8,
    categoria: "Electrónica",
    zona: "Centro",
    etiquetaModalidad: "Disponible hasta fecha",
    disponibleHasta: fechaEnDias(25),
    estado: "Disponible",
    imagen: imagenWikimedia("A_desk_lamp.jpg"),
    fechaCreacion: fechaEnDias(-2),
  },
  {
    id: "prod_107",
    vendedorId: "usr_01",
    titulo: "Perchero de pie",
    descripcion: "De madera, con seis ganchos. Recogida en Los Remedios.",
    precio: 5,
    categoria: "Muebles",
    zona: "Los Remedios",
    etiquetaModalidad: "Disponible hasta fecha",
    disponibleHasta: fechaEnDias(-2),
    estado: "Disponible",
    imagen: imagenWikimedia("Coat_Stand_(30730450175).jpg"),
    fechaCreacion: fechaEnDias(-20),
  },
];

// Conversaciones de ejemplo. Una conversación = productoId + compradorId.
// fechaHora se calcula restando milisegundos a "ahora" (3 600 000 ms = 1 hora).
const MENSAJES_SEMILLA = [
  {
    id: "msg_501",
    productoId: "prod_101",
    compradorId: "usr_02",
    vendedorId: "usr_01",
    emisorId: "usr_02",
    texto: "¡Hola! ¿Sigue disponible para recoger mañana en Reina Mercedes?",
    fechaHora: new Date(Date.now() - 3600000).toISOString(),
    leido: true,
  },
  {
    id: "msg_502",
    productoId: "prod_101",
    compradorId: "usr_02",
    vendedorId: "usr_01",
    emisorId: "usr_01",
    texto: "¡Hola Helena! Sí, claro. ¿A las 18:00 te va bien?",
    fechaHora: new Date(Date.now() - 1800000).toISOString(),
    leido: false,
  },
  {
    id: "msg_503",
    productoId: "prod_106",
    compradorId: "usr_01",
    vendedorId: "usr_02",
    emisorId: "usr_01",
    texto: "Hola, ¿la lámpara incluye el cargador?",
    fechaHora: new Date(Date.now() - 2 * 86400000).toISOString(),
    leido: true,
  },
  {
    id: "msg_504",
    productoId: "prod_106",
    compradorId: "usr_01",
    vendedorId: "usr_02",
    emisorId: "usr_02",
    texto: "¡Sí! Va con su cable USB. Puedo dejarla en el Centro.",
    fechaHora: new Date(Date.now() - 2 * 86400000 + 900000).toISOString(),
    leido: true,
  },
];

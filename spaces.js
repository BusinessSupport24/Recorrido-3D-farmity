// Contenido del recorrido. Textos y tarifas tomados de farmity.co (nov. 2026).
// Para cambiar un texto, un precio o un enlace, edita solo este archivo.

export const LINKS = {
  sitio: 'https://farmity.co/',
  visita: 'https://farmity.co/#contacto',
  virtual: 'https://farmity.co/oficina-virtual',
  coworking: 'https://farmity.co/coworking',
  aulas: 'https://aulasbogota.com/',
  podcast: 'https://farmity.co/podcast',
  catzone: 'https://farmity.co/#catlounge',
};

// El orden de esta lista es el orden del recorrido guiado.
// clip: nombre del video en /clips (sin extensión). foto: imagen fija cuando no hay video.
export const SPACES = [
  {
    id: 'recepcion', floor: 1, short: 'Recepción', name: 'Recepción y lobby', tag: 'Bienvenida',
    desc: 'Aquí empieza tu visita. Nuestro equipo recibe a tus visitantes, tu correspondencia y tus paquetes, y te orienta hacia tu espacio.',
    facts: ['Recepción de visitantes y notificaciones', 'Gestión segura de correspondencia y paquetería', 'Papelería con escáner, copias e impresiones'],
    clip: 'recepcion', cta: ['Ver oficinas virtuales', LINKS.virtual],
  },
  {
    id: 'hall', floor: 1, short: 'Hall y escalera', name: 'Hall y escalera', tag: 'Zonas comunes',
    desc: 'El punto de encuentro de la sede: el mural «In this office» y la escalera curva que conecta los dos pisos.',
    facts: ['Conecta recepción, oficinas y segundo piso', 'Baños a un paso'],
    clip: 'hall', cta: ['Agenda tu visita', LINKS.visita],
  },
  {
    id: 'oficinas', floor: 1, short: 'Oficinas', name: 'Zona de oficinas', tag: 'Oficinas',
    desc: 'Un pasillo luminoso con oficinas divididas en vidrio, a pocos pasos de la recepción.',
    facts: ['Divisiones en vidrio y luz natural', 'Dirección comercial en Usaquén', 'Recepción y servicios de la sede incluidos'],
    clip: 'pasillo', cta: ['Ver oficinas virtuales', LINKS.virtual],
  },
  {
    id: 'reuniones1', floor: 1, short: 'Sala de reuniones', name: 'Sala de reuniones', tag: 'Reuniones',
    desc: 'Espacios privados con pantallas y tableros para juntas, entrevistas y negociaciones.',
    facts: ['Salas de 4 a 10 personas', 'Pantalla y tablero', 'Reserva por horas'],
    foto: 'reuniones1', cta: ['Reservar sala', LINKS.aulas],
  },
  {
    id: 'oficina', floor: 1, short: 'Oficina privada', name: 'Oficina privada', tag: 'Espacio independiente',
    price: 'Desde $40.000 · 2 horas',
    desc: 'Un espacio privado para tu equipo, con la concentración de una oficina propia y todos los servicios de la sede.',
    facts: ['Por horas, por jornada o por mes', 'Internet de alta velocidad y aire acondicionado', 'Café y aromáticas ilimitados'],
    foto: 'oficina', cta: ['Reservar espacio', LINKS.coworking],
  },
  {
    id: 'atrio', floor: 1, short: 'Atrio', name: 'Atrio central', tag: 'Zonas comunes',
    desc: 'Un vacío de doble altura que llena de luz natural los pasillos y conecta visualmente los dos pisos.',
    facts: ['Luz natural durante el día', 'Paso hacia las aulas, el patio y la sala de podcast', 'Junto a la oficina privada y la sala de reuniones'],
    clip: 'atrio', cta: ['Agenda tu visita', LINKS.visita],
  },
  {
    id: 'computo1', floor: 1, short: 'Aula de cómputo', name: 'Aula de cómputo', tag: 'Formación',
    desc: 'Un aula con computadores para cursos y capacitaciones prácticas, de camino al patio.',
    facts: ['Computadores por puesto', 'Aire acondicionado y soporte técnico', 'Internet de alta velocidad'],
    clip: 'computo1', cta: ['Reservar aula', LINKS.aulas],
  },
  {
    id: 'patio', floor: 1, short: 'Patio', name: 'Patio y jardín vertical', tag: 'Zonas comunes',
    desc: 'Un respiro al aire libre junto a las aulas, con un muro verde que refresca la vista entre sesiones.',
    facts: ['Zona al aire libre', 'Jardín vertical'],
    clip: 'patio', cta: ['Agenda tu visita', LINKS.visita],
  },
  {
    id: 'aula1', floor: 1, short: 'Aula teórica', name: 'Aula teórica', tag: 'Formación',
    desc: 'Un aula para capacitaciones, talleres y cursos, lista para que solo llegues a dictar tu sesión.',
    facts: ['Aulas hasta para 33 personas', 'Proyector y aire acondicionado', 'Soporte técnico'],
    clip: 'aula1', cta: ['Reservar aula', LINKS.aulas],
  },
  {
    id: 'podcast', floor: 1, short: 'Sala de podcast', name: 'Sala de podcast', tag: 'Creación',
    price: '$80.000 / hora',
    desc: 'Graba entrevistas, podcasts y contenido para redes en un espacio equipado para audio y video, en una zona tranquila y apartada del tráfico.',
    facts: ['2 micrófonos de condensador con consola', '2 cámaras réflex y trípode', 'Entorno tipo radio y tipo entrevista con sofá', 'Café y aromática durante tu sesión'],
    clip: 'podcast', cta: ['Reservar la sala', LINKS.podcast],
  },
  {
    id: 'granja', floor: 1, short: 'La Granja Gourmet', name: 'Cafetería · La Granja Gourmet', tag: 'Café',
    desc: 'Nuestro aliado La Granja Gourmet atiende la cafetería de la sede, en el ala occidental. Pide algo rico y tómate un respiro.',
    facts: ['Café de especialidad y bebidas calientes y frías', 'Pastelería, brunch y platos de sal', 'Lácteos de cabra y parfaits', 'Comedor en el segundo piso, junto a la Cat Zone'],
    clip: 'granja', cta: ['Hablemos con café', LINKS.visita],
  },
  {
    id: 'rellano', floor: 2, short: 'Escalera', name: 'Escalera y rellano', tag: 'Zonas comunes',
    desc: 'La escalera curva te deja en el segundo piso, junto al punto de café y al coworking.',
    facts: ['Acceso al coworking y a las aulas', 'Paso hacia la sala de reuniones y la Cat Zone'],
    clip: 'escalera', cta: ['Agenda tu visita', LINKS.visita],
  },
  {
    id: 'cafe', floor: 2, short: 'Punto de café', name: 'Punto de café', tag: 'Coworking',
    desc: 'Café y aromáticas ilimitados durante tu jornada, con mesas de apoyo para una pausa o una charla rápida.',
    facts: ['Café y aromáticas ilimitados', 'Mesas de apoyo junto a la escalera'],
    clip: 'cafe', cta: ['Ver coworking', LINKS.coworking],
  },
  {
    id: 'coworking', floor: 2, short: 'Coworking', name: 'Zona de coworking', tag: 'Coworking',
    price: 'Desde $8.000 · 2 horas',
    desc: 'Trabaja a tu ritmo en un puesto compartido, con vista a la zona abierta y al mural «Juntos creamos futuro».',
    facts: ['Puestos flexibles o fijos, amoblados', 'Internet de alta velocidad y aire acondicionado', 'Casillero y 10 impresiones', 'Acceso a la Cat Zone'],
    clip: 'coworking', cta: ['Reservar puesto', LINKS.coworking],
  },
  {
    id: 'pegaso', floor: 2, short: 'Aula Pegaso', name: 'Aula Pegaso', tag: 'Formación · Cómputo',
    desc: 'Aula de cómputo para cursos y capacitaciones prácticas, con proyector y aire acondicionado.',
    facts: ['Computadores por puesto', 'Proyector y aire acondicionado', 'Soporte técnico'],
    clip: 'pegaso', cta: ['Reservar aula', LINKS.aulas],
  },
  {
    id: 'poseidon', floor: 2, short: 'Aula Poseidón', name: 'Aula Poseidón', tag: 'Formación',
    desc: 'Aula teórica con luz natural para capacitaciones, talleres y cursos.',
    facts: ['Aulas hasta para 33 personas', 'Proyector y aire acondicionado', 'Soporte técnico'],
    clip: 'poseidon', cta: ['Reservar aula', LINKS.aulas],
  },
  {
    id: 'reuniones2', floor: 2, short: 'Sala de reuniones', name: 'Sala de reuniones', tag: 'Reuniones',
    desc: 'Una sala privada con pantalla para juntas, entrevistas y negociaciones, a un paso de la Cat Zone.',
    facts: ['Salas de 4 a 10 personas', 'Pantalla y tablero', 'Reserva por horas'],
    clip: 'reuniones2', cta: ['Reservar sala', LINKS.aulas],
  },
  {
    id: 'catzone', floor: 2, short: 'Cat Zone', name: 'Cat Zone', tag: 'Descanso',
    desc: 'Una pausa diferente, con muy buena compañía. Desconéctate un momento, disfruta un buen café y comparte con nuestros gatos residentes.',
    facts: ['Zona independiente y tranquila', 'Café o aromática a la mano', 'Nuestros gatos residentes'],
    clip: 'catzone', cta: ['Ven a conocerlos', LINKS.catzone],
  },
];

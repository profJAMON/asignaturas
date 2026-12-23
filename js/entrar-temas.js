/* ============================================================
   Fondos de la entrada del campus: la lista
   ============================================================
   La usan el selector del profesor (js/campus-escritorio-profe.js)
   y la entrada (js/entrar-aspecto.js).
   Tema nuevo: su línea aquí, su miniatura img/fondos/<id>.webp
   (400 × 225) y, en js/entrar-aspecto.js, su función de dibujo.
   Los de «fiestas» salen en sus fechas (las decide porFecha() en
   entrar-aspecto.js); los demás entran en el sorteo.
   «auto» y «liso» no son temas y no van en la lista.
   ============================================================ */
window.TEMAS_ENTRADA = {
  grupos: [
    { id: 'juegos', titulo: 'Videojuegos' },
    { id: 'oscuros', titulo: 'Oscuros' },
    { id: 'info', titulo: 'Informática y otros' },
    { id: 'fiestas', titulo: 'Fiestas (salen solas en su fecha)' }
  ],
  temas: [
    { id: 'invasores', nombre: 'Invasores', grupo: 'juegos' },
    { id: 'comecocos', nombre: 'Comecocos', grupo: 'juegos' },
    { id: 'castillo', nombre: 'Plataformas', grupo: 'juegos' },
    { id: 'bloques', nombre: 'Mundo de bloques', grupo: 'juegos' },
    { id: 'bosque', nombre: 'Bosque', grupo: 'juegos' },
    { id: 'ciudad', nombre: 'Ciudad', grupo: 'juegos' },
    { id: 'caballero', nombre: 'Caballero', grupo: 'oscuros' },
    { id: 'cazador', nombre: 'Cazador', grupo: 'oscuros' },
    { id: 'cueva', nombre: 'Cueva', grupo: 'oscuros' },
    { id: 'gotico', nombre: 'Castillo gótico', grupo: 'oscuros' },
    { id: 'mansion', nombre: 'Mansión', grupo: 'oscuros' },
    { id: 'red', nombre: 'Red de nodos', grupo: 'info' },
    { id: 'matrix', nombre: 'Matrix', grupo: 'info' },
    { id: 'lan', nombre: 'LAN party', grupo: 'info' },
    { id: 'servidores', nombre: 'Servidores', grupo: 'info' },
    { id: 'mar', nombre: 'Fondo marino', grupo: 'info' },
    { id: 'navidad', nombre: 'Navidad', grupo: 'fiestas', fechas: '15/12 - 10/01' },
    { id: 'santantoni', nombre: 'Sant Antoni', grupo: 'fiestas', fechas: '11 - 20/01' },
    { id: 'valentin', nombre: 'San Valentín', grupo: 'fiestas', fechas: '8 - 14/02' },
    { id: 'halloween', nombre: 'Halloween', grupo: 'fiestas', fechas: '25 - 31/10' }
  ]
};

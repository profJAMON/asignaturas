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

   Lo que el profesor saca del sorteo o quita se guarda en la tabla
   ajustes (clave fondos_config):
   {"fuera":[ids],"quitados":[ids],"azar":[ids]}. «fuera» = no sale
   solo (del sorteo; en una fiesta, en su fecha). «azar» = fiestas
   que además entran en el sorteo todo el año.
   Quitar no borra archivos: se puede recuperar.
   ============================================================ */
window.TEMAS_ENTRADA = {
  grupos: [
    { id: 'juegos', titulo: 'Videojuegos' },
    { id: 'oscuros', titulo: 'Oscuros' },
    { id: 'info', titulo: 'Informática y otros' },
    { id: 'fiestas', titulo: 'Fiestas' }
  ],
  temas: [
    { id: 'invasores', nombre: 'Invasores', grupo: 'juegos' },
    { id: 'comecocos', nombre: 'Comecocos', grupo: 'juegos' },
    { id: 'castillo', nombre: 'Plataformas', grupo: 'juegos' },
    { id: 'bloques', nombre: 'Mundo de bloques', grupo: 'juegos' },
    { id: 'bosque', nombre: 'Bosque', grupo: 'juegos' },
    { id: 'ciudad', nombre: 'Ciudad', grupo: 'juegos' },
    { id: 'guerrero', nombre: 'Guerrero', grupo: 'juegos' },
    { id: 'forja', nombre: 'Forja y glaciar', grupo: 'juegos' },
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
    { id: 'carnaval', nombre: 'Carnaval', grupo: 'fiestas', fechas: 'jueves lardero - martes' },
    { id: 'valentin', nombre: 'San Valentín', grupo: 'fiestas', fechas: '8 - 14/02' },
    { id: 'santjordi', nombre: 'Sant Jordi', grupo: 'fiestas', fechas: '16 - 23/04' },
    { id: 'halloween', nombre: 'Halloween', grupo: 'fiestas', fechas: '25 - 31/10' }
  ]
};

/* Lee lo guardado. Sin nada guardado, «Fondo marino» sale quitado
   (Carles, 23/12/2026). */
window.TEMAS_ENTRADA.config = function (valor) {
  try {
    const c = JSON.parse(valor);
    if (Array.isArray(c.fuera) && Array.isArray(c.quitados)) return { fuera: c.fuera, quitados: c.quitados, azar: Array.isArray(c.azar) ? c.azar : [] };
  } catch (e) { /* sin nada o mal escrito */ }
  return { fuera: [], quitados: ['mar'], azar: [] };
};

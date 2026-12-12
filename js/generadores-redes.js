/* ============================================================
   Generadores de la Unidad 8 de Operaciones (la red de la oficina)
   (12/12/2026)
   ============================================================
   perfil-red          ¿red pública o privada? (sesión 1)
   permiso-compartido  ¿Leer, Cambiar o Control total? (sesión 2)
   permiso-final       recurso compartido + NTFS: manda el más estricto (sesión 2)
   ruta-red            escribe la ruta de red \\equipo\carpeta (sesión 3)
   tipo-impresora      ¿impresora local, de red o compartida? (sesión 4)

   Los enunciados son frases en castellano: llevan "traducible: true".
   ============================================================ */

(function () {
  if (typeof GENERADORES === 'undefined') return;
  const elige = l => l[Math.floor(Math.random() * l.length)];

  const PERFILES = [
    { s: 'El wifi gratis de una cafetería', a: 'pública' },
    { s: 'La red de la oficina, donde compartes carpetas con tus compañeros', a: 'privada' },
    { s: 'El wifi del aeropuerto', a: 'pública' },
    { s: 'La red de tu casa, para usar la impresora compartida del salón', a: 'privada' },
    { s: 'El wifi de un hotel en el que pasas una noche', a: 'pública' },
    { s: 'La red de la tienda, para entrar en la carpeta de pedidos del ordenador de recepción', a: 'privada' },
    { s: 'El wifi del autobús', a: 'pública' },
    { s: 'El móvil de un amigo que te deja conectarte a su wifi un momento', a: 'pública' },
  ];
  GENERADORES['perfil-red'] = () => {
    const d = elige(PERFILES);
    return { enunciado: `${d.s}. ¿Cómo la pones? (pública / privada)`, respuesta: d.a, respuestas: d.a === 'pública' ? ['publica', 'red publica'] : ['privada', 'red privada'], formato: 'texto', traducible: true,
      pista: d.a === 'pública' ? 'No conoces a la gente de esa red: pública, para que nadie vea tu ordenador.' : 'Conoces y confías en los de esa red y necesitas compartir: privada.' };
  };

  const COMPARTIR = [
    { s: 'Todos los de la oficina tienen que poder abrir el catálogo, pero no cambiarlo', a: 'leer' },
    { s: 'El contable tiene que poder abrir, cambiar y borrar las facturas', a: 'cambiar' },
    { s: 'Los de recepción dejan los pedidos nuevos en una carpeta y corrigen los suyos', a: 'cambiar' },
    { s: 'Todos tienen que poder ver los horarios del mes', a: 'leer' },
    { s: 'La jefa tiene que poder hacerlo todo, también decidir quién entra en la carpeta', a: 'control total' },
    { s: 'Los dependientes tienen que poder abrir las fotos de los productos para la web, sin tocarlas', a: 'leer' },
  ];
  GENERADORES['permiso-compartido'] = () => {
    const d = elige(COMPARTIR);
    return { enunciado: `${d.s} (leer / cambiar / control total)`, respuesta: d.a, respuestas: [d.a], formato: 'texto', traducible: true,
      pista: { leer: 'Solo abrir y copiar: Leer.', cambiar: 'Abrir, crear, cambiar y borrar archivos: Cambiar.', 'control total': 'Todo, también cambiar los permisos: Control total.' }[d.a] };
  };

  // recurso compartido y NTFS: gana el más estricto
  const NIV = ['leer', 'cambiar', 'control total'];
  const NTFS = { leer: 'Lectura', cambiar: 'Modificar', 'control total': 'Control total' };
  const COMP = { leer: 'Leer', cambiar: 'Cambiar', 'control total': 'Control total' };
  GENERADORES['permiso-final'] = () => {
    let a = elige(NIV), b = elige(NIV);
    if (a === b) b = elige(NIV.filter(x => x !== a));
    const fin = NIV[Math.min(NIV.indexOf(a), NIV.indexOf(b))];
    const quien = elige(['Dani', 'Ana', 'Leo', 'el grupo Todos']);
    return { enunciado: `En la carpeta pedidos, ${quien} tiene en Compartir «${COMP[a]}» y en Seguridad (NTFS) «${NTFS[b]}». Si entra por la red, ¿qué puede hacer de verdad? (leer / cambiar / control total)`, respuesta: fin, respuestas: [fin], formato: 'texto', traducible: true,
      pista: `Manda el más estricto de los dos: ${fin === 'leer' ? 'Leer' : fin === 'cambiar' ? 'Cambiar (en NTFS, Modificar)' : 'Control total'}.` };
  };

  const EQUIPOS = ['SERVIDOR', 'RECEPCION', 'ALMACEN', 'OFICINA-02', 'PC-JEFA', 'CAJA'];
  const CARPETAS = ['pedidos', 'facturas', 'fotos', 'catalogo', 'horarios', 'plantillas', 'comun', 'ventas'];
  GENERADORES['ruta-red'] = () => {
    const e = elige(EQUIPOS), c = elige(CARPETAS);
    const ruta = `\\\\${e}\\${c}`;
    const tipo = Math.random();
    if (tipo < 0.6) {
      return { enunciado: `El ordenador ${e} comparte la carpeta ${c}. ¿Qué escribes en la barra de direcciones del Explorador para abrirla?`, respuesta: ruta, respuestas: [ruta, ruta + '\\'], formato: 'texto', traducible: true,
        pista: `Dos barras invertidas, el nombre del equipo, otra barra y la carpeta: ${ruta}. La \\ se escribe con AltGr + º.` };
    }
    if (tipo < 0.8) return { enunciado: `En la ruta ${ruta}, ¿cómo se llama el ordenador que comparte la carpeta?`, respuesta: e, respuestas: [e], formato: 'texto', traducible: true, pista: `Lo que va justo después de las dos barras: ${e}.` };
    return { enunciado: `En la ruta ${ruta}, ¿cómo se llama la carpeta compartida?`, respuesta: c, respuestas: [c], formato: 'texto', traducible: true, pista: `Lo que va después del nombre del equipo y de la otra barra: ${c}.` };
  };

  const IMPRESORAS = [
    { s: 'Una impresora conectada con un cable USB a tu ordenador, que solo usas tú', a: 'local' },
    { s: 'Una impresora con su propio cable de red y su IP, a la que imprimen todos los de la oficina', a: 'de red' },
    { s: 'La impresora USB del ordenador de recepción, que recepción deja usar a los demás por la red', a: 'compartida' },
    { s: 'Una impresora wifi que tiene su propia IP en la red de la oficina', a: 'de red' },
    { s: 'Una impresora USB de un ordenador que ha marcado «Compartir esta impresora»', a: 'compartida' },
    { s: 'La impresora de casa, enchufada por USB al portátil', a: 'local' },
  ];
  GENERADORES['tipo-impresora'] = () => {
    const d = elige(IMPRESORAS);
    return { enunciado: `${d.s} (local / de red / compartida)`, respuesta: d.a, respuestas: d.a === 'de red' ? ['de red', 'red', 'impresora de red'] : [d.a, 'impresora ' + d.a], formato: 'texto', traducible: true,
      pista: { local: 'Enchufada a tu ordenador y solo para ti: local.', 'de red': 'Va conectada a la red ella sola, con su IP: de red.', compartida: 'Enchufada a un ordenador que la deja usar a los demás: compartida (si ese ordenador se apaga, nadie imprime).' }[d.a] };
  };
})();

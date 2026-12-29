/* ============================================================
   Rutas de la flecha «🧭 ¿Dónde toco?» (19/12/2026, Carles)
   ============================================================
   Los alumnos se pierden en las simulaciones y pulsan al azar. En la
   barra de pasos (js/pasos-sim.js) hay un botón «🧭 ¿Dónde toco?» que
   enciende una flecha verde sobre lo siguiente que hay que tocar. Se
   apaga sola al cambiar de paso (primero lo intentan ellos).

   Aquí va, para cada simulación, la RUTA de cada punto de la misión:
   la lista de cosas que se tocan, en orden. La flecha señala la
   ÚLTIMA de la lista que se ve ahora en pantalla; así sigue sola los
   subpasos (Inicio → Calculadora → clic derecho → Anclar).

     FLECHAS('w-escritorio', [
       ['.w11-teclado'],                              // punto 1 de la misión
       ['.w11__tb--inicio', '.w11-inicio__app|Calculadora', '.w11-menu__item|Anclar a la barra'],
       …
     ]);

   Cada cosa de la ruta es:
     '.selector'            un elemento (el primero que se vea)
     '.selector|texto'      de esos, el que lleva ese texto
     '|texto'               cualquier botón, enlace, campo o fila de menú con ese texto
     function (caja) {…}    devuelve el elemento (o null)
     { en: …, pista: 'clic derecho' }   con una etiqueta junto a la flecha
     { en: …, si: caja => … }           solo cuando se cumple eso
   Un punto de la misión sin ruta (null) no lleva botón.

   En los atajos de teclado, la flecha señala el TECLADO de abajo, no
   las teclas: la combinación la buscan ellos en la tabla de la sesión.

   Las simulaciones sin misión (instalador, averías) van por pasos de
   la barra:  FLECHAS('instalador:windows', { pasos: [ruta1, ruta2…] }).

   Este archivo no toca las simulaciones: si una cambia de aspecto,
   basta con cambiar aquí su ruta. Va antes de js/pasos-sim.js.
   ============================================================ */
(function () {
  'use strict';
  const R = window.RUTAS_FLECHA = window.RUTAS_FLECHA || {};
  window.FLECHAS = (nombre, rutas) => { R[nombre] = Array.isArray(rutas) ? { mision: rutas } : rutas; };
})();

/* ============================================================
   Ayudas para escribir rutas
   ============================================================ */
(function () {
  'use strict';
  /* La ventana de la simulación cuyo título lleva ese texto (o null). */
  const W11 = window.W11F = {
    ventana: (caja, titulo) => Array.from(caja.querySelectorAll('.w11-v')).find(v => !v.hidden &&
      ((v.querySelector('.w11-v__titulo') || {}).textContent || '').includes(titulo)) || null,
    /* algo dentro de esa ventana: W11.en('Formatear', 'select') */
    en: (titulo, sel, texto) => caja => {
      const v = W11.ventana(caja, titulo);
      if (!v) return null;
      const t = texto && texto.toLowerCase();
      return Array.from(v.querySelectorAll(sel)).find(n => !t || (n.textContent || n.value || '').toLowerCase().includes(t)) || null;
    },
    teclado: { en: '.w11-kbd', pista: 'el atajo, en este teclado' },
    /* El grupo de botones donde está uno con ese texto: para elegir
       entre opciones sin señalar la buena. */
    grupo: (texto, pista) => ({
      en: caja => {
        const t = texto.toLowerCase();
        const b = Array.from(caja.querySelectorAll('button')).find(n => n.getClientRects().length && n.textContent.toLowerCase().includes(t));
        return b ? b.parentElement : null;
      },
      pista: pista || 'elige aquí',
    }),
    /* El control número k (desde 0) de los que hay en la simulación */
    control: (k, sel, pista) => ({
      en: caja => Array.from(caja.querySelectorAll(sel || 'select, input:not([type="hidden"]), textarea'))
        .filter(n => n.getClientRects().length && !n.closest('.pasos-sim'))[k] || null,
      pista: pista || '',
    }),
    /* Pantallas tipo formulario o asistente: lo primero que aún no han
       tocado (un desplegable, una casilla, una opción) y, si ya está
       todo tocado, el botón para seguir. No dice QUÉ elegir: solo dónde. */
    siguiente: (campos, botones, pista) => ({
      en: caja => {
        const ve = n => n.getClientRects().length && !n.disabled && !n.closest('.pasos-sim, .sim__registro, .sim__mision, .inst__registro');
        const tocado = n => TOCADOS.has(n) || Array.from(n.querySelectorAll('*')).some(m => TOCADOS.has(m));
        const libre = Array.from(caja.querySelectorAll(campos)).filter(ve).find(n => !tocado(n));
        if (libre) return libre;
        const bs = botones ? Array.from(caja.querySelectorAll(botones)).filter(ve).filter(n => !/empezar otra vez/i.test(n.textContent)) : [];
        return bs[bs.length - 1] || null;
      },
      pista: pista || '',
    }),
  };
  /* lo que ya han tocado en una simulación (para W11F.siguiente) */
  const TOCADOS = new WeakSet();
  const marca = e => {
    const n = e.target.closest && e.target.closest('input, select, textarea, button, [class*="opcion"], [class*="trozo"], [class*="part"]');
    if (n && n.closest('.lab')) TOCADOS.add(n);
  };
  document.addEventListener('change', marca, true);
  document.addEventListener('input', marca, true);
  document.addEventListener('pointerdown', marca, true);
})();

/* ============================================================
   Operaciones · U6 Windows (js/sim-windows.js)
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS, W = window.W11F;
  const der = (en, pista) => ({ en, pista: pista || 'clic derecho' });
  const dbl = en => ({ en, pista: 'doble clic' });
  /* La ventana que aún no está en su mitad: la del Explorador o la del Bloc */
  const sinColocar = caja => {
    const e = W.ventana(caja, 'Explorador') || W.ventana(caja, 'Documentos') || null;
    const b = W.ventana(caja, 'Bloc');
    const v = (e && e.dataset.estado !== 'izq') ? e : (b && b.dataset.estado !== 'der') ? b : null;
    return v && v.querySelector('.w11-v__barra');
  };

  F('w-escritorio', [
    [W.teclado],
    ['.w11__tb--inicio', der('.w11-inicio__app|Calculadora'), '.w11-menu__item|Anclar a la barra de tareas'],
    [{ en: sinColocar, pista: 'arrástrala al borde' }],
    [W.teclado],
    [{ en: '.w11__mostrar', pista: 'aquí, en la esquina' }],
  ]);

  F('w-archivos', [
    [{ en: '.w11__mostrar', pista: 'ver el escritorio' }, dbl('.w11-icono|Papelera'), der('.w11-exp__fila|trabajo-final'), '.w11-menu__item|Restaurar'],
    ['.w11-exp__cb|Ver', '.w11-menu__item|Mostrar', '.w11-menu__item|Elementos ocultos'],
    [der('.w11-exp__fila|normas-clase'), '.w11-menu__item|Propiedades', '.w11-prop__atrib', '|Aplicar'],
    ['.w11-exp__pi|Documentos', der('.w11-exp__fila|practicas-u6'), '.w11-menu__item|Mostrar más opciones', '.w11-menu__item|Enviar a', '.w11-menu__item|Escritorio (crear acceso directo)'],
    ['.w11-exp__pi|Documentos', { en: '.w11-exp__busca', pista: 'escribe aquí' }],
  ]);

  F('w-usb', [
    ['.w11-exp__pi|Vídeos', der('.w11-exp__fila|video-proyecto'), '.w11-menu__item|Copiar'],
    [{ en: '.w11-exp__pi|USB', pista: 'abre el USB' }],
    [der('.w11-exp__pi|USB'), '.w11-menu__item|Formatear', W.en('Formatear', 'select'), W.en('Formatear', 'button', 'Iniciar'), '.w11-dlg .w11-btn--primario'],
    ['.w11-exp__pi|Vídeos', der('.w11-exp__fila|video-proyecto'), '.w11-menu__item|Copiar'],
    [der('.w11-exp__pi|USB'), '.w11-menu__item|Expulsar'],
  ]);

  F('w-config', [
    ['.w11__tb--inicio', '.w11-inicio__app|Configuración', '.w11-cfg__ni|Cuentas', '.w11-cfg__tarjeta|Otros usuarios', '|Agregar cuenta', '|No tengo los datos', '|Agregar un usuario sin cuenta Microsoft'],
    ['.w11__tb--inicio', '.w11-inicio__app|Configuración', '.w11-cfg__ni|Cuentas', '.w11-cfg__tarjeta|Otros usuarios', '.w11-cfg__tarjeta|leo', '|Cambiar tipo de cuenta'],
    ['.w11__tb--inicio', '.w11-inicio__app|Configuración', '.w11-cfg__ni|Aplicaciones', '.w11-cfg__tarjeta|Aplicaciones instaladas', { en: caja => { const t = Array.from(caja.querySelectorAll('.w11-cfg__tarjeta')).find(n => n.textContent.includes('Turbo')); return t && t.querySelector('.w11-cfg__mas'); }, pista: 'los tres puntos' }, '.w11-menu__item|Desinstalar', '.w11-dlg .w11-btn--primario'],
    ['.w11__tb--inicio', '.w11-inicio__app|Configuración', '.w11-cfg__ni|Bluetooth', '.w11-cfg__tarjeta|Impresoras y escáneres', '.w11-sw', '.w11-cfg__tarjeta|aula 2B', '|Establecer como predeterminado'],
  ]);

  F('w-tareas', [
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de tareas'],
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de tareas', '.w11-tm__ni|Procesos', '.w11-tm__fila|BloqueCraft', '.w11-tm__b|Finalizar tarea'],
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de tareas', '.w11-tm__ni|Procesos', '.w11-tm__col|Memoria'],
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de tareas', '.w11-tm__ni|Aplicaciones de arranque', '.w11-tm__fila|Turbo', '.w11-tm__b|Deshabilitar'],
  ]);

  F('w-permisos', [
    [der('.w11-exp__fila|notas-1r'), '.w11-menu__item|Propiedades', '.w11-prop__tab|Seguridad', '.w11-perm__g|Alumnos'],
    [der('.w11-exp__fila|notas-1r'), '.w11-menu__item|Propiedades', '.w11-prop__tab|Seguridad', '|Editar', W.en('Permisos', '.w11-perm__g', 'Alumnos')],
    [der('.w11-exp__fila|notas-1r'), '.w11-menu__item|Propiedades', '.w11-prop__tab|Seguridad', '|Editar', W.en('Permisos', '.w11-perm__g', 'profe')],
  ]);
})();

/* ============================================================
   Operaciones · U1 archivos, U3-U4 servicios y navegador, U5
   sistemas, U8 redes (Windows 11 y Chrome de mentira)
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS, W = window.W11F;
  const der = (en, pista) => ({ en, pista: pista || 'clic derecho' });
  const dbl = en => ({ en, pista: 'doble clic' });
  const escribe = en => ({ en, pista: 'escribe aquí' });
  const arrastra = en => ({ en, pista: 'arrástralo' });
  const ESCRITORIO = { en: '.w11__mostrar', pista: 'ver el escritorio' };
  const PROPIEDADES = '.w11-menu__item|Propiedades';

  /* U1 · El ordenador y tus archivos */
  F('ordena-escritorio', [
    ['.w11-exp__pi|Escritorio', '.w11-exp__cb|Nuevo', '.w11-menu__item|Carpeta'],
    ['.w11-exp__pi|Escritorio', arrastra('.w11-exp__fila|Trabajo Final')],
    ['.w11-exp__cb|Ver', '.w11-menu__item|Mostrar', '.w11-menu__item|Extensiones de nombre de archivo'],
    [der('.w11-exp__fila|notas'), '.w11-menu__item|Cambiar nombre'],
  ]);
  F('sigue-ruta', [
    ['.w11-exp__pi|Disco local', dbl('.w11-exp__fila|Usuarios'), dbl('.w11-exp__fila|alumno'), dbl('.w11-exp__fila|Escritorio'), dbl('.w11-exp__fila|practicas-u0'), dbl('.w11-exp__fila|textos')],
    ['.w11-exp__pi|Descargas', der('.w11-exp__fila|perro'), '.w11-menu__item|Cortar'],
    [escribe('.lab__entrada')],
  ]);
  F('cabe-usb', [
    [der('.w11-exp__fila|trabajos-clase'), PROPIEDADES],
    [der('.w11-exp__fila|trabajos-clase'), '.w11-menu__item|Copiar', '.w11-exp__pi|USB'],
    [der('.w11-exp__pi|USB'), '.w11-menu__item|Expulsar'],
  ]);
  F('copia-drive', [
    ['.w11-exp__pi|Escritorio', der('.w11-exp__fila|mi-web'), '.w11-menu__item|Comprimir en archivo ZIP'],
    ['.w11-exp__pi|Escritorio', der('.w11-exp__fila|.zip'), '.w11-menu__item|Cambiar nombre'],
    ['.w11__tb|Chrome', '|Nuevo', '|Subir archivo'],
  ]);

  /* U3 · Publicación y servicios */
  F('foro', [
    ['.w11-web__a|Qué mod', '.w11-foro__acc|⋯', '|Mover a otro tema'],
    ['.w11-web__a|Minecraft se cierra al arrancar', '|Solución'],
    ['.w11-web__a|SE ME CIERRA', '.w11-foro__acc|🔧', '|Cerrar como duplicado'],
  ]);
  F('perfil', [
    ['.w11-fg__ni|Privacidad de la cuenta', '.w11-sw'],
    ['.w11-fg__ni|Publicaciones', '.w11-sw'],
    ['.w11-fg__ni|Mensajes', 'select'],
    ['.w11-fg__ni|Editar perfil', '.w11-sw'],
    ['.w11-fg__ni|Editar perfil', escribe('textarea.w11-web__campo')],
  ]);
  const compartir = nombre => [der('.w11-gd__fila|' + nombre, 'clic derecho o 👤+'), '|Compartir', '.w11-share__s'];
  F('compartir', [compartir('trabajo-grupo'), compartir('fotos-excursion'), compartir('dni-escaneado'), compartir('apuntes-u3')]);
  F('wiki', [
    ['.w11-web__a|Ver historial'],
    ['.w11-web__a|Ver historial', '|deshacer'],
    ['.w11-web__a|Ver historial', escribe('input.w11-web__campo')],
  ]);
  F('wiki-escribe', [
    ['.w11-web__a|📖 Wiki de clase', '.w11-web__a|RSS'],
    ['.w11-web__a|RSS', '|editar'],
    ['.w11-web__a|RSS', '|editar', escribe('input.w11-web__campo'), '|Guardar'],
    ['.w11-web__a|📖 Wiki de clase', '.w11-web__a|RSS', '.w11-web__a|Ver historial'],
  ]);

  /* U4 · Navegador, buscadores y correo */
  F('navegador', [
    [{ en: '.w11-ch__hb|⋮', pista: 'el menú de Chrome' }, '.w11-menu__item|Historial', '|Recientemente cerradas'],
    [arrastra('.w11-ch__m|Web de materiales'), '.w11-ch__m--carpeta'],
    ['.w11-ch__hb|⋮', '.w11-menu__item|Historial', escribe('input.w11-web__campo')],
    ['.w11-ch__tab-b|Wikipedia', { en: '.w11-ch__zoomb', pista: 'la lupa del zoom' }, '|Restablecer'],
  ]);
  F('buscador', [0, 1, 2, 3, 4].map(() => [escribe('input.w11-campo')]));
  F('bandeja', [
    ['.w11-mail__abrir|Netflix', '|phishing'],
    ['.w11-mail__estrella'],
    ['.w11-mail__abrir|Superofertas', '|spam'],
  ]);
  /* por pasos de la barra (hay más pasos que puntos de la misión) */
  F('correo-redacta', { pasos: [
    ['.w11-gm__yo'],
    ['.w11-gm__redactar', escribe('.w11-gm__para input')],
    ['.w11-gm__redactar', escribe('.w11-gm__as input, input.w11-gm__as')],
    ['.w11-gm__redactar', escribe('.w11-gm__comp-ta')],
    ['.w11-gm__redactar', { en: '.w11-gm__comp-pie button, .w11-gm__comp-pie [aria-label*="djunt"]', pista: 'el clip 📎' }, '|practicas-u1'],
    ['.w11-gm__redactar', '.w11-gm__enviar'],
    ['.w11-gm__carp|Recibidos', '.w11-gm__carp|Enviados'],
  ] });
  F('correo-cco', [
    ['.w11-gm__redactar', '|CCO'],
    ['.w11-gm__yo'],
    ['.w11-gm__redactar', '|CC'],
  ]);
  F('correo-ordena', [
    ['.w11-gm__abrir|Prueba Unidad 4', '|🏷'],
    ['.w11-gm__abrir|Prueba Unidad 4', '|🗄'],
    [{ en: '.w11-gm__carp|Recibidos', pista: 'primero la etiqueta' }, '.w11-gm__carp|Unidad 4'],
    ['.w11-gm__carp|Spam', '.w11-gm__abrir|Cambio de aula', '|No es spam'],
  ]);
  F('meet', { pasos: [
    ['.w11-web__a|meet.google.com'],
    ['.w11-web__a|meet.google.com', '.w11-meet__b|micrófono', '.w11-meet__b|cámara'],
    ['.w11-web__a|meet.google.com', '.w11-meet__unirse'],
    ['.w11-web__a|meet.google.com', '.w11-meet__unirse', '.w11-meet__b|Chat con todos', escribe('.w11-meet__panel input')],
    ['.w11-web__a|meet.google.com', '.w11-meet__unirse', '.w11-meet__b|mano'],
    ['.w11-web__a|meet.google.com', '.w11-meet__unirse', '.w11-meet__b|Personas'],
    ['.w11-web__a|meet.google.com', '.w11-meet__unirse', '.w11-meet__b|Abandonar la llamada'],
  ] });
  F('red-casa', [
    ['.w11-rt__ni|Red local'],
    ['.w11-rt__ni|Internet', '.w11__tb|Terminal'],
    ['.w11__tb|Terminal'],
    ['.w11__tb|Terminal'],
  ]);

  /* U5 · Sistemas operativos */
  F('dispositivos', [
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de dispositivos'],
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de dispositivos', '|Otros dispositivos', der('|Dispositivo desconocido'), '|Actualizar controlador'],
    [der('.w11__tb--inicio'), '.w11-menu__item|Administrador de dispositivos', '|Adaptadores de red', der('|AX201'), '|Actualizar controlador'],
  ]);
  F('bios', [
    [{ en: '.bios__power', pista: 'enciéndelo' }],
    [{ en: '.w11-kbd', pista: 'muévete con las flechas' }],
    [{ en: '.w11-kbd', pista: 'la tecla para guardar' }],
    [{ en: '.bios__power', pista: 'enciéndelo' }],
  ]);

  /* U8 · Redes y recursos compartidos */
  F('r-equipo', [
    ['.w11__tb--inicio', '.w11-inicio__app|Configuración', '.w11-cfg__ni|Sistema', '.w11-cfg__tarjeta|Información'],
    ['.w11-exp__pi|Red', '|Activar la detección', '|No, convertir la red'],
    ['.w11-exp__pi|Red', dbl('.w11-exp__fila|RECEPCION')],
    ['.w11-exp__pi|Red', dbl('.w11-exp__fila|RECEPCION'), dbl('.w11-exp__fila|horarios'), dbl('.w11-exp__fila|turnos')],
  ]);
  const propCompartir = c => [der('.w11-exp__fila|' + c), PROPIEDADES, '.w11-prop__tab|Compartir', '|Uso compartido avanzado'];
  F('r-compartir', [
    propCompartir('facturas').concat(['|Compartir esta carpeta', '|Permisos']),
    propCompartir('facturas').concat(['|Permisos', '|Agregar']),
    propCompartir('catalogo').concat(['|Permisos']),
    propCompartir('nominas').concat(['|Compartir esta carpeta']),
  ]);
  F('r-entrar', [
    [escribe('.w11-exp__miga')],
    [escribe('.w11-exp__miga'), der('.w11-exp__fila|catalogo-2027'), '.w11-menu__item|Copiar'],
    [dbl('.w11-icono|acceso-servidor'), '.w11-exp__pi|SERVIDOR', dbl('.w11-exp__fila|ventas')],
    [der('.w11-exp__pi|Este equipo'), '.w11-menu__item|Conectar a unidad de red', W.en('Conectar a unidad de red', 'select')],
  ]);
  F('r-mint', [
    ['.mint__pb|Gestor de archivos', { en: '.w11-kbd', pista: 'Ctrl + L' }],
    ['.mint__pb|Gestor de archivos', der('.mint-th__item|catalogo-2027'), '|Copiar'],
  ]);
  F('r-dispositivos', [
    ['.w11-cfg__ni|Bluetooth', '.w11-cfg__tarjeta|Impresoras y escáneres', '|Agregar dispositivo'],
    ['.w11-cfg__ni|Bluetooth', '.w11-cfg__tarjeta|Impresoras y escáneres', '.w11-cfg__tarjeta|RECEPCION', '|Abrir cola de impresión', der('|factura-0312'), '.w11-menu__item|Cancelar'],
    ['.w11-cfg__ni|Bluetooth', '.w11-sw', '|Agregar dispositivo', '|Bluetooth', '|JBL'],
  ]);
})();

/* ============================================================
   Operaciones · U7 Linux Mint (js/sim-linux.js, js/mint.js)
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS;
  const der = (en, pista) => ({ en, pista: pista || 'clic derecho' });
  const dbl = en => ({ en, pista: 'doble clic' });
  const TECLADO = { en: '.w11-kbd', pista: 'el atajo, en este teclado' };
  /* la orden se escribe en la Terminal: la flecha va a la línea de escribir */
  const TERMINAL = ['.mint__pb|Terminal', { en: '.mint-term__in', pista: 'escribe la orden aquí' }];
  const GESTOR = '.mint__pb|Gestor de archivos';

  F('l-escritorio', [
    [TECLADO, { en: '.mint-wm__buscar input, input.mint-wm__buscar', pista: 'escribe aquí' }],
    ['.mint__pb|Menú', der('.mint-wm__app|Calculadora'), '|Añadir al panel'],
    [TECLADO],
    [der('.mint-v__barra'), '|Mover a otro', { en: '.mint__area|2', pista: 'y aquí, para verla' }],
    ['.mint__pb|Menú', '.mint-wm__acc', '|Apagar'],
  ]);
  F('l-archivos', [
    [GESTOR, dbl('.mint-th__item|Documentos'), der('.mint-th__lista', 'clic derecho en un hueco'), '|Crear carpeta'],
    [GESTOR, '.mint-th__li|alumno', dbl('.mint-th__item|Descargas'), der('.mint-th__item|Mapa.png'), '|Cortar'],
    [GESTOR, dbl('.mint-th__item|Descargas'), TECLADO],
    [GESTOR, dbl('.mint-th__item|Documentos'), der('.mint-th__item|minecraft'), '|Crear un archivador'],
    [GESTOR, TECLADO],
  ]);
  F('l-terminal', [0, 1, 2, 3, 4, 5].map(() => TERMINAL));
  F('l-usb', [
    [GESTOR, '.mint-th__dev|KINGSTON', der('.mint-th__item|mapa-servidor'), '|Copiar'],
    TERMINAL,
    ['.mint__pb|Menú', '.mint-wm__app|Discos', '|16 GB', '|⚙', '|Formatear partición'],
    [GESTOR, { en: '.mint-th__eject', pista: 'expulsar ⏏' }],
  ]);
  F('l-programas', [
    TERMINAL, TERMINAL,
    ['.mint__pb|Menú', '.mint-wm__app|Gestor de software', '|VLC', '|Instalar'],
    TERMINAL, TERMINAL,
  ]);
  F('l-permisos', [TERMINAL, TERMINAL, TERMINAL, TERMINAL]);
  F('l-procesos', [
    [TECLADO],
    [TECLADO, '.mint-tm__col|CPU'],
    [TECLADO, '.mint-tm__fila--colgado', '|Terminar', '|Matar'],
    TERMINAL,
  ]);
})();

/* ============================================================
   Editor de código de mentira (VS Code): Operaciones U9 y Proyecto
   (js/sim-html.js, js/sim-proyecto.js). La flecha señala dónde se
   escribe; lo que hay que escribir lo dicen el paso y la sesión.
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS;
  const CODIGO = { todos: [{ en: 'textarea.probador__area', pista: 'escribe en el código' }] };
  ['html-primera', 'html-arregla-recetas', 'html-copia-toby', 'html-bocadillo', 'html-fotos-toby', 'html-copia-batido',
    'conecta-css', 'centra-tarjeta', 'arregla-caja', 'inventario', 'en-fila', 'consola-js', 'boton-muerto', 'suma-bien',
    'modo-noche', 'pasa-a-tu-web', 'sin-imagen', 'menu-roto', 'formulario-roto'].forEach(n => F(n, CODIGO));
  const ESCRIBE = ['.exp__item|index.html', { en: 'textarea.probador__area', pista: 'escribe en el código' }];
  F('html-noticia', [[{ en: '|Go Live', pista: 'abre la página' }], ESCRIBE, ESCRIBE, ESCRIBE, ESCRIBE]);
})();

/* ============================================================
   Operaciones · U5 instaladores (js/sim-instalar.js y
   js/lab-instalador.js): un asistente, pantalla a pantalla. La
   flecha va a lo primero de la pantalla que aún no han tocado y,
   después, al botón para seguir. No dice qué opción elegir.
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS, W = window.W11F;
  const CAMPOS = 'select, input:not([type="hidden"]), textarea, .isim__opcion, .isim__part, .isim__trozo, .isim__sw, .isim__grub-op';
  const SEGUIR = '.isim__btn--azul, .isim__btn--verde, .isim__btn--grande, .isim__btn, .lab__boton';
  const ASISTENTE = { todos: [W.siguiente(CAMPOS, SEGUIR)] };
  ['instala-windows', 'arranque-dual', 'instalador:', 'instalador:errores'].forEach(n => F(n, ASISTENTE));
  /* ¿Qué ha fallado?: la flecha va al grupo de respuestas, no a una */
  F('averias-instalacion:', { todos: [{ en: caja => { const b = Array.from(caja.querySelectorAll('.lab__boton')).find(n => !/empezar|otra aver/i.test(n.textContent)); return b && b.parentElement; }, pista: 'elige qué ha fallado' }] });
})();

/* ============================================================
   Instalaciones (js/sim-riesgos.js, sim-inalambrico.js,
   sim-dispositivos.js, sim-mapa-red.js, sim-subredes.js,
   sim-cableado.js). Casi todas son de decidir: la flecha va al
   control o al grupo de opciones, nunca a la opción buena.
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS, W = window.W11F;
  const FORM = 'select, input:not([type="hidden"]), textarea';
  const COMPROBAR = '.lab__boton';
  const sig = pista => W.siguiente(FORM, COMPROBAR, pista);

  /* UT2 · Prevención de riesgos */
  F('evalua-riesgos', { todos: [W.siguiente('.lab__fila[role="group"]', COMPROBAR, 'elige aquí')] });
  F('ordena-taller', { todos: [W.grupo('latiguillo cruzando', 'toca lo que está mal')] });
  F('coloca-puesto', [
    [W.control(0), W.control(1)],
    [W.control(3), W.control(2)],
    [W.control(4)],
    [W.control(5)],
  ]);

  /* Averías de los repasos (js/sim-averias.js): la caja dice qué toca */
  const averia = (que, pista) => ({ en: '.av[data-toca="' + que + '"] .av__' + que, pista });
  F('averias-fibra', { todos: [averia('mirar', 'elige con qué miras'), averia('opciones', 'haz la cuenta'), averia('arreglos', 'elige el arreglo'), averia('siguiente', '')] });

  /* UT5 · Inalámbricos */
  F('elige-banda', { todos: [sig('elige la red')] });
  F('router-seguro', { todos: [sig()] });
  F('coloca-repetidor', { todos: [sig()] });

  /* UT6 · Dispositivos de interconexión */
  F('tabla-mac', { todos: [sig()] });
  F('elige-switch', { todos: [sig()] });
  F('cuenta-dominios', { todos: [sig('cuenta y escribe')] });
  F('puerta-enlace', { todos: [sig()] });
  F('protege-empresa', { todos: [W.siguiente('.sim__pestana, ' + FORM, COMPROBAR, 'mira cada pestaña')] });

  /* UT3 · Mapa de red */
  F('mapa-dibuja', { todos: ['.sim__pestana|Mapa físico', W.grupo('PC-REC', 'elige un aparato')] });
  F('mapa-cambios', [
    ['.sim__pestana|Mapa físico', '.sim__pestana|Mapa lógico'],
    ['.sim__pestana|Mapa físico', W.grupo('Puerto', 'elige el puerto')],
  ]);

  /* UT7 · Subredes */
  F('da-ip', { todos: [W.grupo('Dársela', 'decide aquí')] });
  F('empresa-subredes', { todos: [sig()] });

  /* UT3 y UT8 · Talleres de cableado */
  F('crimpa-latiguillo', { todos: [W.grupo('Meter los dos capuchones', 'elige el paso')] });
  F('lee-comprobador', [0, 1, 2, 3].map(k => ['|Cable ' + (k + 1), W.grupo('Cable ' + (k + 1), 'mira las luces y elige')]));
  F('poncha-roseta', { todos: [W.grupo('Etiquetar', 'elige el paso')] });
  F('prueba-bocas', [
    [W.grupo('Latiguillo hecho', 'elige el latiguillo'), { en: '.simt-boca', pista: 'enchufa en cada boca' }],
    [{ en: '.simt-boca', pista: 'marca las que fallan' }],
    [{ en: '.simt-boca', pista: 'une A con B' }],
    [{ en: '.simt-boca', pista: 'une A con B' }, '|Ping', '|ping'],
  ]);
  /* De arrastrar (29/12/2026): la flecha va a lo primero que falta (el
     sitio vacío, no la pieza). Solo una cosa de la lista a la vez. */
  const hueco = (caja, id) => caja.querySelector('.simd-hueco[data-suelta="' + id + '"]:not(.simd-hueco--lleno)');
  const primero = cosas => ({ todos: cosas.map(([busca, pista], i) => ({
    en: caja => cosas.slice(0, i).some(c => c[0](caja)) ? null : busca(caja), pista })) });
  F('camino-cable', primero([
    [c => hueco(c, 's1'), 'aquí, un cable que se mueva'],
    [c => hueco(c, 's2'), 'aquí, donde se enchufa ese cable'],
    [c => hueco(c, 's3'), 'aquí, el cable que no se mueve'],
    [c => hueco(c, 's4'), 'aquí, donde acaba el cable fijo'],
    [c => hueco(c, 's5'), 'aquí, un cable que se mueva'],
    [c => c.querySelector('.simd-panel'), 'el número de la etiqueta de la toma'],
  ]));
  const cable = (c, k) => c.querySelector('button.simd-clavija[data-arrastra="cable-' + k + '"]');
  F('conecta-oficina', primero([
    [c => hueco(c, 'calle'), 'aquí, el que une la oficina con Internet'],
    [c => hueco(c, 'armario'), 'aquí, el que manda a cada PC lo suyo'],
    [c => cable(c, 'router') || cable(c, 'pc1') || cable(c, 'pc2') || cable(c, 'pc3'), 'a una boca libre del switch'],
    [c => hueco(c, 'techo'), 'aquí, el que da wifi'],
    [c => cable(c, 'ap'), 'a una boca que le dé corriente'],
  ]));
  F('monta-armario', { todos: [W.grupo('Panel de parcheo', 'añade las piezas aquí')] });
})();

/* ============================================================
   Operaciones · U6 sesión extra «Toma el control del PC»
   (js/sim-control.js, 21/12/2026)
   ============================================================ */
(function () {
  'use strict';
  const F = window.FLECHAS;
  const dbl = en => ({ en, pista: 'doble clic' });
  const GUARDAR = ['.w11__tb--inicio', '.w11-inicio__fila|Bloc de notas', { en: '.w11-bloc__texto', pista: 'pega aquí el código' }, '.w11-bloc__mb|Archivo', '.w11-menu__item|Guardar como', { en: '.w11-dlg select', pista: 'Todos los archivos' }];
  F('w-control-bat', [
    GUARDAR,
    [dbl('.w11-icono[aria-label="control.bat"]')],
    GUARDAR.concat([dbl('.w11-icono[aria-label="apagar.bat"]')]),
    [dbl('.w11-icono[aria-label="salvar.bat"]')],
  ]);
  const PS = ['.w11__tb--app[aria-label^="Windows PowerShell"]', { en: '.w11-term--ps .w11-term__in', pista: 'pega aquí el código' }];
  F('w-control-ps', [PS, PS, PS, PS]);
})();

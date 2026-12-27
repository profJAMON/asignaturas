/* ============================================================
   Calendario de ritmo — Operaciones Básicas (OACE, 3030)
   ============================================================

   Para qué
   --------
   Fecha prevista de cada unidad, de cada sesión y de cada examen, para
   saber a lo largo del curso si vamos bien de tiempo. Operaciones solo
   se da en 1º (un único grupo), así que, a diferencia de
   data/calendario-instalaciones.js, aquí NO hay nivel de "grupos":
   cada unidad lleva directamente { inicio, fin }, su "examen" y cada
   sesión su "fecha". Este archivo es la ÚNICA fuente de esas fechas:
   ni las sesiones ni curso-operaciones.json las llevan dentro.

   Quién lo usa
   ------------
   js/calendario.js (el mismo que usa Instalaciones) lo lee para pintar
   la fecha junto a cada sesión en la barra lateral, en la propia sesión
   y en calendario.html?a=operaciones.

   Cambio de enfoque (28/09/2026)
   ------------------------------
   Todo el curso hasta Semana Santa es teórico; HTML/CSS pasa al final
   (desde el lunes 5 de abril de 2027). JavaScript, Python y Git salen
   de la asignatura. Las unidades se han renumerado; los id de unidad
   y de sesión NO cambian (romperían enlaces):
     - el-ordenador-y-tus-archivos  → Unidad 1 (antes U0)
     - fundamentos-internet         → Unidad 2
     - publicacion-web              → Unidad 3. Servicios de Internet
                                      (sin "Publicar de verdad", que pasa
                                      a la unidad de HTML)
     - html-css-practico            → Unidad 9 (antes U1). Rehecha el
                                      12/12/2026: 10 sesiones del 26/04 al
                                      31/05 (25 h; el 3/5 es festivo) y
                                      examen el jue 03/06.
   Unidad 4 (navegador-servicios-internet): creada el 01/10/2026, con
   3 sesiones (16/11, 19/11 y 23/11) + glosario; examen el jue 26/11.
   Unidades 5-8: aún no existen en la web; id y títulos provisionales.
   La Unidad 8 (Redes) está PENDIENTE DE DECIDIR: los alumnos son los
   mismos que los de 1r de Instalaciones y se solaparía. Si se quita,
   sus horas pasan a Windows y Linux o quedan de margen.

   Cómo se ha calculado
   ---------------------
   - Horario 2026-27: lunes 2 h (15:00-16:50) + jueves 3 h (18:15-20:55).
   - Del 21/09/2026 al 18/06/2027 (en 1º no hay prácticas en empresa).
   - Sin clase (data/no-lectivo.js, corregido el 13/10/2026): 12 oct,
     1 nov, 7 y 8 dic, Navidad (23/12-06/01), 1 y 2 mar, Pascua
     (25/03-04/04), 1 y 3 may. Las fechas de abajo se calcularon con el
     calendario anterior (sin el 3 may): la U9 tiene un lunes menos.
   - Los exámenes son siempre en jueves, de 19:10 a 21:00 (2 h), así que
     cada unidad con examen termina en jueves y ese día queda ~1 h de
     clase antes del examen (repaso de la unidad).
   - Teoría: 107 h del 01/10 al 18/03, con margen en Windows y Linux
     (las unidades más prácticas). Evaluaciones: 1ª = Unidades 1-5
     (examen de la U5 el 17/12); 2ª = Unidades 6-8 (examen de la U8 el
     18/03, en la semana de evaluación). El lunes 22/03 queda libre.
   - HTML/CSS: 45 h del 05/04 al 03/06; la semana del 07/06 queda para
     recuperaciones, antes de la semana de la 3ª evaluación (14/06).
   - Dentro de una unidad las sesiones se reparten a partes iguales sobre
     las horas de clase (mismo método que Instalaciones). La fecha de una
     sesión es el día en que empieza. Los glosarios no llevan fecha.

   Cambio del 22/10/2026
   ---------------------
   El examen de la U2 pasa del jueves 22/10 al MARTES 27/10, 19:10 (no
   les dio tiempo a hacer el resumen). Ese martes Carles cambia las 3 h
   de Instalaciones 1r por las del jueves 29/10 de Operaciones. La U3
   pierde ese jueves: su Sesión 3 pasa al 05/11 y el lunes 09/11 queda
   para resumen y repaso; su examen sigue el jueves 12/11.

   Cambio del 27/10/2026
   ---------------------
   Cada unidad con resumen (o manual) tiene su sesión de resumen, el día
   de antes del examen, para que siempre haya tiempo de hacerlo (si no se
   entrega antes del examen, -1 punto en el examen). La U4 no tenía hueco:
   todo se corre un día. Resumen de la U4 el jue 26/11 y su examen el LUNES
   30/11 a las 15:00; la U5 empieza el jue 03/12 (S1 03/12, S2 10/12, S3
   14/12, manual 17/12) y su examen es el LUNES 21/12 a las 15:00. La U6
   empieza el 07/01 y pierde 2 h de su margen (20 -> 18 h). Una unidad
   puede llevar su propia "horaExamen", que manda sobre la general.

   Cambio del 16/11/2026
   ---------------------
   Vamos una sesión por detrás: la S1 de la U4 se dio el jue 12/11 y el
   lun 16/11 toca la S2. Examen CONJUNTO de las Unidades 3 y 4 el JUEVES
   26/11 a las 19:10 (va en la U4, con "examenTitulo" y "avisoExamenDe").
   U4: S1 12/11, S2 16/11, S3 19/11, resumen lun 23/11, examen jue 26/11.
   La U5 se adelanta un día: S1 lun 30/11, S2 03/12, S3 10/12, manual lun
   14/12 y examen el JUEVES 17/12 a las 19:10 (vuelve a caer en la semana
   de la 1ª evaluación). El lun 21/12 queda libre; la U6 no cambia.

   Unidad 7, Linux (16/11/2026)
   ----------------------------
   Creada con 6 sesiones + resumen: lun 01/02, jue 04/02, lun 08/02,
   jue 11/02, lun 15/02, jue 18/02; resumen lun 22/02; examen jue
   25/02 a las 19:10. Sin cambios en las demás unidades.

   Cambio del 29/11/2026 (decidido por Carles)
   -------------------------------------------
   El resumen (y el manual de la U5) desaparece: no lo hacían. La sesión
   «resumen-*» de cada unidad pasa a ser «Repaso de la unidad» (ronda
   rápida en la pantalla grande + dossier de repaso en papel, que se
   corrige en clase el día siguiente). Ya no hay -1 en el examen.
   La U5 se alarga: S4 Instalar Windows 11 (lun 14/12), S5 Windows y Linux
   en el mismo ordenador (jue 17/12), lun 21/12 de margen; dossier jue 07/01,
   corrección lun 11/01 y EXAMEN DE LA U5 EL JUEVES 14/01, 19:10. La
   junta de la 1ª evaluación es el mié 16/12: la U5 cuenta en la 2ª.
   U6: lun 18/01 … repaso jue 04/02, corrección lun 08/02, examen jue
   11/02. U7: lun 15/02 … repaso jue 11/03, corrección lun 15/03,
   examen jue 18/03. La U8 (Redes) se queda sin hueco: si se da, habría
   que recortar en otra unidad.

   Unidad 8 creada (12/12/2026, Carles)
   ------------------------------------
   U8 «La red de la oficina» (redes-recursos-compartidos), enfoque de
   usuario de oficina para no repetir Instalaciones: S1 lun 22/03, S2 lun
   05/04, S3 jue 08/04, S4 lun 12/04, repaso + dossier jue 15/04,
   corrección lun 19/04 y EXAMEN DE LA U8 EL JUEVES 22/04, 19:10. Cuenta
   en la 3ª evaluación. La U9 (HTML y CSS) empieza el lun 26/04 (30 h) y
   su examen sigue el jue 03/06.

   Examen conjunto de la U5 y la U6 (27/12/2026, Carles)
   -----------------------------------------------------
   La U5 ya no tiene examen propio el 14/01: entra con la U6 el JUEVES
   11/02 (va en la U6, con "examenTitulo"). Un solo dossier el 04/02.
   La U7 sigue sola el jue 18/03.

   Cómo actualizar
   ---------------
   Si el ritmo real se desvía: edita las fechas de la unidad afectada
   (y las siguientes si el desfase se arrastra), o pide que se
   recalcule a partir de la fecha real en la que vais.

   Aviso del examen en cada sesión: QUITADO el 09/12/2026 (Carles).
   Los exámenes se avisan con los post-its del tablón de avisos del
   campus. Para mover un examen basta con cambiar aquí su "examen": se
   actualiza solo en la barra lateral y en el calendario.
   "horaExamen" y "avisoExamenDe" ya no se usan.
   ============================================================ */
const CALENDARIO_OPERACIONES = {
  "actualizado": "2026-12-27",
  "horaExamen": "19:10",
  "nota": "Fechas calculadas a partir de las horas por unidad y el horario real (lunes 2 h + jueves 3 h), con el calendario escolar 2026-2027. Los exámenes son de 19:10 a 21:00, normalmente en jueves. Pueden retrasarse; sirven para saber si vas bien de tiempo, no como fecha exacta.",
  "unidades": [
    {
      "id": "antes-de-empezar",
      "titulo": "Antes de empezar",
      "horas": 1,
      "sesiones": [
        "formas-de-evaluar"
      ],
      "fechas": {
        "inicio": "2026-09-21",
        "fin": "2026-09-21"
      }
    },
    {
      "id": "el-ordenador-y-tus-archivos",
      "titulo": "Unidad 1. El ordenador y tus archivos",
      "horas": 5,
      "sesiones": [
        "sesion-1-teclado-explorador",
        "sesion-2-rutas-descargas",
        "sesion-3-propiedades-este-equipo",
        "sesion-4-copia-seguridad-drive"
      ],
      "fechas": {
        "inicio": "2026-09-21",
        "fin": "2026-09-28"
      }
    },
    {
      "id": "fundamentos-internet",
      "titulo": "Unidad 2. Fundamentos de Internet",
      "horas": 16,
      "sesiones": [
        "sesion-1-cliente-servidor-ip-dns",
        "sesion-2-red-desde-la-terminal",
        "sesion-3-navegador-devtools",
        "sesion-4-url-http-basico",
        "sesion-5-que-hace-falta-publicar",
        "resumen-fundamentos-internet"
      ],
      "fechas": {
        "inicio": "2026-10-01",
        "fin": "2026-10-27"
      },
      "examen": "2026-10-27"
    },
    {
      "id": "publicacion-web",
      "titulo": "Unidad 3. Servicios de Internet",
      "horas": 15,
      "sesiones": [
        "sesion-2-blogs-wikis",
        "sesion-3-redes-sociales-nube",
        "sesion-4-gestores-contenidos-p2p",
        "resumen-publicacion-web"
      ],
      "fechas": {
        "inicio": "2026-10-26",
        "fin": "2026-11-09"
      }
    },
    {
      "id": "navegador-servicios-internet",
      "titulo": "Unidad 4. El navegador, buscadores y correo",
      "horas": 12,
      "sesiones": [
        "sesion-1-el-navegador",
        "sesion-2-buscadores-privacidad",
        "sesion-3-correo-mensajeria",
        "resumen-navegador-servicios-internet"
      ],
      "fechas": {
        "inicio": "2026-11-12",
        "fin": "2026-11-26"
      },
      "examen": "2026-11-26",
      "examenTitulo": "Examen de las Unidades 3 y 4",
      "avisoExamenDe": "de las Unidades 3 y 4"
    },
    {
      "id": "sistemas-operativos",
      "titulo": "Unidad 5. Sistemas operativos: virtualización e instalación",
      "horas": 21,
      "sesiones": [
        "sesion-1-software-sistemas-operativos",
        "sesion-2-maquinas-virtuales",
        "sesion-3-instalar-linux",
        "sesion-4-instalar-windows",
        "sesion-5-arranque-dual",
        "resumen-sistemas-operativos"
      ],
      "fechas": {
        "inicio": "2026-11-30",
        "fin": "2027-01-14"
      }
    },
    {
      "id": "windows",
      "titulo": "Unidad 6. Windows",
      "horas": 18,
      "sesiones": [
        "sesion-1-escritorio-ventanas",
        "sesion-2-archivos-a-fondo",
        "sesion-3-unidades-usb",
        "sesion-4-usuarios-aplicaciones",
        "sesion-5-tareas-permisos",
        "resumen-windows"
      ],
      "fechas": {
        "inicio": "2027-01-18",
        "fin": "2027-02-11"
      },
      "examen": "2027-02-11",
      "examenTitulo": "Examen de las Unidades 5 y 6"
    },
    {
      "id": "linux",
      "titulo": "Unidad 7. Linux",
      "horas": 20,
      "sesiones": [
        "sesion-1-linux-escritorio",
        "sesion-2-archivos-linux",
        "sesion-3-terminal",
        "sesion-4-usb-linux",
        "sesion-5-usuarios-programas",
        "sesion-6-permisos-procesos",
        "resumen-linux"
      ],
      "fechas": {
        "inicio": "2027-02-15",
        "fin": "2027-03-18"
      },
      "examen": "2027-03-18"
    },
    {
      "id": "redes-recursos-compartidos",
      "titulo": "Unidad 8. La red de la oficina",
      "horas": 15,
      "sesiones": [
        "sesion-1-equipo-en-red",
        "sesion-2-compartir-carpeta",
        "sesion-3-entrar-compartido",
        "sesion-4-impresoras-bluetooth",
        "resumen-redes-recursos-compartidos"
      ],
      "fechas": {
        "inicio": "2027-03-22",
        "fin": "2027-04-22"
      },
      "examen": "2027-04-22"
    },
    {
      "id": "html-css-practico",
      "titulo": "Unidad 9. Crea tu web: HTML y CSS",
      "horas": 25,
      "sesiones": [
        "sesion-1-tu-primera-web",
        "sesion-2-texto-listas-imagenes",
        "sesion-3-vscode-enlaces",
        "sesion-4-tablas-formularios",
        "sesion-5-tu-web-html",
        "sesion-6-css-colores-clases",
        "sesion-7-cajas-hover",
        "sesion-8-flexbox",
        "sesion-9-tu-web-css-publicar",
        "sesion-10-simulacro"
      ],
      "fechas": {
        "inicio": "2027-04-26",
        "fin": "2027-06-03"
      },
      "examen": "2027-06-03"
    }
  ],
  "sesiones": {
    "formas-de-evaluar": {
      "titulo": "Formas de evaluar",
      "unidad": "antes-de-empezar",
      "fecha": "2026-09-21"
    },
    "sesion-1-teclado-explorador": {
      "titulo": "Sesión 1 — El teclado y el explorador de archivos",
      "unidad": "el-ordenador-y-tus-archivos",
      "fecha": "2026-09-21"
    },
    "sesion-2-rutas-descargas": {
      "titulo": "Sesión 2 — Rutas y descargas",
      "unidad": "el-ordenador-y-tus-archivos",
      "fecha": "2026-09-24"
    },
    "sesion-3-propiedades-este-equipo": {
      "titulo": "Sesión 3 — Propiedades de un archivo y Este equipo",
      "unidad": "el-ordenador-y-tus-archivos",
      "fecha": "2026-09-24"
    },
    "sesion-4-copia-seguridad-drive": {
      "titulo": "Sesión 4 — Copia de seguridad en Drive",
      "unidad": "el-ordenador-y-tus-archivos",
      "fecha": "2026-09-24"
    },
    "sesion-1-cliente-servidor-ip-dns": {
      "titulo": "Sesión 1. Cliente-servidor, IP y DNS",
      "unidad": "fundamentos-internet",
      "fecha": "2026-10-01"
    },
    "sesion-2-red-desde-la-terminal": {
      "titulo": "Sesión 2. La red desde la terminal",
      "unidad": "fundamentos-internet",
      "fecha": "2026-10-05"
    },
    "sesion-3-navegador-devtools": {
      "titulo": "Sesión 3. El navegador y sus herramientas (DevTools)",
      "unidad": "fundamentos-internet",
      "fecha": "2026-10-08"
    },
    "sesion-4-url-http-basico": {
      "titulo": "Sesión 4. Anatomía de una URL y HTTP básico",
      "unidad": "fundamentos-internet",
      "fecha": "2026-10-15"
    },
    "sesion-5-que-hace-falta-publicar": {
      "titulo": "Sesión 5. Qué hace falta para publicar",
      "unidad": "fundamentos-internet",
      "fecha": "2026-10-19"
    },
    "resumen-fundamentos-internet": {
      "titulo": "Sesión 6. Repaso de la unidad",
      "unidad": "fundamentos-internet",
      "fecha": "2026-10-22"
    },
    "sesion-2-blogs-wikis": {
      "titulo": "Sesión 1. Blogs, foros y wikis",
      "unidad": "publicacion-web",
      "fecha": "2026-10-26"
    },
    "sesion-3-redes-sociales-nube": {
      "titulo": "Sesión 2. Redes sociales, sindicación y la nube",
      "unidad": "publicacion-web",
      "fecha": "2026-11-02"
    },
    "sesion-4-gestores-contenidos-p2p": {
      "titulo": "Sesión 3. Gestores de contenidos y redes P2P",
      "unidad": "publicacion-web",
      "fecha": "2026-11-05"
    },
    "resumen-publicacion-web": {
      "titulo": "Sesión 4. Repaso de la unidad",
      "unidad": "publicacion-web",
      "fecha": "2026-11-09"
    },
    "sesion-1-el-navegador": {
      "titulo": "Sesión 1. El navegador: pestañas, favoritos e historial",
      "unidad": "navegador-servicios-internet",
      "fecha": "2026-11-12"
    },
    "sesion-2-buscadores-privacidad": {
      "titulo": "Sesión 2. Buscadores y privacidad al navegar",
      "unidad": "navegador-servicios-internet",
      "fecha": "2026-11-16"
    },
    "sesion-3-correo-mensajeria": {
      "titulo": "Sesión 3. Correo electrónico, mensajería y videollamadas",
      "unidad": "navegador-servicios-internet",
      "fecha": "2026-11-19"
    },
    "resumen-navegador-servicios-internet": {
      "titulo": "Sesión 4. Repaso de la unidad",
      "unidad": "navegador-servicios-internet",
      "fecha": "2026-11-23"
    },
    "sesion-1-software-sistemas-operativos": {
      "titulo": "Sesión 1. El software y los sistemas operativos",
      "unidad": "sistemas-operativos",
      "fecha": "2026-11-30"
    },
    "sesion-2-maquinas-virtuales": {
      "titulo": "Sesión 2. Máquinas virtuales y preparar la instalación",
      "unidad": "sistemas-operativos",
      "fecha": "2026-12-03"
    },
    "sesion-3-instalar-linux": {
      "titulo": "Sesión 3. Instalar Linux en una máquina virtual",
      "unidad": "sistemas-operativos",
      "fecha": "2026-12-10"
    },
    "sesion-4-instalar-windows": {
      "titulo": "Sesión 4. Instalar Windows 11",
      "unidad": "sistemas-operativos",
      "fecha": "2026-12-14"
    },
    "sesion-5-arranque-dual": {
      "titulo": "Sesión 5. Windows y Linux en el mismo ordenador",
      "unidad": "sistemas-operativos",
      "fecha": "2026-12-17"
    },
    "resumen-sistemas-operativos": {
      "titulo": "Sesión 6. Repaso de la unidad",
      "unidad": "sistemas-operativos",
      "fecha": "2027-01-07"
    },
    "sesion-1-escritorio-ventanas": {
      "titulo": "Sesión 1. El escritorio, el menú Inicio y las ventanas",
      "unidad": "windows",
      "fecha": "2027-01-18"
    },
    "sesion-2-archivos-a-fondo": {
      "titulo": "Sesión 2. Archivos a fondo: Papelera, accesos directos y atributos",
      "unidad": "windows",
      "fecha": "2027-01-21"
    },
    "sesion-3-unidades-usb": {
      "titulo": "Sesión 3. Unidades: formatear un USB y ganar espacio",
      "unidad": "windows",
      "fecha": "2027-01-25"
    },
    "sesion-4-usuarios-aplicaciones": {
      "titulo": "Sesión 4. Cuentas de usuario, aplicaciones e impresoras",
      "unidad": "windows",
      "fecha": "2027-01-28"
    },
    "sesion-5-tareas-permisos": {
      "titulo": "Sesión 5. Administrador de tareas, permisos y restaurar el sistema",
      "unidad": "windows",
      "fecha": "2027-02-01"
    },
    "resumen-windows": {
      "titulo": "Sesión 6. Repaso de la unidad",
      "unidad": "windows",
      "fecha": "2027-02-04"
    },
    "sesion-1-linux-escritorio": {
      "titulo": "Sesión 1. Linux y su escritorio",
      "unidad": "linux",
      "fecha": "2027-02-15"
    },
    "sesion-2-archivos-linux": {
      "titulo": "Sesión 2. Archivos en Linux: todo cuelga de /",
      "unidad": "linux",
      "fecha": "2027-02-18"
    },
    "sesion-3-terminal": {
      "titulo": "Sesión 3. La terminal",
      "unidad": "linux",
      "fecha": "2027-02-22"
    },
    "sesion-4-usb-linux": {
      "titulo": "Sesión 4. Unidades y USB en Linux",
      "unidad": "linux",
      "fecha": "2027-02-25"
    },
    "sesion-5-usuarios-programas": {
      "titulo": "Sesión 5. Usuarios, sudo e instalar programas",
      "unidad": "linux",
      "fecha": "2027-03-04"
    },
    "sesion-6-permisos-procesos": {
      "titulo": "Sesión 6. Permisos y procesos",
      "unidad": "linux",
      "fecha": "2027-03-08"
    },
    "resumen-linux": {
      "titulo": "Sesión 7. Repaso de la unidad",
      "unidad": "linux",
      "fecha": "2027-03-11"
    },
    "sesion-1-equipo-en-red": {
      "titulo": "Sesión 1. Tu ordenador en la red de la oficina",
      "unidad": "redes-recursos-compartidos",
      "fecha": "2027-03-22"
    },
    "sesion-2-compartir-carpeta": {
      "titulo": "Sesión 2. Compartir una carpeta",
      "unidad": "redes-recursos-compartidos",
      "fecha": "2027-04-05"
    },
    "sesion-3-entrar-compartido": {
      "titulo": "Sesión 3. Entrar en lo compartido",
      "unidad": "redes-recursos-compartidos",
      "fecha": "2027-04-08"
    },
    "sesion-4-impresoras-bluetooth": {
      "titulo": "Sesión 4. Impresoras y dispositivos inalámbricos",
      "unidad": "redes-recursos-compartidos",
      "fecha": "2027-04-12"
    },
    "resumen-redes-recursos-compartidos": {
      "titulo": "Sesión 5. Repaso de la unidad",
      "unidad": "redes-recursos-compartidos",
      "fecha": "2027-04-15"
    },
    "sesion-1-tu-primera-web": {
      "titulo": "Sesión 1. Tu primera página web",
      "unidad": "html-css-practico",
      "fecha": "2027-04-26"
    },
    "sesion-2-texto-listas-imagenes": {
      "titulo": "Sesión 2. Texto, listas e imágenes",
      "unidad": "html-css-practico",
      "fecha": "2027-04-29"
    },
    "sesion-3-vscode-enlaces": {
      "titulo": "Sesión 3. VS Code y enlaces",
      "unidad": "html-css-practico",
      "fecha": "2027-05-06"
    },
    "sesion-4-tablas-formularios": {
      "titulo": "Sesión 4. Tablas y formularios",
      "unidad": "html-css-practico",
      "fecha": "2027-05-10"
    },
    "sesion-5-tu-web-html": {
      "titulo": "Sesión 5. Tu web con HTML",
      "unidad": "html-css-practico",
      "fecha": "2027-05-13"
    },
    "sesion-6-css-colores-clases": {
      "titulo": "Sesión 6. CSS: colores, letras y clases",
      "unidad": "html-css-practico",
      "fecha": "2027-05-17"
    },
    "sesion-7-cajas-hover": {
      "titulo": "Sesión 7. Cajas y hover",
      "unidad": "html-css-practico",
      "fecha": "2027-05-20"
    },
    "sesion-8-flexbox": {
      "titulo": "Sesión 8. Flexbox",
      "unidad": "html-css-practico",
      "fecha": "2027-05-24"
    },
    "sesion-9-tu-web-css-publicar": {
      "titulo": "Sesión 9. Tu web con CSS y publicada",
      "unidad": "html-css-practico",
      "fecha": "2027-05-27"
    },
    "sesion-10-simulacro": {
      "titulo": "Sesión 10. Simulacro del examen",
      "unidad": "html-css-practico",
      "fecha": "2027-05-31"
    }
  }
}
;

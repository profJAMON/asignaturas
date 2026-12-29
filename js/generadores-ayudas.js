/* ============================================================
   Primera pista de los ejercicios generados (29/12/2026, Carles)
   ============================================================
   Al PRIMER fallo sale una pista SIN la solución; al segundo, la
   solución con la «pista» de siempre (js/actividades.js). Aquí está
   la primera pista de cada generador:
     'clave': 'texto'                      la misma para todas
     'clave': (enunciado, pregunta) => …   si depende de la pregunta
   Cómo se escribe: dice cómo se hace o dónde mirar, nunca la
   respuesta de ESA pregunta. Corta y de tú.
   Un generador que no esté aquí usa su «pista», que entonces no puede
   llevar la solución (topologías, wifi, fibra…: son tablas).
   Se carga después de todos los generadores.
   ============================================================ */

const AYUDAS = (function () {
  'use strict';

  const SALTO = 'El salto es 256 menos el último número de la máscara que no sea 0.';
  const BINARIO = 'Escribe encima de las cifras 128, 64, 32, 16, 8, 4, 2 y 1. Suma solo los que tienen un 1 debajo.';

  /* Subredes: cuántos bits se cogen y, luego, lo que se pregunta. */
  function mascaraSubred(bits) {
    return e => {
      const coger = e.includes('equipos en cada subred —')
        ? `Suma 2 a los equipos y busca la primera potencia de 2 que llegue: esos bits son de host. Coges los que faltan hasta ${bits}.`
        : 'Busca la primera potencia de 2 que llegue a las subredes que necesitas: el exponente son los bits que coges.';
      const luego = e.includes('cuántos bits') ? ''
        : e.includes('máscara nueva') ? ' Los bits cogidos valen, en orden, 128, 64, 32, 16, 8, 4, 2 y 1: súmalos.' + (bits === 16 ? ' Con 8 se llena el 3º número (255) y sigues en el 4º.' : '')
        : e.includes('salto: en el') ? ' Si coges 8 bits o menos, el salto cae en el 3º número. Si coges más, en el 4º.'
        : e.includes('salto') ? ' ' + SALTO
        : e.includes('cuántas subredes') ? ' Salen 2 elevado a los bits que coges.'
        : ' Caben 2 elevado a los bits de host, menos 2.';
      return coger + luego;
    };
  }
  /* Red, primero, último o broadcast de una subred. */
  function trozoSubred(e) {
    if (e.includes('broadcast')) return SALTO + ' El broadcast es la dirección justo antes de la subred siguiente.';
    if (e.includes('primer equipo')) return SALTO + ' El primer equipo es la dirección de red de esa subred más 1.';
    if (e.includes('último equipo')) return SALTO + ' El último equipo es el broadcast de esa subred menos 1.';
    return SALTO + ' La 1ª subred empieza en 0 y cada subred empieza un salto más allá.';
  }
  const velocidad = 'Mira el número del principio: son Mbps. Si lleva una G detrás, son Gbps. Y 1000 Mbps son 1 Gbps.';
  const perdida = 'Suma tres cosas: los km por 3,5 (multimodo) o por 0,5 (monomodo), las conexiones por 0,75 y los empalmes por 0,3. Los metros, antes, a km.';
  const SERVICIOS = 'Foro: preguntas y respuestas. Blog: entradas con fecha de un autor. Wiki: muchos editan la misma página.';
  const RED_RSS_NUBE = 'Red social: perfil y seguidores. RSS: te avisa de lo nuevo de varias webs. Nube: tus archivos o programas están en Internet.';

  return {
    /* Números y direcciones (generadores.js) */
    'binario-a-decimal': BINARIO,
    'binario-mixto': e => e.includes('a decimal') ? BINARIO : 'Divide entre 2 una y otra vez y lee los restos de abajo arriba.',
    'unidades-informacion': e => {
      const orden = ['B', 'KB', 'MB', 'GB', 'TB'];
      const u = e.match(/\b(B|KB|MB|GB|TB)\b/g) || [];
      const d = orden.indexOf(u[0]) - orden.indexOf(u[1]);
      const n = Math.abs(d);
      return `De ${u[0]} a ${u[1]} hay ${n} ${n === 1 ? 'escalón' : 'escalones'}. ${d > 0 ? 'Multiplica por' : 'Divide entre'} 1024 ${n === 1 ? 'una vez' : n + ' veces'}.`;
    },
    'bits-y-bytes': e => e.includes('archivo') ? 'Pasa los MB a megabits: multiplica por 8. Después divide entre la velocidad.'
      : e.includes('conexión') ? 'Mbps son megabits y te piden megabytes: 8 bits hacen 1 byte.'
      : 'Cada byte son 8 bits.',
    'cuantos-caben': 'Divide lo que ocupa entre lo que cabe en uno. Si salen decimales, redondea hacia arriba.',
    'clase-de-ip': 'Mira solo el primer número. A: 1 a 126. B: 128 a 191. C: 192 a 223. D: 224 a 239. E: 240 a 255.',
    'mascara-por-defecto': 'Mira la clase por el primer número. La A tiene un 255; la B, dos; la C, tres. El resto son ceros.',
    'parte-de-red': 'Mira la clase. La red es el primer número en la A, los dos primeros en la B y los tres primeros en la C. Lo demás es host.',
    'cidr-a-mascara': e => e.includes('decimal') ? 'Cada 8 unos hacen un 255. Los unos que sobran valen, en orden, 128, 64, 32, 16, 8, 4, 2 y 1: súmalos.'
      : 'Cada 255 son 8 unos. Si hay otro número, pásalo a binario y cuenta también sus unos.',
    'hosts-por-mascara': 'Resta a 32 el número de la barra: son los bits de host. Haz 2 elevado a esos bits y resta 2.',
    'red-y-broadcast': e => 'Los bits de host son 32 menos el número de la barra. El salto es 2 elevado a esos bits. ' + (
      e.includes('BROADCAST') ? 'El broadcast es la dirección justo antes del bloque siguiente.'
      : e.includes('PRIMERA') ? 'La primera es la dirección de red más 1.'
      : e.includes('ÚLTIMA') ? 'La última es el broadcast menos 1.'
      : 'La red es donde empieza el bloque de esa IP.'),
    'misma-red': 'Calcula el salto y mira en qué bloque cae cada IP. Están en la misma red si caen en el mismo bloque.',
    'subred-c-mascara': mascaraSubred(8),
    'subred-c-enesima': trozoSubred,
    'subred-c-primera': trozoSubred,
    'subred-b-mascara': mascaraSubred(16),
    'subred-b-primera': trozoSubred,
    'puedo-dar-ip': 'Busca en qué subred cae. La primera dirección de la subred es la red y la última, el broadcast: esas dos no se dan.',
    'ipv6-abreviar': 'Quita los ceros de la izquierda de cada grupo. Un grupo de ceros se queda en 0. El tramo más largo de ceros se cambia por :: una sola vez.',

    /* Archivos */
    'simbolo-teclado': 'Busca el símbolo en tu teclado. Si está arriba en la tecla, va con Mayús. Si está abajo a la derecha, con AltGr.',
    'extension-tipo': 'Mira solo lo que va detrás del último punto. ¿Con qué programa se abre un archivo así?',
    'ruta-archivo': e => e.includes('absoluta')
      ? 'Empieza en C:\\Users y sigue carpeta a carpeta, con \\. Windows las guarda en inglés: Desktop, Documents, Downloads.'
      : 'Empieza desde donde estás. Si el archivo está en una subcarpeta, escríbela primero y pon / antes del nombre.',
    'nombre-copia': 'El orden es nombre, año, mes y día, con guiones, y .zip al final. El mes y el día, siempre con dos cifras.',

    /* Cableado, cobre y fibra */
    'canal-100m': 'Mira tres cosas: el cable fijo, 90 m como mucho; cada latiguillo, 5 m; todo junto, 100 m.',
    'armario-cuenta': e => e.includes('margen') ? 'El 25 % es la cuarta parte: divide las tomas entre 4 y súmalo. Si salen decimales, redondea hacia arriba.'
      : e.includes('armario') ? 'Suma una U por cada cosa. Cada panel lleva su pasahilos: cuentan los dos.'
      : 'Divide las bocas que necesitas entre las de un panel y redondea hacia arriba.',
    'directo-o-cruzado': 'Piensa si cada uno es un equipo o reparte la red. Si son distintos, directo. Si son iguales, cruzado.',
    't568-colores': 'La A empieza por los verdes y la B, por los naranjas. Los azules van en el centro y los marrones, al final.',
    'categoria-ethernet': e => e.includes('velocidad') ? velocidad
      : e.includes('par trenzado') ? 'Mira las letras del final. La T es de «twisted», trenzado en inglés.'
      : e.includes('cumple') ? 'Mira dos cosas: el fijo, 90 m como mucho; los dos latiguillos juntos, 10 m como mucho.'
      : 'Cat 5e: 1 Gbps. Cat 6A: 10 Gbps. Cat 8: 40 Gbps, solo hasta 30 m. A más de 100 m no llega ningún cable de cobre.',
    'lee-cubierta': e => e.includes('humo') ? 'Busca LSZH o PVC en la cubierta. Las letras LS son de «low smoke», poco humo en inglés.'
      : e.includes('UTP') ? 'Busca esas tres siglas en la cubierta: una de ellas está escrita.'
      : 'Busca CAT o CATEGORY en la cubierta: lo que va detrás es la categoría.',
    'nombre-ethernet': e => e.includes('velocidad') ? velocidad : 'Mira las letras del final. La T es de par trenzado, que es de cobre.',
    'metros-a-km': 'Un km son 1000 m. Corre la coma tres sitios a la izquierda.',
    'perdidas-fibra': perdida,
    'margen-fibra': perdida + ' El margen es lo que aguanta el módulo menos esa pérdida.',

    /* Dispositivos */
    'mac-salida': 'Busca en la tabla la MAC de destino. Si está, sale por su puerto. Si no está, o es FF, va a todos menos al de entrada. Si está en el de entrada, se descarta.',
    'dominios-cuenta': e => e.includes('colisión') ? 'Cada cable que llega a un switch o a un router es un dominio. Un hub con todos sus PC cuenta como uno solo.'
      : 'Los hubs y los switches no separan la difusión. Solo la separa el router: un dominio por cada boca que usa.',
    'aparato-capa': 'Piensa qué lee. Si solo repite bits, capa 1. Si mira la MAC, capa 2. Si mira la IP, capa 3.',

    /* Internet y correo */
    'operador-busqueda': 'site: busca en una web. filetype: busca un tipo de archivo. Las comillas, la frase exacta. El menos quita una palabra. OR vale para una cosa u otra.',
    'para-cc-cco': 'Para: quien tiene que contestar o hacer algo. CC: quien solo se entera y se ve. CCO: quien no debe verse.',
    'correo-sospechoso': 'Hazte tres preguntas: ¿lo esperabas?, ¿te pide datos, dinero o prisa?, ¿el remitente y el enlace son los de verdad?',

    /* Windows */
    'atajo-windows': 'Para las ventanas abiertas, Alt con otra tecla. Para lo demás, la tecla Windows: sola, con una flecha o con la inicial en inglés (explorer, desktop, lock).',
    'papelera-acceso': e => /icono/.test(e) ? 'Míralo en cualquier programa de tu Escritorio: está en la esquina del dibujo.'
      : /acceso directo|sin moverla/.test(e) ? 'Piensa en un cartel que señala una tienda. Si quitas el cartel, la tienda sigue ahí.'
      : /pulsado Supr/.test(e) ? 'Con Supr todavía se puede recuperar. ¿De dónde lo sacarías?'
      : 'Solo se recupera lo que está dentro de la Papelera. ¿Ha pasado por ella y sigue ahí?',
    'sistema-archivos': 'NTFS: el disco de Windows. FAT32: aparatos viejos y archivos de menos de 4 GB. exFAT: vale en casi todo y con archivos grandes.',
    'tipo-cuenta': '¿Tiene que instalar programas o cambiar la configuración? Solo entonces hace falta ser administrador.',
    'permiso-ntfs': 'Lectura: abrir. Escritura: añadir. Modificar: abrir, cambiar y borrar. Control total: además, cambiar los permisos.',

    /* Linux */
    'atajo-linux': 'Abrir cosas: la tecla Windows, o Ctrl + Alt con la inicial. Ventanas abiertas: Alt. Áreas de trabajo: Ctrl + Alt y una flecha.',
    'ruta-linux': (e, p) => p.respuesta === '/' ? 'Es un solo símbolo: el que separa las carpetas.'
      : p.respuesta === '/home' ? 'Empieza por / y sigue con «casa» en inglés.'
      : /USB/.test(e) ? 'Los USB salen en /media, dentro de una carpeta con el nombre del usuario.'
      : /cd \.\./.test(e) ? 'Los dos puntos .. suben a la carpeta de arriba: quita la última de la ruta.'
      : 'Las carpetas personales están en /home, cada una con el nombre de su usuario. El signo ~ es tu carpeta personal.',
    'orden-linux': 'Son palabras inglesas acortadas: list, change directory, make directory, copy, move, remove… Primero la orden, después el nombre.',
    'fs-linux': 'ext4: Linux. NTFS: Windows. FAT32: aparatos viejos y archivos de menos de 4 GB. exFAT: vale en casi todo y con archivos grandes.',
    'sudo-si-no': '¿Cambia el sistema (programas, usuarios, carpetas de root)? Entonces sí. ¿Es tuyo o solo miras? Entonces no.',
    'permisos-numero': e => e.includes('letras') ? 'Cada cifra son tres letras: r vale 4, w vale 2 y x vale 1. Lo que falta se pone con un guion.'
      : 'Sepáralo en grupos de tres letras. En cada grupo suma r = 4, w = 2 y x = 1.',

    /* Redes en Windows */
    'perfil-red': '¿Conoces a los que están en esa red y vas a compartir algo con ellos? Solo entonces es privada.',
    'permiso-compartido': 'Leer: abrir y copiar. Cambiar: además, crear, corregir y borrar. Control total: además, decidir quién entra.',
    'permiso-final': 'Hay dos permisos y manda el más estricto: el que deja hacer menos.',
    'ruta-red': 'Dos barras invertidas, el nombre del equipo, otra barra invertida y la carpeta. La \\ se escribe con AltGr + º.',
    'tipo-impresora': '¿Dónde está enchufada? A tu ordenador y solo para ti, local. A un ordenador que la presta, compartida. Con su propia IP, de red.',

    /* Riesgos, servicios y sistemas */
    'valoracion-riesgo': 'Busca la tabla de la sesión. Cruza la probabilidad con la consecuencia: la casilla donde se juntan es la valoración.',
    'foro-blog-wiki': SERVICIOS,
    'servicio-web': SERVICIOS + ' ' + RED_RSS_NUBE,
    'red-rss-nube': RED_RSS_NUBE,
    'cs-o-p2p': '¿El archivo está guardado en una empresa o una web, o va directo de un aparato a otro?',
    'tipo-software': 'El sistema operativo maneja todo el ordenador. Una aplicación sirve para una tarea. Un controlador hace funcionar un aparato.',
    'libre-propietario': '¿Es de una empresa que no enseña su código, o cualquiera puede verlo y cambiarlo?',
    'ram-maquina-virtual': e => e.includes('como mucho') ? 'Windows también necesita memoria: quédate con la mitad para él.'
      : e.includes('Cuántos MB') ? 'De GB a MB se multiplica por 1024.' : 'De MB a GB se divide entre 1024.',
    'requisitos-w11': 'Pide tres cosas: 4 GB de RAM, 64 GB de disco y TPM 2.0 activado. Si falla una, no se puede.',
    'reducir-volumen': 'De GB a MB se multiplica por 1024.'
  };
})();

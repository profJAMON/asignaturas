/* ============================================================
   Campus — comprobador de la web de pareja de Proyecto (19/12/2026)
   ============================================================
   Mira los archivos de la carpeta (HTML y CSS como texto, el resto
   solo el nombre) y dice, para cada uno de los 12 requisitos mínimos
   (planificacion-proyecto.md §4), «si», «medio» o «no» con una frase
   corta. Sin IA y sin red: corre en el navegador.
   · Lo usan web-pareja.html (alumno, antes de entregar) y la vista del
     profesor (para ver lo mismo que vio la pareja).
   · Es orientativo: busca lo que se ve en el código. Si algo cumple de
     otra forma (p. ej. el menú sin <nav>), puede salir «medio»; el
     profesor decide.
   Uso: WebComprobar.comprobar({ 'index.html': '<!DOCTYPE…', 'estilos.css': '…',
        'img/foto.jpg': null }) → { r1: {estado, nota}, … r12 }
   ============================================================ */

(function () {
  'use strict';

  const REQUISITOS = [
    ['r1', '4 páginas con el mismo menú'],
    ['r2', '3 imágenes con alt en la carpeta img'],
    ['r3', 'Una lista ol y una lista ul'],
    ['r4', 'Una tabla'],
    ['r5', 'Un formulario'],
    ['r6', 'Un enlace externo'],
    ['r7', 'Página «Sobre esta web»'],
    ['r8', 'Un solo estilos.css en todas las páginas'],
    ['r9', 'Una clase propia en 2 etiquetas o más'],
    ['r10', 'Menú en fila con Flexbox y :hover'],
    ['r11', '3 tarjetas en fila (gap y flex-wrap)'],
    ['r12', 'Tabla con bordes, sin líneas dobles']
  ];

  const esHtml = r => /\.html?$/i.test(r);
  const esCss = r => /\.css$/i.test(r);
  const esImg = r => /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(r);

  /* Ruta relativa resuelta desde la carpeta del archivo que enlaza. */
  function resolver(desde, href) {
    if (!href || /^([a-z]+:|\/\/|#)/i.test(href)) return null;
    const limpio = href.split('#')[0].split('?')[0];
    if (!limpio) return null;
    const partes = desde.split('/').slice(0, -1);
    (limpio.startsWith('/') ? limpio.slice(1) : limpio).split('/').forEach(p => {
      if (p === '..') partes.pop(); else if (p && p !== '.') partes.push(p);
    });
    try { return decodeURIComponent(partes.join('/')); } catch (e) { return partes.join('/'); }
  }

  /* Reglas CSS sencillas: [{sel, decl}] sin comentarios ni @media. */
  function reglas(css) {
    const sin = String(css || '').replace(/\/\*[\s\S]*?\*\//g, '');
    const out = [];
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(sin))) out.push({ sel: m[1].trim().toLowerCase(), decl: m[2].toLowerCase() });
    return out;
  }
  const tiene = (decl, prop, valor) => new RegExp('(^|;|\\s)' + prop + '\\s*:\\s*' + (valor || '[^;]+'), 'i').test(decl);

  function comprobar(archivos) {
    const rutas = Object.keys(archivos);
    const paginas = rutas.filter(esHtml).sort();
    const imagenes = new Set(rutas.filter(esImg).map(r => r.toLowerCase()));
    const docs = {};
    const parser = new DOMParser();
    paginas.forEach(r => { docs[r] = parser.parseFromString(String(archivos[r] || ''), 'text/html'); });
    const todos = sel => paginas.flatMap(r => Array.from(docs[r].querySelectorAll(sel)).map(n => ({ r, n })));

    /* CSS enlazado por cada página (solo archivos que existen). */
    const cssDe = {};
    paginas.forEach(r => {
      cssDe[r] = Array.from(docs[r].querySelectorAll('link[rel~="stylesheet" i][href]'))
        .map(l => resolver(r, l.getAttribute('href'))).filter(Boolean);
    });
    const cssUsados = Array.from(new Set(paginas.flatMap(r => cssDe[r]))).filter(c => c in archivos);
    const css = cssUsados.map(c => archivos[c] || '').join('\n') +
      '\n' + todos('style').map(x => x.n.textContent).join('\n');
    const R = reglas(css);
    const res = {};
    const pon = (k, estado, nota) => { res[k] = { estado, nota: nota || '' }; };

    /* r1 · 4 páginas enlazadas con el mismo menú. */
    const menu = r => {
      const nav = docs[r].querySelector('nav') || docs[r].querySelector('header');
      if (!nav) return null;
      return Array.from(nav.querySelectorAll('a[href]')).map(a => resolver(r, a.getAttribute('href'))).filter(Boolean).sort().join('|');
    };
    if (paginas.length < 4) pon('r1', paginas.length ? 'medio' : 'no', 'Hay ' + paginas.length + ' página' + (paginas.length === 1 ? '' : 's') + ' .html; hacen falta 4.');
    else {
      const menus = paginas.map(menu);
      const sinMenu = paginas.filter((r, i) => !menus[i]);
      const distinto = new Set(menus.filter(Boolean)).size > 1;
      if (sinMenu.length) pon('r1', 'medio', 'Sin <nav> en: ' + sinMenu.join(', ') + '.');
      else if (distinto) pon('r1', 'medio', 'El menú no es igual en todas las páginas.');
      else pon('r1', 'si', paginas.length + ' páginas con el mismo menú.');
    }

    /* r2 · 3 imágenes con alt, guardadas en img/. */
    const imgs = todos('img');
    const buenas = new Set();
    let sinAlt = 0, fuera = 0, rotas = 0;
    imgs.forEach(({ r, n }) => {
      const src = resolver(r, n.getAttribute('src') || '');
      const alt = (n.getAttribute('alt') || '').trim();
      if (!src) { fuera++; return; }
      if (!imagenes.has(src.toLowerCase())) { rotas++; return; }
      if (!/(^|\/)img\//i.test(src)) { fuera++; return; }
      if (!alt) { sinAlt++; return; }
      buenas.add(src.toLowerCase());
    });
    if (buenas.size >= 3) pon('r2', 'si', buenas.size + ' imágenes con alt en img.');
    else {
      const por = [];
      if (sinAlt) por.push(sinAlt + ' sin alt');
      if (fuera) por.push(fuera + ' fuera de la carpeta img');
      if (rotas) por.push(rotas + ' que no están en la carpeta');
      pon('r2', buenas.size ? 'medio' : 'no', 'Bien: ' + buenas.size + ' de 3.' + (por.length ? ' Hay ' + por.join(', ') + '.' : ''));
    }

    /* r3 · ol y ul. */
    const ol = todos('ol').length, ul = todos('ul').length;
    if (ol && ul) pon('r3', 'si', 'Hay ol y ul.');
    else pon('r3', ol || ul ? 'medio' : 'no', ol ? 'Falta una lista ul.' : ul ? 'Falta una lista ol.' : 'No hay listas.');

    /* r4 · tabla. */
    const tablas = todos('table');
    pon('r4', tablas.length ? 'si' : 'no', tablas.length ? 'Hay tabla.' : 'No encuentro <table> en ninguna página.');

    /* r5 · formulario. */
    const forms = todos('form');
    const conCampos = forms.filter(x => x.n.querySelector('input, textarea, select'));
    if (conCampos.length) pon('r5', 'si', 'Hay formulario.');
    else pon('r5', forms.length ? 'medio' : 'no', forms.length ? 'El <form> no tiene campos.' : 'No encuentro <form> en ninguna página.');

    /* r6 · enlace externo. */
    const ext = todos('a[href]').filter(x => /^https?:\/\//i.test(x.n.getAttribute('href').trim()));
    pon('r6', ext.length ? 'si' : 'no', ext.length ? 'Hay enlace externo.' : 'No hay ningún enlace que empiece por https://');

    /* r7 · «Sobre esta web»: que exista (el contenido lo mira el profesor). */
    const sobre = paginas.find(r => /sobre/i.test(r)) ||
      paginas.find(r => /sobre\s+esta\s+web/i.test(docs[r].body ? docs[r].body.textContent : ''));
    pon('r7', sobre ? 'si' : 'no', sobre ? 'Página ' + sobre + '.' : 'No encuentro la página «Sobre esta web».');

    /* r8 · un único estilos.css en todas las páginas. */
    const sinCss = paginas.filter(r => !cssDe[r].some(c => c in archivos));
    const conStyle = paginas.filter(r => docs[r].querySelector('style, [style]'));
    if (!cssUsados.length) pon('r8', 'no', 'Ninguna página enlaza un .css que esté en la carpeta.');
    else if (cssUsados.length > 1) pon('r8', 'medio', 'Hay ' + cssUsados.length + ' archivos CSS; tiene que ser uno.');
    else if (sinCss.length) pon('r8', 'medio', 'Sin CSS en: ' + sinCss.join(', ') + '.');
    else if (conStyle.length) pon('r8', 'medio', 'Hay estilos dentro del HTML en: ' + conStyle.join(', ') + '.');
    else pon('r8', 'si', cssUsados[0] + ' en todas las páginas.');

    /* r9 · una clase propia usada en 2 etiquetas o más y con estilo. */
    const cuenta = {};
    todos('[class]').forEach(({ n }) => n.classList.forEach(c => { cuenta[c] = (cuenta[c] || 0) + 1; }));
    const conEstilo = c => R.some(x => new RegExp('\\.' + c.replace(/[^\w-]/g, '') + '(?![\\w-])', 'i').test(x.sel));
    const clases = Object.keys(cuenta).filter(c => cuenta[c] >= 2 && conEstilo(c));
    if (clases.length) pon('r9', 'si', 'Clase .' + clases[0] + ' en ' + cuenta[clases[0]] + ' etiquetas.');
    else pon('r9', Object.keys(cuenta).length ? 'medio' : 'no', Object.keys(cuenta).length ? 'Hay clases, pero ninguna en 2 etiquetas con estilo en el CSS.' : 'No hay ninguna clase.');

    /* r10 · menú con Flexbox y :hover. */
    const flexMenu = R.some(x => /(^|[\s,>])(nav|header|\.menu|#menu|ul)/.test(x.sel) && tiene(x.decl, 'display', 'flex'));
    const hoverMenu = R.some(x => /:hover/.test(x.sel) && /(nav|header|menu|\ba\b|^a:)/.test(x.sel));
    if (flexMenu && hoverMenu) pon('r10', 'si', 'Menú con display: flex y :hover.');
    else pon('r10', flexMenu || hoverMenu ? 'medio' : 'no', flexMenu ? 'Falta :hover en el menú.' : hoverMenu ? 'Falta display: flex en el menú.' : 'Falta display: flex y :hover en el menú.');

    /* r11 · 3 tarjetas (misma clase, con imagen y título) en fila. */
    const tarjetas = Object.keys(cuenta).filter(c => cuenta[c] >= 3 &&
      todos('.' + CSS.escape(c)).filter(x => x.n.querySelector('img') && x.n.querySelector('h2, h3, h4')).length >= 3);
    const filaFlex = R.some(x => tiene(x.decl, 'display', 'flex') && tiene(x.decl, 'flex-wrap', 'wrap'));
    const gap = R.some(x => tiene(x.decl, 'gap'));
    const hoverT = tarjetas.some(c => R.some(x => /:hover/.test(x.sel) && x.sel.includes('.' + c.toLowerCase())));
    const faltan11 = [];
    if (!tarjetas.length) faltan11.push('3 tarjetas con la misma clase, imagen y título');
    if (!filaFlex) faltan11.push('flex-wrap');
    if (!gap) faltan11.push('gap');
    if (tarjetas.length && !hoverT) faltan11.push(':hover en las tarjetas');
    if (!faltan11.length) pon('r11', 'si', 'Tarjetas .' + tarjetas[0] + ' en fila.');
    else pon('r11', faltan11.length < 3 ? 'medio' : 'no', 'Falta: ' + faltan11.join(', ') + '.');

    /* r12 · tabla con bordes, sin líneas dobles y con espacio. */
    const deTabla = R.filter(x => /(^|[\s,>.#])(table|td|th|tr)\b/.test(x.sel) || /tabla/.test(x.sel));
    const borde = deTabla.some(x => tiene(x.decl, 'border') || tiene(x.decl, 'border-[a-z-]+'));
    const colapsa = deTabla.some(x => tiene(x.decl, 'border-collapse', 'collapse'));
    const espacio = deTabla.some(x => tiene(x.decl, 'padding'));
    const faltan12 = [];
    if (!borde) faltan12.push('bordes');
    if (!colapsa) faltan12.push('border-collapse: collapse');
    if (!espacio) faltan12.push('padding en las celdas');
    if (!tablas.length) pon('r12', 'no', 'No hay tabla.');
    else if (!faltan12.length) pon('r12', 'si', 'Tabla con bordes, collapse y padding.');
    else pon('r12', faltan12.length < 3 ? 'medio' : 'no', 'Falta: ' + faltan12.join(', ') + '.');

    return res;
  }

  /* Nota sobre 10: cada requisito vale lo mismo (½ = la mitad). */
  function nota(estados) {
    const v = { si: 1, medio: 0.5, no: 0 };
    const suma = REQUISITOS.reduce((s, [k]) => s + (v[estados[k]] || 0), 0);
    return Math.round(suma * 10 / REQUISITOS.length * 100) / 100;
  }

  window.WebComprobar = { REQUISITOS, comprobar, nota, resolver, esHtml, esCss, esImg };
})();

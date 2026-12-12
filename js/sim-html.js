/* ============================================================
   Simulaciones de la Unidad 9 de Operaciones (HTML y CSS)
   ------------------------------------------------------------
   12/12/2026. Usan el VS Code de mentira de js/sim-proyecto.js
   (window.simCodigo), así que este archivo va en tema.html
   DESPUÉS de sim-proyecto.js.

   Progresión (decisión de Carles, 12/12/2026: «al principio, que
   vean lo que escriben y cómo se genera al momento; después, VS
   Code de verdad»):
     - Sesión 1: inmediato (la página se repinta al escribir).
     - Sesión 2: como VS Code + Live Server (Ctrl + S para verla).
     - Desde la Sesión 3: VS Code de verdad.

   Ayudas: dom(g, ruta) parsea el HTML GUARDADO con DOMParser (no
   ejecuta nada) y devuelve el document; txt() normaliza un texto
   (minúsculas, sin tildes ni espacios repetidos) para comparar.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window.simCodigo !== 'function') return;
  const simCodigo = window.simCodigo;

  const parser = new DOMParser();
  const dom = (g, ruta) => parser.parseFromString(String(g[ruta || 'index.html'] || ''), 'text/html');
  const txt = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const textoDe = (d, sel) => Array.from(d.querySelectorAll(sel)).map(e => txt(e.textContent));
  /* ¿a va antes que b en la página? */
  const antes = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));

  const ESQUELETO = titulo => '<!DOCTYPE html>\n<html lang="es">\n<head>\n    <meta charset="UTF-8">\n    <title>' + titulo + '</title>\n</head>\n<body>\n\n\n\n</body>\n</html>\n';

  /* ============================================================
     S1 · Actividad 1 · Tu primera página
     ============================================================ */
  simCodigo('html-primera', {
    carpeta: 'mi-web',
    inmediato: true,
    sinF12: true,
    archivos: { 'index.html': ESQUELETO('Mi web') },
    mision: [
      {
        t: 'Escribe un título con <h1> dentro de <body>.',
        ok: g => { const h = dom(g).querySelector('body h1'); return !!h && txt(h.textContent).length > 1; },
        hecho: 'Ya tienes un título <h1>: sale grande y en negrita.',
        pista: 'Escribe el título entre las líneas <body> y </body>: <h1>, el texto y </h1>.',
      },
      {
        t: 'Debajo del título, escribe un párrafo con <p>.',
        ok: g => {
          const d = dom(g); const h = d.querySelector('body h1'); const p = d.querySelector('body p');
          return !!p && txt(p.textContent).length > 1 && !p.closest('h1') && antes(h, p);
        },
        hecho: 'Párrafo escrito debajo del título: sale con letra normal.',
        pista: 'Debajo del </h1>, escribe <p>, una frase y </p>. Si el párrafo sale grande, mira si el <h1> está bien cerrado con </h1>.',
      },
      {
        t: 'Cambia el <title>: que la pestaña ponga «Por qué tengo que aprobar».',
        ok: g => /por que tengo que aprobar/.test(txt((dom(g).querySelector('head title') || {}).textContent)),
        hecho: 'La pestaña de Chrome ya dice «Por qué tengo que aprobar».',
        pista: 'El texto de la pestaña está en <head>, entre <title> y </title>. Cambia «Mi web» por «Por qué tengo que aprobar».',
      },
    ],
    final: 'El texto va entre una etiqueta que se abre (<h1>) y una que se cierra (</h1>). Lo de <body> se ve en la página; el <title> de <head> sale en la pestaña.',
  });

  /* ============================================================
     S1 · Actividad 2 · Arregla la página de recetas
     ============================================================ */
  simCodigo('html-arregla-recetas', {
    carpeta: 'mi-web',
    inmediato: true,
    sinF12: true,
    archivos: {
      'index.html': '<!DOCTYPE html>\n<html lang="es">\n<head>\n    <meta charset="UTF-8">\n    <title>Recetas</title>\n</head>\n<body>\n    <h1>Recetas fáciles\n    <p>Recetas para hacer en 10 minutos.</p>\n    <h2>Tostadas con tomate<h2>\n    <p>Necesitas pan, tomate y aceite.</p>\n    p>Tuesta el pan y ponle tomate por encima.</p>\n</body>\n</html>\n',
    },
    mision: [
      {
        t: 'Solo «Recetas fáciles» tiene que salir como título grande.',
        ok: g => { const d = dom(g); const h = textoDe(d, 'h1'); return h.length === 1 && h[0] === 'recetas faciles' && /10 minutos/.test(txt(d.body.textContent)); },
        hecho: 'El <h1> ya se cierra con </h1>: lo de debajo sale normal.',
        pista: 'Toda la página sale grande porque el <h1> no se cierra. ¿Dónde acaba el título? Ahí va </h1>.',
      },
      {
        t: '«Tostadas con tomate» tiene que salir como subtítulo y los ingredientes, normales.',
        ok: g => { const d = dom(g); const h = textoDe(d, 'h2'); return h.length === 1 && h[0] === 'tostadas con tomate' && /necesitas pan/.test(txt(d.body.textContent)); },
        hecho: 'El <h2> se cierra con </h2>, con la barra.',
        pista: 'Mira el final de la línea de «Tostadas con tomate»: la etiqueta de cierre lleva una barra /.',
      },
      {
        t: 'Que no salga ningún trozo de etiqueta en la página (como «p>»).',
        ok: g => { const b = dom(g).body; return !!b && !/[<>]/.test(b.textContent) && /tuesta el pan/.test(txt(b.textContent)); },
        hecho: 'Todas las etiquetas tienen sus < y >: ya no sale ningún trozo suelto.',
        pista: 'En la página sale «p>» delante de la última frase. A esa etiqueta le falta un símbolo al principio.',
      },
    ],
    final: 'Los tres fallos más típicos: no cerrar una etiqueta, cerrarla sin la barra / y que le falte un < o un >. Cuando algo sale raro, mira primero eso.',
  });

  /* ============================================================
     S1 · Actividad 3 · Haz esta página (como en el examen)
     ============================================================ */
  simCodigo('html-copia-toby', {
    carpeta: 'mi-web',
    inmediato: true,
    sinF12: true,
    archivos: { 'index.html': ESQUELETO('Mi web') },
    mision: [
      {
        t: 'El título principal: «Mi perro Toby».',
        ok: g => textoDe(dom(g), 'body h1').some(t => t === 'mi perro toby'),
        hecho: 'Título principal con <h1>.',
        pista: 'El título más grande de la imagen es un <h1>. Escríbelo dentro de <body>.',
      },
      {
        t: 'Los dos subtítulos, con <h2>.',
        ok: g => { const h = textoDe(dom(g), 'body h2'); return h.includes('lo que le gusta') && h.includes('lo que no le gusta'); },
        hecho: 'Los dos subtítulos con <h2>: más pequeños que el <h1>.',
        pista: 'Los subtítulos («Lo que le gusta» y «Lo que no le gusta») son <h2>. Cópialos letra a letra.',
      },
      {
        t: 'Un párrafo debajo de cada título (3 párrafos).',
        ok: g => {
          const d = dom(g);
          const ps = Array.from(d.querySelectorAll('body p')).filter(p => txt(p.textContent).length > 1 && !p.closest('h1,h2'));
          const titulos = Array.from(d.querySelectorAll('body h1, body h2'));
          return ps.length >= 3 && titulos.length >= 3 && titulos.every(t => ps.some(p => antes(t, p)));
        },
        hecho: 'Tres párrafos <p>, cada uno debajo de su título.',
        pista: 'Debajo de cada título va una frase con <p> … </p>. Mira el orden en la imagen: título, párrafo, subtítulo, párrafo…',
      },
      {
        t: 'La pestaña tiene que decir «Toby».',
        ok: g => txt((dom(g).querySelector('head title') || {}).textContent) === 'toby',
        hecho: 'El <title> dice «Toby».',
        pista: 'El texto de la pestaña se cambia en <head>, entre <title> y </title>.',
      },
    ],
    final: 'Así será el examen: miras la página, ves qué es cada cosa (título, subtítulo, párrafo) y la escribes con su etiqueta, en el mismo orden.',
  });
  /* ============================================================
     SESIÓN 2: como en VS Code de verdad. Chrome enseña lo GUARDADO
     (Ctrl + S) y la misión se comprueba al guardar (alGuardar).
     ============================================================ */
  const cuerpo = c => '<!DOCTYPE html>\n<html lang="es">\n<head>\n    <meta charset="UTF-8">\n    <title>' + c.t + '</title>\n</head>\n<body>\n' + c.b + '</body>\n</html>\n';
  const pedida = (red, re) => red.some(([n, e]) => re.test(n) && e === 200);
  const palabras = s => txt(s).split(' ').filter(Boolean).length;

  /* S2 · Actividad 1 · La noticia del torneo */
  simCodigo('html-noticia', {
    carpeta: 'mi-web',
    alGuardar: true,
    sinF12: true,
    archivos: {
      'index.html': cuerpo({ t: 'Torneo', b: '    <h1>Torneo de fútbol sala</h1>\n    <p>El equipo de 1.º juega la gran final el jueves.</p>\n    <p>Ha llegado sin perder ningún partido.</p>\n    <h2>Dónde y cuándo</h2>\n    <p>Pabellón municipal Jueves a las 17:00 Entrada gratis</p>\n    <p>Noticia escrita por la clase de 1.º</p>\n' }),
    },
    mision: [
      { t: 'Abre la página en Chrome con Go Live.', ok: () => true, hecho: 'Go Live: la página se abre en Chrome.', pista: 'Pulsa ▶ Go Live.' },
      {
        t: 'Pon en negrita «gran final» con <strong>.',
        ok: g => textoDe(dom(g), 'p strong').includes('gran final'),
        hecho: '«gran final» en negrita: <strong>gran final</strong>.',
        pista: '<strong> va justo antes de «gran final» y </strong> justo después. Y guarda con Ctrl + S.',
      },
      {
        t: 'Pon en cursiva «sin perder ningún partido» con <em>.',
        ok: g => textoDe(dom(g), 'p em').includes('sin perder ningun partido'),
        hecho: 'Cursiva con <em> … </em>.',
        pista: 'Rodea «sin perder ningún partido» con <em> y </em>. Guarda.',
      },
      {
        t: 'Que «Pabellón municipal», «Jueves a las 17:00» y «Entrada gratis» salgan en tres líneas, en el mismo párrafo.',
        ok: g => Array.from(dom(g).querySelectorAll('p')).some(p => p.querySelectorAll('br').length >= 2 && /pabellon municipal/.test(txt(p.textContent)) && /entrada gratis/.test(txt(p.textContent))),
        hecho: 'Tres líneas en un solo párrafo, con dos <br>.',
        pista: 'Pon <br> después de «municipal» y después de «17:00». <br> no se cierra.',
      },
      {
        t: 'Separa la firma del resto con una línea <hr>.',
        ok: g => { const d = dom(g); const hr = d.querySelector('body hr'); const f = Array.from(d.querySelectorAll('p')).find(p => /noticia escrita/.test(txt(p.textContent))); return !!hr && !!f && antes(hr, f); },
        hecho: 'La línea <hr> separa la firma.',
        pista: 'Escribe <hr> en la línea de encima de «Noticia escrita…». No se cierra.',
      },
    ],
    final: 'En VS Code de verdad es igual: Chrome solo enseña lo que has GUARDADO. Cambias, Ctrl + S y miras Chrome. <strong> y <em> se cierran; <br> y <hr>, no.',
  });

  /* S2 · Actividad 2 · El bocadillo (listas) */
  simCodigo('html-bocadillo', {
    carpeta: 'mi-web',
    enVivo: true,
    alGuardar: true,
    sinF12: true,
    archivos: {
      'index.html': cuerpo({ t: 'Bocadillo', b: '    <h1>Preparar un bocadillo</h1>\n    <h2>Qué necesitas</h2>\n\n\n    <h2>Pasos</h2>\n\n\n' }),
    },
    mision: [
      {
        t: 'Debajo de «Qué necesitas», una lista con viñetas (<ul>) de 4 ingredientes.',
        ok: g => { const d = dom(g); const h = d.querySelectorAll('h2'); const ul = d.querySelector('body > ul'); return h.length >= 2 && !!ul && ul.querySelectorAll(':scope > li').length >= 4 && antes(h[0], ul) && antes(ul, h[1]); },
        hecho: 'Lista <ul> con un <li> por ingrediente.',
        pista: 'Escribe <ul>, dentro un <li>…</li> por ingrediente (4) y cierra con </ul>. Todo entre los dos <h2>. Guarda.',
      },
      {
        t: 'Debajo de «Pasos», una lista numerada (<ol>) de 4 pasos.',
        ok: g => { const d = dom(g); const h = d.querySelectorAll('h2'); const ol = d.querySelector('body > ol'); return h.length >= 2 && !!ol && ol.querySelectorAll(':scope > li').length >= 4 && antes(h[1], ol); },
        hecho: 'Lista <ol> debajo de «Pasos».',
        pista: 'Igual que la de los ingredientes, pero con <ol> y </ol>. Debajo del segundo <h2>.',
      },
      {
        t: 'Los números de los pasos no los escribes tú.',
        ok: g => { const ol = dom(g).querySelector('body > ol'); return !!ol && ol.querySelectorAll('li').length >= 4 && !Array.from(ol.querySelectorAll('li')).some(li => /^\s*\d/.test(li.textContent)); },
        hecho: 'Los números los pone el navegador: 1, 2, 3, 4.',
        pista: 'Si escribes «1.» dentro del <li>, sale dos veces. Bórralo: el <ol> ya numera solo.',
      },
    ],
    final: 'Con puntos, <ul>; con números, <ol>. Dentro, solo <li>, uno por cosa. Los números los pone el navegador.',
  });

  /* S2 · Actividad 3 · Las fotos de Toby (imágenes y rutas) */
  simCodigo('html-fotos-toby', {
    carpeta: 'mi-web',
    enVivo: true,
    alGuardar: true,
    archivos: {
      'index.html': cuerpo({ t: 'Toby', b: '    <h1>Mi perro Toby</h1>\n    <img src="toby.jpg">\n    <p>Su juguete favorito:</p>\n\n' }),
      'img/toby.jpg': null,
      'img/pelota.png': null,
    },
    mision: [
      {
        t: 'Que salga la foto de Toby (está en la carpeta img).',
        ok: (g, r) => pedida(r, /(^|\/)img\/toby\.jpg$/),
        hecho: 'La ruta img/toby.jpg lleva hasta la foto.',
        pista: 'La foto no sale: Chrome la busca al lado de index.html. Mira el EXPLORER: ¿en qué carpeta está? Abre F12 → Red para ver el 404.',
      },
      {
        t: 'Ponle un alt que diga lo que se ve (3 palabras o más).',
        ok: g => Array.from(dom(g).querySelectorAll('img')).some(i => /toby\.jpg$/i.test(i.getAttribute('src') || '') && palabras(i.getAttribute('alt')) >= 3),
        hecho: 'La foto de Toby tiene un alt que la describe.',
        pista: 'Dentro de la etiqueta <img>, añade alt="…" con lo que se ve: por ejemplo, alt="Un perro marrón tumbado".',
      },
      {
        t: 'Debajo de «Su juguete favorito», pon la foto de la pelota, con su alt.',
        ok: (g, r) => pedida(r, /(^|\/)img\/pelota\.png$/) && Array.from(dom(g).querySelectorAll('img')).some(i => /pelota\.png$/i.test(i.getAttribute('src') || '') && palabras(i.getAttribute('alt')) >= 2),
        hecho: 'Foto de la pelota con su ruta y su alt.',
        pista: 'Escribe otra <img> con src="img/pelota.png" y su alt. Ojo: la extensión es .png, no .jpg.',
      },
    ],
    final: 'src es el camino desde el HTML hasta la imagen: carpeta, barra y nombre, letra a letra y con su extensión. <img> no se cierra y siempre lleva alt.',
  });

  /* S2 · Actividad 4 · Haz esta página (el batido) */
  simCodigo('html-copia-batido', {
    carpeta: 'mi-web',
    enVivo: true,
    alGuardar: true,
    archivos: {
      'index.html': ESQUELETO('Mi web'),
      'img/batido.jpg': null,
    },
    mision: [
      { t: 'El título «Batido de plátano» y la pestaña «Batido».', ok: g => { const d = dom(g); return textoDe(d, 'body h1').includes('batido de platano') && txt((d.querySelector('head title') || {}).textContent) === 'batido'; }, hecho: 'Título <h1> y <title> bien.', pista: 'Lo más grande es el <h1>. La pestaña se cambia en <title>.' },
      { t: 'La foto del batido, con su alt.', ok: (g, r) => pedida(r, /(^|\/)img\/batido\.jpg$/) && Array.from(dom(g).querySelectorAll('img')).some(i => palabras(i.getAttribute('alt')) >= 2), hecho: 'La foto sale y tiene alt.', pista: 'La foto está en img/batido.jpg. No te olvides del alt.' },
      { t: 'El párrafo con «5 minutos» en negrita.', ok: g => textoDe(dom(g), 'p strong').includes('5 minutos'), hecho: 'Negrita con <strong>.', pista: 'Solo «5 minutos» va entre <strong> y </strong>, dentro del <p>.' },
      { t: 'Los ingredientes con viñetas y los pasos con números.', ok: g => { const d = dom(g); const ul = d.querySelector('ul'); const ol = d.querySelector('ol'); return !!ul && !!ol && ul.querySelectorAll('li').length >= 3 && ol.querySelectorAll('li').length >= 3 && antes(ul, ol); }, hecho: 'Una <ul> de 3 y una <ol> de 3.', pista: 'Ingredientes: <ul> con 3 <li>. Pasos: <ol> con 3 <li>. Cada lista, debajo de su <h2>.' },
    ],
    final: 'Mira la imagen de arriba abajo y escribe una etiqueta cada vez, guardando y comparando. Es lo que harás en el examen.',
  });
})();

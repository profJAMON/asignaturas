/* ============================================================
   Campus — web de pareja de Proyecto (web-pareja.html, 19/12/2026)
   ============================================================
   Pedido por Carles el 19/12/2026 (opción A de la maqueta): la pareja
   sube el código de su web y él le pone nota, con una propuesta que
   se hace de noche (supabase/correccion-web.gs).

   Alumno
   · «Elegir carpeta» (o soltarla encima). El navegador lee los
     archivos, busca la carpeta que tiene index.html, comprueba los
     12 requisitos (js/web-comprobar.js) y los enseña.
   · «Entregar la web»: comprime la carpeta (JSZip), la sube al cubo
     privado «webs» como proyecto/<pareja>.zip y apunta la entrega
     (web_entregar). Puede volver a entregar mientras la nota no
     esté enviada.
   · NO se le dice en ningún sitio que hay corrección con IA, ni hay
     fecha límite en la página (Carles, 19/12/2026).

   Profesor
   · Barra lateral: parejas (nombres de pila) con la nota que saldría.
     «Hacer parejas»: un número por alumno de Proyecto.
   · En medio: su web tal cual (cada página en un iframe sin scripts,
     con las imágenes y el CSS del zip) o el código de cada archivo.
   · Inspector: los 12 requisitos con lo que vio el navegador y la
     propuesta de la noche; Sí / ½ / No (lo que marques manda), aviso
     si aparece un nombre real o cosas no vistas en clase, comentario
     y nota (cada requisito vale 10/12). «Enviar» la pone en «notas»
     (sesion_id 'proy-web-pareja') a los dos, enviada.
   Todo con textContent: nada del alumno entra como HTML en la página.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus;
  const W = window.WebComprobar;
  const ASIG = 'proyecto';
  const SESION = 'proy-web-pareja';
  const CUBO = 'webs';
  const MAX_BYTES = 25 * 1024 * 1024;
  const JSZIP = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';  // versión fija
  const ICONO = { si: '✓', medio: '½', no: '✗' };
  const TEXTO_ESTADO = { si: 'Sí', medio: '½', no: 'No' };

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function avisar(t, tipo) { $('mensaje').textContent = t; $('mensaje').dataset.tipo = tipo || ''; }
  const coma = v => (v === null || v === undefined ? '—' : String(Math.round(v * 100) / 100).replace('.', ','));
  const fechaHora = iso => {
    const d = new Date(iso);
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Madrid' }) +
      ' a las ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
  };
  const pila = nombre => String(nombre || '').trim().split(/\s+/)[0] || '?';
  const tam = b => (b > 1048576 ? coma(b / 1048576) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

  let jszipCargando = null;
  function cargarJSZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (!jszipCargando) {
      jszipCargando = new Promise((ok, mal) => {
        const s = document.createElement('script');
        s.src = JSZIP;
        s.onload = () => ok(window.JSZip);
        s.onerror = () => { jszipCargando = null; mal(new Error('No se ha podido cargar el compresor. Mira la conexión y vuelve a probar.')); };
        document.head.appendChild(s);
      });
    }
    return jszipCargando;
  }

  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!campus || !campus.activo) { avisar('El campus no está configurado.', 'error'); return; }
  if (!yo) { avisar('Tienes que entrar primero.', 'error'); return; }

  /* ================================================================
     ALUMNO
     ================================================================ */
  async function alumno() {
    if (!(yo.asignaturas || []).includes(ASIG)) { avisar('Esta página es para el alumnado de Proyecto.', 'error'); return; }
    const sb = await campus.cliente();
    let info;
    try {
      const r = await sb.rpc('web_mi_pareja', { p_asignatura: ASIG });
      if (r.error) throw r.error;
      info = r.data;
    } catch (e) { avisar('No he podido cargar la página. Vuelve a probar en un momento.', 'error'); return; }
    avisar('');
    $('alumno').hidden = false;
    if (!info) {
      $('al-pareja').textContent = 'Sin pareja';
      $('al-estado').hidden = false;
      $('al-estado').textContent = 'Todavía no os he puesto en pareja en el campus. Recuérdamelo en clase.';
      $('al-zona').hidden = true;
      $('al-entregar').hidden = true;
      return;
    }
    $('al-pareja').textContent = (info.nombres || []).join(' + ') || '—';
    pintarEstado(info);
    pintarRequisitos(info.entrega && info.entrega.comprobacion && Object.keys(info.entrega.comprobacion).length ? info.entrega.comprobacion : null);

    let elegida = null;   // { carpeta, archivos: [{ruta, file}], textos, comprobacion, bytes }

    async function leer(lista) {
      $('al-progreso').textContent = 'Leyendo la carpeta…';
      $('al-entregar').disabled = true;
      try {
        elegida = await prepararCarpeta(lista);
      } catch (e) {
        elegida = null;
        $('al-progreso').textContent = '';
        $('al-falta').hidden = false;
        $('al-falta').textContent = e.message;
        $('al-archivos').hidden = true;
        pintarRequisitos(null);
        return;
      }
      $('al-progreso').textContent = '';
      pintarArchivos(elegida);
      pintarRequisitos(elegida.comprobacion);
      const falta = W.REQUISITOS.reduce((s, [k]) => s + ({ si: 0, medio: 0.5, no: 1 }[elegida.comprobacion[k].estado] || 0), 0);
      $('al-falta').hidden = !falta;
      $('al-falta').textContent = falta ? 'Os falta ' + coma(falta).replace(',5', ' y medio') + '. Podéis entregar igual y volver a entregarla cuando lo arregléis.' : '';
      $('al-entregar').disabled = !!info.cerrada;
    }

    $('al-carpeta').addEventListener('change', e => {
      const lista = Array.from(e.target.files || []).map(f => ({ ruta: f.webkitRelativePath || f.name, file: f }));
      if (lista.length) leer(lista);
    });
    const zona = $('al-soltar');
    zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('wp-soltar--encima'); });
    zona.addEventListener('dragleave', () => zona.classList.remove('wp-soltar--encima'));
    zona.addEventListener('drop', async e => {
      e.preventDefault();
      zona.classList.remove('wp-soltar--encima');
      const entradas = Array.from(e.dataTransfer.items || []).map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
      const lista = [];
      for (const en of entradas) await recorrer(en, '', lista);
      if (lista.length) leer(lista);
    });

    $('al-entregar').addEventListener('click', async () => {
      if (!elegida || info.cerrada) return;
      const boton = $('al-entregar');
      boton.disabled = true;
      try {
        $('al-progreso').textContent = 'Comprimiendo…';
        const JSZip = await cargarJSZip();
        const zip = new JSZip();
        elegida.archivos.forEach(a => zip.file(a.ruta, a.file));
        const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
        if (blob.size > MAX_BYTES) throw new Error('La web ocupa ' + tam(blob.size) + ' y el máximo son 25 MB. Haced las imágenes más pequeñas.');
        $('al-progreso').textContent = 'Subiendo ' + tam(blob.size) + '…';
        const up = await sb.storage.from(CUBO).upload(ASIG + '/' + info.pareja + '.zip', blob, { upsert: true, contentType: 'application/zip' });
        if (up.error) throw new Error('No se ha podido subir. Vuelve a probar en un momento.');
        const r = await sb.rpc('web_entregar', {
          p_carpeta: elegida.carpeta,
          p_archivos: elegida.archivos.map(a => ({ ruta: a.ruta, bytes: a.file.size })),
          p_comprobacion: elegida.comprobacion,
          p_asignatura: ASIG
        });
        if (r.error) throw new Error(/corregida/.test(r.error.message) ? 'Vuestra web ya tiene nota: no se puede volver a entregar.' : 'No se ha podido apuntar la entrega. Vuelve a probar.');
        info = r.data;
        pintarEstado(info);
        $('al-progreso').textContent = '✓ Entregada';
      } catch (e) {
        $('al-progreso').textContent = e.message || 'No se ha podido entregar.';
      }
      boton.disabled = !!info.cerrada;
    });
  }

  /* Carpeta soltada: se recorre entera (archivo a archivo). */
  function recorrer(entrada, ruta, lista) {
    return new Promise(ok => {
      if (entrada.isFile) {
        entrada.file(f => { lista.push({ ruta: ruta + entrada.name, file: f }); ok(); }, () => ok());
      } else if (entrada.isDirectory) {
        const lector = entrada.createReader();
        const todas = [];
        const leerTanda = () => lector.readEntries(async es => {
          if (!es.length) { for (const e of todas) await recorrer(e, ruta + entrada.name + '/', lista); ok(); return; }
          todas.push(...es); leerTanda();
        }, () => ok());
        leerTanda();
      } else ok();
    });
  }

  /* Deja solo la carpeta que tiene index.html (la más cercana a la
     raíz), sin archivos ocultos ni carpetas del sistema. */
  async function prepararCarpeta(lista) {
    const limpia = lista.filter(a => !a.ruta.split('/').some(p => p.startsWith('.') || p === '__MACOSX' || p === 'node_modules' || p === 'Thumbs.db' || p === 'desktop.ini'));
    const indices = limpia.filter(a => /(^|\/)index\.html?$/i.test(a.ruta)).sort((x, y) => x.ruta.split('/').length - y.ruta.split('/').length);
    if (!limpia.some(a => W.esHtml(a.ruta))) throw new Error('En esa carpeta no hay ninguna página .html. Elegid la carpeta de vuestra web.');
    if (!indices.length) throw new Error('No encuentro index.html. Elegid la carpeta que lo tiene dentro (la página de inicio se tiene que llamar index.html).');
    const base = indices[0].ruta.replace(/[^/]*$/, '');
    const dentro = limpia.filter(a => a.ruta.startsWith(base)).map(a => ({ ruta: a.ruta.slice(base.length), file: a.file }));
    const bytes = dentro.reduce((s, a) => s + a.file.size, 0);
    if (bytes > MAX_BYTES * 1.5) throw new Error('La carpeta ocupa ' + tam(bytes) + '. El máximo son 25 MB: haced las imágenes más pequeñas.');
    if (dentro.length > 300) throw new Error('Hay ' + dentro.length + ' archivos. ¿Seguro que es la carpeta de la web?');
    const textos = {};
    for (const a of dentro) {
      textos[a.ruta] = (W.esHtml(a.ruta) || W.esCss(a.ruta)) ? await a.file.text() : null;
    }
    const carpeta = base.replace(/\/$/, '').split('/').pop() || (lista[0].ruta.split('/')[0] || '');
    return { carpeta, archivos: dentro, textos, bytes, comprobacion: W.comprobar(textos) };
  }

  function pintarEstado(info) {
    const p = $('al-estado');
    const e = info && info.entrega;
    p.hidden = !e && !(info && info.cerrada);
    p.dataset.tipo = info && info.cerrada ? 'nota' : 'ok';
    if (info && info.cerrada) {
      p.textContent = 'Vuestra web ya tiene nota: la tenéis en «Mis notas».';
      $('al-zona').hidden = true;
      $('al-entregar').hidden = true;
      $('al-falta').hidden = true;
    } else if (e) {
      p.textContent = '✓ Entregada el ' + fechaHora(e.entregada) + (e.carpeta ? ' (carpeta «' + e.carpeta + '», ' + e.archivos + ' archivos)' : '') +
        (e.veces > 1 ? ' · ' + e.veces + '.ª vez' : '') + '. Si la cambiáis, volved a entregarla.';
    }
  }

  function pintarArchivos(c) {
    const caja = $('al-archivos');
    caja.textContent = '';
    caja.hidden = false;
    caja.appendChild(el('h3', '', '📂 ' + (c.carpeta || 'carpeta') + ' · ' + c.archivos.length + ' archivos · ' + tam(c.bytes)));
    const lista = el('ul', 'wp-arbol');
    lista.translate = false;
    const raiz = c.archivos.filter(a => !a.ruta.includes('/')).map(a => a.ruta).sort();
    const carpetas = {};
    c.archivos.filter(a => a.ruta.includes('/')).forEach(a => {
      const [d, ...resto] = a.ruta.split('/');
      (carpetas[d] = carpetas[d] || []).push(resto.join('/'));
    });
    raiz.forEach(r => lista.appendChild(el('li', '', r)));
    Object.keys(carpetas).sort().forEach(d => lista.appendChild(el('li', 'wp-arbol__dir', d + '/  ' + carpetas[d].sort().join(' · '))));
    caja.appendChild(lista);
  }

  function pintarRequisitos(comp) {
    const ul = $('al-req');
    ul.textContent = '';
    W.REQUISITOS.forEach(([k, titulo]) => {
      const r = comp && comp[k];
      const li = el('li', 'wp-req__fila' + (r ? ' wp-req--' + r.estado : ''));
      li.appendChild(el('span', 'wp-req__ic', r ? (r.estado === 'medio' ? '?' : ICONO[r.estado]) : '·'));
      const t = el('span', '', titulo);
      if (r && r.estado !== 'si' && r.nota) t.appendChild(el('small', '', r.nota));
      li.appendChild(t);
      ul.appendChild(li);
    });
  }

  /* ================================================================
     PROFESOR
     ================================================================ */
  async function profesor() {
    $('dock-notas').hidden = false;
    $('dock-cuaderno').hidden = false;
    const sb = await campus.cliente();
    const d = { alumnos: [], parejas: {}, entregas: {}, notas: {} };
    let actual = null;          // número de pareja abierta, o 'hacer'
    let vista = null;           // { pareja, archivos: {ruta: Uint8Array}, urls: [] }

    async function cargar() {
      const [li, ma, wp, we, no] = await Promise.all([
        sb.from('lista_clase').select('correo, nombre, rol, grupo_id'),
        sb.from('matriculas').select('correo').eq('asignatura_id', ASIG),
        sb.from('web_parejas').select('correo, pareja').eq('asignatura_id', ASIG),
        sb.from('web_entregas').select('*').eq('asignatura_id', ASIG),
        sb.from('notas').select('correo, nota, comentario, enviada').eq('sesion_id', SESION)
      ]);
      const err = [li, ma, wp, we, no].find(r => r.error);
      if (err) throw err.error;
      const mat = new Set(ma.data.map(x => x.correo));
      d.alumnos = li.data.filter(x => x.rol === 'alumno' && mat.has(x.correo)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      d.nombre = {};
      li.data.forEach(x => { d.nombre[x.correo] = x.nombre; });
      d.parejas = {};
      wp.data.forEach(x => { (d.parejas[x.pareja] = d.parejas[x.pareja] || []).push(x.correo); });
      d.de = {};
      wp.data.forEach(x => { d.de[x.correo] = x.pareja; });
      d.entregas = {};
      we.data.forEach(x => { d.entregas[x.pareja] = x; });
      d.notas = {};
      no.data.forEach(x => { d.notas[x.correo] = x; });
    }

    const miembros = p => (d.parejas[p] || []).slice().sort((a, b) => (d.nombre[a] || '').localeCompare(d.nombre[b] || '', 'es'));
    const etiqueta = p => miembros(p).map(c => pila(d.nombre[c])).join(' + ') || 'Pareja ' + p;
    function estados(p) {
      const e = d.entregas[p];
      if (!e) return null;
      const out = {};
      W.REQUISITOS.forEach(([k]) => {
        out[k] = (e.profe && e.profe[k]) || (e.ia && e.ia[k] && e.ia[k].estado) || (e.comprobacion && e.comprobacion[k] && e.comprobacion[k].estado) || 'no';
      });
      return out;
    }
    const enviada = p => miembros(p).length && miembros(p).every(c => d.notas[c] && d.notas[c].enviada);

    function pintarLado() {
      const lado = $('pr-lado');
      lado.textContent = '';
      const nums = Object.keys(d.parejas).map(Number).sort((a, b) => a - b);
      $('pr-cuantas').textContent = 'Parejas (' + nums.length + ')';
      if (!nums.length) lado.appendChild(el('p', 'wp-lado-vacio', 'Todavía no hay parejas. Pulsa «Hacer parejas».'));
      nums.forEach(p => {
        const b = el('button', 'mac-item');
        b.type = 'button';
        if (actual === p) b.setAttribute('aria-current', 'true');
        b.appendChild(el('span', 'wp-lado__t', etiqueta(p)));
        const e = d.entregas[p];
        const n = el('span', 'mac-item__n', !e ? 'sin entregar' : enviada(p) ? coma(d.notas[miembros(p)[0]].nota) + ' ✓' : coma(W.nota(estados(p))) + (e.ia ? '' : ' ·'));
        if (e && !enviada(p)) n.title = e.ia ? 'Nota que saldría (sin enviar)' : 'Aún sin propuesta de la noche';
        b.appendChild(n);
        b.addEventListener('click', () => abrir(p));
        lado.appendChild(b);
      });
      $('pr-hacer').setAttribute('aria-current', actual === 'hacer' ? 'true' : 'false');
    }

    /* ---------- Hacer parejas ---------- */
    function hacerParejas() {
      actual = 'hacer';
      limpiarVista();
      pintarLado();
      $('pr-pestanas').textContent = '';
      const lienzo = $('pr-lienzo');
      lienzo.textContent = '';
      const caja = el('div', 'wp-parejas');
      caja.appendChild(el('h2', '', 'Hacer parejas'));
      caja.appendChild(el('p', 'mac-nota', 'Elige con quién va cada uno. Se guarda al elegirlo.'));
      const tabla = el('table', 'mac-tabla');
      const tb = el('tbody');
      /* Por dentro cada pareja lleva un número (web_parejas.pareja):
         al hacer una pareja nueva se le da uno libre (ni en parejas ni
         en entregas viejas), y quien se queda sin compañero sigue con
         el suyo, solo. */
      const companero = c => (d.parejas[d.de[c]] || []).find(x => x !== c) || null;
      function libre() {
        const usados = new Set(Object.keys(d.parejas).map(Number).concat(Object.keys(d.entregas).map(Number)));
        let n = 1; while (usados.has(n)) n++;
        return n;
      }
      async function guardar(a, valor) {
        if (valor === '') return sb.from('web_parejas').delete().eq('correo', a);
        if (valor === 'solo') {
          if (d.de[a] && !companero(a)) return { error: null };
          return sb.from('web_parejas').upsert({ correo: a, asignatura_id: ASIG, pareja: libre() });
        }
        if (companero(a) === valor) return { error: null };
        const n = libre();
        return sb.from('web_parejas').upsert([a, valor].map(c => ({ correo: c, asignatura_id: ASIG, pareja: n })));
      }
      d.alumnos.forEach(a => {
        const tr = el('tr');
        tr.appendChild(el('th', '', a.nombre));
        const td = el('td');
        const sel = el('select');
        sel.setAttribute('aria-label', 'Con quién va ' + a.nombre);
        sel.appendChild(new Option('— Sin pareja —', ''));
        sel.appendChild(new Option('Va solo', 'solo'));
        d.alumnos.filter(x => x.correo !== a.correo).forEach(x => sel.appendChild(new Option(x.nombre, x.correo)));
        sel.value = !d.de[a.correo] ? '' : companero(a.correo) || 'solo';
        sel.addEventListener('change', async () => {
          sel.disabled = true;
          const r = await guardar(a.correo, sel.value);
          sel.disabled = false;
          if (r.error) { avisar('No se ha guardado la pareja de ' + a.nombre + '.', 'error'); return; }
          avisar('');
          await cargar();
          hacerParejas();
        });
        td.appendChild(sel);
        tr.appendChild(td);
        tb.appendChild(tr);
      });
      tabla.appendChild(tb);
      caja.appendChild(tabla);
      lienzo.appendChild(caja);
      const panel = $('pr-panel');
      panel.textContent = '';
      panel.appendChild(el('p', 'mac-vacio', 'Quien esté «Sin pareja» no puede entregar.'));
    }
    $('pr-hacer').addEventListener('click', hacerParejas);

    /* ---------- Una pareja ---------- */
    function limpiarVista() {
      if (vista) vista.urls.forEach(u => URL.revokeObjectURL(u));
      vista = null;
    }

    async function abrir(p) {
      actual = p;
      limpiarVista();
      pintarLado();
      pintarPanel(p);
      const lienzo = $('pr-lienzo');
      const pest = $('pr-pestanas');
      pest.textContent = '';
      lienzo.textContent = '';
      const e = d.entregas[p];
      if (!e) { lienzo.appendChild(el('p', 'mac-vacio', 'Todavía no han entregado.')); return; }
      lienzo.appendChild(el('p', 'mac-vacio', 'Abriendo su web…'));
      try {
        const JSZip = await cargarJSZip();
        const r = await sb.storage.from(CUBO).download(ASIG + '/' + p + '.zip');
        if (r.error) throw r.error;
        const zip = await JSZip.loadAsync(r.data);
        const archivos = {};
        for (const nombre of Object.keys(zip.files)) {
          if (!zip.files[nombre].dir) archivos[nombre] = await zip.files[nombre].async('uint8array');
        }
        if (actual !== p) return;
        vista = { pareja: p, archivos, urls: [], zip: r.data };
        pintarPestanas();
        const inicio = Object.keys(archivos).find(x => /^index\.html?$/i.test(x)) || Object.keys(archivos).find(W.esHtml);
        if (inicio) verPagina(inicio); else verCodigo(Object.keys(archivos)[0]);
        avisoNombres(p);
      } catch (err) {
        lienzo.textContent = '';
        lienzo.appendChild(el('p', 'mac-vacio', 'No he podido abrir el zip de su web.'));
      }
    }

    const texto = u8 => new TextDecoder('utf-8').decode(u8);
    const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif', css: 'text/css' };
    function urlDe(ruta) {
      vista.blobs = vista.blobs || {};
      if (vista.blobs[ruta]) return vista.blobs[ruta];
      const ext = (ruta.split('.').pop() || '').toLowerCase();
      let datos = vista.archivos[ruta];
      if (!datos) return null;
      if (ext === 'css') {
        datos = texto(datos).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (m, q, u) => {
          const dest = W.resolver(ruta, u);
          const bu = dest && vista.archivos[dest] && dest !== ruta ? urlDe(dest) : null;
          return bu ? 'url("' + bu + '")' : m;
        });
      }
      const u = URL.createObjectURL(new Blob([datos], { type: MIME[ext] || 'application/octet-stream' }));
      vista.urls.push(u);
      vista.blobs[ruta] = u;
      return u;
    }

    function pintarPestanas(activa) {
      const pest = $('pr-pestanas');
      pest.textContent = '';
      const rutas = Object.keys(vista.archivos);
      const paginas = rutas.filter(W.esHtml).sort((a, b) => (/^index/i.test(a) ? -1 : /^index/i.test(b) ? 1 : a.localeCompare(b)));
      const css = rutas.filter(W.esCss).sort();
      const boton = (txt, activo, fn, clase) => {
        const b = el('button', 'wp-pest' + (clase ? ' ' + clase : ''), txt);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', activo ? 'true' : 'false');
        b.translate = false;
        b.addEventListener('click', fn);
        pest.appendChild(b);
      };
      paginas.forEach(r => boton(r.replace(/\.html?$/i, ''), activa === 'web:' + r || activa === 'codigo:' + r, () => verPagina(r)));
      css.forEach(r => boton('</> ' + r, activa === 'codigo:' + r, () => verCodigo(r), 'wp-pest--codigo'));
      /* El código de la página que se está viendo (y vuelta a la web). */
      const [modo, ruta] = String(activa || '').split(/:(.*)/);
      if (ruta && W.esHtml(ruta)) boton(modo === 'codigo' ? '← Ver la página' : '</> Código de esta página', false, () => (modo === 'codigo' ? verPagina(ruta) : verCodigo(ruta)), 'wp-pest--codigo');
      const zipB = el('button', 'wp-pest wp-pest--zip', '⬇ zip');
      zipB.type = 'button';
      zipB.addEventListener('click', () => {
        const u = URL.createObjectURL(vista.zip);
        const a = el('a'); a.href = u; a.download = 'web-' + etiqueta(vista.pareja).replace(/\W+/g, '-').toLowerCase() + '.zip';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 5000);
      });
      pest.appendChild(zipB);
    }

    /* Su página, sin scripts (sandbox sin allow-scripts): el CSS y las
       imágenes salen del zip; los enlaces a sus otras páginas cambian
       de página aquí y los externos se abren en otra pestaña. */
    function verPagina(ruta) {
      pintarPestanas('web:' + ruta);
      const doc = new DOMParser().parseFromString(texto(vista.archivos[ruta]), 'text/html');
      doc.querySelectorAll('script, iframe, object, embed, base, meta[http-equiv]').forEach(n => n.remove());
      doc.querySelectorAll('*').forEach(n => Array.from(n.attributes).forEach(at => { if (/^on/i.test(at.name)) n.removeAttribute(at.name); }));
      doc.querySelectorAll('link[href]').forEach(n => {
        const dest = W.resolver(ruta, n.getAttribute('href'));
        const u = dest && urlDe(dest);
        if (u) n.setAttribute('href', u); else if (!/^https?:/i.test(n.getAttribute('href'))) n.remove();
      });
      doc.querySelectorAll('[src]').forEach(n => {
        const dest = W.resolver(ruta, n.getAttribute('src'));
        const u = dest && urlDe(dest);
        if (u) n.setAttribute('src', u);
      });
      doc.querySelectorAll('[style]').forEach(n => {
        n.setAttribute('style', n.getAttribute('style').replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (m, q, u) => {
          const dest = W.resolver(ruta, u); const bu = dest && urlDe(dest); return bu ? 'url("' + bu + '")' : m;
        }));
      });
      doc.querySelectorAll('a[href]').forEach(a => {
        const href = a.getAttribute('href');
        const dest = W.resolver(ruta, href);
        if (dest && vista.archivos[dest] && W.esHtml(dest)) { a.setAttribute('data-wp-ir', dest); a.setAttribute('href', '#'); }
        else if (/^https?:\/\//i.test(href)) a.setAttribute('data-wp-fuera', href);
      });
      const lienzo = $('pr-lienzo');
      lienzo.textContent = '';
      const marco = el('iframe', 'wp-marco');
      marco.title = 'Su web: ' + ruta;
      marco.setAttribute('sandbox', 'allow-same-origin');
      marco.srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
      marco.addEventListener('load', () => {
        const cd = marco.contentDocument;
        if (!cd) return;
        cd.addEventListener('click', ev => {
          const a = ev.target.closest && ev.target.closest('a');
          if (!a) return;
          ev.preventDefault();
          if (a.dataset.wpIr) verPagina(a.dataset.wpIr);
          else if (a.dataset.wpFuera) window.open(a.dataset.wpFuera, '_blank', 'noopener');
        });
        cd.addEventListener('submit', ev => ev.preventDefault());
      });
      lienzo.appendChild(marco);
    }

    function verCodigo(ruta) {
      pintarPestanas('codigo:' + ruta);
      const lienzo = $('pr-lienzo');
      lienzo.textContent = '';
      const pre = el('pre', 'wp-codigo');
      pre.translate = false;
      const lineas = texto(vista.archivos[ruta]).split(/\r?\n/);
      lineas.forEach((l, i) => {
        const fila = el('span', 'wp-codigo__l');
        fila.appendChild(el('span', 'wp-codigo__n', String(i + 1)));
        fila.appendChild(document.createTextNode(l + '\n'));
        pre.appendChild(fila);
      });
      lienzo.appendChild(pre);
    }

    /* Privacidad: ¿aparece en su código el nombre o el apellido de
       alguien de la clase? (en la web, todo con alias). */
    function avisoNombres(p) {
      const caja = $('pr-nombres');
      if (!caja || !vista) return;
      const textoWeb = Object.keys(vista.archivos).filter(r => W.esHtml(r)).map(r => {
        const doc = new DOMParser().parseFromString(texto(vista.archivos[r]), 'text/html');
        return doc.body ? doc.body.textContent : '';
      }).join(' ').toLowerCase();
      const palabras = new Set(textoWeb.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-zñ]+/));
      const hallados = [];
      d.alumnos.forEach(a => {
        String(a.nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/)
          .filter(w => w.length >= 4).forEach(w => { if (palabras.has(w)) hallados.push(w); });
      });
      if (hallados.length) {
        caja.hidden = false;
        caja.textContent = '⚠ En su web sale «' + Array.from(new Set(hallados)).join('», «') + '», que es el nombre o el apellido de alguien de clase. En la web, todo con alias.';
      }
    }

    function pintarPanel(p) {
      const panel = $('pr-panel');
      panel.textContent = '';
      const e = d.entregas[p];
      const cab = el('div', 'wp-cab');
      cab.appendChild(el('h2', '', etiqueta(p)));
      cab.appendChild(el('p', 'wp-meta', miembros(p).map(c => d.nombre[c]).join(' · ')));
      if (e) cab.appendChild(el('p', 'wp-meta', 'Entregada el ' + fechaHora(e.entregada) + (e.veces > 1 ? ' · ' + e.veces + '.ª vez' : '') + (e.carpeta ? ' · «' + e.carpeta + '»' : '')));
      panel.appendChild(cab);
      if (!e) { panel.appendChild(el('p', 'mac-vacio', 'Sin entregar.')); return; }

      const est = estados(p);
      const ya = enviada(p);
      const nombres = el('p', 'wp-aviso', '');
      nombres.id = 'pr-nombres';
      nombres.hidden = true;
      panel.appendChild(nombres);
      if (!e.ia) panel.appendChild(el('p', 'wp-aviso wp-aviso--info', '🤖 Aún sin propuesta: se hace por la noche. Mientras, sale lo que comprobó su navegador.'));

      const lista = el('div', 'wp-reqs');
      let nota;
      const total = el('span', 'wp-nota');
      const recalc = () => { nota = W.nota(est); total.textContent = coma(nota); };
      W.REQUISITOS.forEach(([k, titulo]) => {
        const fila = el('div', 'wp-reqp');
        const auto = e.comprobacion && e.comprobacion[k];
        const ia = e.ia && e.ia[k];
        fila.appendChild(el('span', 'wp-reqp__ic wp-req--' + (auto ? auto.estado : 'no'), auto ? ICONO[auto.estado] : '·'));
        const t = el('div', 'wp-reqp__t', titulo);
        if (!ia && auto && auto.estado !== 'si' && auto.nota) t.appendChild(el('small', '', auto.nota));
        if (ia && ia.motivo) t.appendChild(el('small', 'wp-reqp__ia', '🤖 ' + TEXTO_ESTADO[ia.estado] + ': ' + ia.motivo));
        fila.appendChild(t);
        const seg = el('div', 'mac-seg wp-seg');
        seg.setAttribute('role', 'group');
        seg.setAttribute('aria-label', titulo);
        ['si', 'medio', 'no'].forEach(v => {
          const b = el('button', '', TEXTO_ESTADO[v]);
          b.type = 'button';
          b.setAttribute('aria-pressed', est[k] === v ? 'true' : 'false');
          b.disabled = ya;
          b.addEventListener('click', async () => {
            est[k] = v;
            seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
            recalc();
            e.profe = Object.assign({}, e.profe, { [k]: v });
            await guardarProfe(p, e);
          });
          seg.appendChild(b);
        });
        fila.appendChild(seg);
        lista.appendChild(fila);
      });
      panel.appendChild(lista);

      if (e.ia && e.ia.no_visto) panel.appendChild(el('p', 'wp-aviso', '⚠ Usa cosas que no hemos visto: ' + e.ia.no_visto + ' No resta: decides tú.'));
      if (e.ia && e.ia.datos_personales) panel.appendChild(el('p', 'wp-aviso', '⚠ Datos personales: ' + e.ia.datos_personales));

      const lab = el('label', 'mac-campo wp-coment');
      lab.appendChild(el('span', '', 'Comentario para la pareja'));
      const ta = el('textarea');
      ta.maxLength = 1000;
      ta.rows = 4;
      ta.value = (e.profe && typeof e.profe.comentario === 'string') ? e.profe.comentario : (e.ia && e.ia.comentario) || '';
      ta.disabled = ya;
      ta.addEventListener('change', async () => { e.profe = Object.assign({}, e.profe, { comentario: ta.value }); await guardarProfe(p, e); });
      lab.appendChild(ta);
      panel.appendChild(lab);

      const fila = el('div', 'wp-total');
      fila.appendChild(el('span', '', 'Nota'));
      fila.appendChild(total);
      fila.appendChild(el('span', 'wp-meta', '/ 10 · igual para ' + (miembros(p).length > 1 ? 'los dos' : 'él')));
      panel.appendChild(fila);
      recalc();
      if (ya) total.textContent = coma(d.notas[miembros(p)[0]].nota);

      const acc = el('div', 'wp-total');
      const enviar = el('button', 'wp-boton', ya ? 'Quitar el envío' : 'Enviar a ' + etiqueta(p).replace(' + ', ' y '));
      enviar.type = 'button';
      if (ya) enviar.classList.add('wp-boton--gris');
      enviar.addEventListener('click', async () => {
        enviar.disabled = true;
        const filas = miembros(p).map(c => ({ correo: c, asignatura_id: ASIG, sesion_id: SESION, nota: ya ? (d.notas[c] && d.notas[c].nota) : nota, comentario: ya ? ((d.notas[c] && d.notas[c].comentario) || '') : ta.value.slice(0, 1000), enviada: !ya }));
        const r = await sb.from('notas').upsert(filas, { onConflict: 'correo,sesion_id' });
        if (r.error) { avisar('No se ha podido ' + (ya ? 'quitar el envío.' : 'enviar la nota.'), 'error'); enviar.disabled = false; return; }
        avisar(ya ? 'Envío quitado: pueden volver a entregar.' : 'Nota enviada a ' + etiqueta(p) + '.', 'ok');
        await cargar();
        pintarLado();
        pintarPanel(p);
        avisoNombres(p);
      });
      acc.appendChild(enviar);
      panel.appendChild(acc);
      if (ya) panel.appendChild(el('p', 'wp-meta', 'Enviada. Para cambiarla, quita el envío (así también pueden volver a entregarla).'));
    }

    async function guardarProfe(p, e) {
      const r = await sb.from('web_entregas').update({ profe: e.profe }).eq('asignatura_id', ASIG).eq('pareja', p);
      if (r.error) avisar('No se ha guardado el cambio.', 'error'); else { avisar(''); pintarLado(); }
    }

    try { await cargar(); } catch (e) { avisar('No he podido cargar las entregas. ¿Has ejecutado supabase/19-web-pareja.sql?', 'error'); return; }
    avisar('');
    $('profe').hidden = false;
    pintarLado();
    const conEntrega = Object.keys(d.parejas).map(Number).sort((a, b) => a - b).find(p => d.entregas[p] && !enviada(p));
    if (!Object.keys(d.parejas).length) hacerParejas();
    else if (conEntrega) abrir(conEntrega);
  }

  (yo.rol === 'profesor' ? profesor() : alumno()).catch(() => avisar('Algo ha fallado al cargar la página. Vuelve a probar.', 'error'));
})();

/* ============================================================
   Campus — la imagen de cada alumno (imagen.html)
   ============================================================

   · El alumno elige una imagen; aquí se recorta en cuadrado y se
     reduce a 256 × 256 (JPG) antes de subirla, así nunca pasa de
     1 MB y no viaja la foto original.
   · Se guarda en Storage (cubo público "imagenes", ruta
     <id de usuario>/imagen.jpg) y su ruta en la tabla `imagenes`.
     Todo en supabase/05-imagenes.sql (hay que ejecutarlo una vez).
   · Después se actualiza la sesión guardada (campus.guardar), así la
     entrada ya le saluda con su imagen.
   · El profesor ve además todas las imágenes con el nombre del alumno
     y puede borrar cualquiera.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus || {};
  const LADO = 256;
  const RUTA = (uid) => uid + '/imagen.jpg';
  let preparada = null;   // Blob listo para subir

  function avisar(texto, tipo) { $('mensaje').textContent = texto; $('mensaje').dataset.tipo = tipo || ''; }
  function pintar(el, url, inicial) {
    el.style.backgroundImage = url ? 'url("' + String(url).replace(/["\\]/g, '') + '")' : '';
    el.textContent = url ? '' : (inicial || '?');
  }

  const sesion = campus.sesion ? campus.sesion() : null;
  if (!campus.activo || !sesion) {
    $('botones').hidden = true;
    pintar($('actual'), null, '?');
    avisar('Para poner tu imagen, primero entra con tu correo.', 'error');
    const a = document.createElement('a');
    a.className = 'pas__dentro'; a.href = 'entrar.html'; a.textContent = 'Entrar →';
    $('mensaje').after(a);
    return;
  }

  const inicial = String(sesion.nombre || sesion.correo).charAt(0).toUpperCase();
  pintar($('actual'), sesion.imagen, inicial);
  $('quitar').hidden = !sesion.imagen;

  /* Recortar al centro y reducir. */
  function reducir(archivo) {
    return new Promise((ok, mal) => {
      const url = URL.createObjectURL(archivo);
      const img = new Image();
      img.onload = () => {
        const lado = Math.min(img.naturalWidth, img.naturalHeight);
        const c = document.createElement('canvas');
        c.width = c.height = LADO;
        c.getContext('2d').drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, LADO, LADO);
        URL.revokeObjectURL(url);
        c.toBlob(b => (b ? ok(b) : mal(new Error('no se pudo convertir'))), 'image/jpeg', 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('no es una imagen')); };
      img.src = url;
    });
  }

  $('archivo').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { avisar('Tiene que ser una imagen JPG, PNG o WebP.', 'error'); return; }
    try {
      preparada = await reducir(f);
      pintar($('actual'), URL.createObjectURL(preparada));
      $('guardar').hidden = false;
      avisar('Así quedará. Si te gusta, pulsa Guardar.', 'ok');
    } catch (err) {
      avisar('No he podido abrir esa imagen. Prueba con otra.', 'error');
    }
  });

  /* Vuelve a leer quién es (con la imagen nueva) y lo guarda. */
  async function refrescar() {
    const datos = await campus.datosDeSesion();
    if (datos) campus.guardar(datos);
    return datos;
  }

  $('guardar').addEventListener('click', async () => {
    if (!preparada) return;
    $('guardar').disabled = true;
    avisar('Guardando…');
    try {
      const sb = await campus.cliente();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) throw new Error('sin sesión');
      const ruta = RUTA(user.id);
      const sub = await sb.storage.from('imagenes').upload(ruta, preparada, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
      if (sub.error) throw sub.error;
      const fila = await sb.from('imagenes').upsert({ correo: sesion.correo, ruta, cambiado: new Date().toISOString() });
      if (fila.error) throw fila.error;
      const datos = await refrescar();
      pintar($('actual'), datos && datos.imagen, inicial);
      preparada = null;
      $('guardar').hidden = true;
      $('quitar').hidden = false;
      avisar('Guardada. Saldrá en la entrada la próxima vez.', 'ok');
    } catch (err) {
      const txt = String(err && err.message || '');
      if (/sin sesión|JWT|expired/i.test(txt)) avisar('Se ha cerrado tu sesión. Vuelve a entrar y prueba otra vez.', 'error');
      else if (/size|large|exceed/i.test(txt)) avisar('La imagen es demasiado grande (máximo 1 MB).', 'error');
      else if (/bucket|relation|not found|does not exist/i.test(txt)) avisar('Las imágenes todavía no están activadas en el campus. Díselo a tu profesor.', 'error');
      else avisar('No se ha podido guardar: ' + txt, 'error');
    } finally {
      $('guardar').disabled = false;
    }
  });

  $('quitar').addEventListener('click', async () => {
    avisar('Quitando…');
    try {
      const sb = await campus.cliente();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) throw new Error('sin sesión');
      await sb.storage.from('imagenes').remove([RUTA(user.id)]);
      const del = await sb.from('imagenes').delete().eq('correo', sesion.correo);
      if (del.error) throw del.error;
      await refrescar();
      pintar($('actual'), null, inicial);
      $('quitar').hidden = true;
      avisar('Quitada. En la entrada saldrá tu inicial.', 'ok');
    } catch (err) {
      avisar('No se ha podido quitar: ' + String(err && err.message || ''), 'error');
    }
  });

  /* ---------- Profesor: todas las imágenes ---------- */
  if (sesion.rol !== 'profesor') return;
  $('todas').hidden = false;

  async function cargarTodas() {
    const lista = $('lista');
    lista.textContent = 'Cargando…';
    try {
      const sb = await campus.cliente();
      const imgs = await sb.from('imagenes').select('correo, ruta, cambiado').order('cambiado', { ascending: false });
      if (imgs.error) throw imgs.error;
      const fichas = await sb.from('lista_clase').select('correo, nombre');
      const nombre = {};
      (fichas.data || []).forEach(f => { nombre[f.correo] = f.nombre; });
      lista.textContent = '';
      if (!imgs.data.length) { lista.textContent = 'Nadie ha subido imagen todavía.'; return; }
      imgs.data.forEach(im => {
        const li = document.createElement('li');
        li.className = 'img__item';
        const av = document.createElement('div');
        av.className = 'pas__av img__mini';
        av.setAttribute('aria-hidden', 'true');
        pintar(av, campus.urlImagen(im.ruta, im.cambiado));
        const n = document.createElement('span');
        n.textContent = nombre[im.correo] || im.correo;
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'Borrar';
        b.setAttribute('aria-label', 'Borrar la imagen de ' + (nombre[im.correo] || im.correo));
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r1 = await sb.storage.from('imagenes').remove([im.ruta]);
          const r2 = await sb.from('imagenes').delete().eq('correo', im.correo);
          if (r1.error || r2.error) { b.disabled = false; avisar('No se ha podido borrar: ' + ((r1.error || r2.error).message || ''), 'error'); return; }
          li.remove();
          avisar('Imagen borrada.', 'ok');
        });
        li.append(av, n, b);
        lista.appendChild(li);
      });
    } catch (err) {
      lista.textContent = 'No se han podido cargar (¿falta ejecutar supabase/05-imagenes.sql?).';
    }
  }
  cargarTodas();
})();

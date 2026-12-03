/* ============================================================
   Campus — entrar (entrar.html)
   ============================================================

   Cómo se entra (decisión de Carles, 03/12/2026):
     1. Lo normal: correo del centro + contraseña.
     2. La primera vez, o si no se acuerda: «envíame un código».
        Le llega un código (o un enlace) al correo; con él entra y
        crea su contraseña en el momento (sb.auth.updateUser).
     Así el correo solo hace falta una vez y cuando se olvida.

   Solo lógica: busca los formularios por su id y no pinta nada
   propio, para poder cambiar el aspecto de entrar.html sin tocar
   este archivo. Lo que necesita del HTML:
     #form-entrar   con #correo, #clave, botón submit y #pedir-codigo
     #form-codigo   con #codigo, #correo-enviado, botón submit y #otro-correo
     #form-clave    con #clave-nueva, #correo-clave (oculto, para que el
                    navegador guarde la contraseña), #ver-clave y submit
     #mensaje       avisos (data-tipo = ok | error)
   ============================================================ */

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const formEntrar = $('form-entrar');
  const formCodigo = $('form-codigo');
  const formClave = $('form-clave');
  const inCorreo = $('correo');
  const inClave = $('clave');
  const inCodigo = $('codigo');
  const inNueva = $('clave-nueva');
  const mensaje = $('mensaje');
  const MINIMO = 6;
  let correo = '';

  function avisar(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.dataset.tipo = tipo || '';
  }
  function ocupado(form, si) {
    form.querySelectorAll('button, input').forEach(el => { el.disabled = si; });
  }
  function mostrar(form) {
    [formEntrar, formCodigo, formClave].forEach(f => { f.hidden = (f !== form); });
    const primero = form.querySelector('input:not([type=hidden]):not([hidden])');
    if (primero) primero.focus();
  }
  function leerCorreo() {
    correo = inCorreo.value.trim().toLowerCase();
    if (!correo || !inCorreo.checkValidity()) { avisar('Escribe tu correo del centro.', 'error'); inCorreo.focus(); return false; }
    return true;
  }

  /* Dentro: guardar quién es y a su escritorio (panel.html; Carles, 03/12/2026). */
  async function terminar() {
    const datos = await campus.datosDeSesion();
    if (!datos) throw new Error('sin ficha');
    campus.guardar(datos);
    location.replace('panel.html');
  }

  /* Con la sesión del código o del enlace: a crear la contraseña. */
  function pasarACrearClave(email) {
    $('correo-clave').value = email || correo;
    inNueva.value = '';
    mostrar(formClave);
    avisar('');
  }

  if (!campus.activo) {
    avisar('El campus todavía no está configurado (falta rellenar js/campus-config.js).', 'error');
    ocupado(formEntrar, true);
    return;
  }

  /* entrar.html?salir=1 es el enlace «Salir» de la barra. */
  if (new URLSearchParams(location.search).get('salir')) {
    campus.salir().then(() => avisar('Has salido. Hasta la próxima.', 'ok'));
    history.replaceState(null, '', 'entrar.html');
  } else if (campus.sesion()) {
    avisar('Ya estás dentro como ' + campus.sesion().correo + '.', 'ok');
  } else {
    volverDelEnlace();
  }

  /* Llegada desde el ENLACE del correo: la librería recoge la sesión
     de la dirección al crear el cliente. Igual que con el código, se
     pasa a crear la contraseña. */
  async function volverDelEnlace() {
    if (!/access_token|code=|error_description/.test(location.hash + location.search)) return;
    avisar('Entrando…');
    try {
      const sb = await campus.cliente();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) throw new Error('sin sesión');
      history.replaceState(null, '', 'entrar.html');
      correo = (session.user.email || '').toLowerCase();
      pasarACrearClave(correo);
    } catch (err) {
      history.replaceState(null, '', 'entrar.html');
      avisar('El enlace no ha funcionado o ha caducado. Pide otro código.', 'error');
    }
  }

  /* 1. Correo + contraseña. */
  formEntrar.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!leerCorreo()) return;
    if (!inClave.value) { avisar('Escribe tu contraseña. Si es la primera vez, pide un código.', 'error'); inClave.focus(); return; }
    ocupado(formEntrar, true);
    avisar('Entrando…');
    try {
      const sb = await campus.cliente();
      const { error } = await sb.auth.signInWithPassword({ email: correo, password: inClave.value });
      if (error) throw error;
      await terminar();
    } catch (err) {
      const txt = String(err && err.message || '');
      if (/invalid|credentials/i.test(txt)) avisar('Correo o contraseña incorrectos. Si es tu primera vez o no te acuerdas, pulsa «envíame un código».', 'error');
      else if (/rate|seconds|limit/i.test(txt)) avisar('Demasiados intentos seguidos. Espera un minuto y vuelve a probar.', 'error');
      else if (txt === 'sin ficha') avisar('Tu correo no está en la lista de clase.', 'error');
      else avisar('No se ha podido entrar: ' + txt, 'error');
      ocupado(formEntrar, false);
    }
  });

  /* 2. Pedir el código (primera vez u olvido). */
  $('pedir-codigo').addEventListener('click', async () => {
    if (!leerCorreo()) return;
    ocupado(formEntrar, true);
    avisar('Enviando…');
    try {
      const sb = await campus.cliente();
      const { error } = await sb.auth.signInWithOtp({
        email: correo,
        options: { shouldCreateUser: true, emailRedirectTo: new URL('entrar.html', location.href).href }
      });
      if (error) throw error;
      $('correo-enviado').textContent = correo;
      inCodigo.value = '';
      mostrar(formCodigo);
      avisar('Correo enviado. Míralo (y la carpeta de spam).', 'ok');
    } catch (err) {
      /* Un correo que no está en lista_clase lo para el trigger de la
         base de datos: Supabase devuelve un error de base de datos. */
      const txt = String(err && err.message || '');
      if (/database|lista/i.test(txt)) avisar('Ese correo no está en la lista de clase. Revisa que sea el del centro.', 'error');
      else if (/rate|seconds|limit/i.test(txt)) avisar('Demasiados intentos seguidos. Espera un minuto y vuelve a probar.', 'error');
      else avisar('No se ha podido enviar el código: ' + txt, 'error');
    } finally {
      ocupado(formEntrar, false);
    }
  });

  /* 3. Comprobar el código. */
  formCodigo.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = inCodigo.value.replace(/\D/g, '');
    if (token.length < 6) { avisar('El código tiene 6 números.', 'error'); return; }
    ocupado(formCodigo, true);
    avisar('Comprobando…');
    try {
      const sb = await campus.cliente();
      const { error } = await sb.auth.verifyOtp({ email: correo, token, type: 'email' });
      if (error) throw error;
      pasarACrearClave(correo);
    } catch (err) {
      avisar('Código incorrecto o caducado. Pide otro si hace falta.', 'error');
    } finally {
      ocupado(formCodigo, false);
    }
  });

  $('otro-correo').addEventListener('click', () => {
    inCodigo.value = '';
    mostrar(formEntrar);
    avisar('');
  });

  /* 4. Crear o cambiar la contraseña (ya está dentro por el código). */
  $('ver-clave').addEventListener('change', (e) => { inNueva.type = e.target.checked ? 'text' : 'password'; });

  formClave.addEventListener('submit', async (e) => {
    e.preventDefault();
    const clave = inNueva.value;
    if (clave.length < MINIMO) { avisar(`La contraseña tiene que tener al menos ${MINIMO} letras o números.`, 'error'); inNueva.focus(); return; }
    ocupado(formClave, true);
    avisar('Guardando…');
    try {
      const sb = await campus.cliente();
      const { error } = await sb.auth.updateUser({ password: clave });
      /* Si es la misma que ya tenía, Supabase avisa: no es un fallo. */
      if (error && !/same|different from the old/i.test(error.message || '')) throw error;
      await terminar();
    } catch (err) {
      const txt = String(err && err.message || '');
      if (/weak|short|characters/i.test(txt)) avisar('Esa contraseña es demasiado fácil. Prueba con otra más larga.', 'error');
      else if (txt === 'sin ficha') avisar('Tu correo no está en la lista de clase.', 'error');
      else avisar('No se ha podido guardar: ' + txt, 'error');
      ocupado(formClave, false);
    }
  });
})();

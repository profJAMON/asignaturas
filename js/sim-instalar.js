/* ============================================================
   Simulaciones de la Unidad 5 de Operaciones, sesiones 4 y 5
   (29/11/2026). Usan el marco de js/simulador.js; van en tema.html
   después de js/sim-sistemas.js. Todo de mentira: no instalan nada
   ni tocan el ordenador de verdad.

   instala-windows  S4 «Instala Windows 11»: el instalador de
                    Windows 11 pantalla a pantalla, como el de verdad
                    (idioma y teclado, clave de producto, edición,
                    licencia, requisitos con TPM y arranque seguro en
                    la UEFI, instalación personalizada, dónde instalar
                    sin borrar la partición «Datos», y la primera
                    puesta en marcha: región, nombre del equipo,
                    cuenta local y privacidad).
   arranque-dual    S5 «Windows y Linux en el mismo ordenador»:
                    Administración de discos (reducir C: para hacer
                    sitio), el instalador de Linux Mint con «Instalar
                    junto a Windows» y el menú de arranque GRUB, que
                    se maneja con ↑ ↓ e Intro (o con el ratón).

   Los textos que en el ordenador de verdad salen en inglés (UEFI,
   GRUB) van con translate="no"; lo demás se traduce.
   ============================================================ */

(function () {
  'use strict';
  if (typeof window.registrarSimulacion !== 'function' || !window.LAB) return;
  const { el, boton } = window.LAB;
  const sinTraducir = n => { n.setAttribute('translate', 'no'); return n; };
  const lento = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function selector(opciones, valor) {
    const s = el('select', 'isim__entrada');
    opciones.forEach(o => { const op = el('option', null, o); op.value = o; if (o === valor) op.selected = true; s.appendChild(op); });
    return s;
  }
  function entrada(valor, tipo) {
    const i = el('input', 'isim__entrada');
    i.type = tipo || 'text';
    i.value = valor || '';
    i.spellcheck = false;
    i.autocomplete = 'off';
    return i;
  }
  function campo(etiqueta, control) {
    const l = el('label', 'isim__campo');
    l.appendChild(el('span', 'isim__etiqueta', etiqueta));
    l.appendChild(control);
    return l;
  }
  function interruptor(texto, valor, alCambiar) {
    const l = el('label', 'isim__sw');
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.setAttribute('role', 'switch');
    i.checked = !!valor;
    const t = el('span', 'isim__sw-estado', valor ? 'Sí' : 'No');
    i.addEventListener('change', () => { t.textContent = i.checked ? 'Sí' : 'No'; alCambiar(i.checked); });
    l.append(el('span', 'isim__sw-texto', texto), i, t);
    return l;
  }
  /* Barra de progreso que avanza sola y luego llama a fin(). */
  function progreso(cont, pasos, fin) {
    const p = el('div', 'isim__progreso');
    const lista = el('ul', 'isim__pasos');
    pasos.forEach(t => lista.appendChild(el('li', null, t)));
    const barra = el('div', 'isim__barra');
    const dentro = el('div', 'isim__barra-in');
    barra.appendChild(dentro);
    p.append(lista, barra);
    cont.appendChild(p);
    let i = 0;
    const lis = [...lista.children];
    const paso = () => {
      if (!document.body.contains(p)) return;
      lis.forEach((li, k) => li.classList.toggle('isim__paso--hecho', k < i));
      dentro.style.width = Math.round(100 * i / pasos.length) + '%';
      if (i >= pasos.length) { setTimeout(fin, lento() ? 0 : 400); return; }
      i++;
      setTimeout(paso, lento() ? 0 : 450);
    };
    paso();
  }

  /* ============================================================
     S4 · Instala Windows 11
     ============================================================ */
  registrarSimulacion('instala-windows', {
    ventana: 'PC del aula · Instalación de Windows 11',
    mision: [
      'Pon el instalador en español y con el teclado español.',
      'Instala Windows 11 Pro sin clave de producto: la clave se pone después.',
      'Haz que el PC cumpla los requisitos de Windows 11.',
      'Instálalo en el espacio sin asignar, sin borrar la partición «Datos».',
      'Crea la cuenta local «alumno», con contraseña, y apaga lo de privacidad que envía datos de más.',
    ],
    final: 'Apunta en tu cuaderno qué edición elegiste, qué requisito no cumplía el PC y cómo lo arreglaste, dónde lo instalaste y qué cuatro opciones de privacidad apagaste (pregunta 13).',
    dato: { pregunta: 'En la pantalla de particiones, ¿cuánto espacio libre tenía la partición «Datos»?', generar: () => `${SIM_AZAR.entre(21, 89)},${SIM_AZAR.entre(1, 9)}` },
    crear(ctx) {
      const s = {
        fase: 'idioma', idioma: 'English (United States)', teclado: 'Estados Unidos-Internacional',
        tpm: false, seguro: false, uefiTpm: false, uefiSeguro: false, requisitosOk: false,
        edicion: null, sel: null, datos: true, particiones: null,
        nombrePc: '', usuario: '', priv: { ubicacion: true, encontrar: true, diagnostico: true, escritura: true, personalizadas: true, publicidad: true },
      };
      const caja = el('div', 'isim isim--win');
      ctx.pantalla.appendChild(caja);
      const avisos = el('div');
      avisos.setAttribute('aria-live', 'polite');
      ctx.pantalla.appendChild(avisos);
      const aviso = (t, tipo) => { avisos.innerHTML = ''; if (t) avisos.appendChild(ctx.aviso(t, tipo)); };

      function dialogo(titulo) {
        caja.innerHTML = '';
        caja.className = 'isim isim--win';
        const d = el('div', 'isim__dlg');
        d.appendChild(el('p', 'isim__dlg-barra', titulo || 'Instalación de Windows 11'));
        const c = el('div', 'isim__dlg-cuerpo');
        d.appendChild(c);
        caja.appendChild(d);
        return c;
      }
      function pie(c, botones) {
        const f = el('div', 'isim__pie');
        botones.forEach(([t, fn, clase, off]) => { const b = boton(t, 'isim__btn' + (clase ? ' ' + clase : '')); b.disabled = !!off; b.addEventListener('click', fn); f.appendChild(b); });
        c.appendChild(f);
        return f;
      }
      const ir = f => { s.fase = f; aviso(''); pinta(); };

      /* En qué paso de la actividad está (barra de pasos, 11/12/2026). */
      const lab = ctx.pantalla.closest('.lab');
      const PASO = { idioma: 1, instalar: 2, clave: 3, edicion: 4, licencia: 5, requisitos: 6, uefi: 7, tipo: 8, disco: 9, copiando: 10, region: 11, nombre: 12, cuenta: 13, privacidad: 15, fin: 16 };
      const enPaso = n => { if (lab) lab.dataset.pasoSim = n; };
      function pinta() {
        enPaso(PASO[s.fase]);
        ({ idioma, instalar, clave, edicion, licencia, requisitos, uefi, tipo, disco, copiando, region, nombre, cuenta, privacidad, fin })[s.fase]();
      }
      function idioma() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', 'Selecciona la configuración de idioma'));
        const i1 = selector(['English (United States)', 'Español (España, internacional)', 'Català'], s.idioma);
        const i2 = selector(['Estados Unidos-Internacional', 'Español', 'Catalán'], s.teclado);
        c.append(campo('Idioma que vas a instalar', i1), campo('Teclado o método de entrada', i2));
        pie(c, [['Siguiente', () => {
          s.idioma = i1.value; s.teclado = i2.value;
          if (s.teclado !== 'Español') { ctx.falla(`Teclado «${s.teclado}»: la ñ, los acentos y los símbolos no saldrían donde dice la tecla.`); return aviso('Con ese teclado, la ñ y los símbolos no saldrían donde dice la tecla. Elige el teclado de tu país.'); }
          if (s.idioma.indexOf('Español') !== 0) { ctx.falla(`Idioma «${s.idioma}»: Windows saldría en ese idioma.`); return aviso('La misión dice «en español». Cambia el idioma.'); }
          ctx.cumple(0, 'Idioma: Español (España). Teclado: Español.');
          ir('instalar');
        }, 'isim__btn--azul']]);
      }
      function instalar() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', 'Windows 11'));
        const b = boton('Instalar ahora', 'isim__btn isim__btn--azul isim__btn--grande');
        b.addEventListener('click', () => { ctx.apunta('Instalar ahora.'); ir('clave'); });
        const r = boton('Reparar el equipo', 'isim__enlace');
        r.addEventListener('click', () => { ctx.falla('«Reparar el equipo»: sirve para arreglar un Windows que ya está instalado. Aquí no hay ninguno.'); aviso('«Reparar el equipo» es para arreglar un Windows que ya está instalado. Tú quieres instalarlo.'); });
        c.append(b, r);
      }
      function clave() {
        const c = dialogo('Activar Windows');
        c.appendChild(el('p', 'isim__h', 'Activar Windows'));
        c.appendChild(el('p', null, 'Escribe la clave de producto: 25 letras y números. Está en la caja, en un correo o en una pegatina del ordenador.'));
        const i = sinTraducir(entrada('', 'text'));
        i.placeholder = 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX';
        c.appendChild(i);
        const sin = boton('No tengo clave de producto', 'isim__enlace');
        sin.addEventListener('click', () => { ctx.apunta('«No tengo clave de producto»: la clave se pone después.'); ir('edicion'); });
        c.appendChild(sin);
        pie(c, [['Siguiente', () => {
          ctx.falla(`Clave «${i.value || '(vacía)'}»: no es válida.`);
          aviso('Esa clave no es válida. Tú no tienes clave: la misión dice que se pone después.');
        }, 'isim__btn--azul']]);
      }
      function edicion() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', 'Selecciona el sistema operativo que quieres instalar'));
        const t = el('div', 'isim__tabla');
        const ED = ['Windows 11 Home', 'Windows 11 Education', 'Windows 11 Pro', 'Windows 11 Pro Education'];
        ED.forEach(n => {
          const b = boton(n, 'isim__fila' + (s.edicion === n ? ' isim__fila--sel' : ''));
          b.setAttribute('aria-pressed', s.edicion === n ? 'true' : 'false');
          b.addEventListener('click', () => { s.edicion = n; edicion(); });
          t.appendChild(b);
        });
        c.appendChild(t);
        pie(c, [['Siguiente', () => {
          if (s.edicion !== 'Windows 11 Pro') { ctx.falla(`Edición «${s.edicion}».`); return aviso('La misión dice Windows 11 Pro. Cada edición se activa con su clave: si eliges otra, la clave del aula no te servirá.'); }
          ctx.cumple(1, 'Edición: Windows 11 Pro, sin clave de producto.');
          ir('licencia');
        }, 'isim__btn--azul', !s.edicion]]);
      }
      function licencia() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', 'Avisos aplicables y términos de licencia'));
        c.appendChild(el('p', 'isim__licencia', 'CONTRATO DE LICENCIA DEL SOFTWARE DE MICROSOFT. Al aceptar este contrato, puedes usar el software en un dispositivo. No puedes venderlo ni copiarlo para otros…'));
        const l = el('label', 'isim__check');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        l.append(cb, document.createTextNode(' Acepto los términos de licencia'));
        c.appendChild(l);
        const f = pie(c, [['Siguiente', () => { ctx.apunta('Acepto los términos de licencia.'); ir(s.requisitosOk ? 'tipo' : 'requisitos'); }, 'isim__btn--azul', true]]);
        cb.addEventListener('change', () => { f.querySelector('button').disabled = !cb.checked; });
      }
      function requisitos() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h isim__h--mal', 'Este equipo no puede ejecutar Windows 11'));
        c.appendChild(el('p', null, 'Windows 11 necesita esto. Tu PC:'));
        const t = el('table', 'isim__req');
        [['Procesador', '64 bits, 2 núcleos', 'Intel Core i5, 4 núcleos', true],
          ['Memoria RAM', '4 GB', '8 GB', true],
          ['Disco', '64 GB', '512 GB', true],
          ['TPM 2.0', 'Activado', s.tpm ? 'Activado' : 'Desactivado en la UEFI', s.tpm],
          ['Arranque seguro', 'Activado', s.seguro ? 'Activado' : 'Desactivado en la UEFI', s.seguro]].forEach(([q, min, pc, ok]) => {
          const tr = el('tr');
          tr.append(el('td', null, q), el('td', null, min), el('td', ok ? 'isim__ok' : 'isim__mal', (ok ? '✓ ' : '✗ ') + pc));
          t.appendChild(tr);
        });
        const cab = el('tr');
        cab.append(el('th', null, ''), el('th', null, 'Mínimo'), el('th', null, 'Tu PC'));
        t.prepend(cab);
        c.appendChild(t);
        ctx.apunta('El instalador dice que el PC no cumple los requisitos: TPM 2.0 y arranque seguro desactivados.');
        pie(c, [['Reiniciar y abrir la UEFI', () => { ctx.apunta('Reiniciar y abrir la UEFI (la BIOS de los PC modernos).'); s.uefiTpm = s.tpm; s.uefiSeguro = s.seguro; ir('uefi'); }, 'isim__btn--azul']]);
      }
      function uefi() {
        caja.innerHTML = '';
        caja.className = 'isim isim--uefi';
        const u = sinTraducir(el('div', 'isim__uefi'));
        u.appendChild(el('p', 'isim__uefi-titulo', 'UEFI Setup Utility · Security'));
        const fila = (t, k) => {
          const b = boton(`${t}  [${s[k] ? 'Enabled' : 'Disabled'}]`, 'isim__uefi-fila');
          b.addEventListener('click', () => { s[k] = !s[k]; ctx.apunta(`UEFI: «${t}» → ${s[k] ? 'Enabled (activado)' : 'Disabled (desactivado)'}.`); uefi(); });
          return b;
        };
        u.append(fila('Security Device Support (TPM 2.0)', 'uefiTpm'), fila('Secure Boot', 'uefiSeguro'), fila('Fast Boot', 'uefiRapido'));
        const g = boton('F10  Save & Exit', 'isim__uefi-fila isim__uefi-fila--guardar');
        g.addEventListener('click', () => {
          s.tpm = s.uefiTpm; s.seguro = s.uefiSeguro;
          ctx.apunta('F10: guardar y salir. El PC se reinicia.');
          if (s.tpm && s.seguro) { s.requisitosOk = true; ctx.cumple(2, 'Con TPM 2.0 y el arranque seguro activados, el PC ya cumple los requisitos.'); ir('tipo'); }
          else ir('requisitos');
        });
        u.appendChild(g);
        caja.appendChild(u);
        const ay = el('p', 'isim__ayuda', 'Enabled = activado · Disabled = desactivado. Toca una opción para cambiarla. Save & Exit = guardar y salir.');
        caja.appendChild(ay);
      }
      function tipo() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', '¿Qué tipo de instalación quieres?'));
        const a = boton('', 'isim__opcion');
        a.append(el('strong', null, 'Actualización: instalar Windows y conservar archivos, configuraciones y aplicaciones'), el('span', null, 'Solo se puede desde un Windows que ya está funcionando.'));
        a.addEventListener('click', () => { ctx.falla('«Actualización»: no está disponible arrancando desde el USB, y en este disco no hay ningún Windows.'); aviso('La actualización solo funciona desde un Windows que ya está instalado. Aquí estás instalando de cero: elige la personalizada.'); });
        const p = boton('', 'isim__opcion');
        p.append(el('strong', null, 'Personalizada: instalar solo Windows (avanzado)'), el('span', null, 'Eliges el disco y la partición. Es una instalación limpia.'));
        p.addEventListener('click', () => { ctx.apunta('Instalación personalizada (limpia).'); s.sel = null; ir('disco'); });
        c.append(a, p);
      }
      function disco() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', '¿Dónde quieres instalar Windows?'));
        const filas = [];
        if (s.datos) filas.push({ id: 'datos', n: 'Unidad 0 Partición 1: Datos', t: '200,0 GB', l: `${ctx.dato} GB`, tipo: 'Principal' });
        filas.push({ id: 'libre', n: 'Unidad 0 Espacio sin asignar', t: s.datos ? '276,9 GB' : '476,9 GB', l: s.datos ? '276,9 GB' : '476,9 GB', tipo: '' });
        const t = el('table', 'isim__part');
        const cab = el('tr');
        ['Nombre', 'Tamaño total', 'Espacio disponible', 'Tipo'].forEach(x => cab.appendChild(el('th', null, x)));
        t.appendChild(cab);
        filas.forEach(f => {
          const tr = el('tr', s.sel === f.id ? 'isim__part--sel' : null);
          tr.tabIndex = 0;
          tr.setAttribute('role', 'button');
          tr.setAttribute('aria-pressed', s.sel === f.id ? 'true' : 'false');
          [f.n, f.t, f.l, f.tipo].forEach(x => tr.appendChild(el('td', null, x)));
          const elegir = () => { s.sel = f.id; disco(); };
          tr.addEventListener('click', elegir);
          tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } });
          t.appendChild(tr);
        });
        c.appendChild(t);
        const her = el('div', 'isim__herr');
        const peligro = accion => () => {
          if (s.sel !== 'datos') return aviso('Primero elige una partición de la lista.', 'cuidado');
          if (!caja.querySelector('.isim__confirma')) confirmar(c, accion);
        };
        [['✕ Eliminar', 'eliminar'], ['🗂 Formatear', 'formatear']].forEach(([t2, a2]) => {
          const b = boton(t2, 'isim__enlace');
          b.addEventListener('click', peligro(a2));
          her.appendChild(b);
        });
        c.appendChild(her);
        pie(c, [['Siguiente', () => {
          if (!s.sel) return aviso('Elige primero dónde instalar.', 'cuidado');
          if (s.sel === 'datos') {
            ctx.falla('Intento instalar en la partición «Datos».');
            return aviso('En «Datos» están los archivos del usuario. Windows no se instala encima sin formatearla, y formatear la borra. Elige el espacio sin asignar.');
          }
          if (s.datos) ctx.cumple(3, 'Instalado en el espacio sin asignar. La partición «Datos» sigue intacta.');
          else ctx.falla('Se instala, pero la partición «Datos» se ha borrado: los archivos se han perdido.');
          ir('copiando');
        }, 'isim__btn--azul']]);
      }
      function confirmar(c, accion) {
        const d = el('div', 'isim__confirma');
        d.setAttribute('role', 'alertdialog');
        d.appendChild(el('p', null, accion === 'eliminar'
          ? 'Esta partición podría contener archivos importantes. Si la eliminas, se perderán todos los datos que tenga.'
          : 'Si formateas esta partición, se borrarán todos los datos almacenados en ella.'));
        const ok = boton('Aceptar', 'isim__btn');
        const no = boton('Cancelar', 'isim__btn isim__btn--azul');
        ok.addEventListener('click', () => {
          s.datos = false; s.sel = null;
          ctx.deshace(3);
          ctx.falla(`${accion === 'eliminar' ? 'Eliminar' : 'Formatear'} la partición «Datos»: se han borrado los archivos. Empieza otra vez para no perderlos.`);
          disco();
          aviso('Has borrado la partición «Datos» con todos sus archivos. En un ordenador de verdad no tendrían arreglo. Pulsa «↺ Empezar otra vez».');
        });
        no.addEventListener('click', () => { ctx.apunta('Cancelar: no se borra nada.'); d.remove(); });
        d.append(ok, no);
        c.appendChild(d);
      }
      function copiando() {
        const c = dialogo();
        c.appendChild(el('p', 'isim__h', 'Instalando Windows 11'));
        c.appendChild(el('p', null, 'Windows ha creado sus particiones en el espacio sin asignar: Sistema (EFI) 100 MB, Reservada 16 MB, Principal (C:) y Recuperación.'));
        progreso(c, ['Copiando archivos de Windows', 'Preparando archivos para la instalación', 'Instalando características', 'Instalando actualizaciones', 'Finalizando'], () => { ctx.apunta('El PC se reinicia solo y empieza la puesta en marcha.'); ir('region'); });
      }
      function oobe(titulo) {
        caja.innerHTML = '';
        caja.className = 'isim isim--oobe';
        const d = el('div', 'isim__oobe');
        d.appendChild(el('p', 'isim__h', titulo));
        caja.appendChild(d);
        return d;
      }
      function region() {
        const d = oobe('¿Es este el país o región correcto?');
        const r = selector(['España', 'Andorra', 'México', 'Francia'], 'España');
        const t = selector(['Español', 'Catalán', 'Estados Unidos-Internacional'], 'Español');
        d.append(campo('País o región', r), campo('Distribución de teclado', t));
        pie(d, [['Sí', () => {
          if (t.value !== 'Español') { ctx.falla(`Teclado «${t.value}».`); return aviso('Deja el teclado español, como en el instalador.'); }
          ctx.apunta(`Región: ${r.value}. Teclado: Español.`);
          ir('nombre');
        }, 'isim__btn--azul']]);
      }
      function nombre() {
        const d = oobe('Asígnale un nombre a tu dispositivo');
        d.appendChild(el('p', null, 'Así se verá en la red. Hasta 15 caracteres: letras, números y guiones. Sin espacios.'));
        const i = sinTraducir(entrada(s.nombrePc || 'PC-AULA-12'));
        d.appendChild(i);
        pie(d, [['Siguiente', () => {
          const v = i.value.trim();
          if (!v || /\s/.test(v) || v.length > 15 || /[^A-Za-z0-9-]/.test(v)) { ctx.falla(`Nombre del equipo «${v}»: no vale.`); return aviso('El nombre no puede tener espacios ni símbolos (solo letras, números y guiones) ni pasar de 15 caracteres.'); }
          s.nombrePc = v;
          ctx.apunta(`Nombre del equipo: ${v}.`);
          ir('cuenta');
        }, 'isim__btn--azul']]);
      }
      function cuenta(paso) {
        const d = oobe(paso ? 'Crea una cuenta para este equipo' : 'Vamos a agregar tu cuenta Microsoft');
        if (!paso) {
          d.appendChild(el('p', null, 'Inicia sesión con tu cuenta Microsoft para usar tus archivos y aplicaciones en todos tus dispositivos.'));
          const i = entrada('', 'email');
          i.placeholder = 'Correo electrónico, teléfono o Skype';
          d.appendChild(i);
          const op = boton('Opciones de inicio de sesión', 'isim__enlace');
          op.addEventListener('click', () => {
            const m = el('div', 'isim__menu');
            const sc = boton('Cuenta sin conexión (cuenta local)', 'isim__fila');
            sc.addEventListener('click', () => { ctx.apunta('Opciones de inicio de sesión → Cuenta sin conexión (cuenta local).'); cuenta('local'); });
            const dom = boton('Unirse a un dominio', 'isim__fila');
            dom.addEventListener('click', () => aviso('Unirse a un dominio es para los ordenadores de una empresa con servidor. Aquí no hay.', 'cuidado'));
            m.append(sc, dom);
            op.replaceWith(m);
          });
          d.appendChild(op);
          pie(d, [['Siguiente', () => { ctx.falla(`Cuenta Microsoft${i.value ? ' «' + i.value + '»' : ''}: la misión pide una cuenta local.`); aviso('Eso sería una cuenta Microsoft. La misión pide una cuenta local: mira «Opciones de inicio de sesión».'); }, 'isim__btn--azul']]);
          return;
        }
        enPaso(14);
        const u = sinTraducir(entrada(s.usuario || ''));
        const p1 = entrada('', 'password');
        const p2 = entrada('', 'password');
        const q = selector(['¿Cómo se llamaba tu primera mascota?', '¿En qué ciudad naciste?', '¿Cuál era tu apodo de pequeño?'], '');
        const r = entrada('');
        d.append(campo('¿Quién va a usar este equipo?', u), campo('Contraseña', p1), campo('Repite la contraseña', p2), campo('Pregunta de seguridad', q), campo('Tu respuesta', r));
        pie(d, [['Siguiente', () => {
          if (u.value.trim() !== 'alumno') { ctx.falla(`Usuario «${u.value}».`); return aviso('La misión dice que el usuario se llama «alumno».'); }
          if (!p1.value) { ctx.falla('Cuenta sin contraseña.'); return aviso('Sin contraseña, cualquiera que encienda el ordenador entra en tu cuenta. Ponle una.'); }
          if (p1.value !== p2.value) { ctx.falla('Las dos contraseñas no coinciden.'); return aviso('Las dos contraseñas no son iguales. Escríbelas otra vez.'); }
          if (!r.value.trim()) return aviso('Escribe la respuesta a la pregunta de seguridad: sirve si se te olvida la contraseña.', 'cuidado');
          s.usuario = 'alumno';
          ctx.apunta('Cuenta local «alumno» con contraseña y pregunta de seguridad.');
          ir('privacidad');
        }, 'isim__btn--azul']]);
      }
      function privacidad() {
        const d = oobe('Elige la configuración de privacidad para tu dispositivo');
        d.appendChild(el('p', null, 'Elige lo que quieres compartir con Microsoft. Lo puedes cambiar más tarde en Configuración.'));
        const P = [
          ['ubicacion', 'Ubicación: las aplicaciones saben dónde estás'],
          ['encontrar', 'Encontrar mi dispositivo, si lo pierdes'],
          ['diagnostico', 'Enviar datos de diagnóstico opcionales (qué webs visitas, cómo usas las aplicaciones)'],
          ['escritura', 'Mejorar la escritura a mano y con el teclado'],
          ['personalizadas', 'Experiencias personalizadas con tus datos de diagnóstico (anuncios y consejos)'],
          ['publicidad', 'Id. de publicidad: anuncios según lo que haces'],
        ];
        P.forEach(([k, t]) => d.appendChild(interruptor(t, s.priv[k], v => { s.priv[k] = v; ctx.apunta(`${t.split(':')[0].split(' (')[0]}: ${v ? 'sí' : 'no'}.`); })));
        pie(d, [['Aceptar', () => {
          const deMas = ['ubicacion', 'diagnostico', 'personalizadas', 'publicidad'].filter(k => s.priv[k]);
          if (deMas.length) { ctx.falla(`Aceptar con ${deMas.length} opciones que envían datos de más todavía activadas.`); return aviso('Todavía hay opciones que envían datos que no hacen falta: la ubicación, el diagnóstico opcional, las experiencias personalizadas y el id. de publicidad.'); }
          ctx.cumple(4, 'Privacidad: ubicación, diagnóstico opcional, experiencias personalizadas e id. de publicidad, apagados.');
          ir('fin');
        }, 'isim__btn--azul']]);
      }
      function fin() {
        const d = oobe('Hola, alumno');
        d.appendChild(el('p', null, s.datos ? 'Windows 11 Pro está instalado. La partición «Datos» sigue ahí, con todos sus archivos (unidad D:).' : 'Windows 11 Pro está instalado, pero la partición «Datos» se borró.'));
        d.appendChild(el('p', 'isim__ayuda', 'Ahora tocaría activar Windows con su clave y hacer la post-instalación (como en Linux): actualizaciones y controladores.'));
      }
      pinta();
    },
  });

  /* ============================================================
     S5 · Windows y Linux en el mismo ordenador
     ============================================================ */
  registrarSimulacion('arranque-dual', {
    ventana: 'PC de casa · Windows 11',
    mision: [
      'Haz sitio para Linux: reduce la partición de Windows (C:) para dejar al menos 60 GB sin asignar.',
      'Arranca el instalador de Linux Mint e instálalo junto a Windows, sin borrar Windows.',
      'Al encender, elige Windows en el menú de arranque y comprueba que siguen tus archivos.',
      'Reinicia y entra en Linux Mint desde el mismo menú.',
    ],
    final: 'Apunta en tu cuaderno cuántos MB has reducido C: y por qué no has elegido «Borrar disco», cómo se llama el menú que sale al encender y qué tecla pulsas para elegir (pregunta 13).',
    dato: { pregunta: 'En Administración de discos, ¿cuántos GB usados tenía Windows (C:)?', generar: () => String(SIM_AZAR.entre(121, 189)) },
    crear(ctx) {
      const TOTAL = 476 * 1024, USADO = Number(ctx.dato) * 1024;
      const s = { fase: 'discos', c: TOTAL, libre: 0, sel: null, linux: false, windowsVivo: true, grub: 2, vistoWin: false, cuenta: 0, timer: null };
      const caja = el('div', 'isim');
      ctx.pantalla.appendChild(caja);
      const avisos = el('div');
      avisos.setAttribute('aria-live', 'polite');
      ctx.pantalla.appendChild(avisos);
      const aviso = (t, tipo) => { avisos.innerHTML = ''; if (t) avisos.appendChild(ctx.aviso(t, tipo)); };
      const GB = mb => (mb / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' GB';
      const ir = f => { clearInterval(s.timer); s.fase = f; aviso(''); pinta(); };
      /* En qué paso de la actividad está (barra de pasos, 11/12/2026). */
      const lab = ctx.pantalla.closest('.lab');
      const PASO = {
        discos: () => (s.libre ? 3 : 1), reducir: 2, usb: 4, linuxTipo: 5, borrado: 5, linuxInstala: 6,
        grub: () => (s.vistoWin ? 9 : 7), win: 8, mint: () => (s.vistoWin ? 10 : 7),
      };
      function pinta() {
        const n = PASO[s.fase];
        if (lab) lab.dataset.pasoSim = typeof n === 'function' ? n() : n;
        ({ discos, reducir, usb, linuxTipo, linuxInstala, grub, win, mint, borrado })[s.fase]();
      }

      function ventanaWin(titulo) {
        caja.innerHTML = '';
        caja.className = 'isim isim--escritorio';
        const v = el('div', 'isim__ventana');
        v.appendChild(el('p', 'isim__ventana-barra', titulo));
        const c = el('div', 'isim__ventana-cuerpo');
        v.appendChild(c);
        caja.appendChild(v);
        return c;
      }
      function barraDisco(cont, trozos) {
        const b = el('div', 'isim__disco');
        b.setAttribute('role', 'list');
        trozos.forEach(t => {
          const p = el(t.alPulsar ? 'button' : 'div', 'isim__trozo isim__trozo--' + t.clase + (t.sel ? ' isim__trozo--sel' : ''));
          if (t.alPulsar) { p.type = 'button'; p.addEventListener('click', t.alPulsar); p.setAttribute('aria-pressed', t.sel ? 'true' : 'false'); }
          p.setAttribute('role', 'listitem');
          p.style.flexGrow = Math.max(t.mb, TOTAL * 0.06);
          p.append(el('strong', null, t.n), el('span', null, GB(t.mb)), el('span', null, t.d || ''));
          b.appendChild(p);
        });
        cont.appendChild(b);
      }
      function discos() {
        const c = ventanaWin('Administración de discos');
        c.appendChild(el('p', 'isim__ayuda', 'Disco 0 · SSD de 476 GB. Toca una partición para elegirla.'));
        const tr = [{ n: 'Sistema EFI', mb: 100, clase: 'efi', d: 'Correcto' }];
        tr.push({ n: 'Windows (C:)', mb: s.c, clase: 'win', d: `NTFS · ${GB(USADO)} usados`, sel: s.sel === 'c', alPulsar: () => { s.sel = 'c'; discos(); } });
        if (s.libre) tr.push({ n: 'No asignado', mb: s.libre, clase: 'libre', d: 'Para Linux' });
        barraDisco(c, tr);
        const acc = el('div', 'isim__herr');
        [['Reducir volumen…', () => { if (s.sel !== 'c') return aviso('Primero toca la partición Windows (C:).', 'cuidado'); ir('reducir'); }],
          ['Formatear…', () => { if (s.sel !== 'c') return aviso('Primero toca una partición.', 'cuidado'); ctx.falla('Formatear C: borraría Windows y todos tus archivos. Cancelado.'); aviso('Formatear C: borra Windows y todos tus archivos. Así no se hace sitio: se reduce.'); }],
          ['Eliminar volumen…', () => { if (s.sel !== 'c') return aviso('Primero toca una partición.', 'cuidado'); ctx.falla('Eliminar C: borraría Windows. Cancelado.'); aviso('Eliminar C: borra Windows entero. Para hacer sitio sin perder nada, se reduce.'); }],
        ].forEach(([t, f]) => { const b = boton(t, 'isim__btn'); b.addEventListener('click', f); acc.appendChild(b); });
        c.appendChild(acc);
        if (s.libre >= 60 * 1024) {
          const sig = boton('Apagar y arrancar desde el USB de Linux Mint', 'isim__btn isim__btn--azul');
          sig.addEventListener('click', () => { ctx.apunta('Apagar y arrancar desde el USB con la ISO de Linux Mint (F12, menú de arranque).'); ir('usb'); });
          c.appendChild(sig);
        }
      }
      function reducir() {
        const c = ventanaWin('Reducir C:');
        const max = s.c - USADO - 20 * 1024;
        const t = el('table', 'isim__req');
        [['Tamaño total antes de reducir (MB)', s.c], ['Tamaño del espacio disponible para reducir (MB)', max]].forEach(([a, b]) => { const r = el('tr'); r.append(el('td', null, a), el('td', null, b.toLocaleString('es-ES'))); t.appendChild(r); });
        c.appendChild(t);
        const i = entrada('0', 'number');
        i.min = 0; i.max = max;
        c.appendChild(campo('Tamaño del espacio que quieres reducir (MB)', i));
        c.appendChild(el('p', 'isim__ayuda', '1 GB = 1024 MB. Para 60 GB: 60 × 1024 = 61 440 MB.'));
        pie2(c, [['Cancelar', () => ir('discos')], ['Reducir', () => {
          const v = Number(i.value);
          if (!v || v < 0) return aviso('Escribe cuántos MB quieres quitarle a C:.', 'cuidado');
          if (v > max) { ctx.falla(`Reducir ${v.toLocaleString('es-ES')} MB: más de lo que se puede.`); return aviso('No se puede reducir más de lo que pone en «espacio disponible para reducir»: ahí están tus archivos.'); }
          if (v < 60 * 1024) { ctx.falla(`Reducir solo ${v.toLocaleString('es-ES')} MB (${GB(v)}).`); return aviso(`${GB(v)} no llegan: Linux Mint necesita al menos 60 GB (61 440 MB).`); }
          s.c -= v; s.libre += v;
          ctx.cumple(0, `Reducir volumen C: en ${v.toLocaleString('es-ES')} MB (${GB(v)}). Queda ese espacio «No asignado» para Linux, y Windows sigue igual.`);
          ir('discos');
        }, 'isim__btn--azul']]);
      }
      function pie2(c, botones) {
        const f = el('div', 'isim__pie');
        botones.forEach(([t, fn, cl]) => { const b = boton(t, 'isim__btn' + (cl ? ' ' + cl : '')); b.addEventListener('click', fn); f.appendChild(b); });
        c.appendChild(f);
      }
      function usb() {
        caja.innerHTML = '';
        caja.className = 'isim isim--mint';
        const d = el('div', 'isim__mint');
        d.appendChild(el('p', 'isim__h', 'Linux Mint (en el USB, sin instalar)'));
        d.appendChild(el('p', null, 'Linux Mint ha arrancado desde el USB. En el escritorio hay un icono para instalarlo en el disco.'));
        const b = boton('💿 Install Linux Mint', 'isim__btn isim__btn--verde');
        sinTraducir(b);
        b.addEventListener('click', () => { ctx.apunta('Doble clic en «Install Linux Mint». Idioma: Español; teclado: Español.'); ir('linuxTipo'); });
        d.appendChild(b);
        caja.appendChild(d);
      }
      function linuxTipo() {
        caja.innerHTML = '';
        caja.className = 'isim isim--mint';
        const d = el('div', 'isim__mint');
        d.appendChild(el('p', 'isim__h', 'Tipo de instalación'));
        d.appendChild(el('p', null, 'Este equipo tiene Windows Boot Manager. ¿Qué quiere hacer?'));
        const o1 = boton('', 'isim__opcion');
        o1.append(el('strong', null, 'Instalar Linux Mint junto a Windows Boot Manager'), el('span', null, 'Los documentos, la música y los demás archivos personales se mantendrán. Al encender, podrá elegir el sistema.'));
        o1.addEventListener('click', () => { ctx.apunta('«Instalar Linux Mint junto a Windows Boot Manager»: usa el espacio no asignado.'); ir('linuxInstala'); });
        const o2 = boton('', 'isim__opcion isim__opcion--peligro');
        o2.append(el('strong', null, 'Borrar disco e instalar Linux Mint'), el('span', null, 'Advertencia: esto eliminará todos sus programas, documentos, fotos, música y cualquier otro archivo de todos los sistemas operativos.'));
        o2.addEventListener('click', () => {
          const ok = boton('Sí, borrar el disco', 'isim__btn');
          ok.addEventListener('click', () => { s.windowsVivo = false; ctx.falla('«Borrar disco e instalar»: Windows y todos los archivos se han borrado.'); ir('borrado'); });
          const no = boton('Volver', 'isim__btn isim__btn--azul');
          no.addEventListener('click', () => { ctx.apunta('Volver: no se borra nada.'); linuxTipo(); });
          const conf = el('div', 'isim__confirma');
          conf.setAttribute('role', 'alertdialog');
          conf.append(el('p', null, '¿Seguro? Se borrará Windows y todo lo que hay en el disco.'), ok, no);
          d.appendChild(conf);
        });
        const o3 = boton('', 'isim__opcion');
        o3.append(el('strong', null, 'Más opciones'), el('span', null, 'Crear y cambiar particiones a mano.'));
        o3.addEventListener('click', () => aviso('«Más opciones» es para hacer las particiones a mano. Con «junto a Windows» lo hace solo, en el espacio no asignado.', 'cuidado'));
        d.append(o1, o2, o3);
        caja.appendChild(d);
      }
      function linuxInstala() {
        caja.innerHTML = '';
        caja.className = 'isim isim--mint';
        const d = el('div', 'isim__mint');
        d.appendChild(el('p', 'isim__h', 'Instalando Linux Mint junto a Windows'));
        barraDisco(d, [{ n: 'EFI', mb: 100, clase: 'efi' }, { n: 'Windows (C:)', mb: s.c, clase: 'win', d: 'No se toca' }, { n: 'Linux Mint (ext4)', mb: s.libre, clase: 'linux', d: 'Nueva' }]);
        caja.appendChild(d);
        progreso(d, ['Copiando archivos', 'Instalando el sistema', 'Instalando el cargador de arranque GRUB', 'Terminado: quita el USB'], () => {
          s.linux = true;
          ctx.cumple(1, 'Linux Mint instalado junto a Windows, en el espacio no asignado. Windows sigue en C:. Se instala GRUB, el menú para elegir al encender.');
          ir('grub');
        });
      }
      function grub() {
        caja.innerHTML = '';
        caja.className = 'isim isim--grub';
        const g = sinTraducir(el('div', 'isim__grub'));
        g.tabIndex = 0;
        g.setAttribute('role', 'listbox');
        g.setAttribute('aria-label', 'Menú de arranque GRUB. Usa las flechas y la tecla Intro.');
        g.appendChild(el('p', 'isim__grub-titulo', 'GNU GRUB  version 2.12'));
        const OP = ['Linux Mint 22 Xfce', 'Advanced options for Linux Mint 22 Xfce', 'Windows Boot Manager (on /dev/sda1)', 'UEFI Firmware Settings'];
        const lis = OP.map((t, i) => {
          const b = el('div', 'isim__grub-op');
          b.setAttribute('role', 'option');
          b.textContent = t;
          b.addEventListener('click', () => { s.grub = i; elegir(); });
          g.appendChild(b);
          return b;
        });
        const pie3 = el('p', 'isim__grub-pie');
        g.appendChild(pie3);
        caja.appendChild(g);
        caja.appendChild(el('p', 'isim__ayuda', 'Se maneja con el teclado: ↑ y ↓ para elegir, Intro para arrancar. También puedes tocar una línea. Toca la pantalla negra para usar tu teclado de verdad.'));
        const tk = el('div', 'isim__teclas');
        [['↑', -1], ['↓', 1]].forEach(([t, d]) => { const b = boton(t, 'isim__tecla'); b.addEventListener('click', () => mover(d)); tk.appendChild(b); });
        const en = boton('Intro', 'isim__tecla isim__tecla--ancha');
        en.addEventListener('click', elegir);
        tk.appendChild(en);
        caja.appendChild(tk);
        s.grub = 0;
        s.cuenta = 10;
        const marca = () => {
          lis.forEach((b, i) => { b.classList.toggle('isim__grub-op--sel', i === s.grub); b.setAttribute('aria-selected', i === s.grub ? 'true' : 'false'); });
          pie3.textContent = s.cuenta > 0 ? `Use the ↑ and ↓ keys to select which entry is highlighted. The highlighted entry will be executed automatically in ${s.cuenta}s.` : '';
        };
        function mover(d) { clearInterval(s.timer); s.cuenta = 0; s.grub = (s.grub + d + OP.length) % OP.length; marca(); }
        function elegir() {
          clearInterval(s.timer);
          const i = s.grub;
          if (i === 0) { ctx.apunta('GRUB → Linux Mint 22 Xfce.'); ir('mint'); }
          else if (i === 2) { ctx.apunta('GRUB → Windows Boot Manager.'); ir('win'); }
          else if (i === 1) aviso('«Advanced options» es para arrancar Linux en modo de recuperación, si algo falla. Elige otra línea.', 'cuidado');
          else aviso('«UEFI Firmware Settings» abre la UEFI (la BIOS). No hace falta: elige un sistema.', 'cuidado');
        }
        g.addEventListener('keydown', e => {
          if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); mover(1); }
          else if (e.key === 'Enter') { e.preventDefault(); elegir(); }
        });
        g.addEventListener('pointerdown', () => g.focus({ preventScroll: true }));
        marca();
        s.timer = setInterval(() => {
          if (!document.body.contains(g)) { clearInterval(s.timer); return; }
          s.cuenta -= 1;
          if (s.cuenta <= 0) { clearInterval(s.timer); ctx.apunta('No has pulsado nada en 10 segundos: arranca la primera opción (Linux Mint).'); ir('mint'); return; }
          marca();
        }, lento() ? 2000 : 1000);
      }
      function win() {
        const c = ventanaWin('Explorador de archivos · Documentos');
        ['trabajo-historia.docx', 'fotos-viaje', 'cv-alumno.pdf', 'notas.txt'].forEach(n => c.appendChild(el('p', 'isim__archivo', '📄 ' + n)));
        c.appendChild(el('p', 'isim__ayuda', `Windows arranca como siempre. C: tiene ahora ${GB(s.c)}; tus archivos siguen ahí.`));
        s.vistoWin = true;
        ctx.cumple(2, 'Windows arranca y en Documentos siguen todos los archivos.');
        const r = boton('Reiniciar', 'isim__btn isim__btn--azul');
        r.addEventListener('click', () => { ctx.apunta('Reiniciar.'); ir('grub'); });
        c.appendChild(r);
      }
      function mint() {
        caja.innerHTML = '';
        caja.className = 'isim isim--mint';
        const d = el('div', 'isim__mint');
        d.appendChild(el('p', 'isim__h', 'Bienvenido a Linux Mint'));
        d.appendChild(el('p', null, 'Linux Mint ha arrancado desde el disco, en su partición. Desde aquí también puedes ver la partición de Windows, como un disco más.'));
        if (s.vistoWin) ctx.cumple(3, 'Reiniciar y, en GRUB, elegir Linux Mint: arranca Linux.');
        else aviso('Ya estás en Linux. Pero la misión pide, antes, entrar en Windows y comprobar tus archivos. Reinicia y elige Windows.', 'cuidado');
        const r = boton('Reiniciar', 'isim__btn isim__btn--verde');
        r.addEventListener('click', () => { ctx.apunta('Reiniciar.'); ir('grub'); });
        d.appendChild(r);
        caja.appendChild(d);
      }
      function borrado() {
        caja.innerHTML = '';
        caja.className = 'isim isim--mint';
        const d = el('div', 'isim__mint');
        d.appendChild(el('p', 'isim__h isim__h--mal', 'Windows ya no existe'));
        d.appendChild(el('p', null, 'El disco se ha borrado entero: Windows, tus documentos y tus fotos. Linux Mint es el único sistema y al encender no sale ningún menú para elegir.'));
        d.appendChild(el('p', 'isim__ayuda', 'Pulsa «↺ Empezar otra vez» y elige «Instalar junto a Windows».'));
        caja.appendChild(d);
      }
      pinta();
    },
  });
})();

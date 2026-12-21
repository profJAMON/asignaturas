/* ============================================================
   Simulaciones de la sesión extra «Toma el control del PC»
   (Operaciones U6, 21/12/2026). Plan B por si en el aula no
   dejan hacer un .bat o abrir PowerShell.

   w-control-bat  Bloc de notas con «Guardar como» (Tipo: Documentos
                  de texto / Todos los archivos; si no, sale
                  control.bat.txt), archivos .bat en el escritorio
                  que se abren con doble clic y hacen sus órdenes de
                  verdad: echo (también > archivo), timeout, explorer
                  shell:::{…} (escritorio), start notepad, shutdown
                  /s /t /c y /a, pause, powershell -c con la voz…
                  También la Terminal (cmd) y Windows + R.
   w-control-ps   Windows PowerShell: Add-Type, New-Object, la voz
                  (Speak), el puntero ([…Cursor]::Position con
                  Get-Random, 1..N | ForEach-Object, for, while),
                  Start-Sleep, Start-Process, SendKeys y
                  Stop-Process. Ctrl + C lo para.

   Usan el Windows 11 de mentira (js/win11.js) sin disco
   (js/win11-archivos.js no hace falta): los archivos del
   escritorio los lleva esta simulación. Todo inventado.
   ============================================================ */

(function () {
  'use strict';
  if (typeof window.registrarSimulacion !== 'function' || !window.WIN11) return;
  const { el, boton } = window.LAB;
  const { icono } = window.WIN11;

  const GUID_ESCRITORIO = '{3080f90d-d7ad-11d9-bd98-0000947b0257}';
  const CASA = 'C:\\Users\\alumno';
  const ESCRITORIO = CASA + '\\Desktop';
  const TEMP = CASA + '\\AppData\\Local\\Temp';
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const vivo = W => W.raiz.isConnected;

  /* La voz del navegador, si la hay (en las pruebas no suena). */
  function hablar(texto) {
    return new Promise(res => {
      const dura = Math.min(6000, 600 + texto.length * 70);
      try {
        if (!window.speechSynthesis) return setTimeout(res, dura);
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-ES';
        let hecho = false;
        const fin = () => { if (!hecho) { hecho = true; res(); } };
        u.onend = fin; u.onerror = fin;
        window.speechSynthesis.speak(u);
        setTimeout(fin, dura + 1500);
      } catch (_) { setTimeout(res, dura); }
    });
  }

  /* Ventana de consola (cmd o PowerShell). Sin entrada: la de un .bat. */
  function consola(W, o) {
    let salida, fila, entrada, prompt;
    const v = W.abrir({ app: o.app, titulo: o.titulo, icono: 'terminal', tituloNoTraducir: true, ancho: o.ancho || 60, alto: o.alto || 62,
      onTecla: c => (o.onTecla ? o.onTecla(c) : false),
      alCerrar: o.alCerrar,
      crear: c => {
        c.classList.add('w11-term');
        if (o.ps) c.classList.add('w11-term--ps');
        c.setAttribute('translate', 'no');
        salida = el('pre', 'w11-term__out');
        salida.textContent = o.cabecera || '';
        fila = el('label', 'w11-term__fila');
        prompt = el('span', 'w11-term__prompt', o.prompt || '');
        entrada = document.createElement('input');
        entrada.className = 'w11-term__in';
        entrada.spellcheck = false;
        entrada.autocomplete = 'off';
        entrada.setAttribute('aria-label', 'Escribe una orden y pulsa Intro');
        fila.append(prompt, entrada);
        c.append(salida, fila);
        fila.hidden = !o.entrada;
        c.addEventListener('click', () => { if (!fila.hidden) entrada.focus({ preventScroll: true }); });
      } });
    const K = {
      v, entrada,
      escribe(t, clase) {
        if (clase) { const s = el('span', clase, t); salida.appendChild(s); } else salida.appendChild(document.createTextNode(t));
        v.cuerpo.scrollTop = v.cuerpo.scrollHeight;
      },
      limpia() { salida.textContent = ''; },
      prompt(p) { prompt.textContent = p; },
      pedir(si) { fila.hidden = !si; if (si) setTimeout(() => entrada.focus({ preventScroll: true }), 0); v.cuerpo.scrollTop = v.cuerpo.scrollHeight; },
    };
    if (o.entrada) setTimeout(() => entrada.focus({ preventScroll: true }), 0);
    return K;
  }

  /* Partir «orden "con comillas" /t 3» en trozos */
  function trozos(s) {
    const r = [];
    const re = /"([^"]*)"|(\S+)/g;
    let m;
    while ((m = re.exec(s))) r.push(m[1] != null ? m[1] : m[2]);
    return r;
  }

  /* ============================================================
     w-control-bat · Actividades 1, 2 y 6
     ============================================================ */
  registrarSimulacion('w-control-bat', {
    ventana: 'Windows 11',
    mision: [
      'Crea en el escritorio el archivo control.bat con el código de la Actividad 1.',
      'Ábrelo con doble clic: tiene que esconder las ventanas y abrir el Bloc de notas con «Te estoy vigilando».',
      'Crea salvar.bat y apagar.bat, y programa el apagado con apagar.bat.',
      'Cancela el apagado antes de que se apague el ordenador.',
    ],
    final: 'Ya sabes hacer un .bat que toma el control. Si te sobra tiempo, haz aquí también la Actividad 6 (susto.bat).',
    crear(ctx0) {
      let ctx = ctx0;
      const almacen = { escritorio: new Map(), temp: new Map(), casa: new Map() };
      almacen.escritorio.set('deberes.txt', { nombre: 'deberes.txt', texto: 'Acabar la práctica de Windows.\nTraer el USB el jueves.' });
      let apagado = null;      // { quedan, timer, origen }
      const cumpleBase = ctx.cumple;
      ctx = Object.assign({}, ctx, { cumple: (i, t) => { if (!ctx.hecho(i)) W.aviso(''); cumpleBase(i, t); } });
      let encendido = true;

      const W = WIN11.escritorio(ctx, {
        barra: ['explorador', 'navegador', 'bloc'],
        apps: {
          explorador: { abrir: () => W.abrir({ app: 'explorador', titulo: 'Explorador de archivos', icono: 'explorador', crear: c => c.appendChild(el('div', 'w11-vacia', 'En esta simulación los archivos están en el escritorio: no hace falta el Explorador.')) }) },
          bloc: { abrir: (W2, o) => abrirBloc(o || {}) },
          terminal: { n: 'Símbolo del sistema', icono: 'terminal', enInicio: true, buscar: ['cmd', 'terminal', 'simbolo del sistema', 'símbolo del sistema'], abrir: () => terminal() },
        },
      });

      /* ---- escritorio: los archivos de esta simulación ---- */
      W.iconosEscritorio = () => {
        const lista = [{ n: 'Papelera de reciclaje', icono: 'papelera', abrir: () => W.notificacion('Papelera de reciclaje', 'En esta simulación no hace falta.') }];
        almacen.escritorio.forEach(a => {
          const bat = /\.(bat|cmd)$/i.test(a.nombre);
          lista.push({
            n: a.nombre,
            icono: bat ? 'configuracion' : /\.txt$/i.test(a.nombre) ? 'texto' : 'documento',
            abrir: () => abrirArchivo(a),
            menu: (x, y) => menuArchivo(a, x, y),
          });
        });
        return lista;
      };
      function repintar() { W.pintarIconos(); }

      function menuArchivo(a, x, y) {
        const bat = /\.(bat|cmd)$/i.test(a.nombre);
        W.menu(x, y, [
          { t: 'Abrir', icono: bat ? 'configuracion' : 'bloc', f: () => abrirArchivo(a) },
          bat ? { t: 'Editar', icono: 'bloc', f: () => abrirBloc({ archivo: a }) } : null,
          { sep: true },
          { t: 'Cambiar nombre', icono: 'renombrar', f: () => renombrar(a) },
          { t: 'Eliminar', icono: 'eliminar', f: () => { almacen.escritorio.delete(a.nombre); ctx.apunta(`Eliminar ${a.nombre} del escritorio.`); repintar(); } },
        ].filter(Boolean));
      }
      function renombrar(a) {
        let i;
        W.dialogo({ titulo: 'Cambiar nombre', icono: 'renombrar', texto: ['Nombre nuevo:'], crear: txt => {
          i = document.createElement('input');
          i.className = 'w11-dlg__campo'; i.value = a.nombre; i.spellcheck = false; i.setAttribute('aria-label', 'Nombre nuevo'); i.setAttribute('translate', 'no');
          i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); txt.closest('.w11-dlg').querySelector('.w11-btn--primario').click(); } });
          txt.appendChild(i);
          setTimeout(() => { i.focus({ preventScroll: true }); i.setSelectionRange(0, a.nombre.lastIndexOf('.') > 0 ? a.nombre.lastIndexOf('.') : a.nombre.length); }, 0);
        }, botones: [{ t: 'Aceptar', primario: true, f: () => {
          const n = i.value.trim();
          if (!n || n === a.nombre) return true;
          if (/[\\/:*?"<>|]/.test(n)) { W.aviso('Un nombre de archivo no puede llevar \\ / : * ? " < > |', 'cuidado'); return false; }
          almacen.escritorio.delete(a.nombre);
          ctx.apunta(`Cambiar el nombre: ${a.nombre} → ${n}.`);
          a.nombre = n;
          almacen.escritorio.set(n, a);
          repintar();
          if (/\.bat$/i.test(n)) revisaArchivos();
          return true;
        } }, { t: 'Cancelar', cancelar: true }] });
      }
      function abrirArchivo(a) {
        if (!encendido) return;
        if (/\.(bat|cmd)$/i.test(a.nombre)) return ejecutarBat(a);
        abrirBloc({ archivo: a });
        if (/\.bat\.txt$/i.test(a.nombre)) W.aviso(`${a.nombre} acaba en .txt: es un texto, no un programa. Se abre en el Bloc de notas en vez de hacer las órdenes. Guárdalo otra vez con «Todos los archivos» o cámbiale el nombre.`, 'cuidado');
      }

      /* ---- Bloc de notas con Guardar como ---- */
      function abrirBloc(o) {
        const a = o.archivo || null;
        let modificado = false, txt;
        const v = W.abrir({ app: 'bloc', titulo: '', icono: 'bloc', ancho: 58, alto: 64,
          onTecla: c => {
            if (c === 'Ctrl + S') { guardar(); return true; }
            if (c === 'Ctrl + Shift + S') { guardarComo(); return true; }
            return false;
          },
          crear: (c, vv) => {
            c.classList.add('w11-bloc');
            const menu = el('div', 'w11-bloc__menu');
            const bArch = boton('Archivo', 'w11-bloc__mb');
            bArch.addEventListener('click', e => {
              const r = bArch.getBoundingClientRect();
              W.menu(r.left, r.bottom, [
                { t: 'Guardar   (Ctrl + S)', icono: 'nuevo', f: guardar },
                { t: 'Guardar como…   (Ctrl + Shift + S)', icono: 'nuevo', f: guardarComo },
                { sep: true },
                { t: 'Cerrar ventana', icono: 'eliminar', f: () => vv.cerrar() },
              ]);
              e.stopPropagation();
            });
            menu.append(bArch, el('span', null, 'Editar'), el('span', null, 'Ver'));
            txt = document.createElement('textarea');
            txt.className = 'w11-bloc__texto';
            txt.spellcheck = false;
            txt.setAttribute('translate', 'no');
            txt.value = a ? a.texto : (o.texto || '');
            txt.setAttribute('aria-label', 'Texto del Bloc de notas');
            txt.addEventListener('input', () => { if (!modificado) { modificado = true; titulo(); } });
            c.append(menu, txt);
          } });
        v.archivo = a;
        v.texto = () => txt.value;
        v.escribir = t => { txt.value += t; };
        function titulo() { v.titulo((modificado ? '*' : '') + (v.archivo ? v.archivo.nombre : 'Sin título') + ' - Bloc de notas'); }
        titulo();
        function guardar() {
          if (!v.archivo) return guardarComo();
          v.archivo.texto = txt.value;
          modificado = false; titulo();
          ctx.apunta(`Guardar ${v.archivo.nombre}.`);
          revisaArchivos();
        }
        function guardarComo() {
          let nom, tipo;
          W.dialogo({ titulo: 'Guardar como', icono: 'nuevo', texto: ['Guardar en: 🖥️ Escritorio'], crear: t => {
            const l1 = el('label', 'w11-guardar__fila');
            l1.appendChild(el('span', null, 'Nombre:'));
            nom = document.createElement('input');
            nom.className = 'w11-dlg__campo'; nom.spellcheck = false; nom.setAttribute('translate', 'no');
            nom.value = v.archivo ? v.archivo.nombre : '*.txt';
            nom.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); t.closest('.w11-dlg').querySelector('.w11-btn--primario').click(); } });
            l1.appendChild(nom);
            const l2 = el('label', 'w11-guardar__fila');
            l2.appendChild(el('span', null, 'Tipo:'));
            tipo = document.createElement('select');
            tipo.className = 'w11-dlg__campo';
            [['txt', 'Documentos de texto (*.txt)'], ['todos', 'Todos los archivos (*.*)']].forEach(([val, tx]) => { const op = document.createElement('option'); op.value = val; op.textContent = tx; tipo.appendChild(op); });
            l2.appendChild(tipo);
            t.append(l1, l2);
            setTimeout(() => { nom.focus({ preventScroll: true }); nom.select(); }, 0);
          }, botones: [{ t: 'Guardar', primario: true, f: () => {
            let n = nom.value.trim();
            const comillas = /^".*"$/.test(n);
            n = n.replace(/^"|"$/g, '').trim();
            if (!n || n === '*.txt' || /[*?]/.test(n)) { W.aviso('Escribe el nombre del archivo, por ejemplo control.bat.', 'cuidado'); return false; }
            if (/[\\/:<>|"]/.test(n)) { W.aviso('Un nombre de archivo no puede llevar \\ / : * ? " < > |', 'cuidado'); return false; }
            if (tipo.value === 'txt' && !comillas && !/\.txt$/i.test(n)) n += '.txt';
            const hacer = () => {
              const ya = almacen.escritorio.get(n);
              const arch = ya || { nombre: n, texto: '' };
              arch.texto = txt.value;
              almacen.escritorio.set(n, arch);
              v.archivo = arch;
              modificado = false; titulo();
              ctx.apunta(`Guardar en el escritorio como ${n}${tipo.value === 'todos' ? ' (Todos los archivos)' : ' (Documentos de texto)'}.`);
              repintar();
              if (/\.bat\.txt$/i.test(n)) W.aviso(`Se ha guardado como ${n}: con «Documentos de texto», el Bloc de notas añade .txt al final. Vuelve a guardarlo con «Todos los archivos».`, 'cuidado');
              revisaArchivos();
            };
            if (almacen.escritorio.has(n) && (!v.archivo || v.archivo.nombre !== n)) {
              setTimeout(() => W.dialogo({ titulo: 'Confirmar Guardar como', icono: 'aviso', texto: [`${n} ya existe.`, '¿Quieres reemplazarlo?'], botones: [{ t: 'Sí', primario: true, f: hacer }, { t: 'No' }] }), 0);
            } else hacer();
            return true;
          } }, { t: 'Cancelar', cancelar: true }] });
        }
        return v;
      }

      function revisaArchivos() {
        const c = almacen.escritorio.get('control.bat') || Array.from(almacen.escritorio.values()).find(a => a.nombre.toLowerCase() === 'control.bat');
        if (c && !ctx.hecho(0)) ctx.cumple(0, 'control.bat guardado en el escritorio (Tipo: Todos los archivos). Su icono es el de un programa, no el de un texto.');
      }

      /* ---- rutas y archivos de las órdenes ---- */
      function expandir(s) {
        return s.replace(/%temp%|%tmp%/ig, TEMP).replace(/%userprofile%/ig, CASA).replace(/%username%/ig, 'alumno').replace(/%homepath%/ig, '\\Users\\alumno');
      }
      function ruta(p, cwd) {
        p = expandir(p.replace(/"/g, '').trim());
        let dir = cwd, nombre = p;
        const i = p.lastIndexOf('\\');
        if (i !== -1) { dir = p.slice(0, i); nombre = p.slice(i + 1); }
        const d = dir.toLowerCase();
        const st = d === TEMP.toLowerCase() ? almacen.temp : (d === ESCRITORIO.toLowerCase() || d === (CASA + '\\Escritorio').toLowerCase()) ? almacen.escritorio : d === CASA.toLowerCase() ? almacen.casa : null;
        return { st, nombre, dir };
      }
      function buscaEn(st, nombre) {
        if (!st) return null;
        if (st.has(nombre)) return st.get(nombre);
        return Array.from(st.values()).find(a => a.nombre.toLowerCase() === nombre.toLowerCase()) || null;
      }

      /* ---- el intérprete de cmd (para .bat, la Terminal y Windows + R) ---- */
      async function orden(linea, R) {
        const K = R.K;
        let t = linea.trim();
        if (!t) return;
        if (t[0] === '@') t = t.slice(1).trim();
        const low = t.toLowerCase();
        const cmd = low.split(/\s+/)[0];
        if (low === 'echo off') { R.eco = false; return; }
        if (low === 'echo on') { R.eco = true; return; }
        if (/^(rem\b|::)/.test(low)) return;
        if (low === 'echo.' || low === 'echo') { K && K.escribe(low === 'echo' ? `ECHO está ${R.eco ? 'activado' : 'desactivado'}.\n` : '\n'); return; }
        if (cmd === 'echo') {
          const m = t.match(/^echo\s+([\s\S]*?)\s*(>>?)\s*("[^"]+"|\S+)\s*$/i);
          if (m) {
            const r = ruta(m[3], R.cwd);
            if (!r.st) { K && K.escribe('El sistema no puede encontrar la ruta especificada.\n'); return; }
            const a = buscaEn(r.st, r.nombre) || { nombre: r.nombre, texto: '' };
            a.texto = m[2] === '>>' && a.texto ? a.texto + '\n' + expandir(m[1]) : expandir(m[1]);
            r.st.set(a.nombre, a);
            if (r.st === almacen.escritorio) repintar();
            R.escribio = true;
            return;
          }
          K && K.escribe(expandir(t.slice(5)) + '\n');
          return;
        }
        if (cmd === 'cls') { K && K.limpia(); return; }
        if (cmd === 'title') { if (K) K.v.titulo(t.slice(6)); return; }
        if (cmd === 'color' || cmd === 'chcp' || cmd === 'mode') return;
        if (cmd === 'exit') { R.salir = true; return; }
        if (cmd === 'pause') {
          if (!K) return;
          K.escribe('Presione una tecla para continuar . . . ');
          await new Promise(res => {
            const fin = () => { K.v.el.removeEventListener('keydown', fin, true); K.v.el.removeEventListener('pointerdown', fin, true); res(); };
            K.v.el.tabIndex = -1;
            K.v.el.addEventListener('keydown', fin, true);
            K.v.el.addEventListener('pointerdown', fin, true);
            K.v.el.focus({ preventScroll: true });
          });
          K.escribe('\n');
          return;
        }
        if (cmd === 'timeout') {
          const m = low.match(/(?:\/t\s+)?(\d+)/);
          const n = m ? Math.min(+m[1], 15) : 0;
          if (!m) { K && K.escribe('ERROR: sintaxis no válida. Escribe por ejemplo: timeout /t 3\n'); return; }
          if (K) K.escribe(`\nEsperando ${n} segundos, presione una tecla para continuar ...`);
          for (let i = n; i > 0; i--) { await espera(1000); if (!vivo(W) || !encendido) return; }
          if (K) K.escribe('\n');
          return;
        }
        if (cmd === 'explorer' || cmd === 'explorer.exe') {
          const arg = low.replace(/^explorer(\.exe)?\s*/, '').replace(/"/g, '');
          if (arg.replace(/\s+/g, '') === 'shell:::' + GUID_ESCRITORIO) {
            const visibles = W.ventanas.filter(x => x.estado !== 'min').length;
            W.mostrarEscritorio('bat');
            if (visibles) R.escritorio = true;
            return;
          }
          W.abrirApp('explorador', { origen: 'bat' });
          if (/shell:::/.test(arg)) W.aviso('Se ha abierto el Explorador en vez de esconder las ventanas: el código entre llaves { } no está igual. Cópialo otra vez de la sesión.', 'cuidado');
          return;
        }
        if (cmd === 'start' || cmd === 'notepad' || cmd === 'notepad.exe') {
          const p = trozos(t);
          let i = 0;
          if (p[0].toLowerCase() === 'start') i = 1;
          const prog = (p[i] || '').toLowerCase();
          if (prog === 'notepad' || prog === 'notepad.exe') {
            const arg = p[i + 1];
            if (!arg) { const v = abrirBloc({}); R.bloc = v; return; }
            const r = ruta(arg, R.cwd);
            const a = buscaEn(r.st, r.nombre);
            if (a) { const v = abrirBloc({ archivo: a }); R.bloc = v; if (/vigilando/i.test(a.texto)) R.mensaje = a.texto; return; }
            W.dialogo({ titulo: 'Bloc de notas', icono: 'pregunta', texto: [`No se encuentra el archivo ${r.nombre}.`, '¿Quieres crear un archivo nuevo?'], botones: [{ t: 'Sí', primario: true, f: () => { abrirBloc({}); } }, { t: 'No' }] });
            return;
          }
          if (prog === 'cmd') { terminal(); return; }
          if (prog === 'calc' || prog === 'calc.exe') { W.abrirApp('calculadora', { origen: 'bat' }); return; }
          if (prog === 'chrome' || /^https?:/.test(prog)) { W.notificacion('Simulación', 'Aquí no hace falta abrir Chrome.'); return; }
          if (!prog) { terminal(); return; }
          W.dialogo({ titulo: prog, icono: 'error', texto: [`Windows no puede encontrar «${prog}». Asegúrate de que el nombre es correcto e inténtalo de nuevo.`] });
          return;
        }
        if (cmd === 'shutdown' || cmd === 'shutdown.exe') return shutdown(t, R);
        if (cmd === 'powershell' || cmd === 'powershell.exe') {
          const m = t.match(/-c(?:ommand)?\s+"([\s\S]*)"\s*$/i);
          const dentro = m ? m[1] : '';
          const s = dentro.match(/\.Speak(?:Async)?\(\s*['"]([^'"]*)['"]\s*\)/i);
          if (s && /SpeechSynthesizer/i.test(dentro)) {
            if (!/Add-Type\s+-AssemblyName\s+System\.Speech/i.test(dentro)) { K && K.escribe('New-Object : No se encuentra el tipo [System.Speech.Synthesis.SpeechSynthesizer]. Compruebe que está cargado el ensamblado que contiene este tipo.\n', 'w11-term__err'); return; }
            W.notificacion('🔊 El ordenador dice', `«${s[1]}»`, 'volumen');
            await hablar(s[1]);
            R.hablo = s[1];
            ctx.apunta(`El .bat ha hablado: «${s[1]}».`);
            return;
          }
          if (!dentro) { K && K.escribe('Escribe la orden de PowerShell después de -c, entre comillas dobles.\n'); return; }
          K && K.escribe('(Esa orden de PowerShell no hace falta en esta simulación.)\n');
          return;
        }
        if (cmd === 'help' || cmd === 'ayuda') { K && K.escribe('Órdenes que entiende esta simulación: echo, timeout, explorer, start notepad, shutdown, pause, powershell -c, cls, exit.\n'); return; }
        K && K.escribe(`"${t.split(/\s+/)[0]}" no se reconoce como un comando interno o externo,\nprograma o archivo por lotes ejecutable.\n`);
        R.error = true;
      }

      /* ---- shutdown ---- */
      function shutdown(t, R) {
        const K = R.K;
        const low = t.toLowerCase();
        const flag = f => new RegExp('(^|\\s)[/-]' + f + '(\\s|$)').test(low);
        if (flag('a')) {
          if (!apagado) { K && K.escribe('No se puede anular el apagado del sistema porque no había ningún apagado en curso.(1116)\n'); return; }
          clearInterval(apagado.timer);
          apagado = null;
          W.aviso('');
          W.notificacion('Se canceló el cierre de sesión', 'Se canceló el apagado programado.', 'info');
          ctx.cumple(3, `shutdown /a${R.origen ? ' (' + R.origen + ')' : ''}: apagado cancelado a tiempo.`);
          return;
        }
        if (flag('s') || flag('r')) {
          if (apagado) { K && K.escribe('Ya se ha programado un cierre de sesión o apagado del sistema.(1190)\n'); return; }
          const mt = low.match(/[/-]t\s+(\d+)/);
          const seg = mt ? Math.min(+mt[1], 315360000) : 30;
          const mc = t.match(/[/-]c\s+"([^"]*)"/i);
          const reinicio = flag('r') && !flag('s');
          W.notificacion('Vas a cerrar sesión', mc ? mc[1] : `Windows se ${reinicio ? 'reiniciará' : 'cerrará'} en ${seg >= 120 ? Math.round(seg / 60) + ' minutos' : seg + ' segundos'}.`, 'apagar');
          if (seg === 0) { apagar(); return; }
          apagado = { quedan: seg, origen: R.origen };
          const pinta = () => W.aviso(`⏳ Quedan ${apagado.quedan} s para que se apague el ordenador. Cancélalo con shutdown /a.`, 'cuidado');
          pinta();
          apagado.timer = setInterval(() => {
            if (!vivo(W)) { clearInterval(apagado.timer); return; }
            apagado.quedan--;
            if (apagado.quedan <= 0) { clearInterval(apagado.timer); apagado = null; apagar(); return; }
            pinta();
          }, 1000);
          if (R.origen && /\.bat$/i.test(R.origen)) ctx.cumple(2, `${R.origen}: shutdown /s /t ${seg}${mc ? ' /c "' + mc[1] + '"' : ''}. Sale el aviso «Vas a cerrar sesión».`);
          else { ctx.apunta(`shutdown /s /t ${seg} (${R.origen || 'Terminal'}).`); if (!ctx.hecho(2)) W.aviso(`El apagado está programado, pero la misión pide hacerlo con apagar.bat. ⏳ Quedan ${seg} s.`, 'cuidado'); }
          return;
        }
        K && K.escribe('Uso: shutdown [/s] [/r] [/a] [/t xxx] [/c "comentario"]\n   /s   Apagar el equipo.\n   /r   Reiniciar el equipo.\n   /a   Anular un apagado.\n   /t   Segundos de espera.\n   /c   Mensaje del aviso.\n');
      }
      function apagar() {
        encendido = false;
        W.aviso('');
        const capa = el('div', 'w11-apagado');
        capa.appendChild(el('p', 'w11-apagado__t', 'Apagando…'));
        W.escena.appendChild(capa);
        ctx.falla('El ordenador se ha apagado: no llegaste a cancelarlo con shutdown /a.');
        setTimeout(() => {
          if (!vivo(W)) return;
          capa.innerHTML = '';
          const b = boton('⏻', 'w11-apagado__b');
          b.setAttribute('aria-label', 'Encender el ordenador');
          capa.append(b, el('p', 'w11-apagado__n', 'Encender'));
          b.addEventListener('click', () => {
            W.ventanas.slice().forEach(v => { v.def.alCerrar = null; v.cerrar(); });
            capa.remove();
            encendido = true;
            W.aviso('Se ha vuelto a encender. Lo del escritorio sigue ahí: el disco no se borra al apagar. Vuelve a probar y cancélalo a tiempo.', 'cuidado');
          });
          b.focus({ preventScroll: true });
        }, 1500);
      }

      /* ---- abrir un .bat con doble clic ---- */
      async function ejecutarBat(a) {
        const K = consola(W, { app: 'cmd-bat', titulo: 'C:\\WINDOWS\\system32\\cmd.exe', prompt: '', cabecera: '' });
        const R = { K, eco: true, cwd: ESCRITORIO, origen: a.nombre };
        ctx.apunta(`Doble clic en ${a.nombre}.`);
        const lineas = a.texto.split(/\r?\n/);
        for (const l of lineas) {
          if (!vivo(W) || !encendido || R.salir) break;
          if (!l.trim()) continue;
          if (R.eco && l.trim()[0] !== '@') K.escribe('\n' + ESCRITORIO + '>' + l.trim() + '\n');
          await orden(l, R);
          await espera(250);
        }
        if (!vivo(W)) return;
        await espera(500);
        if (W.ventanas.indexOf(K.v) !== -1) K.v.cerrar();
        // ¿ha hecho lo de la Actividad 1?
        if (R.escritorio && R.mensaje && !ctx.hecho(1)) ctx.cumple(1, `${a.nombre}: se esconden las ventanas y sale el Bloc de notas con «${R.mensaje.trim()}».`);
        else if (!ctx.hecho(1) && /control/i.test(a.nombre)) {
          if (!R.escritorio && !R.mensaje) W.aviso('No se ha escondido nada ni ha salido el Bloc de notas. Mira que el código sea igual que el de la sesión.', 'cuidado');
          else if (!R.escritorio) W.aviso('Ha salido el Bloc de notas, pero no se han escondido las ventanas. Revisa la línea de explorer.', 'cuidado');
          else if (!R.mensaje) W.aviso('Se han escondido las ventanas, pero falta el Bloc de notas con «Te estoy vigilando». Revisa las dos últimas líneas.', 'cuidado');
        }
        if (R.hablo && R.escritorio && R.bloc) ctx.apunta(`${a.nombre}: escritorio, voz y Bloc de notas en un solo doble clic. ¡Actividad 6 hecha!`);
      }

      /* ---- Terminal (cmd) ---- */
      function terminal() {
        const ya = W.ventana('terminal');
        if (ya) { ya.enfocar(); return ya; }
        const R = { eco: true, cwd: CASA, origen: 'Símbolo del sistema' };
        const K = consola(W, { app: 'terminal', titulo: 'Símbolo del sistema', prompt: CASA + '>', entrada: true,
          cabecera: 'Microsoft Windows [Versión 10.0.26100.2314]\n(c) Microsoft Corporation. Todos los derechos reservados.\n\n' });
        R.K = K;
        K.entrada.addEventListener('keydown', async e => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const l = K.entrada.value;
          K.entrada.value = '';
          K.escribe(CASA + '>' + l + '\n');
          K.pedir(false);
          await orden(l, R);
          if (!vivo(W)) return;
          K.escribe('\n');
          if (R.salir) { K.v.cerrar(); return; }
          K.pedir(true);
        });
        return K.v;
      }
      W.ejecutar = () => {
        let i;
        W.dialogo({ titulo: 'Ejecutar', icono: 'explorador', texto: ['Escribe el nombre del programa, carpeta, documento o recurso de Internet que quieres abrir con Windows.'], crear: txt => {
          i = document.createElement('input');
          i.className = 'w11-dlg__campo'; i.setAttribute('aria-label', 'Abrir'); i.spellcheck = false; i.setAttribute('translate', 'no');
          i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); txt.closest('.w11-dlg').querySelector('.w11-btn--primario').click(); } });
          txt.appendChild(i);
          setTimeout(() => i.focus({ preventScroll: true }), 0);
        }, botones: [{ t: 'Aceptar', primario: true, f: () => {
          const l = i.value.trim();
          if (!l) return true;
          ctx.apunta(`Ejecutar (Windows + R): ${l}`);
          if (/^cmd(\.exe)?$/i.test(l)) { setTimeout(terminal, 0); return true; }
          if (/^powershell/i.test(l) && !/-c/i.test(l)) { setTimeout(() => W.notificacion('Simulación', 'PowerShell está en la otra simulación de la sesión.'), 0); return true; }
          setTimeout(() => orden(l, { eco: false, cwd: CASA, origen: 'Windows + R' }), 0);
          return true;
        } }, { t: 'Cancelar', cancelar: true }] });
      };
      repintar();
    },
  });

  /* ============================================================
     w-control-ps · Actividades 3, 4 y 5
     ============================================================ */
  const FRASE_SESION = 'hola. te estoy vigilando.';
  registrarSimulacion('w-control-ps', {
    ventana: 'Windows 11',
    mision: [
      'Abre Windows PowerShell y haz que el ordenador hable (Actividad 3).',
      'Cámbiale la frase: que diga otra cosa.',
      'Haz que el puntero del ratón salte solo por la pantalla (Actividad 4).',
      'Haz que se abra el Bloc de notas, escriba solo y se cierre (Actividad 5).',
    ],
    final: 'Has tomado el control con PowerShell. Si en tu ordenador de verdad te deja abrir PowerShell, pruébalo allí.',
    crear(ctx) {
      const W = WIN11.escritorio(ctx, {
        barra: ['explorador', 'navegador', 'powershell'],
        apps: {
          explorador: { abrir: () => W.abrir({ app: 'explorador', titulo: 'Explorador de archivos', icono: 'explorador', crear: c => c.appendChild(el('div', 'w11-vacia', 'En esta simulación no hace falta el Explorador.')) }) },
          powershell: { n: 'Windows PowerShell', icono: 'terminal', enInicio: true, buscar: ['powershell', 'windows powershell', 'terminal'], abrir: () => powershell() },
          terminal: { n: 'Símbolo del sistema', icono: 'terminal', buscar: ['cmd'], abrir: () => W.abrir({ app: 'terminal', titulo: 'Símbolo del sistema', icono: 'terminal', crear: c => c.appendChild(el('div', 'w11-vacia', 'Aquí toca Windows PowerShell, no el Símbolo del sistema.')) }) },
        },
      });
      W.iconosEscritorio = () => [{ n: 'Papelera de reciclaje', icono: 'papelera', abrir: () => W.notificacion('Papelera de reciclaje', 'En esta simulación no hace falta.') }];
      W.pintarIconos();
      let primera = null;   // la primera frase que ha dicho

      // puntero de mentira
      const puntero = el('div', 'w11-puntero');
      puntero.setAttribute('aria-hidden', 'true');
      puntero.innerHTML = '<svg viewBox="0 0 16 24"><path d="M1 1v19l5-5 3.5 7.5 3-1.4L9 13.7h7z"/></svg>';
      puntero.hidden = true;
      W.escena.appendChild(puntero);
      const ANCHO = 1366, ALTO = 768;
      function moverPuntero(x, y) {
        puntero.hidden = false;
        puntero.style.left = Math.max(0, Math.min(98, x / ANCHO * 100)) + '%';
        puntero.style.top = Math.max(0, Math.min(94, y / ALTO * 100)) + '%';
      }

      function powershell() {
        const run = { activo: false, parar: false };
        const vars = {};
        const tipos = new Set();
        let pendiente = '';
        const S = { abrioBloc: false, tecleo: false };   // Actividad 5, aunque vaya línea a línea
        const P = 'PS C:\\Users\\alumno> ';
        const K = consola(W, { app: 'powershell', titulo: 'Windows PowerShell', prompt: P, entrada: true, ps: true, ancho: 66, alto: 68,
          cabecera: 'Windows PowerShell\nCopyright (C) Microsoft Corporation. Todos los derechos reservados.\n\nInstale la versión más reciente de PowerShell para obtener nuevas características y mejoras. https://aka.ms/PSWindows\n\n',
          onTecla: c => { if (c === 'Ctrl + C' && run.activo) { run.parar = true; return true; } return false; },
          alCerrar: () => { run.parar = true; } });
        K.entrada.addEventListener('keydown', e => {
          if (e.key === 'c' && e.ctrlKey && run.activo && K.entrada.selectionStart === K.entrada.selectionEnd) { e.preventDefault(); run.parar = true; return; }
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const l = K.entrada.value;
          K.entrada.value = '';
          recibir(l);
        });
        K.entrada.addEventListener('paste', e => {
          const d = (e.clipboardData || window.clipboardData);
          const t = d && d.getData('text');
          if (!t || !/\n/.test(t)) return;
          e.preventDefault();
          const antes = K.entrada.value;
          K.entrada.value = '';
          const lineas = (antes + t).replace(/\r/g, '').split('\n');
          // como en PowerShell: cada línea se escribe y se va ejecutando
          lineas.forEach((l, i) => { if (i < lineas.length - 1 || l.trim()) recibir(l, true); });
          if (pendiente) K.prompt('>> ');
          lanzar();
        });
        const cola = [];
        function recibir(l, enLote) {
          K.escribe((pendiente ? '>> ' : P) + l + '\n');
          pendiente += (pendiente ? '\n' : '') + l;
          if (abierto(pendiente) && l.trim()) { K.prompt('>> '); return; }
          const s = pendiente;
          pendiente = '';
          K.prompt(P);
          if (s.trim()) cola.push(s);
          if (!enLote) lanzar();
        }
        async function lanzar() {
          if (run.activo) return;
          run.activo = true;
          K.pedir(false);
          const R = { saltos: 0 };
          while (cola.length && vivo(W)) {
            run.parar = false;
            const s = cola.shift();
            try { await bloque(s, R); } catch (err) { if (err && err.parar) { K.escribe('\n'); cola.length = 0; } else throw err; }
          }
          if (R.saltos) { setTimeout(() => { if (!run.activo) puntero.hidden = true; }, 1200); if (R.saltos >= 5) ctx.cumple(2, `El puntero ha saltado solo ${R.saltos} veces ([System.Windows.Forms.Cursor]::Position).`); else ctx.apunta(`El puntero ha saltado ${R.saltos} veces.`); }
          run.activo = false;
          if (!vivo(W) || W.ventanas.indexOf(K.v) === -1) return;
          K.escribe('\n');
          K.prompt(pendiente ? '>> ' : P);
          K.pedir(true);
        }
        function abierto(s) {
          let d = 0, q = null;
          for (const ch of s) {
            if (q) { if (ch === q) q = null; continue; }
            if (ch === '"' || ch === "'") q = ch;
            else if (ch === '{' || ch === '(') d++;
            else if (ch === '}' || ch === ')') d--;
          }
          return d > 0 || q;
        }
        function partir(s) {
          const r = [];
          let d = 0, q = null, cur = '';
          for (const ch of s) {
            if (q) { cur += ch; if (ch === q) q = null; continue; }
            if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
            if (ch === '{' || ch === '(') d++;
            if (ch === '}' || ch === ')') d--;
            if ((ch === '\n' || ch === ';') && d <= 0) { if (cur.trim()) r.push(cur.trim()); cur = ''; continue; }
            cur += ch;
          }
          if (cur.trim()) r.push(cur.trim());
          return r;
        }
        function error(t) { K.escribe(t + '\n', 'w11-term__err'); }
        function noTipo(t) { error(`No se encuentra el tipo [${t}]. Compruebe que está cargado el ensamblado que contiene este tipo.`); }
        async function bloque(s, R) {
          for (const st of partir(s)) {
            if (run.parar || !vivo(W)) throw { parar: true };
            await sentencia(st, R);
            await espera(0);
          }
        }
        function cadena(x) {
          const m = x.trim().match(/^(["'])([\s\S]*)\1$/);
          if (!m) return null;
          return m[1] === '"' ? m[2].replace(/\$(\w+)/g, (_, n) => (vars[n.toLowerCase()] != null ? String(vars[n.toLowerCase()]) : '')) : m[2];
        }
        function valor(x) {
          x = x.trim().replace(/^\((.*)\)$/s, '$1').trim();
          if (/^-?\d+$/.test(x)) return +x;
          const c = cadena(x);
          if (c != null) return c;
          const v = x.match(/^\$(\w+)$/);
          if (v) return vars[v[1].toLowerCase()] !== undefined ? vars[v[1].toLowerCase()] : null;
          const g = x.match(/^Get-Random(.*)$/i);
          if (g) {
            const mx = g[1].match(/-Max(?:imum)?\s+(\d+)/i), mn = g[1].match(/-Min(?:imum)?\s+(\d+)/i);
            const a = mn ? +mn[1] : 0, b = mx ? +mx[1] : 2147483647;
            return a + Math.floor(Math.random() * Math.max(1, b - a));
          }
          const ar = x.match(/^(\$\w+|\d+)\s*([+\-*/])\s*(\$\w+|\d+)$/);
          if (ar) { const p = valor(ar[1]), q = valor(ar[3]); return ar[2] === '+' ? p + q : ar[2] === '-' ? p - q : ar[2] === '*' ? p * q : Math.round(p / q); }
          const no = x.match(/^New-Object\s+(-ComObject\s+)?([\w.]+)\s*(?:\((.*)\)|-ArgumentList\s+(.*))?$/is);
          if (no) {
            const nombre = no[2].toLowerCase();
            if (no[1]) {
              if (nombre === 'wscript.shell') return { tipo: 'shell' };
              error(`New-Object : No se pudo recuperar el generador de clases COM para el componente ${no[2]}.`); return null;
            }
            if (nombre === 'system.speech.synthesis.speechsynthesizer') {
              if (!tipos.has('system.speech')) { error('New-Object : ' + 'No se encuentra el tipo [System.Speech.Synthesis.SpeechSynthesizer]. Compruebe que está cargado el ensamblado que contiene este tipo.'); return null; }
              return { tipo: 'voz' };
            }
            if (nombre === 'system.drawing.point') {
              if (!tipos.has('system.windows.forms') && !tipos.has('system.drawing')) { error('New-Object : No se encuentra el tipo [System.Drawing.Point]. Compruebe que está cargado el ensamblado que contiene este tipo.'); return null; }
              const args = (no[3] || no[4] || '').split(',').map(valor);
              return { tipo: 'punto', x: +args[0] || 0, y: +args[1] || 0 };
            }
            error(`New-Object : No se encuentra el tipo [${no[2]}]. Compruebe que está cargado el ensamblado que contiene este tipo.`);
            return null;
          }
          return undefined;
        }
        async function decir(t, R) {
          W.notificacion('🔊 El ordenador dice', `«${t}»`, 'volumen');
          await hablar(t);
          const n = t.trim().toLowerCase();
          if (!primera) primera = n;
          ctx.cumple(0, `$voz.Speak: el ordenador dice «${t}».`);
          if (n !== FRASE_SESION && (n !== primera || primera !== FRASE_SESION)) ctx.cumple(1, `Frase cambiada: «${t}».`);
          else if (ctx.hecho(0) && !ctx.hecho(1) && n === FRASE_SESION && R) ctx.apunta('Ha dicho la frase de la sesión. Ahora cámbiala por otra tuya.');
        }
        async function teclear(t, R) {
          const a = W.activa;
          const area = a && a.estado !== 'min' && a.cuerpo.querySelector('textarea');
          const mio = a === K.v;
          for (const ch of t) {
            if (run.parar) throw { parar: true };
            if (area) area.value += ch; else if (mio) K.entrada.value += ch;
            await espera(45);
          }
          if (area && a.app === 'bloc') S.tecleo = t;
          else if (!area) W.aviso('SendKeys escribe en la ventana que está delante. Si no es el Bloc de notas, espera más (Start-Sleep) y no toques nada.', 'cuidado');
        }
        async function dormir(arg) {
          const m = arg.match(/-(Milliseconds|m)\s+(\d+)/i), s = arg.match(/-(Seconds|s)\s+(\d+)/i) || arg.match(/^\s*(\d+)\s*$/);
          let ms = m ? +m[2] : s ? +(s[2] || s[1]) * 1000 : NaN;
          if (isNaN(ms)) { error('Start-Sleep : Falta un argumento. Escribe por ejemplo: Start-Sleep -Seconds 2'); return; }
          ms = Math.min(ms, 15000);
          const fin = Date.now() + ms;
          while (Date.now() < fin) { if (run.parar || !vivo(W)) throw { parar: true }; await espera(Math.min(100, fin - Date.now())); }
        }
        async function sentencia(st, R) {
          const low = st.toLowerCase();
          if (/^(cls|clear-host|clear)$/.test(low)) { K.limpia(); return; }
          if (low === 'exit') { K.v.cerrar(); throw { parar: true }; }
          let m = st.match(/^Add-Type\s+-AssemblyName\s+([\w.]+)$/i);
          if (m) {
            const n = m[1].toLowerCase();
            if (['system.speech', 'system.windows.forms', 'system.drawing', 'presentationframework'].indexOf(n) === -1) { error(`Add-Type : No se puede agregar el tipo. No se encontró el ensamblado '${m[1]}'.`); return; }
            tipos.add(n); return;
          }
          // bucles
          m = st.match(/^(\d+)\s*\.\.\s*(\d+)\s*\|\s*(?:ForEach-Object|foreach|%)\s*\{([\s\S]*)\}$/i);
          if (m) { const a = +m[1], b = Math.min(+m[2], a + 500); for (let i = a; i <= b; i++) { vars._ = i; await bloque(m[3], R); await espera(0); } return; }
          m = st.match(/^for\s*\(\s*\$(\w+)\s*=\s*(\d+)\s*;\s*\$\w+\s*-(lt|le)\s*(\d+)\s*;[^)]*\)\s*\{([\s\S]*)\}$/i);
          if (m) { const fin = m[3].toLowerCase() === 'lt' ? +m[4] - 1 : +m[4]; for (let i = +m[2]; i <= Math.min(fin, +m[2] + 500); i++) { vars[m[1].toLowerCase()] = i; await bloque(m[5], R); await espera(0); } return; }
          m = st.match(/^while\s*\(\s*\$true\s*\)\s*\{([\s\S]*)\}$/i);
          if (m) { W.aviso('Bucle sin fin: para pararlo, pulsa Ctrl + C.', 'cuidado'); for (let i = 0; i < 2000; i++) { await bloque(m[1], R); await espera(20); } return; }
          // el puntero
          m = st.match(/^\[System\.Windows\.Forms\.Cursor\]::Position\s*=\s*(.+)$/i);
          if (m) {
            if (!tipos.has('system.windows.forms')) { noTipo('System.Windows.Forms.Cursor'); return; }
            const p = valor(m[1]);
            if (!p || p.tipo !== 'punto') { error('No se puede convertir el valor en el tipo "System.Drawing.Point".'); return; }
            moverPuntero(p.x, p.y); R.saltos++;
            return;
          }
          // métodos: $voz.Speak("…"), $t.SendKeys("…"), (New-Object …).Speak('…')
          m = st.match(/^(\$\w+|\(New-Object[^)]*\))\.(\w+)\(\s*([\s\S]*?)\s*\)$/i);
          if (m) {
            let obj = m[1][0] === '$' ? vars[m[1].slice(1).toLowerCase()] : valor(m[1].slice(1, -1));
            if (obj === undefined || obj === null) { if (m[1][0] === '$') error('No se puede llamar a un método en una expresión con valor NULL.'); return; }
            const met = m[2].toLowerCase();
            const arg = cadena(m[3]);
            if (obj.tipo === 'voz' && (met === 'speak' || met === 'speakasync')) { if (arg == null) { error('Pon la frase entre comillas: $voz.Speak("Hola")'); return; } await decir(arg, R); return; }
            if (obj.tipo === 'shell' && met === 'sendkeys') { if (arg == null) { error('Pon el texto entre comillas: $teclado.SendKeys("Hola")'); return; } await teclear(arg, R); return; }
            if (obj.tipo === 'shell' && met === 'appactivate') return;
            error(`Error al llamar al método porque [${obj.tipo === 'voz' ? 'System.Speech.Synthesis.SpeechSynthesizer' : obj.tipo === 'shell' ? 'System.__ComObject' : 'System.Object'}] no contiene ningún método llamado '${m[2]}'.`);
            return;
          }
          // asignación
          m = st.match(/^\$(\w+)\s*=\s*([\s\S]+)$/);
          if (m) {
            const v = valor(m[2]);
            if (v === undefined) { const c = m[2].trim().split(/\s+/)[0]; error(`${c} : El término '${c}' no se reconoce como nombre de un cmdlet, función, archivo de script o programa ejecutable. Compruebe si escribió correctamente el nombre o, si incluyó una ruta de acceso, compruebe que dicha ruta es correcta e inténtelo de nuevo.`); return; }
            vars[m[1].toLowerCase()] = v; return;
          }
          m = st.match(/^Start-Sleep\b(.*)$/i) || st.match(/^sleep\b(.*)$/i);
          if (m) { await dormir(m[1]); return; }
          m = st.match(/^(?:Start-Process|start)\s+["']?([\w.]+)["']?/i) || st.match(/^(notepad|calc)(?:\.exe)?$/i);
          if (m) {
            const p = m[1].toLowerCase().replace(/\.exe$/, '');
            if (p === 'notepad') { W.abrirApp('bloc', { origen: 'powershell', nueva: true }); S.abrioBloc = true; S.tecleo = false; return; }
            if (p === 'calc') { W.abrirApp('calculadora', { origen: 'powershell' }); return; }
            error(`Start-Process : Este comando no se puede ejecutar debido al error: El sistema no puede encontrar el archivo especificado («${m[1]}»).`);
            return;
          }
          m = st.match(/^(?:Stop-Process|kill|spps)\s+(?:-Name\s+)?["']?([\w.]+)["']?(\s+-Force)?$/i);
          if (m) {
            const p = m[1].toLowerCase().replace(/\.exe$/, '');
            const app = p === 'notepad' ? 'bloc' : p === 'calc' || p === 'calculatorapp' ? 'calculadora' : p === 'powershell' ? 'powershell' : null;
            const vs = app ? W.ventanas.filter(v => v.app === app) : [];
            if (!vs.length) { error(`Stop-Process : No se encuentra ningún proceso con el nombre "${m[1]}". Compruebe el nombre del proceso y vuelva a llamar al cmdlet.`); return; }
            vs.forEach(v => { v.def.alCerrar = null; v.cerrar(); });
            if (app === 'bloc') {
              if (S.abrioBloc && S.tecleo) ctx.cumple(3, `Start-Process notepad, SendKeys («${S.tecleo}») y Stop-Process: se abre, escribe solo y se cierra.`);
              else if (!ctx.hecho(3)) W.aviso(S.abrioBloc ? 'Se ha cerrado sin escribir nada: falta SendKeys antes de Stop-Process.' : 'Se ha cerrado, pero el Bloc de notas no lo había abierto PowerShell (Start-Process notepad).', 'cuidado');
              S.abrioBloc = false; S.tecleo = false;
            }
            if (app === 'powershell') throw { parar: true };
            return;
          }
          if (/^(\$\w+)$/.test(st)) { const v = vars[st.slice(1).toLowerCase()]; if (v != null) K.escribe((typeof v === 'object' ? (v.tipo === 'punto' ? `IsEmpty X Y\n------- - -\n  False ${v.x} ${v.y}` : v.tipo) : String(v)) + '\n'); return; }
          if (/^(Write-Host|echo|Write-Output)\s+/i.test(st)) { const t = st.replace(/^\S+\s+/, ''); const c = cadena(t); K.escribe((c != null ? c : t) + '\n'); return; }
          const c = st.split(/\s+/)[0];
          error(`${c} : El término '${c}' no se reconoce como nombre de un cmdlet, función, archivo de script o programa ejecutable. Compruebe si escribió correctamente el nombre o, si incluyó una ruta de acceso, compruebe que dicha ruta es correcta e inténtelo de nuevo.`);
        }
        return K.v;
      }
    },
  });
})();

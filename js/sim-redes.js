/* ============================================================
   Simulaciones de la Unidad 8 de Operaciones: la red de la oficina
   (12/12/2026)
   ============================================================
   Van en el Windows 11 de mentira (js/win11.js y js/win11-archivos.js,
   con la «Red» del Explorador: op.red) y una en el Linux Mint de
   mentira (js/mint.js, op.smb). La oficina es la de la tienda
   BloqueCraft (inventada): equipos OFICINA-03 (el tuyo), RECEPCION,
   ALMACEN y SERVIDOR, grupo de trabajo BLOQUECRAFT.

     r-equipo        S1: nombre del equipo y grupo de trabajo, red
                     pública → privada, entrar en RECEPCION desde «Red»
                     y abrir un archivo de una carpeta compartida.
     r-compartir     S2: compartir una carpeta (Uso compartido
                     avanzado y permisos Leer / Cambiar / Control
                     total), arreglar una con Control total para Todos
                     y dejar de compartir la de nóminas.
     r-entrar        S3: \\SERVIDOR\comun escrito a mano, copiar a tu
                     equipo, \\SERVIDOR\ventas con usuario y contraseña
                     y conectarla como unidad Z:.
     r-mint          S3: lo mismo desde Linux Mint: smb://servidor/comun.
     r-dispositivos  S4: añadir la impresora de red, cancelar un
                     documento atascado en la cola y conectar unos
                     auriculares Bluetooth.

   Va en tema.html después de js/sim-windows.js y js/sim-linux.js.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window.registrarSimulacion !== 'function' || !window.WIN11 || !window.WIN11.fs) return;
  const { el, boton } = window.LAB;
  const { icono } = window.WIN11;
  const { carpeta, archivo, equipo, usuario, KB, MB } = window.WIN11.fs;

  /* ---------- piezas de Configuración (como en sim-windows.js) ---------- */
  function interruptor(texto, valor, alCambiar) {
    const l = el('label', 'w11-sw');
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.setAttribute('role', 'switch');
    i.checked = !!valor;
    const t = el('span', 'w11-sw__t', valor ? 'Activado' : 'Desactivado');
    i.addEventListener('change', () => { t.textContent = i.checked ? 'Activado' : 'Desactivado'; alCambiar(i.checked); });
    l.append(el('span', 'w11-sw__texto', texto), t, i, el('span', 'w11-sw__pista'));
    return l;
  }
  function tarjeta(ic, titulo, sub, derecha, alPulsar) {
    const c = el(alPulsar ? 'button' : 'div', 'w11-cfg__tarjeta');
    if (alPulsar) { c.type = 'button'; c.addEventListener('click', alPulsar); }
    if (ic) c.appendChild(icono(ic, 'w11-cfg__tico'));
    const t = el('span', 'w11-cfg__ttexto');
    t.appendChild(el('span', 'w11-cfg__ttitulo', titulo));
    if (sub) t.appendChild(el('span', 'w11-cfg__tsub', sub));
    c.appendChild(t);
    if (derecha) c.appendChild(derecha);
    else if (alPulsar) c.appendChild(el('span', 'w11-cfg__flecha', '›'));
    return c;
  }
  function campo(valor, etiqueta) {
    const i = document.createElement('input');
    i.className = 'w11-campo';
    i.value = valor || '';
    i.spellcheck = false;
    i.autocomplete = 'off';
    i.setAttribute('translate', 'no');
    if (etiqueta) i.setAttribute('aria-label', etiqueta);
    i.addEventListener('keydown', e => e.stopPropagation());
    return i;
  }
  function casilla(texto, valor, alCambiar) {
    const l = el('label', 'w11-dlg__check');
    const x = document.createElement('input');
    x.type = 'checkbox';
    x.checked = !!valor;
    x.addEventListener('change', () => alCambiar && alCambiar(x.checked));
    l.append(x, el('span', null, texto));
    return [l, x];
  }

  /* ---------- Configuración de la oficina ----------
     E = { equipo, grupo, perfil: 'publica' | 'privada', ip, bt, btConectados: [], btCerca: [],
           impresoras: [{ n, red, cola: [] }], impresorasRed: [{ n, ip }], predeterminada } */
  function appConfiguracion(W, E, ctx) {
    const PAGINAS = [
      ['sistema', 'Sistema', 'equipo'], ['dispositivos', 'Bluetooth y dispositivos', 'bluetooth'], ['red', 'Red e Internet', 'wifi'],
      ['personalizacion', 'Personalización', 'imagen'], ['apps', 'Aplicaciones', 'app'], ['cuentas', 'Cuentas', 'usuario'],
      ['idioma', 'Hora e idioma', 'navegador'], ['update', 'Windows Update', 'recargar'],
    ];
    return (W2, o) => W.abrir({ app: 'configuracion', titulo: 'Configuración', icono: 'configuracion', ancho: 82, alto: 88, crear: (c, v) => {
      c.classList.add('w11-cfg');
      const nav = el('div', 'w11-cfg__nav');
      const usu = el('div', 'w11-cfg__usu');
      usu.append(icono('usuario'), el('span', null, 'alumno'));
      nav.appendChild(usu);
      const pag = el('div', 'w11-cfg__pag');
      c.append(nav, pag);
      let actual = (o && o.pagina) || 'inicio', sub = (o && o.sub) || null;
      v.ir = (p, s) => { actual = p; sub = s || null; pintar(); };
      E._repintarCfg = () => { if (W.ventanas.indexOf(v) !== -1) pintar(); };
      PAGINAS.forEach(([id, t, ic]) => {
        const b = boton('', 'w11-cfg__ni');
        b.append(icono(ic), el('span', null, t));
        b.dataset.p = id;
        b.addEventListener('click', () => v.ir(id));
        nav.appendChild(b);
      });
      function cabecera(migas) {
        const h = el('div', 'w11-cfg__h');
        migas.forEach((m, i) => {
          if (i) h.appendChild(el('span', 'w11-cfg__hsep', '›'));
          if (i < migas.length - 1) { const b = boton(m[0], 'w11-cfg__hm'); b.addEventListener('click', () => v.ir(m[1], m[2])); h.appendChild(b); }
          else h.appendChild(el('span', 'w11-cfg__hm w11-cfg__hm--actual', m[0]));
        });
        pag.appendChild(h);
      }
      function pintar() {
        nav.querySelectorAll('.w11-cfg__ni').forEach(b => b.classList.toggle('w11-cfg__ni--actual', b.dataset.p === actual));
        pag.innerHTML = '';
        pag.scrollTop = 0;
        const P = { inicio, sistema, red, dispositivos }[actual];
        if (P) P(); else { cabecera([[PAGINAS.find(p => p[0] === actual)[1]]]); pag.appendChild(el('p', 'w11-nota', 'En esta simulación no hace falta tocar nada aquí.')); }
        W.emit('config', { pagina: actual, sub });
      }
      function inicio() {
        cabecera([['Inicio']]);
        const t = tarjeta('equipo', E.equipo, 'Windows 11 Pro', null);
        t.querySelector('.w11-cfg__ttitulo').setAttribute('translate', 'no');
        pag.appendChild(t);
        pag.appendChild(tarjeta('wifi', 'Red e Internet', 'Ethernet: conectado', null, () => v.ir('red')));
        pag.appendChild(tarjeta('bluetooth', 'Bluetooth y dispositivos', 'Bluetooth, impresoras, mouse', null, () => v.ir('dispositivos')));
      }
      /* Sistema → Información */
      function sistema() {
        if (sub === 'info') return info();
        cabecera([['Sistema']]);
        pag.appendChild(tarjeta('equipo', 'Pantalla', 'Brillo, escala, resolución', null, () => {}));
        pag.appendChild(tarjeta('disco', 'Almacenamiento', '96 GB usados de 237 GB', null, () => {}));
        pag.appendChild(tarjeta('info', 'Información', 'Especificaciones del dispositivo, nombre del equipo', null, () => v.ir('sistema', 'info')));
      }
      function info() {
        cabecera([['Sistema', 'sistema'], ['Información']]);
        const cab = el('div', 'w11-cfg__acciones');
        const nom = el('span', 'w11-cfg__valor w11-red__nombre', E.equipo);
        nom.setAttribute('translate', 'no');
        const cambiar = boton('Cambiar el nombre de este equipo', 'w11-btn');
        cambiar.addEventListener('click', () => {
          let i;
          W.dialogo({ titulo: 'Cambiar el nombre de tu equipo', icono: 'equipo', texto: ['Puedes usar letras, guiones y números.', `Nombre actual: ${E.equipo}`], crear: t => { i = campo('', 'Nombre nuevo'); t.appendChild(i); }, botones: [
            { t: 'Siguiente', primario: true, f: () => { ctx.apunta('Intentar cambiar el nombre del equipo.'); W.aviso('No hace falta cambiarle el nombre al equipo: en una oficina, cada uno tiene el suyo y los demás lo buscan por ese nombre.', 'cuidado'); } },
            { t: 'Cancelar', cancelar: true }] });
        });
        cab.append(nom, cambiar);
        pag.appendChild(cab);
        pag.appendChild(el('p', 'w11-cfg__grupo', 'Especificaciones del dispositivo'));
        const tabla = el('div', 'w11-prop__tabla');
        [['Nombre del dispositivo', E.equipo], ['Procesador', 'Intel(R) Core(TM) i5-12400 2.50 GHz'], ['RAM instalada', '8,00 GB'], ['Tipo de sistema', 'Sistema operativo de 64 bits']].forEach(([k, x]) => {
          const f = el('div', 'w11-prop__fila');
          const vv = el('span', 'w11-prop__v', x);
          vv.setAttribute('translate', 'no');
          f.append(el('span', 'w11-prop__k', k), vv);
          tabla.appendChild(f);
        });
        pag.appendChild(tabla);
        pag.appendChild(el('p', 'w11-cfg__grupo', 'Vínculos relacionados'));
        const vinc = el('div', 'w11-cfg__acciones');
        [['Dominio o grupo de trabajo', propiedadesSistema], ['Protección del sistema', null], ['Configuración avanzada del sistema', null]].forEach(([t, f]) => {
          const b = boton(t, 'w11-red__vinculo');
          b.addEventListener('click', () => (f ? f() : W.notificacion('Configuración', 'En esta simulación no hace falta.', 'configuracion')));
          vinc.appendChild(b);
        });
        pag.appendChild(vinc);
        ctx.apunta(`Configuración → Sistema → Información: el equipo se llama ${E.equipo}.`);
        W.emit('info-equipo', {});
      }
      function propiedadesSistema() {
        ctx.apunta(`Dominio o grupo de trabajo: ${E.equipo} está en el grupo de trabajo ${E.grupo}.`);
        W.emit('grupo-trabajo', {});
        W.abrir({ app: 'propsis', titulo: 'Propiedades del sistema', icono: 'equipo', rect: { x: 22, y: 6, w: 56, h: 84 }, crear: (c2, v2) => {
          c2.classList.add('w11-prop');
          const tabs = el('div', 'w11-prop__tabs');
          ['Nombre de equipo', 'Hardware', 'Opciones avanzadas', 'Protección del sistema', 'Acceso remoto'].forEach((t, i) => { const b = boton(t, 'w11-prop__tab'); b.setAttribute('aria-selected', String(!i)); tabs.appendChild(b); });
          const p = el('div', 'w11-prop__panel');
          p.appendChild(el('p', null, 'Windows usa la siguiente información para identificar el equipo en la red.'));
          const t = el('div', 'w11-prop__tabla');
          [['Descripción del equipo:', 'Ordenador de la oficina'], ['Nombre completo del equipo:', E.equipo], ['Grupo de trabajo:', E.grupo]].forEach(([k, x]) => {
            const f = el('div', 'w11-prop__fila');
            const vv = el('span', 'w11-prop__v', x);
            vv.setAttribute('translate', 'no');
            f.append(el('span', 'w11-prop__k', k), vv);
            t.appendChild(f);
          });
          p.appendChild(t);
          const fila = el('div', 'w11-cfg__acciones');
          fila.appendChild(el('span', 'w11-nota', 'Para cambiar el nombre del equipo o su dominio o grupo de trabajo, haz clic en Cambiar.'));
          const bc = boton('Cambiar…', 'w11-btn');
          bc.addEventListener('click', () => W.dialogo({ titulo: 'Cambios en el dominio o el nombre del equipo', icono: 'equipo', texto: ['Miembro de:', '○ Dominio', `● Grupo de trabajo: ${E.grupo}`, 'En esta simulación no hace falta cambiarlo.'] }));
          fila.appendChild(bc);
          p.appendChild(fila);
          const pie = el('div', 'w11-prop__pie');
          const a = boton('Aceptar', 'w11-btn w11-btn--primario'); a.addEventListener('click', () => v2.cerrar());
          const x = boton('Cancelar', 'w11-btn'); x.addEventListener('click', () => v2.cerrar());
          pie.append(a, x);
          c2.append(tabs, p, pie);
        } });
      }
      /* Red e Internet */
      function red() {
        if (sub === 'eth') return ethernet();
        cabecera([['Red e Internet']]);
        pag.appendChild(tarjeta('red', 'Ethernet', 'Autenticación, IP y configuración de DNS, red de uso medido', el('span', 'w11-cfg__valor', 'Conectado'), () => v.ir('red', 'eth')));
        pag.appendChild(tarjeta('wifi', 'Wi-Fi', 'Conexiones, redes conocidas', el('span', 'w11-cfg__valor', 'Desactivado'), () => {}));
        pag.appendChild(tarjeta('configuracion', 'Configuración de red avanzada', 'Ver todos los adaptadores de red, restablecer la red', null, () => {}));
      }
      function ethernet() {
        cabecera([['Red e Internet', 'red'], ['Ethernet']]);
        pag.appendChild(el('p', 'w11-cfg__grupo', 'Tipo de perfil de red'));
        const grupo = el('div', 'w11-red__perfiles');
        grupo.setAttribute('role', 'radiogroup');
        grupo.setAttribute('aria-label', 'Tipo de perfil de red');
        [['publica', 'Red pública (recomendado)', 'Tu dispositivo no es detectable en la red. Úsalo en la mayoría de los casos: cuando estés conectado a una red en casa, en el trabajo o en un lugar público.'],
          ['privada', 'Red privada', 'Tu dispositivo es detectable en la red. Selecciona esta opción si necesitas compartir archivos o usar aplicaciones que se comunican por esta red. Debes conocer y confiar en las personas y los dispositivos de la red.']].forEach(([k, t, d]) => {
          const l = el('label', 'w11-red__perfil');
          const r = document.createElement('input');
          r.type = 'radio'; r.name = 'perfil-red'; r.checked = E.perfil === k;
          r.addEventListener('change', () => { if (!r.checked) return; E.perfil = k; ctx.apunta(`Configuración → Red e Internet → Ethernet → Tipo de perfil de red: ${k === 'privada' ? 'Red privada' : 'Red pública'}.`); W.emit('perfil', { perfil: k }); W.repintar(); });
          const tx = el('span', 'w11-red__ptexto');
          tx.append(el('strong', null, t), el('span', 'w11-nota', d));
          l.append(r, tx);
          grupo.appendChild(l);
        });
        pag.appendChild(grupo);
        pag.appendChild(el('p', 'w11-cfg__grupo', 'Propiedades'));
        const tabla = el('div', 'w11-prop__tabla');
        [['Dirección IPv4:', E.ip], ['Servidores DNS IPv4:', '192.168.1.1'], ['Velocidad de vínculo:', '1000/1000 (Mbps)']].forEach(([k, x]) => {
          const f = el('div', 'w11-prop__fila');
          const vv = el('span', 'w11-prop__v', x);
          vv.setAttribute('translate', 'no');
          f.append(el('span', 'w11-prop__k', k), vv);
          tabla.appendChild(f);
        });
        pag.appendChild(tabla);
      }
      /* Bluetooth y dispositivos */
      function dispositivos() {
        if (sub && sub.indexOf('imp:') === 0) return impresora(sub.slice(4));
        if (sub === 'impresoras') return impresoras();
        cabecera([['Bluetooth y dispositivos']]);
        if (E.btConectados) {
          const fila = el('div', 'w11-cfg__acciones');
          fila.appendChild(interruptor('Bluetooth', E.bt, si => {
            E.bt = si;
            ctx.apunta(`Bluetooth: ${si ? 'activado' : 'desactivado'}.`);
            W.emit('bt', { si });
            pintar();
          }));
          const ag = boton('Agregar dispositivo', 'w11-btn w11-btn--primario');
          ag.addEventListener('click', agregarBT);
          fila.appendChild(ag);
          pag.appendChild(fila);
          if (E.bt) pag.appendChild(el('p', 'w11-nota', `Se puede detectar como «${E.equipo}»`));
          E.btConectados.forEach(d => {
            const t = tarjeta(d.icono, d.n, E.bt ? 'Conectado' : 'Emparejado', null);
            t.querySelector('.w11-cfg__ttitulo').setAttribute('translate', 'no');
            pag.appendChild(t);
          });
        }
        pag.appendChild(tarjeta('impresora', 'Impresoras y escáneres', 'Preferencias, solución de problemas', null, () => v.ir('dispositivos', 'impresoras')));
        pag.appendChild(tarjeta('raton', 'Mouse', 'Botones, velocidad del puntero, desplazamiento', null, () => {}));
      }
      function agregarBT() {
        ctx.apunta('Bluetooth y dispositivos → Agregar dispositivo.');
        W.abrir({ app: 'agregarbt', titulo: 'Agregar un dispositivo', icono: 'bluetooth', rect: { x: 24, y: 6, w: 52, h: 84 }, crear: (c2, v2) => {
          c2.classList.add('w11-prop');
          const p = el('div', 'w11-prop__panel');
          c2.appendChild(p);
          const pie = el('div', 'w11-prop__pie');
          const x = boton('Cancelar', 'w11-btn'); x.addEventListener('click', () => v2.cerrar());
          pie.appendChild(x);
          c2.appendChild(pie);
          tipos();
          function tipos() {
            p.innerHTML = '';
            p.appendChild(el('p', 'w11-red__titulo', 'Agregar un dispositivo'));
            p.appendChild(el('p', null, 'Elige el tipo de dispositivo que quieres agregar.'));
            [['bluetooth', 'Bluetooth', 'Ratones, teclados, lápices, audio u otro tipo de dispositivos Bluetooth', buscar],
              ['equipo', 'Pantalla inalámbrica o base', 'Monitores, televisores o PC inalámbricos que usan Miracast', () => W.notificacion('Agregar un dispositivo', 'En esta simulación no hace falta.', 'equipo')],
              ['app', 'Todo lo demás', 'Controladores Xbox con adaptador inalámbrico, DLNA y más', () => W.notificacion('Agregar un dispositivo', 'En esta simulación no hace falta.', 'app')]].forEach(([ic, t, s, f]) => p.appendChild(tarjeta(ic, t, s, null, f)));
          }
          function buscar() {
            p.innerHTML = '';
            p.appendChild(el('p', 'w11-red__titulo', 'Agregar un dispositivo'));
            ctx.apunta('Agregar un dispositivo → Bluetooth: buscar.');
            W.emit('bt-buscar', { on: E.bt });
            if (!E.bt) {
              p.appendChild(el('p', null, 'No se encontró ningún dispositivo.'));
              p.appendChild(el('p', 'w11-nota', 'Asegúrate de que el Bluetooth de este equipo y el del dispositivo están activados.'));
              return;
            }
            p.appendChild(el('p', 'w11-nota', 'Asegúrate de que el dispositivo está encendido y se puede detectar. Selecciona un dispositivo para conectarlo.'));
            E.btCerca.forEach(d => {
              const t = tarjeta(d.icono, d.n, d.tipo, null, () => conectar(d));
              t.querySelector('.w11-cfg__ttitulo').setAttribute('translate', 'no');
              p.appendChild(t);
            });
          }
          function conectar(d) {
            const hecho = () => {
              E.btCerca.splice(E.btCerca.indexOf(d), 1);
              E.btConectados.push(d);
              ctx.apunta(`Bluetooth: conectar «${d.n}».`);
              W.emit('bt-conectar', { d });
              p.innerHTML = '';
              p.appendChild(el('p', 'w11-red__titulo', 'Tu dispositivo está listo para funcionar.'));
              const t = tarjeta(d.icono, d.n, 'Conectado', null);
              t.querySelector('.w11-cfg__ttitulo').setAttribute('translate', 'no');
              p.appendChild(t);
              x.textContent = 'Listo';
              if (E._repintarCfg) E._repintarCfg();
            };
            if (d.pin) {
              W.dialogo({ titulo: 'Agregar un dispositivo', icono: 'bluetooth', texto: [`Comprueba que el PIN de «${d.n}» coincide con este:`, d.pin, 'Si coincide, pulsa Conectar.'], botones: [
                { t: 'Conectar', primario: true, f: hecho }, { t: 'Cancelar', cancelar: true, f: () => { ctx.apunta(`No conectar «${d.n}».`); } }] });
            } else hecho();
          }
        } });
      }
      function impresoras() {
        cabecera([['Bluetooth y dispositivos', 'dispositivos'], ['Impresoras y escáneres']]);
        const fila = el('div', 'w11-cfg__acciones');
        fila.appendChild(el('span', null, 'Agregar una impresora o un escáner'));
        const ag = boton('Agregar dispositivo', 'w11-btn w11-btn--primario');
        ag.addEventListener('click', () => buscarImpresoras(fila));
        fila.appendChild(ag);
        pag.appendChild(fila);
        E.impresoras.forEach(p => {
          const sub2 = [p.n === E.predeterminada ? 'Predeterminada' : '', p.cola && p.cola.some(d => d.error) ? 'Error' : ''].filter(Boolean).join(' · ');
          const t = tarjeta('impresora', p.n, sub2, null, () => v.ir('dispositivos', 'imp:' + p.n));
          t.querySelector('.w11-cfg__ttitulo').setAttribute('translate', 'no');
          pag.appendChild(t);
        });
      }
      function buscarImpresoras(fila) {
        ctx.apunta('Impresoras y escáneres → Agregar dispositivo: buscar.');
        W.emit('imp-buscar', {});
        const caja = el('div', 'w11-red__encontradas');
        const libres = E.impresorasRed.filter(r => !E.impresoras.some(p => p.n === r.n));
        if (!libres.length) caja.appendChild(el('p', 'w11-nota', 'No se encontró ninguna impresora nueva.'));
        libres.forEach(r => {
          const b = boton('Agregar dispositivo', 'w11-btn');
          b.addEventListener('click', () => {
            E.impresoras.push({ n: r.n, red: true, cola: [] });
            ctx.apunta(`Agregar la impresora «${r.n}» (${r.ip}).`);
            W.emit('imp-agregar', { n: r.n });
            W.notificacion('Impresora instalada', r.n, 'impresora');
            pintar();
          });
          const t = tarjeta('impresora', r.n, r.donde, b);
          t.querySelector('.w11-cfg__ttitulo').setAttribute('translate', 'no');
          caja.appendChild(t);
        });
        const viejo = pag.querySelector('.w11-red__encontradas');
        if (viejo) viejo.remove();
        fila.after(caja);
      }
      function impresora(n) {
        const p = E.impresoras.find(x => x.n === n);
        cabecera([['Bluetooth y dispositivos', 'dispositivos'], ['Impresoras y escáneres', 'dispositivos', 'impresoras'], [n]]);
        const fila = el('div', 'w11-cfg__acciones');
        if (E.predeterminada === n) fila.appendChild(el('span', 'w11-cfg__valor', '✓ Es la impresora predeterminada'));
        else {
          const b = boton('Establecer como predeterminado', 'w11-btn');
          b.addEventListener('click', () => { E.predeterminada = n; ctx.apunta(`«${n}» → Establecer como predeterminado.`); W.emit('imp-pred', { n }); pintar(); });
          fila.appendChild(b);
        }
        const q = boton('Quitar', 'w11-btn');
        q.addEventListener('click', () => W.dialogo({ titulo: 'Quitar dispositivo', icono: 'pregunta', texto: `¿Seguro que quieres quitar «${n}»?`, botones: [{ t: 'Sí', f: () => { ctx.apunta(`Intentar quitar «${n}».`); W.aviso('No hace falta quitar ninguna impresora.', 'cuidado'); } }, { t: 'No', primario: true }] }));
        fila.appendChild(q);
        pag.appendChild(fila);
        pag.appendChild(tarjeta('impresora', 'Abrir cola de impresión', '', null, () => cola(p)));
        pag.appendChild(tarjeta('documento', 'Imprimir página de prueba', '', null, () => {
          if (p.cola.some(d => d.error)) { W.notificacion(n, 'La página de prueba está en la cola, detrás de un documento con error.', 'impresora'); p.cola.push({ n: 'Página de prueba', u: 'alumno', pag: 1, t: '24 KB', estado: '' }); W.emit('cola', { p }); return; }
          W.notificacion(n, 'Página de prueba enviada.', 'impresora');
          ctx.apunta(`Imprimir una página de prueba en «${n}».`);
          W.emit('prueba', { n });
        }));
        pag.appendChild(tarjeta('propiedades', 'Preferencias de impresión', 'Orientación, orden de páginas, páginas por hoja', null, () => {}));
      }
      function cola(p) {
        ctx.apunta(`Abrir la cola de impresión de «${p.n}».`);
        W.emit('cola-abrir', { p });
        const ya = W.ventanas.find(x => x.def.colaDe === p);
        if (ya) { ya.enfocar(); return; }
        W.abrir({ app: 'cola', colaDe: p, titulo: p.n, tituloNoTraducir: true, icono: 'impresora', rect: { x: 8, y: 10, w: 84, h: 66 }, crear: (c2, v2) => {
          c2.classList.add('w11-cola');
          const menu = el('div', 'w11-cola__menu');
          const lista = el('div', 'w11-cola__lista');
          lista.setAttribute('role', 'grid');
          const est = el('div', 'w11-exp__estado');
          let sel = null;
          const mImp = boton('Impresora', 'w11-cola__m'), mDoc = boton('Documento', 'w11-cola__m'), mVer = boton('Ver', 'w11-cola__m');
          mImp.addEventListener('click', () => { const r = mImp.getBoundingClientRect(); W.menu(r.left, r.bottom, [
            { t: 'Establecer como impresora predeterminada', marca: E.predeterminada === p.n, f: () => { E.predeterminada = p.n; W.emit('imp-pred', { n: p.n }); } },
            { t: 'Pausar la impresión', f: () => {} },
            { t: 'Cancelar todos los documentos', f: () => W.dialogo({ titulo: 'Impresoras', icono: 'pregunta', texto: `¿Seguro que quieres cancelar todos los documentos de «${p.n}»?`, botones: [
              { t: 'Sí', primario: true, f: () => { const todos = p.cola.slice(); p.cola.length = 0; ctx.apunta(`Cancelar TODOS los documentos de la cola (${todos.map(d => d.n).join(', ')}).`); W.emit('cancelar', { p, docs: todos }); pinta(); } }, { t: 'No' }] }) },
          ]); });
          mDoc.addEventListener('click', () => { const r = mDoc.getBoundingClientRect(); W.menu(r.left, r.bottom, [
            { t: 'Pausar', off: !sel, f: () => {} }, { t: 'Reiniciar', off: !sel, f: () => {} }, { t: 'Cancelar', off: !sel, f: () => cancelar(sel) }]); });
          mVer.addEventListener('click', () => {});
          menu.append(mImp, mDoc, mVer);
          c2.append(menu, lista, est);
          function cancelar(d) {
            W.dialogo({ titulo: 'Impresoras', icono: 'pregunta', texto: '¿Seguro que quieres cancelar el documento?', botones: [{ t: 'Sí', primario: true, f: () => {
              p.cola.splice(p.cola.indexOf(d), 1);
              sel = null;
              ctx.apunta(`Cancelar «${d.n}» en la cola de impresión.`);
              W.emit('cancelar', { p, docs: [d] });
              pinta();
              if (E._repintarCfg) E._repintarCfg();
            } }, { t: 'No' }] });
          }
          function pinta() {
            if (W.ventanas.indexOf(v2) === -1) return;
            lista.innerHTML = '';
            const cab = el('div', 'w11-cola__fila w11-cola__fila--cab');
            ['Nombre del documento', 'Estado', 'Propietario', 'Páginas', 'Tamaño'].forEach(t => cab.appendChild(el('span', null, t)));
            lista.appendChild(cab);
            if (!p.cola.length) lista.appendChild(el('p', 'w11-exp__vacia', 'No hay documentos en la cola.'));
            p.cola.forEach((d, i) => {
              const f = el('div', 'w11-cola__fila' + (sel === d ? ' w11-exp__fila--sel' : '') + (d.error ? ' w11-cola__fila--error' : ''));
              f.tabIndex = 0;
              f.setAttribute('role', 'row');
              const n = el('span', null, d.n); n.setAttribute('translate', 'no');
              f.append(n, el('span', null, d.error ? 'Error - Imprimiendo' : i === 0 ? 'Imprimiendo' : ''), el('span', null, d.u), el('span', null, String(d.pag)), el('span', null, d.t));
              f.addEventListener('click', () => { sel = d; pinta(); });
              f.addEventListener('contextmenu', e => { e.preventDefault(); sel = d; pinta(); W.menu(e.clientX, e.clientY, [{ t: 'Pausar', f: () => {} }, { t: 'Reiniciar', f: () => {} }, { t: 'Cancelar', f: () => cancelar(d) }, { sep: true }, { t: 'Propiedades', f: () => {} }]); });
              f.addEventListener('keydown', e => { if (e.key === 'Delete') { e.stopPropagation(); cancelar(d); } });
              lista.appendChild(f);
            });
            est.textContent = `${p.cola.length} documento${p.cola.length === 1 ? '' : 's'} en la cola`;
          }
          W.on('cola', d => { if (d.p === p) pinta(); });
          pinta();
        } });
      }
      pintar();
    } });
  }

  /* ---------- la pestaña Compartir de una carpeta (S2) ----------
     n.compartida = { nombre, permisos: [{ n, control, cambiar, leer }] } o null */
  const NIVEL = [['control', 'Control total'], ['cambiar', 'Cambiar'], ['leer', 'Leer']];
  function marcar(g, k, si) {
    if (si) { if (k === 'control') { g.control = g.cambiar = g.leer = true; } else if (k === 'cambiar') { g.cambiar = g.leer = true; } else g.leer = true; }
    else { if (k === 'leer') { g.control = g.cambiar = g.leer = false; } else if (k === 'cambiar') { g.control = g.cambiar = false; } else g.control = false; }
  }
  const textoPerm = g => g.control ? 'Control total' : g.cambiar ? 'Cambiar' : g.leer ? 'Leer' : 'nada';
  function pestanaCompartir(n, W, ctx, S) {
    if (!n.carpeta || n.unidad || W.unidadDe(n) == null || W.RED && W.cadena(n).some(x => x.red)) return [];
    return [{ t: 'Compartir', crear: (p) => {
      p.appendChild(el('p', 'w11-cfg__grupo', 'Uso compartido de archivos y carpetas en red'));
      const fila = el('div', 'w11-prop__cab');
      fila.appendChild(icono('carpeta', 'w11-prop__ico'));
      const t = el('span', null);
      const nm = el('strong', null, n.n); nm.setAttribute('translate', 'no');
      t.append(nm, el('br'), el('span', 'w11-nota', n.compartida ? 'Compartido' : 'No compartido'));
      fila.appendChild(t);
      p.appendChild(fila);
      const r = el('p', null, 'Ruta de acceso de red: ');
      const rr = el('span', null, n.compartida ? `\\\\${S.equipo}\\${n.compartida.nombre}` : 'No compartido');
      rr.setAttribute('translate', 'no');
      r.appendChild(rr);
      p.appendChild(r);
      const b1 = boton('Compartir…', 'w11-btn');
      b1.addEventListener('click', () => compartirSimple(n, W, ctx, S, repinta));
      const f1 = el('div', 'w11-cfg__acciones'); f1.appendChild(b1); p.appendChild(f1);
      p.appendChild(el('p', 'w11-cfg__grupo', 'Uso compartido avanzado'));
      p.appendChild(el('p', 'w11-nota', 'Establece permisos personalizados, crea varios recursos compartidos y establece otras opciones avanzadas de uso compartido.'));
      const b2 = boton('Uso compartido avanzado…', 'w11-btn');
      b2.addEventListener('click', () => avanzado(n, W, ctx, S, repinta));
      const f2 = el('div', 'w11-cfg__acciones'); f2.appendChild(b2); p.appendChild(f2);
      function repinta() { if (!p.isConnected) return; p.innerHTML = ''; pestanaCompartir(n, W, ctx, S)[0].crear(p); }
      W.emit('compartir-ver', { n });
    } }];
  }
  function compartirSimple(n, W, ctx, S, alAcabar) {
    const lista = n.compartida ? JSON.parse(JSON.stringify(n.compartida.permisos)) : [{ n: S.usuario, control: true, cambiar: true, leer: true, dueno: true }];
    W.abrir({ app: 'compsimple', titulo: 'Acceso a la red', icono: 'compartir', rect: { x: 18, y: 4, w: 64, h: 90 }, crear: (c, v) => {
      c.classList.add('w11-prop');
      const p = el('div', 'w11-prop__panel');
      c.appendChild(p);
      p.appendChild(el('p', 'w11-red__titulo', 'Elige las personas de la red con las que quieres compartir'));
      p.appendChild(el('p', 'w11-nota', 'Escribe un nombre y haz clic en Agregar.'));
      const fila = el('div', 'w11-cfg__acciones');
      const i = campo('', 'Nombre de la persona');
      const ag = boton('Agregar', 'w11-btn');
      fila.append(i, ag);
      p.appendChild(fila);
      const tabla = el('div', 'w11-perm__tabla');
      p.appendChild(tabla);
      const agregar = () => {
        const q = i.value.trim();
        if (!q) return;
        const u = S.usuarios.find(x => x.toLowerCase() === q.toLowerCase());
        if (!u) { W.dialogo({ titulo: 'Acceso a la red', icono: 'error', texto: `No se encontró ningún usuario llamado «${q}».` }); return; }
        if (!lista.some(g => g.n === u)) lista.push({ n: u, control: false, cambiar: false, leer: true });
        i.value = '';
        pinta();
      };
      ag.addEventListener('click', agregar);
      i.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); if (e.key === 'Enter') agregar(); });
      function pinta() {
        tabla.innerHTML = '';
        const cab = el('div', 'w11-perm__fila w11-red__fila2 w11-perm__fila--cab');
        cab.append(el('span', null, 'Nombre'), el('span', null, 'Nivel de permiso'));
        tabla.appendChild(cab);
        lista.forEach(g => {
          const f = el('div', 'w11-perm__fila w11-red__fila2');
          const nm = el('span', null, g.n); nm.setAttribute('translate', 'no');
          f.appendChild(nm);
          if (g.dueno) f.appendChild(el('span', null, 'Propietario'));
          else {
            const s = document.createElement('select');
            [['leer', 'Lectura'], ['cambiar', 'Lectura y escritura']].forEach(([k, t]) => { const o = document.createElement('option'); o.value = k; o.textContent = t; o.selected = (k === 'cambiar') === !!g.cambiar; s.appendChild(o); });
            const o = document.createElement('option'); o.value = 'quitar'; o.textContent = 'Quitar'; s.appendChild(o);
            s.setAttribute('aria-label', 'Nivel de permiso de ' + g.n);
            s.addEventListener('keydown', e => e.stopPropagation());
            s.addEventListener('change', () => {
              if (s.value === 'quitar') lista.splice(lista.indexOf(g), 1);
              else { g.control = false; g.cambiar = s.value === 'cambiar'; g.leer = true; }
              pinta();
            });
            f.appendChild(s);
          }
          tabla.appendChild(f);
        });
      }
      pinta();
      const pie = el('div', 'w11-prop__pie');
      const bC = boton('Compartir', 'w11-btn w11-btn--primario'), bX = boton('Cancelar', 'w11-btn');
      bX.addEventListener('click', () => v.cerrar());
      bC.addEventListener('click', () => {
        n.compartida = { nombre: n.compartida ? n.compartida.nombre : n.n, permisos: lista.map(g => ({ n: g.n, control: g.control, cambiar: g.cambiar, leer: g.leer })) };
        ctx.apunta(`Compartir «${n.n}» (Compartir…): ${lista.map(g => `${g.n} ${textoPerm(g)}`).join(', ')}.`);
        W.emit('compartir', { n });
        p.innerHTML = '';
        p.appendChild(el('p', 'w11-red__titulo', 'Tu carpeta está compartida.'));
        p.appendChild(el('p', null, 'Puedes enviar a alguien este vínculo a las carpetas compartidas:'));
        const rr = el('p', 'w11-red__ruta', `\\\\${S.equipo}\\${n.compartida.nombre}`); rr.setAttribute('translate', 'no');
        p.appendChild(rr);
        pie.innerHTML = '';
        const ok = boton('Listo', 'w11-btn w11-btn--primario');
        ok.addEventListener('click', () => { v.cerrar(); alAcabar(); });
        pie.appendChild(ok);
      });
      pie.append(bC, bX);
      c.appendChild(pie);
    } });
  }
  function avanzado(n, W, ctx, S, alAcabar) {
    const est = { si: !!n.compartida, nombre: n.compartida ? n.compartida.nombre : n.n, permisos: n.compartida ? JSON.parse(JSON.stringify(n.compartida.permisos)) : [{ n: 'Todos', control: false, cambiar: false, leer: true }] };
    W.abrir({ app: 'compavanzado', titulo: 'Uso compartido avanzado', icono: 'compartir', rect: { x: 22, y: 4, w: 56, h: 90 }, crear: (c, v) => {
      c.classList.add('w11-prop');
      const p = el('div', 'w11-prop__panel');
      c.appendChild(p);
      const [lc, xc] = casilla('Compartir esta carpeta', est.si, si => { est.si = si; pinta(); });
      p.appendChild(lc);
      const caja = el('fieldset', 'w11-prop__atrib w11-red__ajustes');
      caja.appendChild(el('legend', null, 'Configuración'));
      const fn = el('label', 'w11-conectar__fila');
      fn.appendChild(el('span', null, 'Nombre del recurso compartido:'));
      const iN = campo(est.nombre, 'Nombre del recurso compartido');
      iN.addEventListener('input', () => { est.nombre = iN.value; });
      fn.appendChild(iN);
      caja.appendChild(fn);
      const fl = el('label', 'w11-conectar__fila');
      fl.appendChild(el('span', null, 'Limitar el número de usuarios simultáneos a:'));
      const iL = campo('20', 'Límite de usuarios'); iL.readOnly = true; iL.classList.add('w11-red__corto');
      fl.appendChild(iL);
      caja.appendChild(fl);
      const fp = el('div', 'w11-cfg__acciones');
      const bP = boton('Permisos', 'w11-btn');
      bP.addEventListener('click', () => permisos(est, W, ctx, S));
      fp.append(bP, boton('Caché', 'w11-btn'));
      caja.appendChild(fp);
      p.appendChild(caja);
      function pinta() { caja.disabled = !est.si; xc.checked = est.si; }
      pinta();
      const pie = el('div', 'w11-prop__pie');
      const aplicar = () => {
        const antes = n.compartida;
        if (!est.si) {
          n.compartida = null;
          if (antes) { ctx.apunta(`Dejar de compartir «${n.n}».`); W.emit('compartir', { n, quitar: true }); }
          alAcabar(); return true;
        }
        const nom = est.nombre.trim();
        if (!nom || /[\\/:*?"<>|]/.test(nom)) { W.dialogo({ titulo: 'Uso compartido avanzado', icono: 'error', texto: 'El nombre del recurso compartido no es válido.' }); return false; }
        n.compartida = { nombre: nom, permisos: JSON.parse(JSON.stringify(est.permisos)) };
        ctx.apunta(`Uso compartido avanzado de «${n.n}»: compartida como «${nom}»; ${est.permisos.map(g => `${g.n}: ${textoPerm(g)}`).join(', ')}.`);
        W.emit('compartir', { n });
        alAcabar();
        return true;
      };
      const bA = boton('Aceptar', 'w11-btn w11-btn--primario'); bA.addEventListener('click', () => { if (aplicar()) v.cerrar(); });
      const bC = boton('Cancelar', 'w11-btn'); bC.addEventListener('click', () => v.cerrar());
      const bAp = boton('Aplicar', 'w11-btn'); bAp.addEventListener('click', aplicar);
      pie.append(bA, bC, bAp);
      c.appendChild(pie);
    } });
  }
  function permisos(est, W, ctx, S) {
    const copia = JSON.parse(JSON.stringify(est.permisos));
    let elegido = 0;
    W.abrir({ app: 'permcomp', titulo: `Permisos de ${est.nombre}`, tituloNoTraducir: true, icono: 'candado', rect: { x: 26, y: 3, w: 50, h: 92 }, crear: (c, v) => {
      c.classList.add('w11-prop');
      const p = el('div', 'w11-prop__panel');
      c.appendChild(p);
      function pinta() {
        p.innerHTML = '';
        p.appendChild(el('p', null, 'Permisos de los recursos compartidos'));
        p.appendChild(el('p', null, 'Nombres de grupos o usuarios:'));
        const lista = el('div', 'w11-perm__lista');
        copia.forEach((g, i) => {
          const b = boton('', 'w11-perm__g' + (i === elegido ? ' w11-perm__g--sel' : ''));
          b.setAttribute('aria-pressed', String(i === elegido));
          b.append(icono('usuario'), el('span', null, g.n));
          b.lastChild.setAttribute('translate', 'no');
          b.addEventListener('click', () => { elegido = i; pinta(); });
          lista.appendChild(b);
        });
        p.appendChild(lista);
        const fb = el('div', 'w11-cfg__acciones');
        const bAg = boton('Agregar…', 'w11-btn'), bQ = boton('Quitar', 'w11-btn');
        bQ.disabled = !copia.length;
        bAg.addEventListener('click', agregar);
        bQ.addEventListener('click', () => { const g = copia[elegido]; if (!g) return; copia.splice(elegido, 1); elegido = 0; ctx.apunta(`Permisos de ${est.nombre}: quitar a ${g.n}.`); pinta(); });
        fb.append(bAg, bQ);
        p.appendChild(fb);
        const g = copia[elegido];
        if (!g) return;
        const t = el('div', 'w11-perm__tabla');
        const cab = el('div', 'w11-perm__fila w11-perm__fila--cab');
        const c0 = el('span', null, 'Permisos de ' + g.n); c0.setAttribute('translate', 'no');
        cab.append(c0, el('span', null, 'Permitir'), el('span', null, 'Denegar'));
        t.appendChild(cab);
        NIVEL.forEach(([k, txt]) => {
          const f = el('div', 'w11-perm__fila');
          f.appendChild(el('span', null, txt));
          const s1 = el('span', 'w11-perm__c');
          const i = document.createElement('input');
          i.type = 'checkbox'; i.checked = !!g[k];
          i.setAttribute('aria-label', 'Permitir: ' + txt);
          i.addEventListener('change', () => { marcar(g, k, i.checked); ctx.apunta(`Permisos de ${est.nombre}: ${g.n} → ${textoPerm(g)}.`); pinta(); });
          s1.appendChild(i);
          const s2 = el('span', 'w11-perm__c');
          const d = document.createElement('input');
          d.type = 'checkbox'; d.checked = false;
          d.setAttribute('aria-label', 'Denegar: ' + txt);
          d.addEventListener('change', () => { if (d.checked) { d.checked = false; W.aviso('«Denegar» casi nunca se usa: para quitar un permiso, desmarca «Permitir».', 'cuidado'); } });
          s2.appendChild(d);
          f.append(s1, s2);
          t.appendChild(f);
        });
        p.appendChild(t);
      }
      function agregar() {
        let i;
        W.dialogo({ titulo: 'Seleccionar Usuarios o Grupos', icono: 'usuario', texto: [`Desde esta ubicación: ${S.equipo}`, 'Escribe los nombres de objeto que deseas seleccionar:'], crear: tx => {
          i = campo('', 'Nombres de objeto');
          i.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); if (e.key === 'Enter') { const b = tx.closest('.w11-dlg').querySelector('.w11-btn--primario'); if (b) b.click(); } });
          tx.appendChild(i);
          setTimeout(() => i.focus({ preventScroll: true }), 0);
        }, botones: [{ t: 'Aceptar', primario: true, f: () => {
          const q = i.value.trim().replace(/^.*\\/, '');
          if (!q) return true;
          const u = S.usuarios.concat(['Todos', 'Administradores']).find(x => x.toLowerCase() === q.toLowerCase());
          if (!u) { setTimeout(() => W.dialogo({ titulo: 'No se encontró el nombre', icono: 'error', texto: [`No se encontró ningún objeto con el nombre «${q}».`, 'Comprueba que el nombre está bien escrito.'] }), 0); ctx.apunta(`Agregar «${q}»: no existe ese usuario.`); return true; }
          if (!copia.some(g => g.n === u)) copia.push({ n: u, control: false, cambiar: false, leer: true });
          elegido = copia.findIndex(g => g.n === u);
          ctx.apunta(`Permisos de ${est.nombre}: agregar a ${u} (empieza con Leer).`);
          pinta();
          return true;
        } }, { t: 'Cancelar', cancelar: true }] });
      }
      pinta();
      const pie = el('div', 'w11-prop__pie');
      const ok = () => { est.permisos = JSON.parse(JSON.stringify(copia)); };
      const bA = boton('Aceptar', 'w11-btn w11-btn--primario'); bA.addEventListener('click', () => { ok(); v.cerrar(); });
      const bC = boton('Cancelar', 'w11-btn'); bC.addEventListener('click', () => v.cerrar());
      const bAp = boton('Aplicar', 'w11-btn'); bAp.addEventListener('click', ok);
      pie.append(bA, bC, bAp);
      c.appendChild(pie);
    } });
  }

  /* ---------- los equipos de la oficina ---------- */
  const rec = (n, hijos, acceso, extra) => carpeta(n, hijos, Object.assign({ recurso: true, permisoRed: acceso || 'leer' }, extra || {}));
  const pc = (n, recursos, extra) => carpeta(n, recursos, Object.assign({ pc: true }, extra || {}));

  /* ============================================================
     S1 · Tu ordenador en la red
     ============================================================ */
  registrarSimulacion('r-equipo', {
    ventana: 'Windows 11',
    mision: [
      'Averigua cómo se llama tu ordenador y en qué grupo de trabajo está.',
      'Tu red está como pública y no ves a nadie: ponla como red privada.',
      'Entra en el ordenador RECEPCION desde «Red», en el Explorador.',
      'Abre el archivo de turnos de la carpeta compartida horarios y mira quién abre la tienda el sábado.',
    ],
    final: 'Apunta en tu cuaderno cómo se llama tu ordenador y su grupo de trabajo, dónde cambiaste la red a privada, qué ordenadores salen en «Red» y quién abre la tienda el sábado (pregunta 13).',
    crear(ctx) {
      const E = { equipo: 'OFICINA-03', grupo: 'BLOQUECRAFT', perfil: 'publica', ip: '192.168.1.23' };
      const turnos = archivo('turnos-diciembre.txt', 2 * KB, { contenido: 'TURNOS DE LA TIENDA BLOQUECRAFT · DICIEMBRE\r\n\r\nLunes a viernes, mañana: Ana\r\nLunes a viernes, tarde: Dani\r\nSábado: abre Leo a las 9:30\r\nDomingo: cerrado' });
      const red = [
        pc('RECEPCION', [rec('horarios', [turnos, archivo('vacaciones-2027.xlsx', 18 * KB)]), rec('escaner', [archivo('escaneado-001.pdf', 340 * KB)])], { ip: '192.168.1.20' }),
        pc('ALMACEN', [rec('inventario', [archivo('stock-diciembre.xlsx', 52 * KB)])], { ip: '192.168.1.21' }),
        pc('SERVIDOR', [rec('comun', [archivo('logo-bloquecraft.png', 120 * KB)])], { ip: '192.168.1.10' }),
      ];
      let W;
      const revisa = () => {
        if (E.perfil === 'privada') ctx.cumple(1, 'La red pasa a ser privada: el equipo ve a los demás y los demás lo ven a él.');
        else if (ctx.hecho(1)) ctx.deshace(1);
      };
      W = WIN11.escritorio(ctx, {
        fs: equipo(usuario({ documentos: [archivo('pedidos.xlsx', 24 * KB)] })),
        barra: ['explorador', 'navegador', 'configuracion'],
        red: {
          equipos: red,
          descubrir: () => E.perfil === 'privada',
          activar: privada => {
            if (privada) { E.perfil = 'privada'; revisa(); }
            else {
              E.perfil = 'privada';
              E.todasPublicas = true;
              W.aviso('Has activado la detección de redes en TODAS las redes públicas: en una cafetería o en el autobús, cualquiera vería tu ordenador. Lo seguro es convertir solo esta red en privada.', 'cuidado');
              ctx.falla('Detección de redes activada para todas las redes públicas.');
              revisa();
            }
            if (E._repintarCfg) E._repintarCfg();
          },
        },
        apps: { configuracion: { abrir: null } },
      });
      W.apps.configuracion.abrir = appConfiguracion(W, E, ctx);
      W.repintar = W.repintar || (() => {});
      let vioNombre = false, vioGrupo = false;
      const nombreYGrupo = () => { if (vioNombre && vioGrupo) ctx.cumple(0, `Configuración → Sistema → Información: el equipo es ${E.equipo}; «Dominio o grupo de trabajo»: grupo ${E.grupo}.`); };
      W.on('info-equipo', () => { vioNombre = true; nombreYGrupo(); });
      W.on('grupo-trabajo', () => { vioNombre = true; vioGrupo = true; nombreYGrupo(); });
      W.on('perfil', revisa);
      W.on('navegar', d => {
        const n = d.nodo;
        if (n && n.n === 'RECEPCION' && n.pc) {
          if (E.perfil !== 'privada') return;
          ctx.cumple(2, 'Explorador → Red → RECEPCION: se ven sus carpetas compartidas (horarios y escaner).');
        }
        if (n && n.red && E.perfil !== 'privada') W.aviso('En «Red» no sale nadie: con la red como pública, tu equipo no busca a los demás. Lee la franja amarilla de arriba o cambia el perfil de red en Configuración.', 'cuidado');
      });
      W.on('fs', d => {
        if (d.tipo === 'abrir' && d.nodo === turnos) {
          if (!ctx.hecho(2)) ctx.cumple(2, 'Entrar en RECEPCION.');
          ctx.cumple(3, 'Abrir \\\\RECEPCION\\horarios\\turnos-diciembre.txt: el sábado abre Leo a las 9:30.');
        }
        if (d.tipo === 'ruta' && d.red && d.nodo && d.nodo.n === 'RECEPCION' && E.perfil === 'privada') ctx.cumple(2, 'Escribir \\\\RECEPCION en la barra de direcciones.');
      });
      W.abrirExplorador(['C:', 'Users', 'alumno', 'Documents']);
    },
  });

  /* ============================================================
     S2 · Compartir una carpeta
     ============================================================ */
  registrarSimulacion('r-compartir', {
    ventana: 'Windows 11',
    mision: [
      'Comparte la carpeta facturas con el nombre facturas: todos los de la oficina la pueden leer, pero no cambiar.',
      'En facturas, Dani (el contable) tiene que poder cambiar los archivos.',
      'La carpeta catalogo está compartida con Control total para Todos: déjala en solo Leer.',
      'La carpeta nominas tiene datos privados de los trabajadores: deja de compartirla.',
    ],
    final: 'Apunta en tu cuaderno los pasos que seguiste para compartir facturas, qué permiso tiene Todos y cuál tiene Dani, por qué catalogo no debe tener Control total para Todos, por qué nominas no se comparte y la ruta de red de facturas (pregunta 13).',
    crear(ctx) {
      const S = { equipo: 'OFICINA-03', usuario: 'alumno', usuarios: ['alumno', 'ana', 'dani', 'leo'] };
      const facturas = carpeta('facturas', [archivo('factura-0311.pdf', 210 * KB), archivo('factura-0312.pdf', 198 * KB)]);
      const catalogo = carpeta('catalogo', [archivo('catalogo-2027.pdf', 4.2 * MB)], { compartida: { nombre: 'catalogo', permisos: [{ n: 'Todos', control: true, cambiar: true, leer: true }] } });
      const nominas = carpeta('nominas', [archivo('nominas-noviembre.xlsx', 46 * KB)], { compartida: { nombre: 'nominas', permisos: [{ n: 'Todos', control: false, cambiar: false, leer: true }] } });
      let W;
      const revisa = () => {
        const f = facturas.compartida;
        const todos = f && f.permisos.find(g => g.n === 'Todos');
        const dani = f && f.permisos.find(g => g.n.toLowerCase() === 'dani');
        if (f && f.nombre.toLowerCase() === 'facturas' && todos && todos.leer && !todos.cambiar) ctx.cumple(0, 'Propiedades de facturas → Compartir → Uso compartido avanzado → Compartir esta carpeta; Todos: Leer.');
        else if (ctx.hecho(0)) ctx.deshace(0);
        if (f && todos && todos.cambiar) W.aviso('Con «Cambiar» para Todos, cualquiera de la oficina podría modificar o borrar las facturas. La misión pide que Todos solo las lea.', 'cuidado');
        if (dani && dani.cambiar && !dani.control) ctx.cumple(1, 'Permisos de facturas → Agregar… → dani → Permitir: Cambiar.');
        else if (ctx.hecho(1)) ctx.deshace(1);
        if (dani && dani.control) W.aviso('Control total deja además cambiar los permisos de la carpeta. Para Dani basta con «Cambiar».', 'cuidado');
        const c = catalogo.compartida;
        const ct = c && c.permisos.find(g => g.n === 'Todos');
        if (c && ct && ct.leer && !ct.cambiar && !ct.control) ctx.cumple(2, 'Permisos de catalogo: Todos se queda solo con Leer.');
        else if (ctx.hecho(2)) ctx.deshace(2);
        if (!nominas.compartida) ctx.cumple(3, 'Uso compartido avanzado de nominas: desmarcar «Compartir esta carpeta».');
        else if (ctx.hecho(3)) ctx.deshace(3);
      };
      W = WIN11.escritorio(ctx, {
        fs: equipo(usuario({ raizC: [carpeta('Oficina', [facturas, catalogo, nominas])] })),
        barra: ['explorador', 'navegador'],
        pestanasPropiedades: n => pestanaCompartir(n, W, ctx, S),
      });
      W.on('compartir', d => {
        if (d.n === nominas && !d.quitar && nominas.compartida) W.aviso('nominas sigue compartida: cambiarle los permisos no basta. Tiene que dejar de estar compartida.', 'cuidado');
        if (d.n !== facturas && d.n !== catalogo && d.n !== nominas && !d.quitar) {
          W.aviso(`«${d.n.n}» no hace falta compartirla: comparte solo lo que los demás necesitan.`, 'cuidado');
          ctx.falla(`Compartir «${d.n.n}», que no lo pedía la misión.`);
        }
        revisa();
      });
      W.abrirExplorador(['C:', 'Oficina']);
    },
  });

  /* ============================================================
     S3 · Entrar en lo compartido (Windows)
     ============================================================ */
  registrarSimulacion('r-entrar', {
    ventana: 'Windows 11',
    mision: [
      'Abre la carpeta compartida comun del ordenador SERVIDOR escribiendo su ruta de red.',
      'Copia catalogo-2027.pdf de comun a tu carpeta Documentos.',
      'Entra en la carpeta compartida ventas del SERVIDOR (usuario y contraseña en la nota del escritorio) y guarda allí presupuesto-cliente.docx, que está en tus Documentos.',
      'Conecta ventas como unidad Z: y que se vuelva a conectar cada vez que inicies sesión.',
    ],
    final: 'Apunta en tu cuaderno la ruta de red que escribiste para comun, por qué no pudiste guardar nada en comun, los pasos para entrar en ventas y para conectarla como unidad Z:, y cómo sale Z: en «Este equipo» (pregunta 12).',
    crear(ctx) {
      const catalogo = archivo('catalogo-2027.pdf', 4.2 * MB);
      const comun = rec('comun', [catalogo, archivo('logo-bloquecraft.png', 120 * KB), carpeta('plantillas', [archivo('plantilla-factura.docx', 34 * KB)])], 'leer');
      const ventas = rec('ventas', [carpeta('pedidos', [archivo('pedido-1201.xlsx', 22 * KB)])], 'cambiar', { credencial: { u: 'ventas', c: 'Bloque2027' } });
      const red = [
        pc('SERVIDOR', [comun, ventas, rec('direccion$', [], 'leer')], { ip: '192.168.1.10' }),
        pc('RECEPCION', [rec('horarios', [archivo('turnos-diciembre.txt', 2 * KB)])], { ip: '192.168.1.20' }),
        pc('ALMACEN', [rec('inventario', [])], { ip: '192.168.1.21', apagado: true }),
      ];
      const nota = archivo('acceso-servidor.txt', KB, { contenido: 'Carpeta de ventas del servidor\r\nRuta: \\\\SERVIDOR\\ventas\r\nUsuario: ventas\r\nContraseña: Bloque2027' });
      const presu = archivo('presupuesto-cliente.docx', 58 * KB);
      let W;
      W = WIN11.escritorio(ctx, {
        fs: equipo(usuario({ escritorio: [nota], documentos: [presu] })),
        barra: ['explorador', 'navegador'],
        red: { equipos: red },
      });
      let llegoClic = false;
      W.on('navegar', d => {
        if (d.nodo === comun && !ctx.hecho(0) && !llegoClic) { llegoClic = true; W.aviso('Has llegado a comun haciendo clic. Esta vez, escribe la ruta de red en la barra de direcciones (o en Windows + R).', 'cuidado'); }
      });
      W.on('fs', d => {
        if (d.tipo === 'ruta' && d.red && d.nodo === comun) ctx.cumple(0, `Escribir la ruta de red ${d.ejecutar ? 'en Windows + R' : 'en la barra de direcciones'}: \\\\SERVIDOR\\comun.`);
        if (d.tipo === 'ruta' && d.red && !d.nodo && /almacen/i.test(d.texto)) W.aviso('ALMACEN está apagado: por eso Windows no lo encuentra (error 0x80070035). La ruta puede estar bien escrita; el problema es el otro ordenador.', 'cuidado');
        else if (d.tipo === 'ruta' && d.red && !d.nodo) W.aviso('Esa ruta no lleva a ningún sitio. Una ruta de red empieza por dos barras invertidas, luego el nombre del equipo, otra barra y el nombre de la carpeta compartida.', 'cuidado');
        if (d.tipo === 'copiar' && d.nodos.some(n => n.n === catalogo.n) && d.dest === W.carpetaUsuario('Documents')) ctx.cumple(1, 'Copiar catalogo-2027.pdf de \\\\SERVIDOR\\comun a Documentos.');
        if ((d.tipo === 'copiar' || d.tipo === 'mover') && d.nodos.some(n => n.n === presu.n) && W.recursoDe(d.dest) === ventas) ctx.cumple(2, 'Usuario ventas y su contraseña; copiar presupuesto-cliente.docx a \\\\SERVIDOR\\ventas.');
        if (d.tipo === 'error' && d.error === 'permiso-red') W.aviso('En comun solo tienes permiso de lectura: puedes abrir y copiar a tu ordenador, pero no guardar, borrar ni cambiar nada.', 'cuidado');
        if (d.tipo === 'clave' && d.ok === false) W.aviso('Mira la nota acceso-servidor.txt del escritorio. La contraseña distingue mayúsculas y minúsculas.', 'cuidado');
        if (d.tipo === 'unidad-red') {
          if (d.recurso === ventas && d.unidad.n === 'Z:' && d.reconectar) ctx.cumple(3, 'Conectar a unidad de red: Z: → \\\\SERVIDOR\\ventas, con «Conectar de nuevo al iniciar sesión».');
          else if (d.recurso === ventas && !d.reconectar) W.aviso('Así, Z: desaparece al apagar el ordenador. La misión pide que se vuelva a conectar al iniciar sesión.', 'cuidado');
          else if (d.recurso === ventas) W.aviso(`Has conectado ventas como ${d.unidad.n}. La misión pide la letra Z:. Desconéctala (clic derecho) y vuelve a hacerlo.`, 'cuidado');
          else W.aviso('Esa no es la carpeta ventas.', 'cuidado');
        }
        if (d.tipo === 'desconectar' && ctx.hecho(3) && d.unidad.redDe === ventas) ctx.deshace(3);
      });
      W.abrirExplorador(['C:', 'Users', 'alumno', 'Documents']);
    },
  });

  /* ============================================================
     S3 · Entrar en lo compartido desde Linux Mint
     ============================================================ */
  if (window.MINT) {
    registrarSimulacion('r-mint', {
      ventana: 'Linux Mint',
      mision: [
        'Abre el Gestor de archivos y entra en la carpeta compartida comun del SERVIDOR (escribe su dirección con Ctrl + L).',
        'Copia catalogo-2027.pdf de comun a tu carpeta Documentos.',
      ],
      final: 'Apunta en tu cuaderno la dirección que escribiste en Linux Mint, en qué se parece y en qué se diferencia de la ruta de Windows y qué tuviste que contestar al conectarte (pregunta 15).',
      crear(ctx) {
        const { dir, arch, enlazar, hijo } = MINT.fs;
        let L, montada = null;
        const conectar = (texto, ir, cancelar) => {
          const m = /^smb:\/\/([^/]+)\/?([^/]*)\/?$/i.exec(texto);
          ctx.apunta(`Ctrl + L: ${texto}`);
          if (!m || m[1].toLowerCase() !== 'servidor' && m[1] !== '192.168.1.10') {
            L.dialogo({ titulo: 'Error', icono: 'error', texto: `No se ha podido montar la ubicación «${texto}»: no se ha encontrado el servidor.` });
            L.aviso('Revisa la dirección: smb://, el nombre del ordenador, una barra / y el nombre de la carpeta compartida.', 'cuidado');
            cancelar(); return;
          }
          if (!m[2]) { L.dialogo({ titulo: 'Error', icono: 'error', texto: 'Falta el nombre de la carpeta compartida después del nombre del ordenador.' }); cancelar(); return; }
          if (m[2].toLowerCase() !== 'comun') { L.dialogo({ titulo: 'Error', icono: 'error', texto: `No se ha podido montar la ubicación «${texto}»: no existe la carpeta compartida «${m[2]}».` }); cancelar(); return; }
          if (montada) { ir(montada); return; }
          let anon;
          L.dialogo({ titulo: 'Montar comun en servidor', icono: 'candado', texto: ['Se requiere una contraseña para el recurso compartido «comun» en «servidor».'], crear: tx => {
            const opc = (t, on) => { const l = el('label', 'w11-dlg__check'); const r = document.createElement('input'); r.type = 'radio'; r.name = 'smb-como'; r.checked = on; l.append(r, el('span', null, t)); tx.appendChild(l); return r; };
            tx.appendChild(el('p', null, 'Conectar como:'));
            anon = opc('Anónimo', false);
            opc('Usuario registrado', true);
            [['Usuario', 'alumno'], ['Dominio', 'WORKGROUP'], ['Contraseña', '']].forEach(([t, x]) => {
              const i = document.createElement('input');
              i.className = 'w11-dlg__campo'; i.value = x; i.placeholder = t; i.setAttribute('aria-label', t); i.spellcheck = false;
              if (t === 'Contraseña') i.type = 'password';
              i.addEventListener('keydown', e => e.stopPropagation());
              tx.appendChild(i);
            });
          }, botones: [
            { t: 'Conectar', primario: true, f: tx => {
              if (!anon.checked) {
                let m = tx.querySelector('.w11-dlg__error');
                if (!m) { m = el('p', 'w11-dlg__error'); tx.appendChild(m); }
                m.textContent = 'No se ha podido montar la ubicación: acceso denegado.';
                ctx.apunta('Conectar como usuario registrado alumno: acceso denegado (alumno no tiene cuenta en el SERVIDOR).');
                L.aviso('En el SERVIDOR no hay ninguna cuenta «alumno». comun es una carpeta abierta para leer: mira las otras formas de conectarte que ofrece la ventana.', 'cuidado');
                return false;
              }
              const gvfs = dir('gvfs', [], { dueno: 'alumno' });
              let run = hijo(L.raiz, 'run');
              if (!run) { run = dir('run', [], { dueno: 'root', grupo: 'root' }); L.raiz.hijos.push(run); enlazar(run, L.raiz); }
              const usr = dir('user', [dir('1000', [gvfs], { dueno: 'alumno', grupo: 'alumno' })], { dueno: 'root', grupo: 'root' });
              run.hijos.push(usr); enlazar(usr, run);
              montada = dir('smb-share:server=servidor,share=comun', [arch('catalogo-2027.pdf', 4.2 * MB), arch('logo-bloquecraft.png', 120 * KB), dir('plantillas', [arch('plantilla-factura.docx', 34 * KB)])], { perm: 'r-xr-xr-x', dueno: 'alumno', grupo: 'alumno' });
              montada.hijos.forEach(h => { h.perm = h.dir ? 'r-xr-xr-x' : 'r--r--r--'; });
              gvfs.hijos.push(montada); enlazar(montada, gvfs);
              ctx.cumple(0, 'Gestor de archivos → Ctrl + L → smb://servidor/comun → Conectar como Anónimo.');
              setTimeout(() => ir(montada), 0);
              return true;
            } },
            { t: 'Cancelar', f: () => { ctx.apunta('Cancelar la conexión.'); cancelar(); } }] });
        };
        L = MINT.escritorio(ctx, {
          smb: conectar,
          explorarRed: () => L.notificacion('Explorar la red', 'Equipos: SERVIDOR, RECEPCION. Escribe la dirección de la carpeta con Ctrl + L.'),
        });
        L.on('fs', d => {
          const docs = L.resolver('~/Documentos').nodo;
          if ((d.tipo === 'copiar' || d.tipo === 'mover') && docs && docs.hijos.some(h => h.n === 'catalogo-2027.pdf')) ctx.cumple(1, 'Copiar catalogo-2027.pdf de comun a ~/Documentos.');
        });
      },
    });
  }

  /* ============================================================
     S4 · Impresoras y dispositivos inalámbricos
     ============================================================ */
  registrarSimulacion('r-dispositivos', {
    ventana: 'Windows 11',
    mision: [
      'Añade a tu ordenador la impresora de red de la oficina: HP LaserJet Oficina.',
      'En la impresora de RECEPCION hay un documento atascado con error que no deja imprimir a nadie: cancela solo ese.',
      'Activa el Bluetooth y conecta los auriculares JBL Tune 510BT.',
    ],
    final: 'Apunta en tu cuaderno los pasos para añadir la impresora de red, qué documento estaba atascado y cómo lo cancelaste sin tocar los demás, y los pasos para conectar los auriculares (pregunta 14).',
    crear(ctx) {
      const atascado = { n: 'factura-0312.pdf', u: 'ana', pag: 2, t: '198 KB', error: true };
      const E = {
        equipo: 'OFICINA-03', grupo: 'BLOQUECRAFT', perfil: 'privada', ip: '192.168.1.23',
        bt: false, btConectados: [{ n: 'Ratón MX Anywhere', icono: 'raton' }],
        btCerca: [{ n: 'Móvil de Ana', icono: 'movil', tipo: 'Teléfono', pin: '482 913' }, { n: 'JBL Tune 510BT', icono: 'auriculares', tipo: 'Audio' }, { n: 'Teclado K380', icono: 'app', tipo: 'Teclado' }],
        impresoras: [{ n: 'Canon de RECEPCION', red: true, cola: [atascado, { n: 'carta-cliente.docx', u: 'dani', pag: 1, t: '41 KB' }, { n: 'turnos-diciembre.txt', u: 'leo', pag: 1, t: '2 KB' }] }, { n: 'Microsoft Print to PDF', cola: [] }],
        impresorasRed: [{ n: 'HP LaserJet Oficina', ip: '192.168.1.50', donde: 'Impresora de red · 192.168.1.50' }],
        predeterminada: 'Canon de RECEPCION',
      };
      let W;
      W = WIN11.escritorio(ctx, {
        fs: equipo(usuario({ documentos: [archivo('presupuesto-cliente.docx', 58 * KB)] })),
        barra: ['explorador', 'navegador', 'configuracion'],
        apps: { configuracion: { abrir: null } },
      });
      W.apps.configuracion.abrir = appConfiguracion(W, E, ctx);
      W.on('imp-agregar', d => { if (d.n === 'HP LaserJet Oficina') ctx.cumple(0, 'Configuración → Bluetooth y dispositivos → Impresoras y escáneres → Agregar dispositivo → HP LaserJet Oficina.'); });
      W.on('cancelar', d => {
        const otros = d.docs.filter(x => x !== atascado);
        if (otros.length) {
          W.aviso(`Has cancelado ${otros.map(x => '«' + x.n + '»').join(' y ')}, que no tenían ningún problema: sus dueños tendrán que volver a imprimirlos. Solo había que cancelar el del error.`, 'cuidado');
          ctx.falla(`Cancelar documentos de otros que estaban bien: ${otros.map(x => x.n).join(', ')}.`);
        }
        if (d.docs.indexOf(atascado) !== -1 && !otros.length) ctx.cumple(1, 'Abrir cola de impresión de Canon de RECEPCION → clic derecho en factura-0312.pdf (Error) → Cancelar.');
      });
      W.on('bt-conectar', d => {
        if (d.d.n === 'JBL Tune 510BT') ctx.cumple(2, 'Bluetooth: Activado → Agregar dispositivo → Bluetooth → JBL Tune 510BT.');
        else W.aviso(`«${d.d.n}» no es tuyo: conecta solo tus dispositivos. Un móvil emparejado puede mandarte archivos o recibirlos.`, 'cuidado');
      });
      W.on('bt-buscar', d => { if (!d.on) W.aviso('No sale nada porque el Bluetooth de tu ordenador está desactivado.', 'cuidado'); });
      W.abrirApp('configuracion', { origen: 'inicio' });
    },
  });
})();

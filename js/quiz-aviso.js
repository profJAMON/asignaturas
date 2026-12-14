/* ============================================================
   Campus — aviso «Quiz en directo» (09/12/2026)
   ============================================================
   En el escritorio (panel.html) y en las sesiones (tema.html), si el
   profesor ha abierto un quiz para el grupo del alumno, sale abajo un
   botón ámbar que lleva a quiz.html (o a control.html, ver abajo).
   Se mira al entrar y cada 15 s.
   Solo alumnos con sesión; sin campus no hace nada.
   Estilos en css/quiz.css (.quiz-aviso); tablas en supabase/16-quiz.sql.
   ============================================================ */
(function () {
  'use strict';
  if (!window.campus || !campus.activo) return;
  const s = campus.sesion();
  if (!s || s.rol === 'profesor') return;

  if (!document.querySelector('link[href$="css/quiz.css"]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'css/quiz.css';
    document.head.appendChild(l);
  }

  /* 14/12/2026: también el control de entrada (control.html,
     supabase/18-control.sql) mientras no lo haya terminado. Si hay los
     dos, el control va primero. */
  let aviso = null, destino = '';
  async function mirar() {
    try {
      const sb = await campus.cliente();
      let ir = '';
      const c = await sb.rpc('control_activo');
      const ctl = !c.error && c.data && c.data[0];
      if (ctl && ctl.hechas < ctl.total) ir = 'control.html';
      else {
        const r = await sb.rpc('quiz_activa');
        if (!r.error && r.data && r.data.length) ir = 'quiz.html';
      }
      if (ir !== destino && aviso) { aviso.remove(); aviso = null; }
      destino = ir;
      if (ir && !aviso && !location.pathname.endsWith('/' + ir)) {
        aviso = document.createElement('a');
        aviso.className = 'quiz-aviso';
        aviso.href = ir;
        const b = document.createElement('b');
        b.textContent = ir === 'control.html' ? '📝 CONTROL DE ENTRADA' : '🎮 QUIZ EN DIRECTO';
        aviso.append(b, document.createTextNode(ir === 'control.html' ? ' Hazlo ya →' : ' Entra ya →'));
        document.body.appendChild(aviso);
      }
    } catch (e) { /* sin red o sin la tabla: nada */ }
  }
  mirar();
  setInterval(mirar, 15000);
})();

/* ============================================================
   Campus — aviso «Quiz en directo» (09/12/2026)
   ============================================================
   En el escritorio (panel.html) y en las sesiones (tema.html), si el
   profesor ha abierto un quiz para el grupo del alumno, sale abajo un
   botón ámbar que lleva a quiz.html. Se mira al entrar y cada 15 s.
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

  let aviso = null;
  async function mirar() {
    try {
      const sb = await campus.cliente();
      const r = await sb.rpc('quiz_activa');
      const hay = !r.error && r.data && r.data.length;
      if (hay && !aviso) {
        aviso = document.createElement('a');
        aviso.className = 'quiz-aviso';
        aviso.href = 'quiz.html';
        const b = document.createElement('b'); b.textContent = '🎮 QUIZ EN DIRECTO';
        aviso.append(b, document.createTextNode(' Entra ya →'));
        document.body.appendChild(aviso);
      } else if (!hay && aviso) { aviso.remove(); aviso = null; }
    } catch (e) { /* sin red o sin la tabla: nada */ }
  }
  mirar();
  setInterval(mirar, 15000);
})();

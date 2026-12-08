function toggleMenu() {
  document.getElementById('mainNav').classList.toggle('open');
}

function go(p) {
  document.getElementById('mainNav').classList.remove('open');
  document.querySelectorAll('section.page').forEach(s => s.classList.remove('on'));
  const sec = document.getElementById(p);
  if (sec) sec.classList.add('on');

  document.querySelectorAll('nav a[data-p]').forEach(a => {
    a.classList.toggle('active', a.dataset.p === p);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (p === 'materias') renderMaterias();
  if (p === 'asesores') renderTutors();
  if (p === 'clases') renderClasses();
  if (p === 'panel-maestro') cargarPanelMaestro();
  if (p === 'panel-admin') cargarPanelAdmin();
  if (p === 'encuesta' && !surveyStarted) startSurvey();
}

async function init() {
  const hoy = new Date().toISOString().split('T')[0];
  const hFecha = document.getElementById('hFecha');
  if (hFecha) hFecha.min = hoy;

  await cargarMaterias();

  const { data: { session } } = await sb.auth.getSession();
  if (session?.user) {
    await cargarSesionUsuario(session.user);
  }

  sb.auth.onAuthStateChange(async (_event, session) => {
    if (session?.user) {
      await cargarSesionUsuario(session.user);
    } else {
      state.currentUser = null;
      state.currentProfile = null;
      actualizarUIUsuario();
    }
  });

  await renderTutors();
}

init();
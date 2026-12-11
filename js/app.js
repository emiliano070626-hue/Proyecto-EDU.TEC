// Qué roles pueden abrir cada sección
const PAGINAS = {
  inicio: ['guest', 'alumno', 'maestro', 'admin'],
  encuesta: ['guest', 'alumno', 'maestro', 'admin'],
  mercado: ['guest', 'alumno', 'maestro', 'admin'],
  materias: ['alumno', 'admin'],
  asesores: ['alumno', 'admin'],
  clases: ['alumno', 'admin'],
  cursos: ['alumno', 'admin'],
  perfil: ['alumno', 'maestro', 'admin'],
  horarios: ['maestro'],
  estudiantes: ['maestro'],
  'panel-admin': ['admin']
};

function toggleMenu() {
  document.getElementById('mainNav').classList.toggle('open');
}

function go(p) {
  const rol = rolActual();

  if (!(PAGINAS[p] || []).includes(rol)) {
    toast(rol === 'guest' ? 'Inicia sesión para ver esta sección 🔐' : 'Tu cuenta no tiene acceso a esta sección');
    p = 'inicio';
  }

  document.getElementById('mainNav').classList.remove('open');
  document.querySelectorAll('section.page').forEach(s => s.classList.remove('on'));
  const sec = document.getElementById(p);
  if (sec) sec.classList.add('on');

  document.querySelectorAll('nav a[data-p]').forEach(a => {
    a.classList.toggle('active', a.dataset.p === p);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const RENDER = {
    materias: renderMaterias,
    asesores: renderTutors,
    clases: renderClasses,
    cursos: renderCursos,
    perfil: cargarPerfil,
    horarios: cargarHorariosMaestro,
    estudiantes: cargarEstudiantes,
    'panel-admin': iniciarAdmin,
    encuesta: () => { if (!surveyStarted) startSurvey(); }
  };
  if (RENDER[p]) RENDER[p]();
}

async function init() {
  const hFecha = document.getElementById('hFecha');
  if (hFecha) hFecha.min = new Date().toISOString().split('T')[0];

  await cargarMaterias();

  const { data: { session } } = await sb.auth.getSession();
  if (session?.user) await cargarSesionUsuario(session.user);
  else actualizarUIUsuario();

  sb.auth.onAuthStateChange(async (_event, sess) => {
    if (sess?.user) {
      await cargarSesionUsuario(sess.user);
    } else {
      state.currentUser = null;
      state.currentProfile = null;
      actualizarUIUsuario();
    }
  });
}

init();
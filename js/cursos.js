let misInscripciones = new Set();

async function cargarInscripciones() {
  misInscripciones = new Set();
  if (rolActual() !== 'alumno') return;

  const { data } = await sb.from('inscripciones')
    .select('curso_id')
    .eq('alumno_id', state.currentUser.id);
  misInscripciones = new Set((data || []).map(i => i.curso_id));
}

async function renderCursos() {
  const grid = document.getElementById('cursosGrid');
  grid.innerHTML = '<p style="color:#b9c4ea">Cargando cursos...</p>';

  await cargarInscripciones();

  const { data, error } = await sb
    .from('cursos')
    .select('id, titulo, descripcion, materias(nombre)')
    .eq('activo', true)
    .order('id');

  if (error) console.error(error);

  if (error || !data?.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1">Aún no hay cursos disponibles.</div>';
    return;
  }

  grid.innerHTML = data.map(c => {
    const inscrito = misInscripciones.has(c.id);
    return `
      <div class="card">
        <div class="ico g1">📘</div>
        <h3>${escapeHTML(c.titulo)}</h3>
        <p>${escapeHTML(c.descripcion || '')}</p>
        <span class="tag">${escapeHTML(c.materias?.nombre || 'Matemáticas')}</span>
        <div style="margin-top:16px">
          ${inscrito
            ? `<button class="btn btn-main" onclick="abrirCurso(${c.id})">Entrar al curso →</button>`
            : `<button class="btn btn-ghost" onclick="inscribirse(${c.id})">Inscribirme</button>`}
        </div>
      </div>`;
  }).join('');
}

async function inscribirse(cursoId) {
  if (rolActual() !== 'alumno') return toast('Solo los alumnos pueden inscribirse');

  const { error } = await sb.from('inscripciones').insert({
    alumno_id: state.currentUser.id,
    curso_id: cursoId
  });

  if (error && error.code !== '23505') {
    console.error(error);
    return toast('No se pudo inscribir: ' + error.message);
  }
  toast('¡Inscrito! Ya puedes entrar al curso 📚');
  renderCursos();
}

async function salirDeCurso(cursoId) {
  if (!confirm('¿Seguro que quieres salir de este curso?')) return;

  const { error } = await sb.from('inscripciones')
    .delete()
    .eq('alumno_id', state.currentUser.id)
    .eq('curso_id', cursoId);

  if (error) return toast('No se pudo salir del curso: ' + error.message);
  toast('Saliste del curso');
  renderMisCursosEn('misCursosClases');
  renderMisCursosEn('perfilCursos');
}

async function abrirCurso(cursoId) {
  const puede = misInscripciones.has(cursoId) || rolActual() === 'admin';
  if (!puede) return toast('Inscríbete al curso para ver su contenido 📚');

  const sheet = document.getElementById('cursoSheet');
  sheet.innerHTML = '<p class="sec-sub">Cargando contenido...</p>';
  document.getElementById('cursoModal').classList.add('on');

  const [cursoRes, lecRes] = await Promise.all([
    sb.from('cursos').select('titulo, descripcion').eq('id', cursoId).maybeSingle(),
    sb.from('curso_lecciones').select('*').eq('curso_id', cursoId).order('orden')
  ]);

  const cierre = `<button class="x" onclick="closeM('cursoModal')">×</button>`;

  if (lecRes.error) {
    console.error(lecRes.error);
    sheet.innerHTML = `${cierre}<p class="sec-sub">No tienes acceso a este contenido.</p>`;
    return;
  }

  const curso = cursoRes.data;
  const lecciones = lecRes.data || [];

  sheet.innerHTML = `
    ${cierre}
    <h3>${escapeHTML(curso?.titulo || 'Curso')}</h3>
    <p class="sec-sub" style="margin-bottom:16px">${escapeHTML(curso?.descripcion || '')}</p>
    ${lecciones.length
      ? lecciones.map(l => `
        <div class="lesson">
          <h4>${escapeHTML(l.titulo)}</h4>
          <div class="lesson-body">${escapeHTML(l.cuerpo || '')}</div>
          ${l.video_url?.startsWith('https://')
            ? `<a class="join" style="display:inline-block;margin-top:12px" href="${escapeHTML(l.video_url)}" target="_blank" rel="noopener noreferrer">Ver video →</a>`
            : ''}
        </div>`).join('')
      : '<p class="sec-sub">Este curso aún no tiene lecciones.</p>'}`;
}

// Lista de cursos inscritos (Mis clases y Perfil)
async function renderMisCursosEn(containerId) {
  const box = document.getElementById(containerId);
  if (!box) return;

  if (rolActual() !== 'alumno') {
    box.innerHTML = '<p class="sec-sub">Los cursos son para cuentas de estudiante.</p>';
    return;
  }

  box.innerHTML = '<p style="color:#b9c4ea">Cargando cursos...</p>';

  const { data, error } = await sb
    .from('inscripciones')
    .select('curso_id, cursos(id, titulo, materias(nombre))')
    .eq('alumno_id', state.currentUser.id)
    .order('creado_en', { ascending: false });

  if (error) console.error(error);
  const items = (data || []).filter(i => i.cursos);

  if (error || !items.length) {
    box.innerHTML = `<div class="empty"><p>Aún no te has inscrito a ningún curso.
      <b style="color:var(--lav);cursor:pointer" onclick="go('cursos')">Ver cursos →</b></p></div>`;
    return;
  }

  box.innerHTML = items.map(i => `
    <div class="row-item">
      <div class="date-box"><span>Curso</span><b>📘</b></div>
      <div class="row-info">
        <h4>${escapeHTML(i.cursos.titulo)}</h4>
        <p>${escapeHTML(i.cursos.materias?.nombre || 'Matemáticas')}</p>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm btn-main" onclick="abrirCurso(${i.cursos.id})">Entrar →</button>
        <button class="btn btn-sm btn-danger" onclick="salirDeCurso(${i.cursos.id})">Salir</button>
      </div>
    </div>`).join('');
}
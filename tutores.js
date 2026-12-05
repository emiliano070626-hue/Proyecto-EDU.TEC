async function cargarMaterias() {
  const { data } = await sb.from('materias').select('*').order('id');
  state.materiasList = data || [];

  const filtro = document.getElementById('filtroMateria');
  const mMat = document.getElementById('mMateria');

  if (filtro) {
    filtro.innerHTML = '<option value="all">Todas las materias</option>' +
      state.materiasList
        .filter(m => m.activa)
        .map(m => `<option value="${m.id}">${escapeHTML(m.nombre)}</option>`)
        .join('');
  }
  if (mMat) {
    mMat.innerHTML = state.materiasList
      .map(m => `<option value="${m.id}">${escapeHTML(m.nombre)}${m.activa ? '' : ' (Próximamente)'}</option>`)
      .join('');
  }
  renderMaterias();
}

function renderMaterias() {
  const iconos = { 'Matemáticas': '∑', 'Física': '⚛', 'Química': '⚗' };
  const clases = ['g1', 'g2', 'g3', 'g4'];
  const grid = document.getElementById('materiasGrid');
  if (!grid) return;

  grid.innerHTML = state.materiasList.map((m, idx) => `
    <div class="card ${clases[idx % 4]} ${m.activa ? 'hoverable' : ''}"
         onclick="${m.activa ? `filtrarYVerAsesores(${m.id})` : `toast('Esta materia se habilitará pronto 🚀')`}">
      <div class="ico">${iconos[m.nombre] || '📚'}</div>
      <h3>${escapeHTML(m.nombre)}</h3>
      <p>${m.activa ? 'Asesorías personalizadas paso a paso para tus ejercicios.' : 'Estamos verificando asesores para abrir esta materia.'}</p>
      <span class="tag">${m.activa ? '● Disponible' : 'Próximamente'}</span>
    </div>
  `).join('');
}

function filtrarYVerAsesores(materiaId) {
  document.getElementById('filtroMateria').value = String(materiaId);
  go('asesores');
}

async function renderTutors() {
  const grid = document.getElementById('tutorGrid');
  if (!grid) return;
  grid.innerHTML = '<p style="color:#b9c4ea">Cargando asesores verificados...</p>';

  const filtro = document.getElementById('filtroMateria').value;

  const { data: perfiles, error } = await sb
    .from('perfiles')
    .select(`
      id, nombre, verificado,
      maestros_info ( materia_id, biografia, tarifa_hora, materias ( nombre ) ),
      horarios ( id, fecha, hora, ocupado )
    `)
    .eq('rol', 'maestro')
    .eq('verificado', true);

  if (error) {
    grid.innerHTML = '<div class="empty">Error al cargar asesores. Intenta recargar.</div>';
    return;
  }

  const hoy = new Date().toISOString().split('T')[0];

  state.tutorsCache = (perfiles || []).map(p => {
    const info = Array.isArray(p.maestros_info) ? p.maestros_info[0] : p.maestros_info;
    const libres = (p.horarios || [])
      .filter(h => !h.ocupado && h.fecha >= hoy)
      .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

    return {
      id: p.id,
      nombre: p.nombre,
      materia_id: info?.materia_id,
      materia_nombre: info?.materias?.nombre || 'Matemáticas',
      biografia: info?.biografia || 'Asesor verificado en EDU.TEC',
      tarifa: info?.tarifa_hora || 150,
      horarios: libres
    };
  }).filter(t => filtro === 'all' || String(t.materia_id) === filtro);

  if (!state.tutorsCache.length) {
    grid.innerHTML = `
      <div class="empty" style="grid-column:1/-1">
        <div style="font-size:2.6rem">🎓</div>
        <p style="margin-top:8px">Aún no hay maestros verificados en esta materia.<br>
        <small>Si eres asesor, crea tu cuenta como Maestro y sube tu constancia para aparecer aquí.</small></p>
      </div>`;
    return;
  }

  const colores = ['#5B2C9F', '#0070C0', '#B31166', '#1E88E5'];
  grid.innerHTML = state.tutorsCache.map((t, idx) => `
    <div class="card tutor">
      <div class="avatar" style="background:linear-gradient(135deg,${colores[idx % 4]},#1E88E5)">${escapeHTML(t.nombre.charAt(0).toUpperCase())}</div>
      <h3>${escapeHTML(t.nombre)}</h3>
      <p>${escapeHTML(t.biografia)}</p>
      <div class="online">${t.horarios.length} horario(s) disponible(s)</div>
      <div class="price">$${escapeHTML(t.tarifa)}<small> / hora</small></div>
      <span class="tag">${escapeHTML(t.materia_nombre)}</span>
      <button class="btn btn-main" style="margin-top:8px" onclick="openBook(${idx})" ${t.horarios.length === 0 ? 'disabled' : ''}>
        ${t.horarios.length > 0 ? 'Ver horarios y reservar' : 'Sin horarios libres'}
      </button>
    </div>
  `).join('');
}
function adminBox() {
  return document.getElementById('adminBox');
}

function iniciarAdmin() {
  if (rolActual() !== 'admin') return;
  adminTab('maestros');
}

function adminTab(t) {
  document.querySelectorAll('.admin-tabs .tab').forEach(b =>
    b.classList.toggle('on', b.dataset.tab === t));

  const vistas = {
    maestros: adminMaestros,
    usuarios: adminUsuarios,
    cursos: adminCursos,
    materias: adminMaterias,
    reservas: adminReservas
  };
  if (vistas[t]) vistas[t]();
}

// ---------- MAESTROS ----------
async function adminMaestros() {
  const box = adminBox();
  box.innerHTML = '<p style="color:#b9c4ea">Cargando maestros...</p>';

  const { data, error } = await sb
    .from('perfiles')
    .select('*, maestros_info(tarifa_hora, biografia, materias(nombre))')
    .eq('rol', 'maestro')
    .order('creado_en', { ascending: false });

  if (error || !data?.length) {
    box.innerHTML = '<div class="empty">No hay maestros registrados todavía.</div>';
    return;
  }

  box.innerHTML = data.map(m => {
    const info = Array.isArray(m.maestros_info) ? m.maestros_info[0] : m.maestros_info;
    const path = m.documento_url ? encodeURIComponent(m.documento_url) : '';
    return `
      <div class="row-item">
        <div class="row-info">
          <h4>${escapeHTML(m.nombre)} <span class="pill ${m.verificado ? 'ok' : 'warn'}">${m.verificado ? 'Verificado' : 'Pendiente'}</span></h4>
          <p>${escapeHTML(m.correo)} · ${escapeHTML(info?.materias?.nombre || 'Matemáticas')} · $${escapeHTML(info?.tarifa_hora ?? 150)}/h</p>
          <p style="font-size:.85rem;margin-top:4px">${escapeHTML(info?.biografia || '')}</p>
        </div>
        <div class="row-actions">
          ${path
            ? `<button class="btn btn-sm btn-ghost" onclick="verDocumentoPrivado('${path}')">Ver documento 📄</button>`
            : '<span style="font-size:.82rem;color:#9aa6d6">Sin documento</span>'}
          ${!m.verificado
            ? `<button class="btn btn-sm btn-ok" onclick="cambiarVerificacion('${escapeHTML(m.id)}', true)">Aprobar ✓</button>`
            : `<button class="btn btn-sm btn-danger" onclick="cambiarVerificacion('${escapeHTML(m.id)}', false)">Suspender</button>`}
        </div>
      </div>`;
  }).join('');
}

async function verDocumentoPrivado(encodedPath) {
  const path = decodeURIComponent(encodedPath);
  const { data, error } = await sb.storage.from('documentos').createSignedUrl(path, 60);
  if (error || !data?.signedUrl) {
    return toast('No se pudo abrir el documento: ' + (error?.message || 'Error'));
  }
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
}

async function cambiarVerificacion(maestroId, estado) {
  const { error } = await sb.from('perfiles').update({ verificado: estado }).eq('id', maestroId);
  if (error) return toast('Error al actualizar: ' + error.message);
  toast(estado ? 'Maestro aprobado y visible en catálogo ✅' : 'Maestro suspendido');
  adminMaestros();
  renderTutors();
}

// ---------- USUARIOS Y PLANES ----------
async function adminUsuarios() {
  const box = adminBox();
  const { data, error } = await sb
    .from('perfiles')
    .select('id, nombre, correo, rol, plan')
    .order('creado_en', { ascending: false });

  if (error || !data?.length) {
    box.innerHTML = '<div class="empty">No hay usuarios todavía.</div>';
    return;
  }

  box.innerHTML = data.map(u => `
    <div class="row-item">
      <div class="row-info">
        <h4>${escapeHTML(u.nombre)}</h4>
        <p>${escapeHTML(u.correo)}</p>
      </div>
      <div class="row-actions">
        <select class="sel-inline" onchange="cambiarRol('${u.id}', this.value)">
          ${['alumno', 'maestro', 'admin'].map(r =>
            `<option value="${r}" ${r === u.rol ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
        <select class="sel-inline" onchange="cambiarPlan('${u.id}', this.value)">
          ${['free', 'rivers', 'reversmax'].map(pl =>
            `<option value="${pl}" ${pl === u.plan ? 'selected' : ''}>${pl}</option>`).join('')}
        </select>
      </div>
    </div>`).join('');
}

async function cambiarRol(id, rol) {
  const { error } = await sb.from('perfiles').update({ rol }).eq('id', id);
  if (error) return toast('Error: ' + error.message);

  if (rol === 'maestro') {
    await sb.from('maestros_info').upsert(
      { maestro_id: id },
      { onConflict: 'maestro_id', ignoreDuplicates: true }
    );
  }
  toast('Rol actualizado ✅');
  adminUsuarios();
}

async function cambiarPlan(id, plan) {
  const { error } = await sb.from('perfiles').update({ plan }).eq('id', id);
  if (error) return toast('Error: ' + error.message);
  toast('Plan actualizado ✅');
  adminUsuarios();
}

// ---------- CURSOS Y LECCIONES ----------
async function adminCursos() {
  const box = adminBox();
  const [{ data: cursos }, { data: lecciones }] = await Promise.all([
    sb.from('cursos').select('id, titulo, activo, materias(nombre)').order('id'),
    sb.from('curso_lecciones').select('id, curso_id, orden, titulo').order('curso_id').order('orden')
  ]);

  const lista = cursos || [];
  const listaLec = lecciones || [];
  const opcionesMat = state.materiasList
    .map(m => `<option value="${m.id}">${escapeHTML(m.nombre)}</option>`).join('');
  const opcionesCurso = lista
    .map(c => `<option value="${c.id}">${escapeHTML(c.titulo)}</option>`).join('');

  box.innerHTML = `
    <div class="two-col">
      <div class="card">
        <h3>Nuevo curso</h3>
        <div class="mini-form">
          <input id="cTitulo" placeholder="Título del curso">
          <input id="cDesc" placeholder="Descripción corta">
          <select id="cMateria">${opcionesMat}</select>
          <button class="btn btn-main" onclick="crearCurso()">Crear curso</button>
        </div>
      </div>
      <div class="card">
        <h3>Nueva lección de lectura</h3>
        <div class="mini-form">
          <select id="lCurso">${opcionesCurso}</select>
          <input id="lTitulo" placeholder="Título de la lección">
          <textarea id="lCuerpo" rows="4" placeholder="Material de lectura y ejemplos"></textarea>
          <input id="lVideo" placeholder="Enlace de video (opcional, https://...)">
          <button class="btn btn-main" onclick="crearLeccion()">Agregar lección</button>
        </div>
      </div>
    </div>
    <h3 style="margin:28px 0 12px">Cursos y lecciones existentes</h3>
    ${lista.map(c => {
      const lecs = listaLec.filter(l => l.curso_id === c.id);
      return `
      <div class="row-item" style="align-items:flex-start">
        <div class="row-info">
          <h4>${escapeHTML(c.titulo)} · <span class="pill ${c.activo ? 'ok' : 'err'}">${c.activo ? 'Activo' : 'Inactivo'}</span></h4>
          <p>${escapeHTML(c.materias?.nombre || 'Matemáticas')} · ${lecs.length} lección(es)</p>
          ${lecs.map(l => `
            <div style="margin-top:6px;font-size:.86rem;color:#dfe6ff">
              • ${escapeHTML(l.titulo)}
              <button class="btn btn-sm btn-danger" style="padding:2px 8px;margin-left:6px" onclick="eliminarLeccion(${l.id})">×</button>
            </div>`).join('')}
        </div>
        <div class="row-actions">
          <button class="btn btn-sm ${c.activo ? 'btn-danger' : 'btn-ok'}"
            onclick="toggleCurso(${c.id}, ${!c.activo})">${c.activo ? 'Desactivar' : 'Activar'}</button>
          <button class="btn btn-sm btn-danger" onclick="eliminarCurso(${c.id})">Eliminar</button>
        </div>
      </div>`;
    }).join('') || '<p class="sec-sub">No hay cursos todavía.</p>'}`;
}

async function crearCurso() {
  const titulo = document.getElementById('cTitulo').value.trim();
  const descripcion = document.getElementById('cDesc').value.trim();
  const materia_id = Number(document.getElementById('cMateria').value);
  if (!titulo) return toast('Escribe el título del curso');

  const { error } = await sb.from('cursos').insert({ titulo, descripcion, materia_id });
  if (error) return toast('Error: ' + error.message);
  toast('Curso creado 📘');
  adminCursos();
}

async function crearLeccion() {
  const curso_id = Number(document.getElementById('lCurso').value);
  const titulo = document.getElementById('lTitulo').value.trim();
  const cuerpo = document.getElementById('lCuerpo').value.trim();
  const video = document.getElementById('lVideo').value.trim();

  if (!curso_id || !titulo) return toast('Elige un curso y escribe el título de la lección');
  if (video && !video.startsWith('https://')) return toast('El video debe empezar con https://');

  const { count } = await sb
    .from('curso_lecciones')
    .select('id', { count: 'exact', head: true })
    .eq('curso_id', curso_id);

  const { error } = await sb.from('curso_lecciones').insert({
    curso_id,
    orden: (count || 0) + 1,
    titulo,
    cuerpo,
    video_url: video || null
  });
  if (error) return toast('Error: ' + error.message);
  toast('Lección agregada ✅');
  adminCursos();
}

async function toggleCurso(id, activo) {
  const { error } = await sb.from('cursos').update({ activo }).eq('id', id);
  if (error) return toast('Error: ' + error.message);
  adminCursos();
}

async function eliminarCurso(id) {
  if (!confirm('¿Eliminar este curso y todas sus lecciones?')) return;
  const { error } = await sb.from('cursos').delete().eq('id', id);
  if (error) return toast('Error: ' + error.message);
  toast('Curso eliminado');
  adminCursos();
}

async function eliminarLeccion(id) {
  const { error } = await sb.from('curso_lecciones').delete().eq('id', id);
  if (error) return toast('Error: ' + error.message);
  toast('Lección eliminada');
  adminCursos();
}

// ---------- MATERIAS ----------
async function adminMaterias() {
  const box = adminBox();
  const { data } = await sb.from('materias').select('*').order('id');
  state.materiasList = data || [];

  box.innerHTML = `
    <div class="card" style="margin-bottom:18px;max-width:520px">
      <h3>Agregar nueva materia</h3>
      <div class="mini-form" style="grid-template-columns:1fr auto">
        <input id="newMatNombre" placeholder="Ej. Cálculo Integral">
        <button class="btn btn-main" onclick="crearMateria()">Agregar</button>
      </div>
    </div>
  ` + state.materiasList.map(m => `
    <div class="row-item">
      <div class="row-info">
        <h4>${escapeHTML(m.nombre)}</h4>
        <p>${m.activa ? 'Activa: visible para alumnos' : 'Inactiva: marcada como próximamente'}</p>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm ${m.activa ? 'btn-danger' : 'btn-ok'}"
          onclick="toggleMateria(${m.id}, ${!m.activa})">${m.activa ? 'Desactivar' : 'Activar'}</button>
      </div>
    </div>`).join('');
}

async function crearMateria() {
  const nombre = document.getElementById('newMatNombre').value.trim();
  if (!nombre) return toast('Escribe el nombre de la materia');
  const { error } = await sb.from('materias').insert({ nombre, activa: true });
  if (error) return toast('Error: ' + error.message);
  toast('Materia agregada 📚');
  await cargarMaterias();
  adminMaterias();
}

async function toggleMateria(id, activa) {
  const { error } = await sb.from('materias').update({ activa }).eq('id', id);
  if (error) return toast('Error: ' + error.message);
  await cargarMaterias();
  adminMaterias();
}

// ---------- RESERVAS ----------
async function adminReservas() {
  const box = adminBox();
  box.innerHTML = '<p style="color:#b9c4ea">Cargando reservas...</p>';

  const { data, error } = await sb
    .from('reservas')
    .select(`
      id, estado, sala_jitsi,
      alumno:perfiles!reservas_alumno_id_fkey(nombre),
      maestro:perfiles!reservas_maestro_id_fkey(nombre),
      materias(nombre),
      horarios(fecha, hora)
    `)
    .order('creado_en', { ascending: false });

  if (error || !data?.length) {
    box.innerHTML = '<div class="empty">No hay reservas todavía.</div>';
    return;
  }

  box.innerHTML = data.map(r => {
    const activa = r.estado === 'confirmada' || r.estado === 'pendiente';
    const sala = r.sala_jitsi && r.sala_jitsi.startsWith('https://') ? r.sala_jitsi : '#';
    return `
      <div class="row-item">
        <div class="row-info">
          <h4>${escapeHTML(r.materias?.nombre || 'Asesoría')} · <span class="pill ${activa ? 'ok' : 'err'}">${escapeHTML(r.estado)}</span></h4>
          <p>Alumno: ${escapeHTML(r.alumno?.nombre || '—')} · Asesor: ${escapeHTML(r.maestro?.nombre || '—')}
             · ${escapeHTML(formatearFecha(r.horarios?.fecha))} ${escapeHTML((r.horarios?.hora || '').slice(0, 5))}</p>
        </div>
        <div class="row-actions">
          ${activa ? `<a class="join" href="${escapeHTML(sala)}" target="_blank" rel="noopener noreferrer">Sala →</a>` : ''}
          ${activa ? `<button class="btn btn-sm btn-danger" onclick="cancelarReservaAdmin(${r.id})">Cancelar</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

async function cancelarReservaAdmin(id) {
  if (!confirm('¿Cancelar esta reserva?')) return;
  const { error } = await sb.from('reservas').update({ estado: 'cancelada' }).eq('id', id);
  if (error) return toast('Error: ' + error.message);
  toast('Reserva cancelada');
  adminReservas();
}

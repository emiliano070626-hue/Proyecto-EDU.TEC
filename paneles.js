// ==========================================
// PANEL DEL MAESTRO
// ==========================================
async function cargarPanelMaestro() {
  if (!state.currentUser || state.currentProfile?.rol !== 'maestro') return;

  const badge = document.getElementById('estadoVerificacion');
  badge.innerHTML = state.currentProfile.verificado
    ? '<span class="pill ok">✓ Perfil Verificado (Visible para alumnos)</span>'
    : '<span class="pill warn">⏳ Pendiente de verificación</span>';

  document.getElementById('docStatusText').textContent = state.currentProfile.documento_url
    ? '✔ Ya subiste un documento. Puedes reemplazarlo si lo necesitas.'
    : 'Aún no has subido ningún documento.';

  const { data: info } = await sb
    .from('maestros_info')
    .select('*')
    .eq('maestro_id', state.currentUser.id)
    .single();

  if (info) {
    if (info.materia_id) document.getElementById('mMateria').value = info.materia_id;
    document.getElementById('mTarifa').value = info.tarifa_hora;
    document.getElementById('mBio').value = info.biografia || '';
  }

  await cargarHorariosMaestro();
}

async function guardarPerfilMaestro() {
  const materia_id = Number(document.getElementById('mMateria').value);
  const tarifa_hora = Number(document.getElementById('mTarifa').value);
  const biografia = document.getElementById('mBio').value.trim();

  if (tarifa_hora < 0) return toast('La tarifa no puede ser negativa');

  const { error } = await sb
    .from('maestros_info')
    .update({ materia_id, tarifa_hora, biografia })
    .eq('maestro_id', state.currentUser.id);

  if (error) return toast('Error al guardar: ' + error.message);
  toast('Perfil actualizado correctamente ✅');
}

async function subirDocumentoMaestro() {
  const fileInput = document.getElementById('mDocFile');
  const file = fileInput.files[0];
  if (!file) return toast('Selecciona un archivo PDF o imagen primero');

  const btn = document.getElementById('btnSubirDoc');
  btn.disabled = true;
  btn.textContent = 'Subiendo...';

  const ext = file.name.split('.').pop().replace(/[^a-zA-Z0-9]/g, '');
  const filePath = `${state.currentUser.id}/constancia_${Date.now()}.${ext || 'pdf'}`;

  const { error: upErr } = await sb.storage
    .from('documentos')
    .upload(filePath, file, { upsert: true });

  if (upErr) {
    btn.disabled = false;
    btn.textContent = 'Subir documento a revisión';
    return toast('Error al subir archivo: ' + upErr.message);
  }

  const { error: dbErr } = await sb
    .from('perfiles')
    .update({ documento_url: filePath })
    .eq('id', state.currentUser.id);

  btn.disabled = false;
  btn.textContent = 'Subir documento a revisión';

  if (dbErr) return toast('Error al registrar documento: ' + dbErr.message);

  state.currentProfile.documento_url = filePath;
  document.getElementById('docStatusText').textContent = '✔ Documento subido correctamente. En espera de aprobación.';
  toast('¡Documento enviado a revisión! 📄');
}

async function agregarHorario() {
  const fecha = document.getElementById('hFecha').value;
  const hora = document.getElementById('hHora').value;

  if (!fecha || !hora) return toast('Selecciona fecha y hora');

  const { error } = await sb.from('horarios').insert({
    maestro_id: state.currentUser.id,
    fecha,
    hora
  });

  if (error) {
    return toast(error.code === '23505'
      ? 'Ya tienes ese mismo horario publicado'
      : 'Error al publicar horario: ' + error.message);
  }

  toast('Horario publicado 📅');
  cargarHorariosMaestro();
}

async function cargarHorariosMaestro() {
  const box = document.getElementById('listaHorariosMaestro');
  const { data } = await sb
    .from('horarios')
    .select('*')
    .eq('maestro_id', state.currentUser.id)
    .order('fecha', { ascending: true })
    .order('hora', { ascending: true });

  if (!data?.length) {
    box.innerHTML = '<p style="color:#b9c4ea;font-size:.9rem">Aún no has publicado horarios.</p>';
    return;
  }

  box.innerHTML = data.map(h => `
    <div class="row-item" style="padding:12px 16px">
      <div>
        <b>${escapeHTML(formatearFecha(h.fecha))} · ${escapeHTML(h.hora.slice(0, 5))}</b>
        <span class="pill ${h.ocupado ? 'warn' : 'ok'}" style="margin-left:8px">
          ${h.ocupado ? 'Reservado' : 'Libre'}
        </span>
      </div>
      ${!h.ocupado ? `<button class="btn btn-sm btn-danger" onclick="eliminarHorario(${h.id})">Eliminar</button>` : ''}
    </div>
  `).join('');
}

async function eliminarHorario(id) {
  const { error } = await sb.from('horarios').delete().eq('id', id);
  if (error) return toast('No se pudo eliminar: ' + error.message);
  toast('Horario eliminado');
  cargarHorariosMaestro();
}

// ==========================================
// PANEL DE ADMINISTRACIÓN
// ==========================================
async function cargarPanelAdmin() {
  if (!state.currentUser || state.currentProfile?.rol !== 'admin') return;

  const box = document.getElementById('listaAdminMaestros');
  box.innerHTML = '<p style="color:#b9c4ea">Cargando solicitudes de maestros...</p>';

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
    const encodedPath = m.documento_url ? encodeURIComponent(m.documento_url) : '';

    return `
      <div class="row-item">
        <div class="row-info">
          <h4>${escapeHTML(m.nombre)} <span class="pill ${m.verificado ? 'ok' : 'warn'}">${m.verificado ? 'Verificado' : 'Pendiente'}</span></h4>
          <p>${escapeHTML(m.correo)} · Materia: <b>${escapeHTML(info?.materias?.nombre || 'Matemáticas')}</b> · $${escapeHTML(info?.tarifa_hora || 150)}/h</p>
          <p style="font-size:.85rem;margin-top:4px">${escapeHTML(info?.biografia || '')}</p>
        </div>
        <div class="row-actions">
          ${encodedPath
            ? `<button class="btn btn-sm btn-ghost" onclick="verDocumentoPrivado('${encodedPath}')">Ver documento 📄</button>`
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
  const { data, error } = await sb.storage
    .from('documentos')
    .createSignedUrl(path, 60);

  if (error || !data?.signedUrl) {
    return toast('No se pudo abrir el documento: ' + (error?.message || 'Error'));
  }
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
}

async function cambiarVerificacion(maestroId, estado) {
  const { error } = await sb
    .from('perfiles')
    .update({ verificado: estado })
    .eq('id', maestroId);

  if (error) return toast('Error al actualizar: ' + error.message);

  toast(estado ? 'Maestro aprobado y visible en catálogo ✅' : 'Maestro suspendido');
  cargarPanelAdmin();
  renderTutors();
}
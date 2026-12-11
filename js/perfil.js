async function cargarPerfil() {
  const box = document.getElementById('perfilBox');
  const p = state.currentProfile;

  if (!p) {
    box.innerHTML = '<div class="empty">Inicia sesión para ver tu perfil.</div>';
    return;
  }

  const rolTxt = { alumno: 'Estudiante', maestro: 'Asesor', admin: 'Administrador' }[p.rol] || p.rol;
  const planTxt = { free: 'Free', rivers: 'Rivers', reversmax: 'Reversmax' }[p.plan] || 'Free';
  const estadoAsesor = p.rol === 'maestro'
    ? (p.verificado
        ? '<span class="pill ok">✓ Verificado</span>'
        : '<span class="pill warn">⏳ Pendiente de verificación</span>')
    : '';
  const planPill = p.rol === 'alumno' ? `<span class="pill warn">Plan ${planTxt}</span>` : '';

  box.innerHTML = `
    <div class="card">
      <div class="perfil-head">
        <div class="avatar big">${escapeHTML(p.nombre.charAt(0).toUpperCase())}</div>
        <div>
          <h3>${escapeHTML(p.nombre)}</h3>
          <p>${escapeHTML(p.correo)}</p>
          <div class="chips-row">
            <span class="pill ok">${rolTxt}</span>
            ${planPill}
            ${estadoAsesor}
          </div>
        </div>
      </div>
    </div>
    <div id="perfilExtra" style="margin-top:24px"></div>`;

  if (p.rol === 'maestro') return renderPerfilMaestro();
  if (p.rol === 'alumno') return renderPerfilAlumno();

  document.getElementById('perfilExtra').innerHTML = `
    <div class="card">
      <h3>Administración</h3>
      <p>Desde el Panel Admin puedes revisar maestros, usuarios, cursos, materias y reservas.</p>
    </div>`;
}

async function renderPerfilAlumno() {
  document.getElementById('perfilExtra').innerHTML = `
    <div class="card">
      <h3>Mis cursos</h3>
      <div id="perfilCursos" style="margin-top:14px"></div>
    </div>`;
  await renderMisCursosEn('perfilCursos');
}

async function renderPerfilMaestro() {
  const cont = document.getElementById('perfilExtra');
  const { data: info, error } = await sb
    .from('maestros_info')
    .select('materia_id')
    .eq('maestro_id', state.currentUser.id)
    .maybeSingle();

  if (error) console.error(error);

  const opciones = state.materiasList.map(m => `
    <option value="${m.id}" ${info?.materia_id === m.id ? 'selected' : ''}>
      ${escapeHTML(m.nombre)}${m.activa ? '' : ' (Próximamente)'}
    </option>`).join('');

  cont.innerHTML = `
    <div class="two-col">
      <div class="card">
        <h3>Datos de asesor</h3>
        <label>Materia que impartes</label>
        <select id="pMateria">${opciones}</select>
        <label>Biografía corta</label>
        <textarea id="pBio" rows="3">${escapeHTML(state.currentProfile.biografia || '')}</textarea>
        <p class="note">La tarifa la define EDU.TEC al contratarte.</p>
        <button class="btn btn-main full" onclick="guardarPerfilMaestro()">Guardar datos</button>
      </div>

      <div class="card">
        <h3>Verificación</h3>
        <p>Sube tu cédula profesional o constancia (PDF o imagen) para que el equipo apruebe tu perfil.</p>
        <input type="file" id="pDocFile" accept=".pdf,image/*" style="margin-top:14px">
        <button class="btn btn-ghost full" id="btnSubirDoc" onclick="subirDocumentoMaestro()">Subir documento a revisión</button>
        <p class="note" id="docStatusText">${state.currentProfile.documento_url
          ? '✔ Ya subiste un documento. Puedes reemplazarlo si lo necesitas.'
          : 'Aún no has subido ningún documento.'}</p>
      </div>
    </div>`;
}

async function guardarPerfilMaestro() {
  const materia_id = Number(document.getElementById('pMateria').value);
  const biografia = document.getElementById('pBio').value.trim();

  const { error } = await sb
    .from('maestros_info')
    .update({ materia_id, biografia })
    .eq('maestro_id', state.currentUser.id);

  if (error) return toast('Error al guardar: ' + error.message);
  toast('Datos de asesor actualizados ✅');
}

async function guardarPerfilMaestro() {
  const materia_id = Number(document.getElementById('pMateria').value);
  const tarifa_hora = Number(document.getElementById('pTarifa').value);
  const biografia = document.getElementById('pBio').value.trim();

  if (!(tarifa_hora >= 0)) return toast('La tarifa no es válida');

  const { error } = await sb.from('maestros_info').upsert({
    maestro_id: state.currentUser.id,
    materia_id,
    tarifa_hora,
    biografia
  });

  if (error) return toast('Error al guardar: ' + error.message);
  toast('Datos de asesor actualizados ✅');
}

async function subirDocumentoMaestro() {
  const file = document.getElementById('pDocFile').files[0];
  if (!file) return toast('Selecciona un archivo PDF o imagen primero');

  const btn = document.getElementById('btnSubirDoc');
  const status = document.getElementById('docStatusText');
  btn.disabled = true;
  btn.textContent = 'Subiendo...';

  const ext = ((file.name.split('.').pop() || 'pdf').replace(/[^a-zA-Z0-9]/g, '')) || 'pdf';
  const filePath = `${state.currentUser.id}/constancia_${Date.now()}.${ext}`;

  const { error: upErr } = await sb.storage.from('documentos').upload(filePath, file);

  btn.disabled = false;
  btn.textContent = 'Subir documento a revisión';

  if (upErr) return toast('Error al subir archivo: ' + upErr.message);

  const { error: dbErr } = await sb
    .from('perfiles')
    .update({ documento_url: filePath })
    .eq('id', state.currentUser.id);

  if (dbErr) return toast('Error al registrar documento: ' + dbErr.message);

  state.currentProfile.documento_url = filePath;
  status.textContent = '✔ Documento subido correctamente. En espera de aprobación.';
  toast('¡Documento enviado a revisión! 📄');
}
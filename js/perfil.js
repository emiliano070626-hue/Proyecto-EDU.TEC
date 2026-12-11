async function cargarPerfil() {
  const box = document.getElementById('perfilBox');
  const p = state.currentProfile;

  if (!p) {
    box.innerHTML = '<div class="empty">Inicia sesión para ver tu perfil.</div>';
    return;
  }

  const rolTxt = { alumno: 'Estudiante', maestro: 'Asesor / Profesor', admin: 'Administrador' }[p.rol] || p.rol;
  const planTxt = { free: 'Free', rivers: 'Rivers', reversmax: 'Reversmax' }[p.plan] || 'Free';
  const estadoAsesor = p.rol === 'maestro'
    ? (p.verificado
        ? '<span class="pill ok">✓ Verificado</span>'
        : '<span class="pill warn">⏳ Pendiente de verificación</span>')
    : '';

  box.innerHTML = `
    <div class="card perfil-head">
      <div class="avatar big">${escapeHTML(p.nombre.charAt(0).toUpperCase())}</div>
      <div style="flex:1;min-width:220px">
        <h3>${escapeHTML(p.nombre)}</h3>
        <p>${escapeHTML(p.correo)}</p>
        <div class="chips-row">
          <span class="pill ok">${rolTxt}</span>
          ${p.rol === 'alumno' ? `<span class="pill warn">Plan ${planTxt}</span>` : ''}
          ${estadoAsesor}
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input id="editNombreInput" value="${escapeHTML(p.nombre)}" style="width:auto;min-width:200px">
        <button class="btn btn-sm btn-ghost" onclick="actualizarNombrePerfil()">Actualizar nombre</button>
      </div>
    </div>
    <div id="perfilExtra" style="margin-top:24px"></div>`;

  if (p.rol === 'maestro') return renderPerfilMaestro();
  if (p.rol === 'alumno') return renderPerfilAlumno();
  return renderPerfilAdmin();
}

async function actualizarNombrePerfil() {
  const nuevo = document.getElementById('editNombreInput').value.trim();
  if (!nuevo) return toast('Escribe un nombre válido');

  const { error } = await sb.from('perfiles').update({ nombre: nuevo }).eq('id', state.currentUser.id);
  if (error) return toast('Error al actualizar nombre: ' + error.message);

  state.currentProfile.nombre = nuevo;
  actualizarUIUsuario();
  toast('Nombre actualizado ✅');
  cargarPerfil();
}

async function renderPerfilAlumno() {
  const planActual = state.currentProfile?.plan || 'free';
  document.getElementById('perfilExtra').innerHTML = `
    <div class="two-col">
      <div class="card">
        <h3>Mi plan de suscripción</h3>
        <p style="margin-bottom:12px">Cambia tu plan en cualquier momento según tus necesidades de estudio.</p>
        <div class="planes">
          ${PLANES.map(pl => `
            <button type="button" class="plan-card ${pl.id === planActual ? 'sel' : ''}" onclick="cambiarMiPlan('${pl.id}')">
              <b>${pl.nombre}</b>
              <span>${pl.precio}</span>
              <small>${pl.id === planActual ? '✓ Plan actual' : 'Seleccionar'}</small>
            </button>`).join('')}
        </div>
      </div>
      <div class="card">
        <h3>Mis cursos inscritos</h3>
        <div id="perfilCursos" style="margin-top:14px"></div>
      </div>
    </div>`;
  await renderMisCursosEn('perfilCursos');
}

async function cambiarMiPlan(nuevoPlan) {
  if (nuevoPlan === state.currentProfile?.plan) return;
  const { error } = await sb.from('perfiles').update({ plan: nuevoPlan }).eq('id', state.currentUser.id);
  if (error) return toast('No se pudo cambiar el plan: ' + error.message);

  state.currentProfile.plan = nuevoPlan;
  toast(`Plan cambiado a ${nuevoPlan.toUpperCase()} ✨`);
  cargarPerfil();
}

async function renderPerfilAdmin() {
  const [usrRes, maeRes, resRes] = await Promise.all([
    sb.from('perfiles').select('id', { count: 'exact', head: true }),
    sb.from('perfiles').select('id', { count: 'exact', head: true }).eq('rol', 'maestro').eq('verificado', false),
    sb.from('reservas').select('id', { count: 'exact', head: true }).eq('estado', 'confirmada')
  ]);

  document.getElementById('perfilExtra').innerHTML = `
    <div class="card">
      <h3>Resumen del Administrador</h3>
      <p style="margin:8px 0 18px">Tienes acceso completo para aprobar docentes, editar roles, publicar cursos y supervisar reservas.</p>
      <div class="stats" style="margin-top:0;margin-bottom:18px">
        <div class="stat"><b>${usrRes.count ?? 0}</b><span>usuarios totales</span></div>
        <div class="stat"><b>${maeRes.count ?? 0}</b><span>maestros por aprobar</span></div>
        <div class="stat"><b>${resRes.count ?? 0}</b><span>clases activas</span></div>
      </div>
      <button class="btn btn-main" onclick="go('panel-admin')">Ir al Panel de Administración →</button>
    </div>`;
}

async function renderPerfilMaestro() {
  const cont = document.getElementById('perfilExtra');
  const { data: info } = await sb
    .from('maestros_info')
    .select('*')
    .eq('maestro_id', state.currentUser.id)
    .maybeSingle();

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
        <label>Tarifa por hora ($ MXN)</label>
        <input id="pTarifa" type="number" min="0" step="10" value="${escapeHTML(info?.tarifa_hora ?? 150)}">
        <label>Biografía corta</label>
        <textarea id="pBio" rows="3">${escapeHTML(info?.biografia || '')}</textarea>
        <button class="btn btn-main full" onclick="guardarPerfilMaestro()">Guardar datos</button>
      </div>

      <div class="card">
        <h3>Verificación de asesor</h3>
        <p>Sube tu cédula profesional, kárdex o constancia (PDF o imagen) para que el administrador apruebe tu cuenta.</p>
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

  const ext = (file.name.split('.').pop() || 'pdf').replace(/[^a-zA-Z0-9]/g, '') || 'pdf';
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

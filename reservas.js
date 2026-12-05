function openBook(idx) {
  if (!state.currentUser) {
    toast('Inicia sesión como alumno para reservar 🔐');
    return openAuthModal('login');
  }
  if (state.currentProfile?.rol !== 'alumno') {
    return toast('Solo las cuentas de Alumno pueden reservar clases');
  }

  state.selectedTutor = state.tutorsCache[idx];
  state.selectedHorarioId = null;

  document.getElementById('bkTitle').textContent = 'Reservar con ' + state.selectedTutor.nombre;
  document.getElementById('bkSub').textContent = `${state.selectedTutor.materia_nombre} · $${state.selectedTutor.tarifa} MXN / hora`;

  document.getElementById('bkSlots').innerHTML = state.selectedTutor.horarios.map(h => `
    <button class="chip" onclick="selectSlot(this, ${h.id})">
      ${formatearFecha(h.fecha)} · ${escapeHTML(h.hora.slice(0, 5))}
    </button>
  `).join('');

  document.getElementById('bookModal').classList.add('on');
}

function selectSlot(el, horarioId) {
  document.querySelectorAll('#bkSlots .chip').forEach(c => c.classList.remove('sel'));
  el.classList.add('sel');
  state.selectedHorarioId = horarioId;
}

async function confirmBook() {
  if (!state.selectedHorarioId) return toast('Selecciona un horario primero ⏰');

  const btn = document.getElementById('btnConfirmBook');
  btn.disabled = true;
  btn.textContent = 'Reservando...';

  const sala = 'https://meet.jit.si/EDUTEC-' + Math.random().toString(36).slice(2, 9).toUpperCase();

  const { error } = await sb.from('reservas').insert({
    alumno_id: state.currentUser.id,
    maestro_id: state.selectedTutor.id,
    materia_id: state.selectedTutor.materia_id,
    horario_id: state.selectedHorarioId,
    sala_jitsi: sala,
    estado: 'confirmada'
  });

  btn.disabled = false;
  btn.textContent = 'Confirmar reserva';

  if (error) {
    return toast('Ese horario ya fue tomado o hubo un error. Elige otro.');
  }

  closeM('bookModal');
  toast('¡Clase reservada y guardada! 🎉');
  await renderTutors();
  go('clases');
}

async function renderClasses() {
  const box = document.getElementById('classList');
  if (!state.currentUser) {
    box.innerHTML = `<div class="empty"><p>Inicia sesión para ver tus clases agendadas.</p>
      <button class="btn btn-main" style="margin-top:14px" onclick="openAuthModal('login')">Entrar</button></div>`;
    return;
  }

  box.innerHTML = '<p style="color:#b9c4ea">Cargando tus clases...</p>';

  const { data, error } = await sb
    .from('reservas')
    .select(`
      id, sala_jitsi, estado, creado_en,
      alumno:perfiles!reservas_alumno_id_fkey(nombre),
      maestro:perfiles!reservas_maestro_id_fkey(nombre),
      materias(nombre),
      horarios(fecha, hora)
    `)
    .order('creado_en', { ascending: false });

  if (error || !data?.length) {
    box.innerHTML = `<div class="empty"><div style="font-size:2.8rem">📭</div>
      <p style="margin-top:8px">Aún no tienes clases registradas.</p></div>`;
    return;
  }

  box.innerHTML = data.map(r => {
    const fecha = r.horarios?.fecha ? formatearFecha(r.horarios.fecha) : 'Fecha';
    const hora = r.horarios?.hora ? r.horarios.hora.slice(0, 5) : '--:--';
    const contraparte = state.currentProfile?.rol === 'maestro'
      ? `Alumno: ${escapeHTML(r.alumno?.nombre || 'Estudiante')}`
      : `Asesor: ${escapeHTML(r.maestro?.nombre || 'Tutor')}`;

    const esActiva = r.estado === 'confirmada' || r.estado === 'pendiente';
    const salaSegura = r.sala_jitsi && r.sala_jitsi.startsWith('https://') ? r.sala_jitsi : '#';

    return `
      <div class="row-item">
        <div class="date-box"><span>${escapeHTML(fecha)}</span><b>${escapeHTML(hora)}</b></div>
        <div class="row-info">
          <h4>${escapeHTML(r.materias?.nombre || 'Asesoría')} · <span class="pill ${esActiva ? 'ok' : 'err'}">${escapeHTML(r.estado)}</span></h4>
          <p>${contraparte}</p>
        </div>
        <div class="row-actions">
          ${esActiva ? `<a class="join" href="${escapeHTML(salaSegura)}" target="_blank" rel="noopener noreferrer">Entrar a sala →</a>` : ''}
          ${esActiva ? `<button class="btn btn-sm btn-danger" onclick="cancelarReserva(${r.id})">Cancelar</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

async function cancelarReserva(reservaId) {
  if (!confirm('¿Seguro que deseas cancelar esta clase? El horario volverá a quedar disponible.')) return;

  const { error } = await sb
    .from('reservas')
    .update({ estado: 'cancelada' })
    .eq('id', reservaId);

  if (error) return toast('No se pudo cancelar: ' + error.message);

  toast('Reserva cancelada y horario liberado');
  renderClasses();
}function openBook(idx) {
  if (!state.currentUser) {
    toast('Inicia sesión como alumno para reservar 🔐');
    return openAuthModal('login');
  }
  if (state.currentProfile?.rol !== 'alumno') {
    return toast('Solo las cuentas de Alumno pueden reservar clases');
  }

  state.selectedTutor = state.tutorsCache[idx];
  state.selectedHorarioId = null;

  document.getElementById('bkTitle').textContent = 'Reservar con ' + state.selectedTutor.nombre;
  document.getElementById('bkSub').textContent = `${state.selectedTutor.materia_nombre} · $${state.selectedTutor.tarifa} MXN / hora`;

  document.getElementById('bkSlots').innerHTML = state.selectedTutor.horarios.map(h => `
    <button class="chip" onclick="selectSlot(this, ${h.id})">
      ${formatearFecha(h.fecha)} · ${escapeHTML(h.hora.slice(0, 5))}
    </button>
  `).join('');

  document.getElementById('bookModal').classList.add('on');
}

function selectSlot(el, horarioId) {
  document.querySelectorAll('#bkSlots .chip').forEach(c => c.classList.remove('sel'));
  el.classList.add('sel');
  state.selectedHorarioId = horarioId;
}

async function confirmBook() {
  if (!state.selectedHorarioId) return toast('Selecciona un horario primero ⏰');

  const btn = document.getElementById('btnConfirmBook');
  btn.disabled = true;
  btn.textContent = 'Reservando...';

  const sala = 'https://meet.jit.si/EDUTEC-' + Math.random().toString(36).slice(2, 9).toUpperCase();

  const { error } = await sb.from('reservas').insert({
    alumno_id: state.currentUser.id,
    maestro_id: state.selectedTutor.id,
    materia_id: state.selectedTutor.materia_id,
    horario_id: state.selectedHorarioId,
    sala_jitsi: sala,
    estado: 'confirmada'
  });

  btn.disabled = false;
  btn.textContent = 'Confirmar reserva';

  if (error) {
    return toast('Ese horario ya fue tomado o hubo un error. Elige otro.');
  }

  closeM('bookModal');
  toast('¡Clase reservada y guardada! 🎉');
  await renderTutors();
  go('clases');
}

async function renderClasses() {
  const box = document.getElementById('classList');
  if (!state.currentUser) {
    box.innerHTML = `<div class="empty"><p>Inicia sesión para ver tus clases agendadas.</p>
      <button class="btn btn-main" style="margin-top:14px" onclick="openAuthModal('login')">Entrar</button></div>`;
    return;
  }

  box.innerHTML = '<p style="color:#b9c4ea">Cargando tus clases...</p>';

  const { data, error } = await sb
    .from('reservas')
    .select(`
      id, sala_jitsi, estado, creado_en,
      alumno:perfiles!reservas_alumno_id_fkey(nombre),
      maestro:perfiles!reservas_maestro_id_fkey(nombre),
      materias(nombre),
      horarios(fecha, hora)
    `)
    .order('creado_en', { ascending: false });

  if (error || !data?.length) {
    box.innerHTML = `<div class="empty"><div style="font-size:2.8rem">📭</div>
      <p style="margin-top:8px">Aún no tienes clases registradas.</p></div>`;
    return;
  }

  box.innerHTML = data.map(r => {
    const fecha = r.horarios?.fecha ? formatearFecha(r.horarios.fecha) : 'Fecha';
    const hora = r.horarios?.hora ? r.horarios.hora.slice(0, 5) : '--:--';
    const contraparte = state.currentProfile?.rol === 'maestro'
      ? `Alumno: ${escapeHTML(r.alumno?.nombre || 'Estudiante')}`
      : `Asesor: ${escapeHTML(r.maestro?.nombre || 'Tutor')}`;

    const esActiva = r.estado === 'confirmada' || r.estado === 'pendiente';
    const salaSegura = r.sala_jitsi && r.sala_jitsi.startsWith('https://') ? r.sala_jitsi : '#';

    return `
      <div class="row-item">
        <div class="date-box"><span>${escapeHTML(fecha)}</span><b>${escapeHTML(hora)}</b></div>
        <div class="row-info">
          <h4>${escapeHTML(r.materias?.nombre || 'Asesoría')} · <span class="pill ${esActiva ? 'ok' : 'err'}">${escapeHTML(r.estado)}</span></h4>
          <p>${contraparte}</p>
        </div>
        <div class="row-actions">
          ${esActiva ? `<a class="join" href="${escapeHTML(salaSegura)}" target="_blank" rel="noopener noreferrer">Entrar a sala →</a>` : ''}
          ${esActiva ? `<button class="btn btn-sm btn-danger" onclick="cancelarReserva(${r.id})">Cancelar</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

async function cancelarReserva(reservaId) {
  if (!confirm('¿Seguro que deseas cancelar esta clase? El horario volverá a quedar disponible.')) return;

  const { error } = await sb
    .from('reservas')
    .update({ estado: 'cancelada' })
    .eq('id', reservaId);

  if (error) return toast('No se pudo cancelar: ' + error.message);

  toast('Reserva cancelada y horario liberado');
  renderClasses();
}
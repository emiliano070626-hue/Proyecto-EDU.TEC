function openBook(idx) {
  if (!state.currentUser) {
    toast('Inicia sesión como alumno para reservar 🔐');
    return openAuthModal('login');
  }
  if (rolActual() !== 'alumno') return toast('Solo las cuentas de alumno pueden reservar');

  state.selectedTutor = state.tutorsCache[idx];
  state.selectedHorarioId = null;

  document.getElementById('bkTitle').textContent = 'Reservar con ' + state.selectedTutor.nombre;
  document.getElementById('bkSub').textContent = `${state.selectedTutor.materia_nombre} · $${state.selectedTutor.tarifa} MXN / hora`;
  document.getElementById('bkSlots').innerHTML = state.selectedTutor.horarios.map(h => `
    <button class="chip" onclick="selectSlot(this, ${h.id})">
      ${escapeHTML(formatearFecha(h.fecha))} · ${escapeHTML(h.hora.slice(0, 5))}
    </button>`).join('');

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
    console.error(error);
    return toast('Ese horario ya fue tomado o hubo un error. Elige otro.');
  }

  closeM('bookModal');
  toast('¡Clase reservada! 🎉');
  await renderTutors();
  go('clases');
}

async function renderClasses() {
  const box = document.getElementById('classList');
  if (!state.currentUser) {
    box.innerHTML = `<div class="empty"><p>Inicia sesión para ver tus clases.</p>
      <button class="btn btn-main" style="margin-top:14px" onclick="openAuthModal('login')">Entrar</button></div>`;
    return;
  }

  box.innerHTML = '<p style="color:#b9c4ea">Cargando tus clases...</p>';

  const { data, error } = await sb
    .from('reservas')
    .select(`
      id, sala_jitsi, estado, creado_en,
      maestro:perfiles!reservas_maestro_id_fkey(nombre),
      materias(nombre),
      horarios(fecha, hora)
    `)
    .eq('alumno_id', state.currentUser.id)
    .order('creado_en', { ascending: false });

  if (error) console.error(error);

  if (error || !data?.length) {
    box.innerHTML = `<div class="empty"><div style="font-size:2.8rem">📭</div>
      <p style="margin-top:8px">Aún no tienes clases programadas.</p></div>`;
  } else {
    box.innerHTML = data.map(r => {
      const activa = r.estado === 'confirmada' || r.estado === 'pendiente';
      const sala = r.sala_jitsi?.startsWith('https://') ? r.sala_jitsi : '#';
      return `
        <div class="row-item">
          <div class="date-box">
            <span>${escapeHTML(formatearFecha(r.horarios?.fecha))}</span>
            <b>${escapeHTML((r.horarios?.hora || '--:--').slice(0, 5))}</b>
          </div>
          <div class="row-info">
            <h4>${escapeHTML(r.materias?.nombre || 'Asesoría')} · <span class="pill ${activa ? 'ok' : 'err'}">${escapeHTML(r.estado)}</span></h4>
            <p>Asesor: ${escapeHTML(r.maestro?.nombre || 'Tutor')}</p>
          </div>
          <div class="row-actions">
            ${activa ? `<a class="join" href="${escapeHTML(sala)}" target="_blank" rel="noopener noreferrer">Entrar a sala →</a>` : ''}
            ${activa ? `<button class="btn btn-sm btn-danger" onclick="cancelarReserva(${r.id})">Cancelar</button>` : ''}
          </div>
        </div>`;
    }).join('');
  }

  await renderMisCursosEn('misCursosClases');
}

async function cancelarReserva(reservaId) {
  if (!confirm('¿Seguro que deseas cancelar esta clase? El horario volverá a quedar disponible.')) return;

  const { error } = await sb.from('reservas').update({ estado: 'cancelada' }).eq('id', reservaId);
  if (error) return toast('No se pudo cancelar: ' + error.message);

  toast('Reserva cancelada');
  renderClasses();
}
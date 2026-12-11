// ---------- HORARIOS DEL MAESTRO ----------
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
  const { data, error } = await sb
    .from('horarios')
    .select('*')
    .eq('maestro_id', state.currentUser.id)
    .order('fecha', { ascending: true })
    .order('hora', { ascending: true });

  if (error) console.error(error);

  if (!data?.length) {
    box.innerHTML = '<p style="color:#b9c4ea;font-size:.9rem">Aún no has publicado horarios.</p>';
    return;
  }

  box.innerHTML = data.map(h => `
    <div class="row-item" style="padding:12px 16px">
      <div>
        <b>${escapeHTML(formatearFecha(h.fecha))} · ${escapeHTML(h.hora.slice(0, 5))}</b>
        <span class="pill ${h.ocupado ? 'warn' : 'ok'}" style="margin-left:8px">${h.ocupado ? 'Reservado' : 'Libre'}</span>
      </div>
      ${!h.ocupado ? `<button class="btn btn-sm btn-danger" onclick="eliminarHorario(${h.id})">Eliminar</button>` : ''}
    </div>`).join('');
}

async function eliminarHorario(id) {
  const { error } = await sb.from('horarios').delete().eq('id', id);
  if (error) return toast('No se pudo eliminar: ' + error.message);
  toast('Horario eliminado');
  cargarHorariosMaestro();
}

// ---------- ESTUDIANTES DEL MAESTRO ----------
async function cargarEstudiantes() {
  const box = document.getElementById('listaEstudiantes');
  box.innerHTML = '<p style="color:#b9c4ea">Cargando estudiantes...</p>';

  const { data, error } = await sb
    .from('reservas')
    .select(`
      id, estado, sala_jitsi,
      alumno:perfiles!reservas_alumno_id_fkey(nombre, correo),
      materias(nombre),
      horarios(fecha, hora)
    `)
    .eq('maestro_id', state.currentUser.id)
    .neq('estado', 'cancelada')
    .order('creado_en', { ascending: false });

  if (error) console.error(error);

  if (error || !data?.length) {
    box.innerHTML = `<div class="empty"><div style="font-size:2.6rem">👩‍🎓</div>
      <p style="margin-top:8px">Aún no tienes estudiantes con clase programada.</p></div>`;
    return;
  }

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
          <h4>${escapeHTML(r.alumno?.nombre || 'Estudiante')} · <span class="pill ${activa ? 'ok' : 'err'}">${escapeHTML(r.estado)}</span></h4>
          <p>${escapeHTML(r.materias?.nombre || 'Matemáticas')} · ${escapeHTML(r.alumno?.correo || '')}</p>
        </div>
        <div class="row-actions">
          ${activa ? `<a class="join" href="${escapeHTML(sala)}" target="_blank" rel="noopener noreferrer">Entrar a sala →</a>` : ''}
        </div>
      </div>`;
  }).join('');
}
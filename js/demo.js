// ==========================================
// MODO DEMO TEMPORAL (solo visual, sin base de datos)
// Quitar este archivo y su <script> antes de publicar.
// Cuando NO es demo, se usan las funciones reales.
// ==========================================

state.demo = false;

// Guardamos las funciones reales para usarlas cuando no es demo
const _real = {
  renderTutors,
  confirmBook,
  renderClasses,
  cancelarReserva,
  renderCursos,
  inscribirse,
  salirDeCurso,
  abrirCurso,
  renderMisCursosEn,
  renderPerfilMaestro,
  cargarHorariosMaestro,
  agregarHorario,
  eliminarHorario,
  cargarEstudiantes,
  cerrarSesion
};
const _cargarSesionReal = cargarSesionUsuario;

// Datos de muestra
const DEMO = {
  materias: [
    { id: 1, nombre: 'Matemáticas', activa: true },
    { id: 2, nombre: 'Física', activa: false },
    { id: 3, nombre: 'Química', activa: false }
  ],
  tutores: [
    {
      id: 'demo-t1', nombre: 'Ana Sofía R.', materia_id: 1, materia_nombre: 'Matemáticas',
      biografia: 'Especialista en álgebra y funciones. 4 años de experiencia.', tarifa: 150,
      horarios: [
        { id: 101, fecha: '2026-12-14', hora: '16:00:00', ocupado: false },
        { id: 102, fecha: '2026-12-15', hora: '18:00:00', ocupado: false }
      ]
    },
    {
      id: 'demo-t2', nombre: 'Carlos M.', materia_id: 1, materia_nombre: 'Matemáticas',
      biografia: 'Trigonometría y cálculo. Explica con dibujos en la pizarra.', tarifa: 170,
      horarios: [
        { id: 103, fecha: '2026-12-16', hora: '19:00:00', ocupado: false }
      ]
    }
  ],
  cursos: [
    {
      id: 1, titulo: 'Álgebra básica para prepa', materia: 'Matemáticas',
      descripcion: 'Expresiones algebraicas, ecuaciones lineales y sistemas.',
      lecciones: [
        { titulo: 'Lección 1: Expresiones algebraicas', cuerpo: 'Una expresión algebraica combina números, letras y operaciones. Por ejemplo, en 3x + 5, 3x es el término variable y 5 es el término constante.' },
        { titulo: 'Lección 2: Ecuaciones lineales', cuerpo: 'Resolver una ecuación es encontrar el valor de la incógnita que la hace verdadera. En 2x + 4 = 10: resta 4 de ambos lados (2x = 6) y divide entre 2 (x = 3).' }
      ]
    },
    {
      id: 2, titulo: 'Funciones y gráficas', materia: 'Matemáticas',
      descripcion: 'Funciones lineales, cuadráticas y exponenciales.',
      lecciones: [
        { titulo: 'Lección 1: Función lineal', cuerpo: 'Una función lineal tiene la forma f(x) = mx + b. La m es la pendiente y b es el punto donde la gráfica cruza el eje y.' }
      ]
    },
    {
      id: 3, titulo: 'Trigonometría básica', materia: 'Matemáticas',
      descripcion: 'Razones trigonométricas y triángulos rectángulos.',
      lecciones: [
        { titulo: 'Lección 1: Seno, coseno y tangente', cuerpo: 'En un triángulo rectángulo: seno = cateto opuesto / hipotenusa; coseno = cateto adyacente / hipotenusa; tangente = cateto opuesto / cateto adyacente.' }
      ]
    }
  ],
  inscritos: new Set([1]),
  reservas: [
    { id: 1, materia: 'Matemáticas', maestro: 'Ana Sofía R.', fecha: '2026-12-14', hora: '16:00:00', estado: 'confirmada', sala: 'https://meet.jit.si/EDUTEC-DEMO01' }
  ],
  horariosMaestro: [
    { id: 201, fecha: '2026-12-14', hora: '16:00:00', ocupado: true },
    { id: 202, fecha: '2026-12-17', hora: '17:00:00', ocupado: false }
  ],
  estudiantes: [
    { alumno: 'Luis Hernández', correo: 'luis@demo.local', materia: 'Matemáticas', fecha: '2026-12-14', hora: '16:00:00', estado: 'confirmada', sala: 'https://meet.jit.si/EDUTEC-DEMO01' }
  ]
};

// ---------- ENTRADA Y SALIDA DEL MODO DEMO ----------
function entrarModoDemo(rol) {
  try {
    rol = rol === 'maestro' ? 'maestro' : 'alumno';

    state.demo = true;
    state.materiasList = DEMO.materias;
    state.currentUser = { id: 'demo-' + rol };
    state.currentProfile = {
      id: 'demo-' + rol,
      nombre: rol === 'maestro' ? 'Demo Maestro' : 'Demo Alumno',
      correo: rol + '@demo.local',
      rol: rol,
      plan: 'free',
      verificado: true,
      documento_url: null
    };

    const filtro = document.getElementById('filtroMateria');
    if (filtro) {
      filtro.innerHTML = '<option value="all">Todas las materias</option>' +
        DEMO.materias.filter(m => m.activa)
          .map(m => `<option value="${m.id}">${escapeHTML(m.nombre)}</option>`).join('');
    }

    actualizarUIUsuario();
    closeM('loginModal');
    toast('Modo demo: ' + (rol === 'maestro' ? 'maestro' : 'alumno') + ' 👀');
    go(rol === 'maestro' ? 'horarios' : 'asesores');
  } catch (err) {
    console.error('Error en modo demo:', err);
    toast('Error en modo demo: ' + err.message);
  }
}

// Si entra una cuenta real, se desactiva el demo
async function cargarSesionUsuario(user) {
  state.demo = false;
  return _cargarSesionReal(user);
}

async function cerrarSesion() {
  if (!state.demo) return _real.cerrarSesion();
  state.demo = false;
  state.currentUser = null;
  state.currentProfile = null;
  await cargarMaterias();
  actualizarUIUsuario();
  toast('Saliste del modo demo 👋');
  go('inicio');
}

// ---------- ALUMNO: ASESORES ----------
async function renderTutors() {
  if (!state.demo) return _real.renderTutors();

  const grid = document.getElementById('tutorGrid');
  const filtro = document.getElementById('filtroMateria').value;

  state.tutorsCache = DEMO.tutores
    .filter(t => filtro === 'all' || String(t.materia_id) === filtro)
    .map(t => ({ ...t, horarios: t.horarios.filter(h => !h.ocupado) }));

  if (!state.tutorsCache.length) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div style="font-size:2.6rem">🎓</div><p>Sin asesores en esta materia (demo).</p></div>`;
    return;
  }

  const colores = ['#5B2C9F', '#0070C0', '#B31166', '#1E88E5'];
  grid.innerHTML = state.tutorsCache.map((t, idx) => `
    <div class="card tutor">
      <div class="avatar" style="background:linear-gradient(135deg,${colores[idx % 4]},#1E88E5)">${escapeHTML(t.nombre.charAt(0))}</div>
      <h3>${escapeHTML(t.nombre)}</h3>
      <p>${escapeHTML(t.biografia)}</p>
      <div class="online">${t.horarios.length} horario(s) disponible(s)</div>
      <div class="price">$${escapeHTML(t.tarifa)}<small> / hora</small></div>
      <span class="tag">${escapeHTML(t.materia_nombre)}</span>
      <button class="btn btn-main" style="margin-top:8px" onclick="openBook(${idx})" ${t.horarios.length ? '' : 'disabled'}>
        ${t.horarios.length ? 'Ver horarios y reservar' : 'Sin horarios libres'}
      </button>
    </div>`).join('');
}

async function confirmBook() {
  if (!state.demo) return _real.confirmBook();
  if (!state.selectedHorarioId) return toast('Selecciona un horario primero ⏰');

  const tutorReal = DEMO.tutores.find(t => t.id === state.selectedTutor.id);
  const horario = tutorReal.horarios.find(h => h.id === state.selectedHorarioId);
  horario.ocupado = true;

  DEMO.reservas.unshift({
    id: Date.now(),
    materia: state.selectedTutor.materia_nombre,
    maestro: state.selectedTutor.nombre,
    fecha: horario.fecha,
    hora: horario.hora,
    estado: 'confirmada',
    sala: 'https://meet.jit.si/EDUTEC-DEMO' + Math.random().toString(36).slice(2, 7).toUpperCase()
  });

  closeM('bookModal');
  toast('¡Clase reservada (demo)! 🎉');
  await renderTutors();
  go('clases');
}

// ---------- ALUMNO: CLASES PROGRAMADAS ----------
function filaClase(r) {
  const activa = r.estado === 'confirmada' || r.estado === 'pendiente';
  return `
    <div class="row-item">
      <div class="date-box">
        <span>${escapeHTML(formatearFecha(r.fecha))}</span>
        <b>${escapeHTML(r.hora.slice(0, 5))}</b>
      </div>
      <div class="row-info">
        <h4>${escapeHTML(r.materia)} · <span class="pill ${activa ? 'ok' : 'err'}">${escapeHTML(r.estado)}</span></h4>
        <p>Asesor: ${escapeHTML(r.maestro)}</p>
      </div>
      <div class="row-actions">
        ${activa ? `<a class="join" href="${escapeHTML(r.sala)}" target="_blank" rel="noopener noreferrer">Entrar a sala →</a>` : ''}
        ${activa ? `<button class="btn btn-sm btn-danger" onclick="cancelarReserva(${r.id})">Cancelar</button>` : ''}
      </div>
    </div>`;
}

async function renderClasses() {
  if (!state.demo) return _real.renderClasses();
  const box = document.getElementById('classList');
  box.innerHTML = DEMO.reservas.length
    ? DEMO.reservas.map(filaClase).join('')
    : `<div class="empty"><div style="font-size:2.8rem">📭</div><p style="margin-top:8px">Aún no tienes clases programadas.</p></div>`;
  await renderMisCursosEn('misCursosClases');
}

async function cancelarReserva(id) {
  if (!state.demo) return _real.cancelarReserva(id);
  if (!confirm('¿Seguro que deseas cancelar esta clase? (demo)')) return;
  const r = DEMO.reservas.find(x => x.id === id);
  if (r) r.estado = 'cancelada';
  toast('Reserva cancelada (demo)');
  renderClasses();
}

// ---------- ALUMNO: CURSOS ----------
async function renderCursos() {
  if (!state.demo) return _real.renderCursos();
  const grid = document.getElementById('cursosGrid');
  grid.innerHTML = DEMO.cursos.map(c => {
    const inscrito = DEMO.inscritos.has(c.id);
    return `
      <div class="card">
        <div class="ico g1">📘</div>
        <h3>${escapeHTML(c.titulo)}</h3>
        <p>${escapeHTML(c.descripcion)}</p>
        <span class="tag">${escapeHTML(c.materia)}</span>
        <div style="margin-top:16px">
          ${inscrito
            ? `<button class="btn btn-main" onclick="abrirCurso(${c.id})">Entrar al curso →</button>`
            : `<button class="btn btn-ghost" onclick="inscribirse(${c.id})">Inscribirme</button>`}
        </div>
      </div>`;
  }).join('');
}

async function inscribirse(id) {
  if (!state.demo) return _real.inscribirse(id);
  DEMO.inscritos.add(id);
  toast('¡Inscrito! (demo) 📚');
  renderCursos();
}

async function salirDeCurso(id) {
  if (!state.demo) return _real.salirDeCurso(id);
  if (!confirm('¿Seguro que quieres salir de este curso?')) return;
  DEMO.inscritos.delete(id);
  toast('Saliste del curso (demo)');
  renderMisCursosEn('misCursosClases');
  renderMisCursosEn('perfilCursos');
}

async function abrirCurso(id) {
  if (!state.demo) return _real.abrirCurso(id);
  if (!DEMO.inscritos.has(id) && rolActual() !== 'admin') {
    return toast('Inscríbete al curso para ver su contenido 📚');
  }
  const c = DEMO.cursos.find(x => x.id === id);
  document.getElementById('cursoSheet').innerHTML = `
    <button class="x" onclick="closeM('cursoModal')">×</button>
    <h3>${escapeHTML(c.titulo)}</h3>
    <p class="sec-sub" style="margin-bottom:16px">${escapeHTML(c.descripcion)}</p>
    ${c.lecciones.map(l => `
      <div class="lesson">
        <h4>${escapeHTML(l.titulo)}</h4>
        <div class="lesson-body">${escapeHTML(l.cuerpo)}</div>
      </div>`).join('')}`;
  document.getElementById('cursoModal').classList.add('on');
}

async function renderMisCursosEn(containerId) {
  if (!state.demo) return _real.renderMisCursosEn(containerId);
  const box = document.getElementById(containerId);
  if (!box) return;

  const items = DEMO.cursos.filter(c => DEMO.inscritos.has(c.id));
  if (!items.length) {
    box.innerHTML = `<div class="empty"><p>Aún no te has inscrito a ningún curso.
      <b style="color:var(--lav);cursor:pointer" onclick="go('cursos')">Ver cursos →</b></p></div>`;
    return;
  }

  box.innerHTML = items.map(c => `
    <div class="row-item">
      <div class="date-box"><span>Curso</span><b>📘</b></div>
      <div class="row-info">
        <h4>${escapeHTML(c.titulo)}</h4>
        <p>${escapeHTML(c.materia)}</p>
      </div>
      <div class="row-actions">
        <button class="btn btn-sm btn-main" onclick="abrirCurso(${c.id})">Entrar →</button>
        <button class="btn btn-sm btn-danger" onclick="salirDeCurso(${c.id})">Salir</button>
      </div>
    </div>`).join('');
}

// ---------- MAESTRO: PERFIL ----------
async function renderPerfilMaestro() {
  if (!state.demo) return _real.renderPerfilMaestro();
  document.getElementById('perfilExtra').innerHTML = `
    <div class="two-col">
      <div class="card">
        <h3>Datos de asesor</h3>
        <label>Materia que impartes</label>
        <select disabled><option>Matemáticas</option></select>
        <label>Tarifa por hora ($ MXN)</label>
        <input value="150" disabled>
        <label>Biografía corta</label>
        <textarea rows="3" disabled>Asesor de matemáticas (demo).</textarea>
        <p class="note">En modo demo no se guardan cambios.</p>
      </div>
      <div class="card">
        <h3>Verificación</h3>
        <p>En el modo real, aquí subes tu cédula o constancia para aprobación.</p>
        <p class="note">Estado demo: <span class="pill ok">✓ Verificado</span></p>
      </div>
    </div>`;
}

// ---------- MAESTRO: HORARIOS ----------
async function cargarHorariosMaestro() {
  if (!state.demo) return _real.cargarHorariosMaestro();
  const box = document.getElementById('listaHorariosMaestro');
  const lista = [...DEMO.horariosMaestro].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

  box.innerHTML = lista.length
    ? lista.map(h => `
      <div class="row-item" style="padding:12px 16px">
        <div>
          <b>${escapeHTML(formatearFecha(h.fecha))} · ${escapeHTML(h.hora.slice(0, 5))}</b>
          <span class="pill ${h.ocupado ? 'warn' : 'ok'}" style="margin-left:8px">${h.ocupado ? 'Reservado' : 'Libre'}</span>
        </div>
        ${!h.ocupado ? `<button class="btn btn-sm btn-danger" onclick="eliminarHorario(${h.id})">Eliminar</button>` : ''}
      </div>`).join('')
    : '<p style="color:#b9c4ea;font-size:.9rem">Aún no has publicado horarios.</p>';
}

async function agregarHorario() {
  if (!state.demo) return _real.agregarHorario();
  const fecha = document.getElementById('hFecha').value;
  const hora = document.getElementById('hHora').value;
  if (!fecha || !hora) return toast('Selecciona fecha y hora');

  const horaCompleta = hora.length === 5 ? hora + ':00' : hora;
  if (DEMO.horariosMaestro.some(h => h.fecha === fecha && h.hora === horaCompleta)) {
    return toast('Ya tienes ese horario publicado');
  }
  DEMO.horariosMaestro.push({ id: Date.now(), fecha, hora: horaCompleta, ocupado: false });
  toast('Horario publicado (demo) 📅');
  cargarHorariosMaestro();
}

async function eliminarHorario(id) {
  if (!state.demo) return _real.eliminarHorario(id);
  DEMO.horariosMaestro = DEMO.horariosMaestro.filter(h => h.id !== id);
  toast('Horario eliminado (demo)');
  cargarHorariosMaestro();
}

// ---------- MAESTRO: ESTUDIANTES ----------
async function cargarEstudiantes() {
  if (!state.demo) return _real.cargarEstudiantes();
  const box = document.getElementById('listaEstudiantes');
  box.innerHTML = DEMO.estudiantes.map(r => `
    <div class="row-item">
      <div class="date-box">
        <span>${escapeHTML(formatearFecha(r.fecha))}</span>
        <b>${escapeHTML(r.hora.slice(0, 5))}</b>
      </div>
      <div class="row-info">
        <h4>${escapeHTML(r.alumno)} · <span class="pill ok">${escapeHTML(r.estado)}</span></h4>
        <p>${escapeHTML(r.materia)} · ${escapeHTML(r.correo)}</p>
      </div>
      <div class="row-actions">
        <a class="join" href="${escapeHTML(r.sala)}" target="_blank" rel="noopener noreferrer">Entrar a sala →</a>
      </div>
    </div>`).join('');
}
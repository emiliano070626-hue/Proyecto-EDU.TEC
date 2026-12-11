let regStep = 1;
let planElegido = 'free';

// Precios y descripciones: completar cuando los definas
const PLANES = [
  { id: 'free', nombre: 'Free', precio: 'Gratis', desc: 'Por definir' },
  { id: 'rivers', nombre: 'Rivers', precio: '$129', desc: 'Por definir' },
  { id: 'reversmax', nombre: 'Reversmax', precio: '$249', desc: 'Por definir' }
];

function rolActual() {
  return state.currentProfile?.rol || 'guest';
}

function actualizarNav() {
  const rol = rolActual();
  document.querySelectorAll('[data-rol]').forEach(el => {
    const roles = el.dataset.rol.split(' ');
    el.style.display = (roles.includes('all') || roles.includes(rol)) ? '' : 'none';
  });
}

function actualizarUIUsuario() {
  const btn = document.getElementById('authBtn');
  btn.textContent = state.currentProfile
    ? `Salir (${state.currentProfile.nombre.split(' ')[0]})`
    : 'Entrar';
  actualizarNav();
}

async function cargarSesionUsuario(user) {
  state.currentUser = user;
  const { data, error } = await sb
    .from('perfiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) console.error('Error cargando perfil:', error);
  state.currentProfile = data || null;
  actualizarUIUsuario();
  return state.currentProfile;
}

function handleAuthBtn() {
  if (state.currentUser) cerrarSesion();
  else openAuthModal('login');
}

async function cerrarSesion() {
  await sb.auth.signOut();
  state.currentUser = null;
  state.currentProfile = null;
  actualizarUIUsuario();
  toast('Sesión cerrada 👋');
  go('inicio');
}

function openAuthModal(mode = 'login') {
  switchAuthTab(mode);
  document.getElementById('loginModal').classList.add('on');
}

function switchAuthTab(mode) {
  state.authMode = mode;
  document.getElementById('tabLogin').classList.toggle('on', mode === 'login');
  document.getElementById('tabReg').classList.toggle('on', mode === 'register');
  mostrarPaso(1);
}

// Solo los alumnos eligen plan. Los maestros los paga la plataforma.
function esRegistroAlumno() {
  return state.authMode === 'register' && document.getElementById('aRole').value === 'alumno';
}

function mostrarPaso(paso) {
  regStep = paso;
  const reg = state.authMode === 'register';
  const pasoPlan = reg && paso === 2 && esRegistroAlumno();

  document.getElementById('regFields').style.display = reg && paso === 1 ? 'block' : 'none';
  document.getElementById('credFields').style.display = paso === 1 ? 'block' : 'none';
  document.getElementById('planFields').style.display = pasoPlan ? 'block' : 'none';
  if (pasoPlan) renderPlanes();

  document.getElementById('btnSubmitAuth').textContent = textoBoton();
}

function textoBoton() {
  if (state.authMode === 'login') return 'Entrar';
  if (regStep === 1 && esRegistroAlumno()) return 'Continuar';
  return 'Crear cuenta';
}

function volverPaso1() {
  mostrarPaso(1);
}

function renderPlanes() {
  document.getElementById('planesBox').innerHTML = PLANES.map(p => `
    <button type="button" class="plan-card ${p.id === planElegido ? 'sel' : ''}" onclick="elegirPlan('${p.id}')">
      <b>${p.nombre}</b>
      <span>${p.precio}</span>
      <small>${p.desc}</small>
    </button>`).join('');
}

function elegirPlan(id) {
  planElegido = id;
  renderPlanes();
}

async function submitAuth() {
  const email = document.getElementById('aEmail').value.trim();
  const password = document.getElementById('aPass').value;
  const btn = document.getElementById('btnSubmitAuth');

  if (!email || password.length < 6) {
    return toast('Ingresa un correo válido y contraseña de al menos 6 caracteres');
  }

  if (state.authMode === 'register' && !document.getElementById('aName').value.trim()) {
    return toast('Escribe tu nombre completo');
  }

  // Alumno en paso 1: pasar a elegir plan
  if (state.authMode === 'register' && regStep === 1 && esRegistroAlumno()) {
    return mostrarPaso(2);
  }

  btn.disabled = true;
  btn.textContent = 'Procesando...';

  try {
    if (state.authMode === 'register') await registrar(email, password);
    else await iniciarSesion(email, password);
  } catch (err) {
    toast(err.message || 'Error de autenticación');
  } finally {
    btn.disabled = false;
    btn.textContent = textoBoton();
  }
}

async function registrar(email, password) {
  const nombre = document.getElementById('aName').value.trim();
  const rol = document.getElementById('aRole').value;
  const plan = rol === 'alumno' ? planElegido : 'free';

  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { nombre, rol, plan } }
  });
  if (error) throw error;

  closeM('loginModal');
  if (!data.session) return toast('Revisa tu correo para confirmar tu cuenta 📩');

  await cargarSesionUsuario(data.user);
  if (!state.currentProfile) {
    throw new Error('La cuenta se creó, pero no se encontró el perfil. Revisa el trigger en Supabase.');
  }

  toast(rol === 'maestro'
    ? '¡Cuenta creada! Completa tu perfil de asesor 📋'
    : '¡Bienvenido a EDU.TEC! 🎉');
  go(rol === 'maestro' ? 'perfil' : 'asesores');
}

async function iniciarSesion(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;

  await cargarSesionUsuario(data.user);
  if (!state.currentProfile) {
    throw new Error('No encontramos tu perfil. Revisa que exista una fila en la tabla perfiles.');
  }

  closeM('loginModal');
  toast(`Hola de nuevo, ${state.currentProfile.nombre.split(' ')[0]} 👋`);
  irAInicioDeRol();
}

function irAInicioDeRol() {
  const destino = { alumno: 'asesores', maestro: 'horarios', admin: 'panel-admin' }[rolActual()] || 'inicio';
  go(destino);
}
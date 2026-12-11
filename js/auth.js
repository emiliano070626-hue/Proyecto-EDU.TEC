const PLANES = [
  { id: 'free', nombre: 'Free', precio: 'Gratis', desc: 'Por definir' },
  { id: 'rivers', nombre: 'Rivers', precio: 'Por definir', desc: 'Por definir' },
  { id: 'reversmax', nombre: 'Reversmax', precio: 'Por definir', desc: 'Por definir' }
];
let planElegido = 'free';

// ---------- SESIÓN Y ROLES ----------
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

function actualizarUIUsuario() {
  const btn = document.getElementById('authBtn');
  btn.textContent = state.currentProfile
    ? `Salir (${state.currentProfile.nombre.split(' ')[0]})`
    : 'Entrar';

  const rol = rolActual();
  document.querySelectorAll('[data-rol]').forEach(el => {
    const roles = el.dataset.rol.split(' ');
    el.style.display = roles.includes(rol) ? '' : 'none';
  });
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

// ---------- MODAL ----------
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

// Paso 1: nombre/rol (registro), correo y contraseña
// Paso 2: plan (solo alumnos en registro)
function esRegistroAlumno() {
  return state.authMode === 'register' && document.getElementById('aRole').value === 'alumno';
}

function mostrarPaso(paso) {
  const reg = state.authMode === 'register';
  const pasoPlan = reg && paso === 2 && esRegistroAlumno();

  document.getElementById('regFields').style.display = reg && paso === 1 ? 'block' : 'none';
  document.getElementById('credFields').style.display = paso === 1 ? 'block' : 'none';
  document.getElementById('planFields').style.display = pasoPlan ? 'block' : 'none';
  if (pasoPlan) renderPlanes();

  document.getElementById('btnSubmitAuth').textContent = textoBoton(paso);
}

function textoBoton(paso = 1) {
  if (state.authMode === 'login') return 'Entrar';
  if (paso === 1 && esRegistroAlumno()) return 'Continuar';
  return 'Crear cuenta';
}

function renderPlanes() {
  document.getElementById('planesBox').innerHTML = PLANES.map(p => `
    <button type="button" class="plan-card ${p.id === planElegido ? 'sel' : ''}" onclick="elegirPlan('${p.id}')">
      <b>${escapeHTML(p.nombre)}</b>
      <span>${escapeHTML(p.precio)}</span>
      <small>${escapeHTML(p.desc)}</small>
    </button>`).join('');
}

function elegirPlan(id) {
  planElegido = id;
  renderPlanes();
}

// ---------- ENVÍO ----------
async function submitAuth() {
  const email = document.getElementById('aEmail').value.trim();
  const password = document.getElementById('aPass').value;
  const btn = document.getElementById('btnSubmitAuth');
  const enPasoPlan = document.getElementById('planFields').style.display === 'block';

  if (state.authMode === 'register' && !enPasoPlan) {
    if (!document.getElementById('aName').value.trim()) return toast('Escribe tu nombre completo');
  }
  if (!email || password.length < 6) {
    return toast('Ingresa un correo válido y contraseña de al menos 6 caracteres');
  }

  // Alumno en registro: primero pasa a elegir plan
  if (state.authMode === 'register' && !enPasoPlan && esRegistroAlumno()) {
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
    btn.textContent = textoBoton(enPasoPlan ? 2 : 1);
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

  if (!data.session) {
    toast('Cuenta creada. Ahora inicia sesión 📩');
    return;
  }

  await cargarSesionUsuario(data.user);
  if (!state.currentProfile) throw new Error('No se encontró tu perfil. Revisa el trigger en Supabase.');

  toast(rol === 'maestro' ? '¡Cuenta creada! Completa tu perfil de asesor 📋' : '¡Bienvenido a EDU.TEC! 🎉');
  irAInicioDeRol();
}

async function iniciarSesion(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;

  await cargarSesionUsuario(data.user);
  if (!state.currentProfile) throw new Error('No encontramos tu perfil. Revisa la tabla perfiles en Supabase.');

  closeM('loginModal');
  toast(`Hola de nuevo, ${state.currentProfile.nombre.split(' ')[0]} 👋`);
  irAInicioDeRol();
}

function irAInicioDeRol() {
  const destino = { alumno: 'asesores', maestro: 'horarios', admin: 'panel-admin' }[rolActual()] || 'inicio';
  go(destino);
}
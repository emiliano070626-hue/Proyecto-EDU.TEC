async function cargarSesionUsuario(user) {
  state.currentUser = user;
  const { data, error } = await sb
    .from('perfiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!error && data) {
    state.currentProfile = data;
    actualizarUIUsuario();
  }
}

function actualizarUIUsuario() {
  const btn = document.getElementById('authBtn');
  const navMaestro = document.getElementById('navMaestro');
  const navAdmin = document.getElementById('navAdmin');

  if (!state.currentProfile) {
    btn.textContent = 'Entrar';
    navMaestro.style.display = 'none';
    navAdmin.style.display = 'none';
    return;
  }

  const primerNombre = state.currentProfile.nombre.split(' ')[0];
  btn.textContent = `Salir (${primerNombre})`;

  navMaestro.style.display = state.currentProfile.rol === 'maestro' ? 'inline-block' : 'none';
  navAdmin.style.display = state.currentProfile.rol === 'admin' ? 'inline-block' : 'none';
}

function handleAuthBtn() {
  if (state.currentUser) {
    cerrarSesion();
  } else {
    openAuthModal('login');
  }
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
  document.getElementById('regFields').style.display = mode === 'register' ? 'block' : 'none';
  document.getElementById('btnSubmitAuth').textContent = mode === 'login' ? 'Entrar' : 'Crear cuenta';
}

async function submitAuth() {
  const email = document.getElementById('aEmail').value.trim();
  const password = document.getElementById('aPass').value;
  const btn = document.getElementById('btnSubmitAuth');

  if (!email || password.length < 6) {
    return toast('Ingresa un correo válido y contraseña de al menos 6 caracteres');
  }

  btn.disabled = true;
  btn.textContent = 'Procesando...';

  try {
    if (state.authMode === 'register') {
      const nombre = document.getElementById('aName').value.trim();
      const rol = document.getElementById('aRole').value;
      if (!nombre) throw new Error('Escribe tu nombre completo');

      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { nombre, rol } }
      });
      if (error) throw error;

      if (data.user) {
        await new Promise(r => setTimeout(r, 500));
        await cargarSesionUsuario(data.user);
      }

      closeM('loginModal');
      toast(rol === 'maestro'
        ? '¡Cuenta creada! Sube tu constancia en Panel Maestro 📋'
        : '¡Bienvenido a EDU.TEC! 🎉');

      if (rol === 'maestro') go('panel-maestro');
      else go('asesores');

    } else {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;

      await cargarSesionUsuario(data.user);
      closeM('loginModal');
      toast(`Hola de nuevo, ${state.currentProfile?.nombre?.split(' ')[0] || ''} 👋`);

      if (state.currentProfile?.rol === 'maestro') go('panel-maestro');
      else if (state.currentProfile?.rol === 'admin') go('panel-admin');
      else go('asesores');
    }
  } catch (err) {
    toast(err.message || 'Error de autenticación');
  } finally {
    btn.disabled = false;
    btn.textContent = state.authMode === 'login' ? 'Entrar' : 'Crear cuenta';
  }
}
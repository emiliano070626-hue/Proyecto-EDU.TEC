const SUPABASE_URL = 'https://qxckcrksoariepumrllj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_WX2uwNLsPCg4qlTNoXw0rQ_vR_AjOzv';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const state = {
  currentUser: null,
  currentProfile: null,
  materiasList: [],
  tutorsCache: [],
  selectedTutor: null,
  selectedHorarioId: null,
  authMode: 'login'
};

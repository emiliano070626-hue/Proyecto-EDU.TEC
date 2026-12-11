const QS = [
  { q: 'Cuando te trabas con una tarea fuera de clase, ¿a qué recurres?', o: ['Profesores en su tiempo libre', 'Asesores particulares', 'Videos en internet', 'Compañeros de clase'] },
  { q: '¿Qué materia te cuesta más trabajo?', o: ['Matemáticas', 'Física', 'Química', 'Otra'] },
  { q: '¿Cuándo buscas ayuda con más frecuencia?', o: ['Tardes (16–20 h)', 'Noches (20–22 h)', 'Antes de exámenes', 'Fines de semana'] },
  { q: '¿Cuánto pagarías por una hora de asesoría?', o: ['Menos de $100', '$100 – $150', '$150 – $200', 'Más de $200'] }
];

let surveyStarted = false;
let qi = 0;

function startSurvey() {
  surveyStarted = true;
  qi = 0;
  drawQ();
}

function drawQ() {
  const prog = document.getElementById('prog');
  const box = document.getElementById('surveyBox');
  if (!prog || !box) return;

  prog.style.width = (qi / QS.length * 100) + '%';

  if (qi >= QS.length) {
    prog.style.width = '100%';
    box.innerHTML = `
      <div style="text-align:center;padding:20px">
        <div style="font-size:4rem">🎓</div>
        <h3 class="sec-title" style="font-size:2rem">¡Gracias por responder!</h3>
        <p class="sec-sub" style="margin:10px auto">Tus respuestas ayudarán a mejorar EDU.TEC.</p>
        <button class="btn btn-main" onclick="startSurvey()">Responder otra vez</button>
      </div>`;
    return;
  }

  const q = QS[qi];
  box.innerHTML = `
    <p style="color:var(--lav);font-weight:800;margin-bottom:8px">Pregunta ${qi + 1} de ${QS.length}</p>
    <h3 style="font-size:1.55rem;margin-bottom:10px">${escapeHTML(q.q)}</h3>
    ${q.o.map(o => `<button class="opt" onclick="qi++;drawQ()">${escapeHTML(o)}</button>`).join('')}`;
}


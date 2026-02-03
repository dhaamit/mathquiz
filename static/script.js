const questionEl = document.getElementById('question');
const answerEl = document.getElementById('answer');
const submitBtn = document.getElementById('submitBtn');
// start button was removed; use question click to start
let isRunning = false;
const feedbackEl = document.getElementById('feedback');
const scoreEl = document.getElementById('score');
const countEl = document.getElementById('count');
const levelInput = document.getElementById('level');
const levelVal = document.getElementById('levelVal');

let currentQuestion = null;

levelInput.addEventListener('input', ()=> { if(levelVal) levelVal.textContent = levelInput.value; updateDistribution(); });

async function fetchQuestion(reset=false){
  feedbackEl.textContent = '';
  answerEl.value = '';
  // If reset (Start pressed), tell server to reset and set desired level. Otherwise let server manage progression.
  let url = '/api/question';
  if(reset){
    url += `?level=${encodeURIComponent(levelInput.value)}&reset=1`;
  }
  const res = await fetch(url);
  const q = await res.json();
  currentQuestion = q;
  // Update UI from server-authoritative values
  questionEl.textContent = `${q.a} ${q.symbol} ${q.b} = ?`;
  scoreEl.textContent = q.score;
  countEl.textContent = q.count;
  levelInput.value = q.level;
  if(levelVal) levelVal.textContent = q.level;
  updateDistribution();
}

function computeDistribution(level){
  level = Math.max(1, parseInt(level)||1);
  let dist = { '+':0, '-':0, '*':0, '/':0 };
  if(level <= 5){
    dist['+'] = 0.6; dist['-'] = 0.4;
  } else if(level <= 10){
    // roughly match backend progression
    let add_w = Math.max(0.2, 0.5 - 0.06 * (level - 6));
    let sub_w = Math.max(0.1, 0.3 - 0.03 * (level - 6));
    let mul_w = Math.max(0.0, 1.0 - add_w - sub_w);
    dist['+']=add_w; dist['-']=sub_w; dist['*']=mul_w;
  } else {
    let add_w = Math.max(0.1, 0.4 - 0.01 * (level - 11));
    let sub_w = Math.max(0.05, 0.25 - 0.01 * (level - 11));
    let mul_w = 0.3;
    let div_w = Math.max(0.05, 1.0 - (add_w + sub_w + mul_w));
    dist['+']=add_w; dist['-']=sub_w; dist['*']=mul_w; dist['/']=div_w;
  }
  // convert to percentages
  for(const k in dist) dist[k] = Math.round(dist[k]*100);
  return dist;
}

function updateDistribution(){
  const lvl = levelInput.value || 1;
  const d = computeDistribution(lvl);
  // update the small Level Objectives box if present
  const obj = document.getElementById('objContent');
  if(obj){
    obj.innerHTML = `Addition: ${d['+']}%<br>Subtraction: ${d['-']}%<br>Multiplication: ${d['*']}%<br>Division: ${d['/']}%`;
  }
  // update short objective line
  const objLine = document.getElementById('objLine');
  if(objLine){
    let text = '';
    if(lvl <= 5) text = 'Focus: Addition and Subtraction at this level.';
    else if(lvl <= 10) text = 'Goal: Mix of Addition/Subtraction and growing Multiplication practice.';
    else text = 'Goal: Multiplication and Division practice with larger numbers.';
    objLine.textContent = text;
  }
  // if distribution element exists (older UI), update it — otherwise skip
  if(typeof distributionEl !== 'undefined' && distributionEl){
    distributionEl.textContent = `Operations: Addition ${d['+']}% — Subtraction ${d['-']}% — Multiplication ${d['*']}% — Division ${d['/']}%`;
  }
}
const distributionEl = document.getElementById('distribution');
updateDistribution();

// clicking the question area starts the quiz when not already running
questionEl.addEventListener('click', ()=>{
  if(!isRunning){
    isRunning = true;
    fetchQuestion(true);
    if(stopBtn) stopBtn.disabled = false;
    if(submitBtn) submitBtn.disabled = false;
    questionEl.classList.add('started');
  }
});

// support keyboard start when question is focused
questionEl.addEventListener('keydown', (e)=>{ if((e.key === 'Enter' || e.key === ' ') && !isRunning){ e.preventDefault(); questionEl.click(); } });

async function submitAnswer(){
  if(!currentQuestion) return;
  const payload = { answer: answerEl.value };
  const res = await fetch('/api/answer', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(payload) });
  const data = await res.json();
  if(!data.ok){
    showFeedback(data.message || 'Oops!', false);
    return;
  }
  if(data.correct){
    showFeedback('✅ Nice! That was correct.', true);
  } else {
    showFeedback(`❌ Not this time — the right answer was ${data.correct_answer}.`, false);
  }
  scoreEl.textContent = data.score;
  countEl.textContent = data.count;
  // show level and level_count
  levelInput.value = data.level;
  if(levelVal) levelVal.textContent = data.level;
  updateDistribution();

  if(data.level_up){
    // show level-up modal
    levelUpMsg.textContent = `Amazing! You completed Level ${data.level - 1}. Ready for Level ${data.level}?`;
    levelUpModal.classList.remove('hidden');
    // disable interaction while modal shown
    submitBtn.disabled = true;
  }
  // small delay so kid can see feedback, then fetch next question (server controls level)
  setTimeout(()=>{ if(!data.level_up) fetchQuestion(false); }, 900);
}

submitBtn.addEventListener('click', submitAnswer);

// buttons and modals
const stopBtn = document.getElementById('stopBtn');
const summaryModal = document.getElementById('summaryModal');
const summaryContent = document.getElementById('summaryContent');
const restartBtn = document.getElementById('restartBtn');
const closeSummary = document.getElementById('closeSummary');
const levelUpModal = document.getElementById('levelUpModal');
const levelUpMsg = document.getElementById('levelUpMsg');
const continueLevelBtn = document.getElementById('continueLevelBtn');
const endQuizBtn = document.getElementById('endQuizBtn');

stopBtn.addEventListener('click', async ()=>{
  stopBtn.disabled = true;
  isRunning = false;
  if(submitBtn) submitBtn.disabled = true;
  // fetch summary
  const res = await fetch('/api/stop');
  const data = await res.json();
  showSummary(data);
});

answerEl.addEventListener('keyup', (e)=>{ if(e.key === 'Enter') submitAnswer(); });

function showFeedback(text, ok){
  feedbackEl.textContent = text;
  feedbackEl.classList.remove('correct','incorrect');
  if(ok) feedbackEl.classList.add('correct'); else feedbackEl.classList.add('incorrect');
  // clear after a bit
  setTimeout(()=>{ feedbackEl.classList.remove('correct','incorrect'); }, 1400);
}

// Summary modal handlers
function showSummary(data){
  // map display symbols to full operation names
  const opNames = {
    '+': 'Addition',
    '-': 'Subtraction',
    '×': 'Multiplication',
    '÷': 'Division',
    '*': 'Multiplication',
    '/': 'Division'
  };

  const total = data.total || 0;
  const correct = data.correct || 0;
  const pct = data.percent || 0;
  const level = data.level || 1;
  // Show the level the user completed. server may have already advanced `level` when
  // the user finished a level, so if level_count is 0 we display previous level.
  let displayLevel = level;
  if(typeof data.level_count !== 'undefined'){
    if(data.level_count === 0 && total > 0){ displayLevel = Math.max(1, level - 1); }
    else { displayLevel = level; }
  }

  let leftHtml = `<div class="summary-overall">${correct} / ${total} correct — ${pct}%</div>`;
  leftHtml += `<div class="summary-footer">Level: <strong>${displayLevel}</strong></div>`;

  // per-op breakdown with progress bars
  let opsHtml = '';
  for(const k in data.per_op){
    const v = data.per_op[k];
    const name = opNames[k] || k;
    const attempted = v.attempted || 0;
    const corr = v.correct || 0;
    const opPct = attempted ? Math.round((corr/attempted)*100) : 0;
    opsHtml += `<div class="op-row"><div><div class="op-name">${name}</div><div class="op-stats">${corr} / ${attempted} correct — ${opPct}%</div></div><div style="width:120px"><div class="progress"><i style="width:${opPct}%"></i></div></div></div>`;
  }

  const recommended = (level <=5) ? 'Keep practicing Addition & Subtraction.' : (level <=10) ? 'Work on Multiplication facts.' : 'Practice Division and multiplication combinations.';

  const mascotSVG = `<svg width="140" height="140" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="mascot"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#9ad1ff"/><stop offset="1" stop-color="#6fe7b0"/></linearGradient></defs><rect rx="12" width="64" height="64" fill="url(#g)"/><g transform="translate(0,0)" fill="#fff"><circle cx="22" cy="26" r="3"/><circle cx="42" cy="26" r="3"/><path d="M20 42c3 3 11 3 14 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g></svg>`;
  const html = `<div class="summary-grid"><div class="summary-left">${leftHtml}<div style="margin-top:12px">${opsHtml}</div><div class="summary-footer">${recommended}</div></div><div class="summary-right">${mascotSVG}</div></div>`;

  summaryContent.innerHTML = html;
  summaryModal.classList.remove('hidden');
}

restartBtn.addEventListener('click', ()=>{
  summaryModal.classList.add('hidden');
  // restart and reset session on server
  fetchQuestion(true);
  isRunning = true;
  if(stopBtn) stopBtn.disabled = false;
  if(submitBtn) submitBtn.disabled = false;
});

closeSummary.addEventListener('click', ()=>{ summaryModal.classList.add('hidden'); });

continueLevelBtn.addEventListener('click', ()=>{
  levelUpModal.classList.add('hidden');
  submitBtn.disabled = false;
  // start next level question
  fetchQuestion(false);
});

endQuizBtn.addEventListener('click', async ()=>{
  levelUpModal.classList.add('hidden');
  const res = await fetch('/api/stop');
  const data = await res.json();
  showSummary(data);
});

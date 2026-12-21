/* ---------- hero slideshow: the renders, one every 3 s ---------- */
const slides = [...document.querySelectorAll('#slides img')], dots = document.getElementById('dots');
let cur = 0, timer;
slides.forEach((_, i) => { const d = document.createElement('button'); d.setAttribute('aria-label', 'Image ' + (i + 1)); d.onclick = () => { show(i); restartTimer(); }; dots.appendChild(d); });
function show(i) {
  slides[cur].classList.remove('on'); dots.children[cur].classList.remove('on');
  cur = i; slides[cur].loading = 'eager'; slides[cur].classList.add('on'); dots.children[cur].classList.add('on');
  slides[(cur + 1) % slides.length].loading = 'eager';   // preload the next one
}
function restartTimer() { clearInterval(timer); timer = setInterval(() => show((cur + 1) % slides.length), 3000); }
dots.children[0].classList.add('on'); slides[1].loading = 'eager';
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) restartTimer();

/* ---------- film sound ---------- */
const film = document.getElementById('film'), soundBtn = document.getElementById('sound');
new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? film.play().catch(() => {}) : film.pause()), { threshold: .4 }).observe(film);
soundBtn.onclick = () => {
  film.muted = !film.muted;
  if (!film.muted) { film.currentTime = 0; film.play(); }
  soundBtn.textContent = film.muted ? 'Sound on' : 'Sound off';
};

/* ---------- reveal steps on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 });
document.querySelectorAll('.step').forEach(s => io.observe(s));

/* ---------- Application: one question at a time, live completion + fit ---------- */
const STEPS = [
  { k: 'intent', q: 'First, who is this for?', o: [['My family'], ['Investment'], ['Both']] },
  ...Leads.QUESTIONS,
  { k: 'name', q: "Great. What's your full name?", input: 'Full name', ac: 'name' },
  { k: 'contact', q: 'Where should we send our reply?', input: 'Email or WhatsApp number', ac: 'email' },
  { k: 'country', q: 'Last one. Your country of residence?', input: 'Country', ac: 'country-name' },
];
const qcard = document.getElementById('qcard'), qback = document.getElementById('qback');
let qi = -1, qa = {};
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function fitNow() {   // live fit from the screening answers given so far
  let pts = 0, n = 0, out = false;
  for (const q of Leads.QUESTIONS) { const o = q.o.find(o => o[0] === qa[q.k]); if (!o) continue; n++; if (o[1] === 'x') out = true; else pts += o[1]; }
  return n ? { pct: out ? 0 : Math.round(pts / (n * 3) * 100), out } : null;
}
function meters() {
  const done = STEPS.filter(st => qa[st.k]).length, pct = Math.round(done / STEPS.length * 100);
  document.getElementById('qpct').textContent = pct + '%'; document.getElementById('qbar').style.width = pct + '%';
  const f = fitNow(), fb = document.getElementById('qfitbar'), fl = document.getElementById('qfitlbl');
  document.getElementById('qfit').textContent = f ? f.pct + '%' : '–'; fb.style.width = (f ? f.pct : 0) + '%';
  const cls = !f ? '' : f.pct >= 78 ? 'hi' : f.pct >= 50 ? 'mid' : 'lo';
  fb.className = cls;
  fl.textContent = !f ? 'Updates as you answer' : f.out ? 'The summer stay is required' : cls === 'hi' ? 'Strong fit so far' : cls === 'mid' ? 'Good fit so far' : 'Below our usual profile';
  document.getElementById('qcount').textContent = qi >= 0 && qi < STEPS.length ? `Question ${qi + 1} of ${STEPS.length}` : '';
  qback.hidden = qi <= 0 || qi >= STEPS.length;
}
function render(dir = 1) {
  const st = STEPS[qi];
  qcard.classList.remove('in'); qcard.style.setProperty('--dx', dir * 24 + 'px');
  qcard.innerHTML = st.input
    ? `<h3>${st.q}</h3><form class="qinput"><input name="v" placeholder="${st.input}" autocomplete="${st.ac}" value="${esc(qa[st.k] || '')}" required><button class="btn btn-gold">${qi === STEPS.length - 1 ? 'Send my application' : 'Next →'}</button></form>`
    : `<h3>${st.q}</h3><div class="qopts">${st.o.map(([l]) => `<button type="button" class="${qa[st.k] === l ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  requestAnimationFrame(() => qcard.classList.add('in'));
  if (st.input) {
    const f = qcard.querySelector('form'), inp = f.v; setTimeout(() => inp.focus({ preventScroll: true }), 50);
    f.onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); if (!v) return inp.focus(); qa[st.k] = v; next(); };
  } else {
    qcard.querySelectorAll('.qopts button').forEach(b => b.onclick = () => {
      qa[st.k] = b.textContent; b.classList.add('on'); meters(); setTimeout(next, 260);
    });
  }
  meters();
}
function next() { qi++; qi < STEPS.length ? render(1) : finish(); }
qback.onclick = () => { if (qi > 0) { qi--; render(-1); } };
function startQuiz() {
  if (qi >= 0) return; qi = 0; render(1);
}
function finish() {
  const fit = Object.fromEntries(Leads.QUESTIONS.map(q => [q.k, qa[q.k]]));
  const r = Leads.addScreened({ name: qa.name, contact: qa.contact, country: qa.country, intent: qa.intent, fit, source: 'Website application' });
  document.getElementById('quiz').hidden = true;
  document.querySelectorAll('.tname').forEach(e => e.textContent = qa.name.split(' ')[0]);
  const pct = Math.round(r.score / r.max * 100);
  document.getElementById('tscore').innerHTML = r.verdict === 'strong'
    ? `Fit score <b>${pct}%</b> · Strong fit. Your application goes to our team as a priority.`
    : `Fit score <b>${pct}%</b>. Our team reviews your application personally.`;
  document.getElementById(r.verdict === 'out' ? 'notfit' : 'thanks').hidden = false;
}
// intro screen; every "Start my application" link opens the first question
qcard.innerHTML = `<h3>Ten quick questions.</h3><p class="qintro">Tap your answers. Your fit score updates as you go, and you can go back at any time.</p><button type="button" class="btn btn-gold" id="qstart">Start the questionnaire</button>`;
qcard.classList.add('in'); document.getElementById('qstart').onclick = startQuiz; meters();
document.querySelectorAll('a[href="#interest"]').forEach(a => a.addEventListener('click', () => setTimeout(startQuiz, 450)));
document.querySelectorAll('#thanks .chip').forEach(b => b.onclick = () => {
  document.querySelectorAll('#thanks .chip').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
});

/* ---------- Chatbot: scripted, on rails ---------- */
const chat = document.getElementById('chat'), log = document.getElementById('log'),
  replies = document.getElementById('replies'), typebar = document.getElementById('typebar'), typein = document.getElementById('typein');
let started = false, answers = {}, leadId = null, onType = null;
const wait = ms => new Promise(r => setTimeout(r, ms));

async function bot(text, delay) {
  const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>';
  log.appendChild(t); log.scrollTop = log.scrollHeight;
  await wait(delay ?? Math.min(1400, 350 + text.length * 6));
  t.remove(); add('bot', text);
}
function add(cls, text) {
  const m = document.createElement('div'); m.className = 'msg ' + cls;
  m.innerHTML = text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  log.appendChild(m); log.scrollTop = log.scrollHeight;
}
function buttons(list) {
  replies.innerHTML = ''; typebar.hidden = true;
  list.forEach(([label, fn, alt]) => {
    const b = document.createElement('button'); b.textContent = label; if (alt) b.className = 'alt';
    b.onclick = () => { replies.innerHTML = ''; add('me', label); fn(); };
    replies.appendChild(b);
  });
  log.scrollTop = log.scrollHeight;
}
function ask(placeholder, fn) {
  replies.innerHTML = ''; typebar.hidden = false; typein.placeholder = placeholder; typein.value = ''; typein.focus();
  onType = fn;
}
typebar.onsubmit = e => {
  e.preventDefault(); const v = typein.value.trim(); if (!v) return;
  add('me', v); typebar.hidden = true; const fn = onType; onType = null; fn(v);
};

const ANSWERS = {
  sell: "Ariva is a community hub where leaders come to reset their energy, habits, circle and mindset.\n\nYou buy a fully furnished residence from 68 to 180 sqm in Makunduchi, Zanzibar: equipped kitchen, spacious bathroom, living area with bedroom, private balcony. You own it. You use it privately, you can place it in the rental pool from October to June, and every owner comes together each summer, July to September.\n\nIt's a residence purchase, not a membership.",
  summer: "Because that's when the circle is together. Every owner commits to it.\n\nYour children arrive and their friends are already there. Your evenings are already full. It's a term of purchase, and it's exactly what makes Ariva worth more than the square metres.",
  deposit: "To reserve your position and confirm you're a serious buyer. It's fully refundable if you decide not to proceed.\n\nThere is a limited number of residences and we protect our existing owners, so only committed families move to the final stage.",
  price: "Pricing depends on the residence size, floor and view. Our Residence Advisor sends you the full price list once your application is in.\n\nWould you like to start your application?",
  foreign: "Yes, through the correct legal structure. Most international owners hold a long leasehold or a derivative right of occupancy, often arranged through the Zanzibar investment framework.\n\nWould you like to speak with our Sales Director about this?",
  rental: "From October to June your residence can join the rental pool. We rent it and run it for you. Your Residence Advisor shares the full rental pool terms."
};
const MATCH = [
  [/price|cost|how much|budget|range/i, 'price'],
  [/foreign|own|freehold|lease|legal|title/i, 'foreign'],
  [/deposit|refund|5,?000/i, 'deposit'],
  [/summer|july|august|september|covenant|must i/i, 'summer'],
  [/rent|income|return|yield|pool/i, 'rental'],
  [/what is|what does|sell|size|sqm|furnish/i, 'sell'],
];

async function welcome() {
  await bot("Welcome to Ariva Living. I can answer your questions about the residences, the summer circle, ownership and the process.\n\nWhat would you like to know?", 700);
  buttons([
    ['What does Ariva sell?', () => answer('sell')],
    ['Why July to September?', () => answer('summer')],
    ['What is the price range?', () => answer('price')],
    ['Can foreigners own here?', () => answer('foreign')],
    ['How does the process work?', showPath],
    ['Something else', other, 1],
  ]);
}
function goApply() {   // the application lives in the page form, never in the chat
  chat.hidden = true; document.body.classList.remove('chat-open');
  document.getElementById('interest').scrollIntoView({ behavior: 'smooth' });
  setTimeout(startQuiz, 500);
}
async function showPath() {
  await bot("Here's the path. It's the same for everyone, and it's designed to protect the families already inside.");
  await bot("**Step 1 · Apply**\nTen short questions. Two minutes.\n\n**Step 2 · Fit review**\nWe review every submission personally. Response within 48 hours.\n\n**Step 3 · Family Concierge profiling**\nA conversation about your family, your goals, and what you bring to other Ariva families.\n\n**Step 4 · $5,000 refundable deposit + choice of residence**\nReserves your position in the owner intake.\n\n**Step 5 · Sign the SPA and pay 20%**\nYou're an owner.", 1600);
  await bot('Step 1 is the application on this page. Two minutes.', 500);
  buttons([['Start my application', goApply], ['Ask a question', questions, 1], ['Talk to an advisor', human, 1]]);
}
async function questions() {
  await bot('Of course. What would you like to know?', 500);
  buttons([
    ['What does Ariva actually sell?', () => answer('sell')],
    ['Why must I be there July–September?', () => answer('summer')],
    ['Why is there a $5,000 deposit?', () => answer('deposit')],
    ["What's the price range?", () => answer('price')],
    ['Can foreigners own property in Zanzibar?', () => answer('foreign')],
    ['Something else', other, 1],
  ]);
}
async function answer(key) {
  await bot(ANSWERS[key]);
  const next = key === 'foreign' ? [['Yes, the Sales Director', human], ['Start my application', goApply, 1], ['Another question', questions, 1]]
    : [['Start my application', goApply], ['Another question', questions, 1], ['Talk to an advisor', human, 1]];
  buttons(next);
}
async function other() {
  await bot("Please type your question. I'll answer right away, or connect you with a Residence Advisor.", 500);
  ask('Type your question', async q => {
    const hit = MATCH.find(([re]) => re.test(q));
    if (hit) return answer(hit[1]);
    await bot("Good question. I'd rather a Residence Advisor answers that personally, so you get it exactly right. They reply on WhatsApp within minutes.");
    buttons([['Talk to an advisor', human], ['Start my application', goApply, 1], ['Another question', questions, 1]]);
  });
}
async function human() {
  await bot("A Residence Advisor will contact you personally on WhatsApp. They start from your application, so they already know your family when they call. It takes two minutes.");
  buttons([['Start my application', goApply], ['Ask another question', questions, 1]]);
}

/* Step 1 inside the chat: his four questions, then the fit screening */
async function step1(skipIntro) {
  answers = {};
  if (skipIntro !== true) await bot("**Your application**\nTen short questions, two minutes. Ready?", 600);
  await bot('Your full name?', 400);
  ask('Full name', async v => {
    answers.name = v;
    await bot('Your email or WhatsApp?', 400);
    ask('Email or WhatsApp', async v => {
      answers.contact = v;
      await bot('Your country of residence?', 400);
      ask('Country', async v => {
        answers.country = v;
        await bot('Are you enquiring for your family, for investment, or both?', 400);
        const pick = intent => () => { answers.intent = intent; screening(); };
        buttons([['My family', pick('Family')], ['Investment', pick('Investment')], ['Both', pick('Both')]]);
      });
    });
  });
}
async function screening() {
  answers.fit = {};
  await bot(`Thank you, ${answers.name.split(' ')[0]}. Ariva is selective, so before your application goes to our team I'll ask ${Leads.QUESTIONS.length} questions about fit. Just tap your answer.`, 700);
  for (const q of Leads.QUESTIONS) {
    await bot(q.q, 500);
    await new Promise(done => buttons(q.o.map(([label]) => [label, () => { answers.fit[q.k] = label; done(); }])));
  }
  submitted();
}
async function submitted() {
  const first = answers.name.split(' ')[0];
  const r = Leads.addScreened({ ...answers, source: 'Chatbot' });
  leadId = r.lead.id;
  if (r.verdict === 'out') return screenedOut(first);
  await bot(`Thank you, ${first}. Your application is in. ✓\n\n` + (r.verdict === 'strong'
    ? "Your answers match what Ariva families share, so your profile goes to our team as a priority. Expect to hear from us within 48 hours."
    : "Our team reviews your profile personally within 48 hours.") +
    "\n\nIf you're a fit, your Family Concierge reaches out for Step 3, the profiling conversation. After that, Step 4 (deposit) and Step 5 (SPA) are arranged.");
  await bot('Meanwhile, would you like to receive:\n· The residence brochure\n· Floor plans\n· The summer covenant summary', 700);
  const done = async () => { await bot("Done. You'll find it on " + (answers.contact.includes('@') ? 'email' : 'WhatsApp') + ' shortly.', 500); offerPreview(); };
  buttons([['Send everything', done], ['Just the brochure', done], ['Nothing for now', offerPreview, 1]]);
}
/* clear no-fit: answered on the spot, never reaches the sales team (his Rule of Three) */
async function screenedOut(first) {
  add('sys', 'Auto-screened · goes straight to nurture, the sales team spends no time on it');
  await bot(`Thank you for your openness, ${first}. Based on your answers, the current owner intake isn't the right fit for your family at the moment.\n\nWe'll keep your details on file and let you know when a future intake opens. If your circumstances change, you're welcome to re-apply.`);
  await bot('One last thing: if you know a family who would be a strong fit for Ariva, we would be glad to meet them.', 600);
  buttons([['Introduce a family', referral], ['Close', () => bot('We wish you and your family well.', 400), 1]]);
}
async function referral() {
  await bot("Thank you. Their name and WhatsApp or email? We'll mention you introduced them.", 500);
  ask('Name and contact', async v => {
    const [name, ...rest] = v.split(/[,·\-–]| (?=\+|\S+@)/);
    Leads.add({ name: name.trim(), contact: rest.join(' ').trim(), country: '', intent: 'Family', source: 'Referral from ' + answers.name, temp: 'warm' });
    await bot("Received. Our team will reach out to them personally. We wish you and your family well.", 600);
    buttons([['Restart', restart, 1]]);
  });
}

/* Preview of the follow-up messages the team triggers later (Steps 2–5) */
async function offerPreview() {
  add('sys', 'Preview · the next messages are sent as the team moves the lead on the sales board');
  buttons([['Show what happens next', step2Pass], ['Show the "not a fit" message', step2Fail, 1]]);
}
async function step2Fail() {
  Leads.update(leadId, { stage: 'nurture', temp: 'cool' }, 'Screened out at fit review → nurture_future_intake');
  await bot("Thank you for your interest in Ariva Living. After reviewing your profile, our team feels the timing or fit isn't right for the current owner intake.\n\nWe'll keep your details on file and reach out if a future intake opens. If your circumstances change, please re-apply.\n\nWe wish you and your family well.");
  add('sys', 'Tagged nurture_future_intake · newsletter · re-contact in 6 months');
  buttons([['Restart', restart, 1]]);
}
async function step2Pass() {
  const first = answers.name.split(' ')[0];
  Leads.update(leadId, { stage: 3, temp: 'hot' }, 'Passed fit review');
  add('sys', 'Within 48 hours · fit review passed');
  await bot(`Great news, ${first}: your profile has passed our fit review. ✓\n\n**Step 3 is next: Family Concierge profiling.**\nYour dedicated concierge will speak with you for 15–20 minutes to understand your family, your children, your goals, and what you'd bring to the Ariva circle.\n\nWhat's the best way to reach you?`);
  const how = m => async () => {
    await bot(`Perfect. Your concierge will reach you by ${m} to agree a time.`, 500);
    add('sys', 'After the profiling call');
    Leads.update(leadId, { stage: 4 }, 'Concierge profiling done (' + m + ')');
    await bot(`Thank you, ${first}. Your profile is now confirmed. ✓\n\n**Step 4: qualify with a $5,000 refundable deposit and choose your residence.**\nThis reserves your position in the current owner intake and confirms your commitment. It's fully refundable if you decide not to proceed.\n\nWould you like me to send the payment details?`);
    buttons([['Yes, send them', step4Done], ['I have questions first', questions, 1], ["I'm not ready yet", notReady, 1]]);
  };
  buttons([['WhatsApp', how('WhatsApp')], ['Phone call', how('phone')], ['Video call', how('video call')]]);
}
async function step4Done() {
  const first = answers.name.split(' ')[0];
  add('sys', 'Deposit received');
  Leads.update(leadId, { stage: 5 }, '$5,000 refundable deposit received');
  await bot(`Deposit received, ${first}. ✓\n\n**Step 5: sign your Sales & Purchase Agreement and pay 20%.**\nYour Residence Advisor will now:\n1. Introduce you to independent Zanzibar legal counsel, if you'd like the residence registered under a company\n2. Prepare your SPA for review and signature\n3. Arrange the 20% first payment\n4. Confirm your residence number and reservation\n\nThis is the final step, and the beginning of your family's place in the Ariva circle.\n\nWelcome.`);
  buttons([['Speak to Advisor now', () => bot('Connecting you to your Residence Advisor on WhatsApp…', 500)], ['Book a call', () => bot('Your advisor will send you times for a call today.', 500), 1], ['Restart', restart, 1]]);
}
async function notReady() {
  Leads.update(leadId, { temp: 'warm' }, 'Not ready yet: brochure + rental terms sent');
  await bot("Completely understood. The door stays open.\n\nI'll send you the brochure and the rental pool terms so you can review at your own pace. If your timing changes, simply reply to this chat. Your enquiry stays on file.");
  buttons([['Restart', restart, 1]]);
}
function restart() { log.innerHTML = ''; leadId = null; welcome(); }

function openChat(mode) {
  chat.hidden = false; document.body.classList.add('chat-open');
  if (mode === 'referral') { started = true; log.innerHTML = ''; answers = { name: document.querySelector('.tname').textContent }; return referral(); }
  if (!started) { started = true; mode === 'advisor' ? (async () => { await bot('Hello. I can put you in touch with a Residence Advisor.', 500); human(); })() : welcome(); }
}
document.querySelectorAll('[data-open-chat]').forEach(b => b.onclick = () => openChat(b.dataset.openChat));
document.getElementById('chatClose').onclick = () => { chat.hidden = true; document.body.classList.remove('chat-open'); };

/* hide the sticky bar while the application is on screen */
const sticky = document.querySelector('.sticky');
new IntersectionObserver(es => es.forEach(e => sticky.classList.toggle('off', e.isIntersecting)), { threshold: .15 }).observe(document.getElementById('interest'));

/* gallery lightbox */
(() => {
  const lb = document.getElementById('lb'); if (!lb) return;
  document.querySelectorAll('.ggrid button').forEach(b => b.addEventListener('click', () => { lb.querySelector('img').src = b.dataset.full; lb.hidden = false; }));
  lb.addEventListener('click', () => { lb.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });
})();

/* Shared lead store for the preview: the site writes, the sales board reads.
   In the real build this is a database + WhatsApp API; here it lives in the browser. */
const Leads = (() => {
  const KEY = 'ariva_leads_v2';
  const H = 3600e3;
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = list => localStorage.setItem(KEY, JSON.stringify(list));
  const get = id => all().find(l => l.id === id);
  function add(data) {
    const now = Date.now();
    const lead = { id: 'L' + now.toString(36), created: now, stageAt: now, stage: 1, temp: 'new', history: [{ t: now, text: 'Interest submitted (' + data.source + ')' }], ...data };
    const list = all(); list.unshift(lead); save(list); return lead;
  }
  function update(id, patch, note) {
    const list = all(); const l = list.find(x => x.id === id); if (!l) return;
    if (patch.stage !== undefined && patch.stage !== l.stage) patch.stageAt = Date.now();
    Object.assign(l, patch);
    if (note) l.history.push({ t: Date.now(), text: note });
    save(list); return l;
  }
  function seed() {
    if (localStorage.getItem(KEY + '_seeded')) return;
    const now = Date.now();
    const F = (role, family, summer, funds, timing, value) => ({ fit: { role, family, summer, funds, timing, value } });
    const s = (name, country, intent, source, stage, temp, hoursAgo, extra = {}) => withScore({
      id: 'S' + Math.random().toString(36).slice(2, 8), sample: true, name, country, intent, source, stage, temp,
      contact: '', created: now - (hoursAgo + 30) * H, stageAt: now - hoursAgo * H, history: [], ...extra
    });
    const withScore = l => { const r = score(l.fit || {}); return { ...l, score: r.score, verdict: r.verdict }; };
    const A = ['Founder or business owner', 'C-level executive', 'Investor', 'Senior professional', 'Other'];
    const list = [
      s('Khalid A.', 'UAE', 'Both', 'Meta ad · UAE', 1, 'hot', 3, F(A[0], 'My spouse and children', 'Yes, every summer', 'Yes, available now', 'Within 3 months', 'Introductions and industry access')),
      s('Sophie M.', 'United Kingdom', 'Family', 'Website form', 1, 'new', 30, F(A[1], 'My spouse and children', 'Most summers', 'Yes, with financing arranged', 'In 3 to 12 months', "I'd rather discuss it with the concierge")),
      s('Omar R.', 'Saudi Arabia', 'Investment', 'Chatbot', 1, 'cold', 60, F(A[2], 'My spouse or partner', 'Yes, every summer', 'Yes, available now', 'In 3 to 12 months', 'Investment opportunities')),
      s('Luca B.', 'Italy', 'Family', 'Meta ad · Italy', 2, 'new', 20, F(A[0], 'My children', 'Yes, every summer', 'Yes, with financing arranged', 'In 3 to 12 months', 'Mentorship for the next generation')),
      s('Fatima H.', 'Qatar', 'Both', 'Chatbot', 2, 'new', 52, F(A[1], 'My spouse and children', 'Most summers', 'Yes, available now', 'Within 3 months', 'Introductions and industry access')),
      s('Thomas K.', 'Germany', 'Family', 'Website form', 3, 'hot', 10, F(A[1], 'My spouse and children', 'Yes, every summer', 'Yes, available now', 'Within 3 months', 'Mentorship for the next generation')),
      s('Aisha N.', 'UAE', 'Family', 'Meta ad · UAE', 3, 'warm', 80, F(A[0], 'My spouse and children', 'Yes, every summer', 'Yes, with financing arranged', 'In 3 to 12 months', "I'd rather discuss it with the concierge")),
      s('Marco D.', 'Italy', 'Both', 'Referral', 4, 'hot', 5, F(A[0], 'My spouse and children', 'Yes, every summer', 'Yes, available now', 'Within 3 months', 'Investment opportunities')),
      s('Rashid S.', 'UAE', 'Investment', 'Meta ad · UAE', 5, 'hot', 100, F(A[2], 'My spouse and children', 'Yes, every summer', 'Yes, available now', 'Within 3 months', 'Investment opportunities')),
      s('Emma W.', 'United Kingdom', 'Investment', 'Website form', 'nurture', 'cool', 90, F(A[3], 'Just me', "No, that won't work for us", 'Not yet', 'Just exploring for now', "I'd rather discuss it with the concierge")),
      s('Daniel P.', 'Kenya', 'Investment', 'Meta ad · Kenya', 'nurture', 'cool', 26, { ...F(A[4], 'Just me', 'Most summers', 'Not yet', 'Just exploring for now', "I'd rather discuss it with the concierge"), auto: 'Exploring, no funds ready' }),
      s('Nadia F.', 'France', 'Family', 'Chatbot', 'nurture', 'cool', 8, { ...F(A[1], 'My spouse and children', "No, that won't work for us", 'Yes, available now', 'Within 3 months', 'Introductions and industry access'), auto: 'Cannot commit to the summer covenant' }),
    ];
    save([...all(), ...list]);
    localStorage.setItem(KEY + '_seeded', '1');
  }
  /* Fit screening: the criteria from the Step 2 fit review (professional standing,
     family alignment, summer covenant) and Step 3 (goals, value), asked up front.
     x = disqualifies on its own. */
  const QUESTIONS = [
    { k: 'role', q: 'Which best describes you?', crit: 'Professional standing', o: [
      ['Founder or business owner', 3], ['C-level executive', 3], ['Investor', 2], ['Senior professional', 1], ['Other', 0]] },
    { k: 'family', q: 'Who would spend the summers at Ariva with you?', crit: 'Family alignment', o: [
      ['My spouse and children', 3], ['My children', 3], ['My spouse or partner', 1], ['Just me', 0]] },
    { k: 'summer', q: 'Every Ariva owner is in Zanzibar each July, August and September. Can your family commit to that every year?', crit: 'Summer covenant', o: [
      ['Yes, every summer', 3], ['Most summers', 1], ["No, that won't work for us", 'x']] },
    { k: 'funds', q: 'If you are accepted, 20% of the price is paid when you sign. Are those funds available?', crit: 'Ready to commit', o: [
      ['Yes, available now', 3], ['Yes, with financing arranged', 2], ['Not yet', 0]] },
    { k: 'timing', q: 'When would you like your residence?', crit: 'Ready to commit', o: [
      ['Within 3 months', 3], ['In 3 to 12 months', 2], ['Just exploring for now', 0]] },
    { k: 'value', q: 'Ariva only works when every family adds something. What would you bring to the other families?', crit: 'Value to the circle', o: [
      ['Introductions and industry access', 3], ['Mentorship for the next generation', 3], ['Investment opportunities', 3], ["I'd rather discuss it with the concierge", 1]] },
  ];
  const MAX = QUESTIONS.length * 3;
  // returns { score, max, verdict: 'strong'|'review'|'out', reason }
  function score(fit) {
    let n = 0;
    for (const q of QUESTIONS) {
      const opt = q.o.find(o => o[0] === fit[q.k]); if (!opt) continue;
      if (opt[1] === 'x') return { score: 0, max: MAX, verdict: 'out', reason: 'Cannot commit to the summer covenant' };
      n += opt[1];
    }
    if (fit.timing === 'Just exploring for now' && fit.funds === 'Not yet') return { score: n, max: MAX, verdict: 'out', reason: 'Exploring, no funds ready' };
    if (n < 8) return { score: n, max: MAX, verdict: 'out', reason: 'Low fit score' };
    return { score: n, max: MAX, verdict: n >= 14 ? 'strong' : 'review' };
  }
  // a new lead is screened the moment it arrives: clear no-fits never reach the sales team
  function addScreened(data) {
    const r = score(data.fit || {});
    const lead = add({ ...data, score: r.score, verdict: r.verdict, temp: r.verdict === 'strong' ? 'hot' : 'new' });
    if (r.verdict === 'out') update(lead.id, { stage: 'nurture', temp: 'cool', auto: r.reason }, 'Auto-screened: ' + r.reason + ' → nurture_future_intake');
    else update(lead.id, {}, (r.verdict === 'strong' ? 'Strong fit' : 'Needs review') + ` (${r.score}/${r.max}) → fit review`);
    return { lead: get(lead.id), ...r };
  }

  function reset() { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_seeded'); seed(); }
  return { all, get, add, update, seed, reset, QUESTIONS, MAX, score, addScreened };
})();

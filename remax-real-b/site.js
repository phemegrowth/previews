/* REMAX Real draft: small helpers, no framework */
// segmented buttons (Αγορά / Ενοικίαση)
document.querySelectorAll('.seg').forEach(seg => seg.querySelectorAll('button').forEach(b => b.onclick = () => {
  seg.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on');
  const h = seg.parentNode.querySelector('input[name=' + seg.dataset.name + ']'); if (h) h.value = b.dataset.v;
  seg.dispatchEvent(new Event('change', {bubbles: true}));
}));
// forms: draft has no backend yet
document.querySelectorAll('form.js-form').forEach(f => f.onsubmit = ev => {
  ev.preventDefault(); f.innerHTML = '<h3>' + f.dataset.ok + '</h3>';
});
// listings filter
const grid = document.getElementById('grid');
if (grid) {
  const F = document.getElementById('filters'), cards = [...grid.children], q = new URLSearchParams(location.search);
  const PR = {sale: [100000, 200000, 300000, 500000, 1000000], rent: [500, 750, 1000, 1500]};
  const fmt = n => n.toLocaleString('el-GR') + ' €';
  let deal = q.get('deal') || 'sale';
  const seg = F.querySelector('.seg');
  seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === deal));
  ['region', 'cat'].forEach(k => { if (q.get(k)) F[k].value = q.get(k); });
  function prices() {
    F.max.innerHTML = '<option value="">Χωρίς όριο τιμής</option>' + PR[deal].map(v => `<option value="${v}">έως ${fmt(v)}${deal === 'rent' ? ' / μήνα' : ''}</option>`).join('');
  }
  function run() {
    const r = F.region.value, c = F.cat.value, m = +F.max.value || Infinity, s = F.sort.value;
    let shown = cards.filter(el => {
      const ok = el.dataset.deal === deal && (!r || el.dataset.region === r) && (!c || el.dataset.cat === c) && +el.dataset.price <= m;
      el.hidden = !ok; return ok;
    });
    const key = {new: el => -el.dataset.id, pa: el => +el.dataset.price, pd: el => -el.dataset.price, sq: el => -el.dataset.sqm}[s];
    shown.sort((a, b) => key(a) - key(b)).forEach(el => grid.appendChild(el));
    document.getElementById('count').textContent = shown.length + (shown.length === 1 ? ' ακίνητο' : ' ακίνητα');
    document.getElementById('empty').hidden = shown.length > 0;
    const p = new URLSearchParams({deal}); if (r) p.set('region', r); if (c) p.set('cat', c);
    history.replaceState(null, '', '?' + p);
  }
  seg.addEventListener('change', () => { deal = seg.querySelector('.on').dataset.v; prices(); run(); });
  F.addEventListener('change', e => { if (e.target !== seg) run(); });
  prices(); run();
}
// gallery lightbox
const lb = document.querySelector('.lightbox');
if (lb) {
  const strip = lb.querySelector('.lb-strip'), n = lb.querySelector('.lb-n'), total = strip.children.length;
  const upd = () => n.textContent = (Math.round(strip.scrollLeft / strip.clientWidth) + 1) + ' / ' + total;
  document.querySelectorAll('.gallery button').forEach(b => b.onclick = () => {
    lb.hidden = false; document.body.style.overflow = 'hidden';
    strip.scrollLeft = strip.clientWidth * +b.dataset.i; upd();
  });
  strip.addEventListener('scroll', upd, {passive: true});
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
  lb.querySelector('.lb-x').onclick = close;
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') strip.scrollBy({left: strip.clientWidth, behavior: 'smooth'});
    if (e.key === 'ArrowLeft') strip.scrollBy({left: -strip.clientWidth, behavior: 'smooth'});
  });
}
// theme B home: transparent header turns solid after the hero
if (document.body.classList.contains('home')) {
  const hd = document.querySelector('header'), hero = document.querySelector('.bhero');
  if (hero) { const f = () => hd.classList.toggle('solid', scrollY > hero.offsetHeight - 90 || document.querySelector('.drawer.open')); addEventListener('scroll', f, {passive: true}); f();
    document.querySelector('.burger').addEventListener('click', () => setTimeout(f, 0)); }
}

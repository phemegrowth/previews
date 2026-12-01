(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var WA = '35799933339';

  // header shrink (one rAF per scroll)
  var hdr = d.getElementById('hdr'), tick = false;
  addEventListener('scroll', function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () { hdr.classList.toggle('is-small', scrollY > 40); tick = false; });
  }, { passive: true });

  // mobile menu
  var burger = d.getElementById('burger'), menu = d.getElementById('menu');
  function setMenu(open) {
    menu.hidden = !open; burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    d.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  // reveals
  var els = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('is-in'); });

  // hero slideshow
  var media = d.getElementById('heroMedia');
  if (media) {
    var slides = media.querySelectorAll('.hero__slide'), dots = d.getElementById('heroDots'), cur = 0, timer;
    function go(n) {
      slides[cur].classList.remove('is-on'); dots.children[cur].classList.remove('is-on');
      cur = (n + slides.length) % slides.length;
      slides[cur].classList.add('is-on'); dots.children[cur].classList.add('is-on');
    }
    slides.forEach(function (_, i) {
      var b = d.createElement('button'); b.setAttribute('aria-label', 'Show image ' + (i + 1));
      if (!i) b.className = 'is-on';
      b.addEventListener('click', function () { go(i); start(); }); dots.appendChild(b);
    });
    function start() {
      clearInterval(timer);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(function () { go(cur + 1); }, 6000);
    }
    start();
  }

  // map: hovering an area in the list lights its pin
  d.querySelectorAll('.areas__list a').forEach(function (a) {
    var pin = d.querySelector('.pin[data-area="' + a.dataset.area + '"]');
    if (!pin) return;
    a.addEventListener('mouseenter', function () { pin.classList.add('is-hot'); });
    a.addEventListener('mouseleave', function () { pin.classList.remove('is-hot'); });
  });

  // filters
  var filters = d.getElementById('filters');
  if (filters) {
    var state = { type: '', area: '', price: '' }, cards = d.querySelectorAll('#grid .card'),
        count = d.getElementById('count'), empty = d.getElementById('empty');
    var q = new URLSearchParams(location.search);
    ['type', 'area'].forEach(function (k) { if (q.get(k)) state[k] = q.get(k); });
    function apply() {
      var n = 0;
      cards.forEach(function (c) {
        var ok = (!state.type || c.dataset.type === state.type) && (!state.area || c.dataset.area === state.area);
        if (ok && state.price) { var r = state.price.split('-'), p = +c.dataset.price; ok = p >= +r[0] && p < +r[1]; }
        c.hidden = !ok; if (ok) { n++; c.classList.add('is-in'); }
      });
      count.textContent = n + (n === 1 ? ' project' : ' projects');
      empty.hidden = n > 0;
      filters.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-on', state[b.dataset.f] === b.dataset.v); b.setAttribute('aria-pressed', state[b.dataset.f] === b.dataset.v); });
    }
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      state[b.dataset.f] = b.dataset.v; apply();
    });
    d.getElementById('reset').addEventListener('click', function () { state = { type: '', area: '', price: '' }; apply(); });
    apply();
  }

  // gallery lightbox
  var gal = d.getElementById('gal'), lb = d.getElementById('lb');
  if (gal && lb) {
    var imgs = JSON.parse(gal.dataset.imgs), idx = 0, lbImg = d.getElementById('lbImg'), lbC = d.getElementById('lbC'), last;
    function show(i) { idx = (i + imgs.length) % imgs.length; lbImg.src = imgs[idx]; lbC.textContent = (idx + 1) + ' / ' + imgs.length; }
    function open(i) { last = d.activeElement; lb.hidden = false; d.body.style.overflow = 'hidden'; show(i); d.getElementById('lbX').focus(); }
    function close() { lb.hidden = true; d.body.style.overflow = ''; if (last) last.focus(); }
    gal.addEventListener('click', function (e) { var b = e.target.closest('.gal__item'); if (b) open(+b.dataset.i); });
    d.getElementById('lbX').addEventListener('click', close);
    d.getElementById('lbP').addEventListener('click', function () { show(idx - 1); });
    d.getElementById('lbN').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(idx - 1); else if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  // enquiry form: validate, then hand the message to WhatsApp
  var form = d.getElementById('enquiry');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, bad = false;
    ['name', 'phone'].forEach(function (k) { var b = !f[k].value.trim(); f[k].classList.toggle('is-bad', b); bad = bad || b; });
    d.getElementById('formErr').hidden = !bad;
    if (bad) { form.querySelector('.is-bad').focus(); return; }
    var lines = ['Hello, I am writing from the website.', 'Name: ' + f.name.value.trim(), 'Phone: ' + f.phone.value.trim()];
    if (f.email.value) lines.push('Email: ' + f.email.value.trim());
    if (f.property.value) lines.push('Property: ' + f.property.value);
    if (f.budget.value) lines.push('Budget: ' + f.budget.value);
    if (f.purpose.value) lines.push('Buying for: ' + f.purpose.value);
    if (f.message.value) lines.push(f.message.value.trim());
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    location.href = './thanks.html';
  });
})();

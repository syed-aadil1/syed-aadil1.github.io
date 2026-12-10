/* Syed Aadil — site behaviour: menu, the slow crossfade, entrances, the seat-14 lock, the projects list. */
(() => {
  'use strict';
  window.__siteReady = true;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- menu (phone) ---------- */
  const toggle = document.querySelector('.menu-toggle');
  const links = document.getElementById('nav-links');
  if (toggle && links) {
    const setOpen = (open) => {
      links.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Menu';
    };
    toggle.addEventListener('click', () => setOpen(!links.classList.contains('is-open')));
    links.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && links.classList.contains('is-open')) { setOpen(false); toggle.focus(); } });
  }

  /* ---------- résumé: print button ---------- */
  document.querySelectorAll('[data-print]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => window.print()); });

  /* ---------- signature move: the slow crossfade of the large print ---------- */
  const prints = [...document.querySelectorAll('.print-frame img')];
  const caption = document.querySelector('.print-caption');
  const hero = document.querySelector('.hero');
  if (prints.length > 1 && hero) {
    let current = 0;
    let timer = null;
    let heroVisible = true;
    const show = (next) => {
      prints[current].classList.remove('is-on');
      current = next % prints.length;
      prints[current].classList.add('is-on');
      if (caption) {
        caption.classList.add('is-out');
        setTimeout(() => { caption.textContent = prints[current].dataset.caption || ''; caption.classList.remove('is-out'); }, 420);
      }
    };
    const start = () => { if (!timer && !reduce.matches && !document.hidden && heroVisible) timer = setInterval(() => show(current + 1), 6200); };
    const stop = () => { clearInterval(timer); timer = null; };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    if (reduce.addEventListener) reduce.addEventListener('change', () => (reduce.matches ? stop() : start()));
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; heroVisible ? start() : stop(); }).observe(hero);
  }

  /* ---------- entrances: each part arrives once, in reading order ---------- */
  const revealables = document.querySelectorAll('.reveal, .reveal-open, .reveal-fade');
  if (revealables.length) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0 });
    revealables.forEach((el) => io.observe(el));
  }

  /* ---------- slow drift on the large photographs, paused off screen ---------- */
  const drifters = document.querySelectorAll('.drift');
  if (drifters.length) {
    const dio = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle('is-paused', !entry.isIntersecting);
    });
    drifters.forEach((el) => dio.observe(el));
  }

  /* ---------- the live thing: hold a seat with SET ... NX EX ---------- */
  const demo = document.querySelector('[data-seat-demo]');
  if (demo) {
    const seats = [...demo.querySelectorAll('.seat-btn')];
    const log = demo.querySelector('.seat-log code');
    const status = demo.querySelector('.seat-status');
    const action = demo.querySelector('.seat-action');
    const HOLD = 300;
    let target = 14;
    let held = null;
    let left = 0;
    let tick = null;
    let rival = null;
    const lines = [];

    const seatEl = (n) => seats.find((s) => Number(s.dataset.seat) === n);
    const isTaken = (n) => seatEl(n).classList.contains('is-taken');
    const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; // taste-skill-ignore: a countdown clock (m:ss)
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const write = (...entries) => {
      for (const [kind, text] of entries) lines.push(kind ? `<span class="${kind}">${esc(text)}</span>` : esc(text));
      while (lines.length > 6) lines.shift();
      log.innerHTML = lines.join('\n');
    };
    const say = (text) => { status.textContent = text; };
    const label = () => { action.textContent = held ? `Release seat ${held}` : `Hold seat ${target}`; };

    const paint = () => {
      for (const s of seats) {
        const n = Number(s.dataset.seat);
        s.classList.toggle('is-mine', n === held);
        s.classList.toggle('is-target', n === target && n !== held);
        const state = n === held ? 'held by you' : s.classList.contains('is-taken') ? 'sold' : 'free';
        s.setAttribute('aria-label', `Seat ${n}, ${state}`);
        s.setAttribute('aria-pressed', String(n === target || n === held));
      }
      label();
    };

    const deny = (n) => {
      const el = seatEl(n);
      el.classList.remove('is-denied');
      void el.offsetWidth;
      el.classList.add('is-denied');
    };

    const release = (why) => {
      if (held == null) return;
      const n = held;
      clearInterval(tick); tick = null;
      clearTimeout(rival); rival = null;
      held = null;
      if (why === 'expired') {
        write(['c', `# seat:${n} expired after ${HOLD} seconds`]);
        say(`Your hold on seat ${n} ran out. The seat is free again.`);
      } else {
        write(['', `> DEL seat:${n}`], ['ok', '(integer) 1']);
        say(`Seat ${n} is free again.`);
      }
      paint();
    };

    const hold = () => {
      const n = target;
      if (isTaken(n)) {
        write(['', `> SET seat:${n} you NX EX ${HOLD}`], ['nil', '(nil)']);
        say(`Seat ${n} is already sold. Pick a free seat.`);
        deny(n);
        return;
      }
      held = n;
      left = HOLD;
      write(['', `> SET seat:${n} you NX EX ${HOLD}`], ['ok', 'OK']);
      say(`Seat ${n} is yours for ${clock(left)}.`);
      paint();
      tick = setInterval(() => {
        left -= 1;
        if (left <= 0) { release('expired'); return; }
        say(`Seat ${held} is yours for ${clock(left)}.${rival === 'done' ? ' The other passenger got nothing back, so the seat cannot be sold twice.' : ''}`);
      }, 1000);
      rival = setTimeout(() => {
        if (held !== n) return;
        write(['c', '# another passenger, same moment'], ['', `> SET seat:${n} other NX EX ${HOLD}`], ['nil', '(nil)']);
        deny(n);
        rival = 'done';
        say(`Seat ${n} is yours for ${clock(left)}. The other passenger got nothing back, so the seat cannot be sold twice.`);
      }, 1100);
    };

    seats.forEach((s) => {
      s.disabled = false;
      s.addEventListener('click', () => {
        const n = Number(s.dataset.seat);
        if (n === held) return;
        if (isTaken(n)) {
          write(['', `> SET seat:${n} you NX EX ${HOLD}`], ['nil', '(nil)']);
          say(`Seat ${n} is already sold. Pick a free seat.`);
          deny(n);
          return;
        }
        if (held != null) release();
        target = n;
        say(`Seat ${n} is free. Hold it before someone else does.`);
        paint();
      });
    });

    action.hidden = false;
    action.addEventListener('click', () => (held != null ? release() : hold()));
    lines.length = 0;
    write(['c', '# seat:14 is free'], ['', '> EXISTS seat:14'], ['', '(integer) 0']);
    say('Seat 14 is free. Hold it, and a second passenger will try for the same seat a moment later.');
    paint();
  }

  /* ---------- projects: the active row changes the picture ---------- */
  const rows = [...document.querySelectorAll('.projects-list .row')];
  const items = [...document.querySelectorAll('.stage-item')];
  if (rows.length && items.length) {
    let active = rows.find((r) => r.classList.contains('is-active')) || rows[0];
    const activate = (row) => {
      if (row === active && row.classList.contains('is-active')) return;
      active = row;
      for (const r of rows) {
        const on = r === row;
        r.classList.toggle('is-active', on);
        r.querySelector('.row-head').setAttribute('aria-expanded', String(on));
      }
      for (const it of items) it.classList.toggle('is-on', it.dataset.key === row.dataset.key);
    };
    /* a click or a key wins over the scroll for a moment, so the rows it moves cannot take over */
    let lastUser = 0;
    for (const r of rows) {
      const head = r.querySelector('.row-head');
      const pick = () => { lastUser = performance.now(); activate(r); };
      head.addEventListener('click', pick);
      head.addEventListener('focus', pick);
    }
    const rio = new IntersectionObserver((entries) => {
      if (performance.now() - lastUser < 1200) return;
      const hit = entries.find((entry) => entry.isIntersecting);
      if (hit) activate(hit.target);
    }, { rootMargin: '-48% 0px -48% 0px' });
    rows.forEach((r) => rio.observe(r));
    rows.forEach((r) => r.querySelector('.row-head').setAttribute('aria-expanded', String(r === active)));
  }
})();

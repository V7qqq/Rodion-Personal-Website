/* Shared helpers for the intro drafts. Each variant calls Intro.start(run), where run() returns a GSAP timeline. */
(() => {
  const root = document.documentElement; root.classList.add('js');
  const Q = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.get('motion') === 'reduce';
  const small = matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const G = window.gsap;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let tl = null;

  /* move an element so that its box lands on the target's box (both centres), keeping existing transforms.
     Values are functions, so GSAP measures both boxes when the tween starts, not when the timeline is built. */
  function dockTo(el, target, opts = {}) {
    let m = null;
    const measure = () => {
      if (m) return m;
      const a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
      const x = +G.getProperty(el, 'x') || 0, y = +G.getProperty(el, 'y') || 0, s = +G.getProperty(el, 'scale') || 1;
      return (m = { x: x + (b.left + b.width / 2) - (a.left + a.width / 2),
                    y: y + (b.top + b.height / 2) - (a.top + a.height / 2), s: s * (b.height / a.height) });
    };
    return G.to(el, Object.assign({
      x: () => measure().x, y: () => measure().y, scale: () => measure().s,
      duration: small ? .8 : 1.1, ease: 'expo.inOut',
    }, opts));
  }

  /* end state: header logo and hero appear */
  function reveal(instant) {
    document.body.classList.remove('locked');
    const show = ['.hdr .logo', '.hdr nav', '.hero > *'];
    if (instant || !G) { show.forEach(s => $$(s).forEach(e => e.style.visibility = 'visible')); return; }
    G.set(show.join(','), { visibility: 'visible' });
    G.from('.hdr nav', { opacity: 0, y: -10, duration: .8, ease: 'power3.out' });
    G.from('.hero > *', { opacity: 0, y: 40, duration: 1.1, stagger: .12, ease: 'expo.out' });
  }

  function start(run) {
    const intro = $('.intro');
    const go = () => {
      if (!G || reduce) { intro.hidden = true; reveal(true); return; }
      document.body.classList.add('locked'); intro.hidden = false;
      $$('.hdr .logo, .hdr nav, .hero > *').forEach(e => e.style.visibility = 'hidden');
      tl = window.__introTl = run({ G, $, $$, small, dockTo, done: () => { intro.hidden = true; reveal(false); } });
    };
    $('.skip').addEventListener('click', () => tl && tl.timeScale(10));
    $('#replay').addEventListener('click', () => location.reload());
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(go);
  }
  window.Intro = { start, dockTo, reduce, small };
})();

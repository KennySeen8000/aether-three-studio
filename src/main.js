import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createScene } from './scene.js';

gsap.registerPlugin(ScrollTrigger);
document.body.classList.add('loading');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- WebGL ---------- */
const scene = createScene(document.getElementById('webgl'));
const S = scene.state;
const mob = scene.isMobile;
scene.start();

/* ---------- Smooth scroll ---------- */
const lenis = new Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: !reduced });
lenis.stop();
lenis.on('scroll', (e) => { ScrollTrigger.update(); scene.setVelocity(e.velocity); });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const id = a.getAttribute('href');
    if (id === '#top') return lenis.scrollTo(0, { duration: 2 });
    const el = document.querySelector(id);
    const target = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    lenis.scrollTo(target, { duration: 2 });
  });
});

/* ---------- Clock ---------- */
const clock = document.getElementById('clock');
const tick = () => { clock.textContent = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); };
tick(); setInterval(tick, 10000);

/* ---------- Word split (manifesto) ---------- */
document.querySelectorAll('.words').forEach((el) => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
});

/* ---------- Cursor ---------- */
const cursor = document.querySelector('.cursor');
const dot = document.querySelector('.cursor-dot');
const label = document.querySelector('.cursor__label');
const cx = gsap.quickTo(cursor, 'x', { duration: 0.55, ease: 'power3' });
const cy = gsap.quickTo(cursor, 'y', { duration: 0.55, ease: 'power3' });
const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });

document.querySelectorAll('a, [data-magnetic]').forEach((el) => {
  el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
  el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
});
document.querySelectorAll('[data-cursor]').forEach((el) => {
  el.addEventListener('mouseenter', () => { label.textContent = el.dataset.cursor; cursor.classList.add('is-label'); });
  el.addEventListener('mouseleave', () => cursor.classList.remove('is-label', 'is-hover'));
});

/* ---------- Magnetic ---------- */
document.querySelectorAll('[data-magnetic]').forEach((el) => {
  const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
  const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
  el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    mx((e.clientX - (r.left + r.width / 2)) * 0.4);
    my((e.clientY - (r.top + r.height / 2)) * 0.4);
  });
  el.addEventListener('mouseleave', () => { mx(0); my(0); });
});

/* ---------- Preloader → intro ---------- */
const countEl = document.querySelector('.loader__count span');
const prog = { v: 0 };
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();

const loaderTl = gsap.timeline({ paused: true });
loaderTl
  .to(prog, { v: 100, duration: reduced ? 0.3 : 2.2, ease: 'power2.inOut', onUpdate: () => {
    countEl.textContent = Math.round(prog.v);
    gsap.set('.loader__bar i', { scaleX: prog.v / 100 });
  } })
  .to('.loader__count, .loader__label', { yPercent: -100, opacity: 0, duration: 0.6, ease: 'power3.in', stagger: 0.05 })
  .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '-=0.2')
  .add(() => { document.body.classList.remove('loading'); lenis.start(); })
  .to(S, { intro: 1, duration: 2.4, ease: 'elastic.out(1, 0.55)' }, '-=0.7')
  .from('.hero .split', { yPercent: 115, rotate: 4, duration: 1.4, ease: 'expo.out', stagger: 0.12 }, '<0.1')
  .from('.hero__meta span, .nav > *', { y: -20, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.06 }, '<0.3')
  .from('.hero .reveal, .scroll-hint', { y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }, '<0.2');

gsap.set('.loader', { clipPath: 'inset(0 0 0% 0)' });
fontsReady.then(() => { loaderTl.play(); initScroll(); });

/* ---------- Scroll choreography ---------- */
const col = (hex) => { const c = new (S.colA.constructor)(hex); return { r: c.r, g: c.g, b: c.b }; };
const K = {
  hero:      { x: mob ? 0 : 1.6, y: mob ? 0.6 : 0, z: 0, scale: 1, amp: 0.22, freq: 1.1, speed: 0.25, rotY: 0, ringsOpacity: 0.25, bloom: 0.55, warp: 0, c: ['#0c0a2a', '#3a1cff', '#d4ff00'] },
  manifesto: { x: mob ? 0 : 1.9, y: mob ? -0.4 : -0.1, z: 0, scale: mob ? 0.8 : 1.15, amp: 0.42, freq: 1.7, speed: 0.4, rotY: 2, ringsOpacity: 0.25, bloom: 0.75, warp: 0, c: ['#1a0500', '#ff4d00', '#ffb800'] },
  work:      { x: 0, y: 0.2, z: -3, scale: 1.5, amp: 0.18, freq: 0.9, speed: 0.2, rotY: 4, ringsOpacity: 0.08, bloom: 0.45, warp: 1, c: ['#020814', '#0a3cff', '#00e0ff'] },
  stats:     { x: mob ? 0 : -1.9, y: 0, z: 0, scale: mob ? 0.7 : 0.95, amp: 0.3, freq: 2.4, speed: 0.6, rotY: 6, ringsOpacity: 0.3, bloom: 0.7, warp: 0, c: ['#0a1400', '#5aff00', '#d4ff00'] },
  contact:   { x: 0, y: mob ? 0 : -0.3, z: -1.5, scale: 1.8, amp: 0.55, freq: 1.2, speed: 0.35, rotY: 8, ringsOpacity: 0.15, bloom: 0.9, warp: 0, c: ['#14000a', '#ff007a', '#7a00ff'] },
};
function morph(trigger, start, end, a, b) {
  const { c: ca, ...fa } = a; const { c: cb, ...fb } = b;
  const o = { ease: 'none', immediateRender: false };
  gsap.timeline({ scrollTrigger: { trigger, start, end, scrub: true } })
    .fromTo(S, fa, { ...fb, ...o }, 0)
    .fromTo(S.colA, col(ca[0]), { ...col(cb[0]), ...o }, 0)
    .fromTo(S.colB, col(ca[1]), { ...col(cb[1]), ...o }, 0)
    .fromTo(S.colC, col(ca[2]), { ...col(cb[2]), ...o }, 0);
}

function initScroll() {
  // Hero parallax out
  gsap.to('.hero__title', { yPercent: -30, opacity: 0.2, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // Marquee driven by scroll velocity
  const mq = gsap.to('.marquee__track', { xPercent: -50, duration: 22, ease: 'none', repeat: -1 });
  let dir = 1;
  lenis.on('scroll', ({ velocity }) => {
    if (velocity !== 0) dir = velocity > 0 ? 1 : -1;
    gsap.to(mq, { timeScale: dir * (1 + Math.min(Math.abs(velocity) * 0.3, 6)), duration: 0.3, overwrite: true });
    gsap.to('.marquee__track', { skewX: gsap.utils.clamp(-12, 12, -velocity * 0.4), duration: 0.4, overwrite: 'auto' });
  });

  // Manifesto: words light up + orb gets spiky, warm palette
  gsap.to('.manifesto .w', { opacity: 1, stagger: 0.05, ease: 'none',
    scrollTrigger: { trigger: '.manifesto__text', start: 'top 80%', end: 'bottom 40%', scrub: true } });
  morph('.manifesto', 'top bottom', 'center center', K.hero, K.manifesto);

  // Horizontal work section
  const track = document.querySelector('.work__track');
  const dist = () => track.scrollWidth - window.innerWidth;
  const hz = gsap.to(track, { x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.work', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true,
      onUpdate: (self) => gsap.set('.work__progress i', { scaleX: self.progress }) } });
  gsap.utils.toArray('.card').forEach((card) => {
    gsap.from(card.querySelector('.card__visual'), { scale: 0.85, rotate: -3, ease: 'none',
      scrollTrigger: { trigger: card, containerAnimation: hz, start: 'left right', end: 'center center', scrub: true } });
  });
  morph('.work', 'top bottom', 'top top', K.manifesto, K.work);

  // Stats
  morph('.stats', 'top bottom', 'center center', K.work, K.stats);

  document.querySelectorAll('[data-count]').forEach((el) => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.count, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); },
      scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  // Contact: orb centered, huge, magenta
  morph('.contact', 'top bottom', 'top top', K.stats, K.contact);

  // Line reveals for headings outside hero
  gsap.utils.toArray('.stats__claim, .contact__big').forEach((h) => {
    gsap.from(h.querySelectorAll('.split'), { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  gsap.utils.toArray('.label').forEach((l) => {
    gsap.from(l, { opacity: 0, x: -30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 90%' } });
  });

  ScrollTrigger.refresh();
}

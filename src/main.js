import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createScene } from './scene.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
document.body.classList.add('loading');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Contacto (WhatsApp) ---------- */
const PHONE = '56940539313';
const BASE_MSG = 'Hola! Vi su página en la feria de proyectos y me gustaría cotizar';
document.querySelectorAll('[data-wa]').forEach((a) => {
  const svc = a.dataset.service;
  const msg = svc ? `${BASE_MSG} ${svc}.` : `${BASE_MSG}.`;
  a.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`;
  a.target = '_blank';
  a.rel = 'noopener';
});

/* ---------- WebGL ---------- */
const scene = createScene(document.getElementById('webgl'));
const S = scene.state;
const mob = scene.isMobile;

/* ---------- Smooth scroll ---------- */
const lenis = new Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: !reduced });
lenis.stop();
lenis.on('scroll', (e) => { ScrollTrigger.update(); scene.setVelocity(e.velocity); });
gsap.ticker.add((t) => { lenis.raf(t * 1000); scene.render(t); });
gsap.ticker.lagSmoothing(0);

function scrollToHash(id) {
  if (id === '#top') return lenis.scrollTo(0, { duration: 2 });
  const el = document.querySelector(id);
  if (!el) return;
  const target = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  lenis.scrollTo(target, { duration: 2, offset: mob ? -20 : 0 });
}

/* ---------- Mobile menu ---------- */
const menu = document.querySelector('.menu');
const burger = document.querySelector('.nav__burger');
let menuOpen = false;
const menuTl = gsap.timeline({ paused: true })
  .set(menu, { visibility: 'visible' })
  .to(menu, { clipPath: 'circle(150% at calc(100% - 2.6rem) 2.6rem)', duration: 0.9, ease: 'expo.inOut' })
  .from('.menu__links a span', { yPercent: 110, duration: 0.8, ease: 'expo.out', stagger: 0.06 }, '-=0.35')
  .from('.menu__cta', { y: 20, opacity: 0, duration: 0.6, ease: 'power3.out' }, '-=0.5');
function toggleMenu(force) {
  menuOpen = force ?? !menuOpen;
  document.body.classList.toggle('menu-open', menuOpen);
  burger.setAttribute('aria-expanded', menuOpen);
  menu.setAttribute('aria-hidden', !menuOpen);
  if (menuOpen) { nav.classList.remove('is-hidden'); lenis.stop(); menuTl.timeScale(1).play(); }
  else { lenis.start(); menuTl.timeScale(1.6).reverse(); }
}
burger.addEventListener('click', () => toggleMenu());

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const id = a.getAttribute('href');
    if (menuOpen) { toggleMenu(false); setTimeout(() => scrollToHash(id), 450); }
    else scrollToHash(id);
  });
});

/* ---------- Nav: letter roll, scroll states, section indicator ---------- */
document.querySelectorAll('.roll').forEach((el) => {
  el.setAttribute('aria-label', el.textContent);
  el.innerHTML = [...el.textContent].map((c, i) => `<span class="ch" aria-hidden="true" style="--i:${i}">${c}</span>`).join('');
});
const nav = document.querySelector('.nav');
const progressBar = document.querySelector('.nav-progress i');
let lastScroll = 0;
lenis.on('scroll', ({ scroll, progress }) => {
  nav.classList.toggle('is-scrolled', scroll > 60);
  const down = scroll > lastScroll;
  if (!menuOpen && Math.abs(scroll - lastScroll) > 2) nav.classList.toggle('is-hidden', down && scroll > 500);
  lastScroll = scroll;
  progressBar.style.transform = `scaleX(${progress || 0})`;
});

const navLinks = document.querySelector('.nav__links');
const indicator = document.querySelector('.nav__indicator');
let activeLink = null;
function moveIndicator(link) {
  if (!link) return gsap.to(indicator, { opacity: 0, scale: 0.8, duration: 0.4, ease: 'power3.out' });
  gsap.to(indicator, { x: link.offsetLeft, width: link.offsetWidth, opacity: 1, scale: 1, duration: 0.7, ease: 'expo.out' });
}
function setActive(id) {
  const link = id ? navLinks.querySelector(`[data-section="${id}"]`) : null;
  if (link === activeLink) return;
  navLinks.querySelectorAll('a').forEach((a) => a.classList.toggle('is-active', a === link));
  activeLink = link;
  if (!navLinks.matches(':hover')) moveIndicator(link);
}
navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('mouseenter', () => moveIndicator(a)));
navLinks.addEventListener('mouseleave', () => moveIndicator(activeLink));

function initScrollSpy() {
  ['manifesto', 'work', 'process', 'contact'].forEach((id) => {
    const el = document.getElementById(id);
    const trigger = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    ScrollTrigger.create({ trigger, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => { if (self.isActive) setActive(id); else if (activeLink?.dataset.section === id) setActive(null); } });
  });
}

/* ---------- Clock ---------- */
const clock = document.getElementById('clock');
const tick = () => { clock.textContent = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Santiago' }); };
tick(); setInterval(tick, 10000);

/* ---------- Word split (manifesto) ---------- */
document.querySelectorAll('.words').forEach((el) => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
});

/* ---------- Cursor + magnetic (desktop only) ---------- */
if (finePointer) {
  const cursor = document.querySelector('.cursor');
  const dot = document.querySelector('.cursor-dot');
  const label = document.querySelector('.cursor__label');
  const cx = gsap.quickTo(cursor, 'x', { duration: 0.55, ease: 'power3' });
  const cy = gsap.quickTo(cursor, 'y', { duration: 0.55, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
  window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });

  document.querySelectorAll('a, button, [data-magnetic]').forEach((el) => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });
  document.querySelectorAll('[data-cursor]').forEach((el) => {
    el.addEventListener('mouseenter', () => { label.textContent = el.dataset.cursor; cursor.classList.add('is-label'); });
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-label', 'is-hover'));
  });

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - (r.left + r.width / 2)) * 0.35);
      my((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener('mouseleave', () => { mx(0); my(0); });
  });
}

/* ---------- Fit big headings to screen width on phones ---------- */
const FIT = ['.hero__title', '.process__claim', '.contact__big'];
function fitText() {
  const phone = window.matchMedia('(max-width: 700px)').matches;
  FIT.forEach((sel) => {
    const el = document.querySelector(sel);
    el.style.fontSize = '';
    if (!phone) return;
    el.style.fontSize = '100px';
    const widest = Math.max(...[...el.querySelectorAll('.split')].map((s) => s.offsetWidth));
    el.style.fontSize = Math.floor((100 * el.clientWidth / widest) * 0.93) + "px";
  });
}
let lastW = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === lastW) return;
  lastW = window.innerWidth; fitText(); ScrollTrigger.refresh();
});

/* ---------- Preloader → intro ---------- */
const countEl = document.querySelector('.loader__count span');
const prog = { v: 0 };
const fontsReady = document.fonts
  ? Promise.race([
      Promise.all([document.fonts.load('800 100px Syne'), document.fonts.load('500 100px Syne'), document.fonts.load('400 16px Inter')]).then(() => document.fonts.ready),
      new Promise((r) => setTimeout(r, 4000)),
    ])
  : Promise.resolve();
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { fitText(); ScrollTrigger.refresh(); });

const loaderTl = gsap.timeline({ paused: true });
loaderTl
  .to(prog, { v: 100, duration: reduced ? 0.3 : 2, ease: 'power2.inOut', onUpdate: () => {
    countEl.textContent = Math.round(prog.v);
    gsap.set('.loader__bar i', { scaleX: prog.v / 100 });
  } })
  .to('.loader__count, .loader__label', { yPercent: -100, opacity: 0, duration: 0.6, ease: 'power3.in', stagger: 0.05 })
  .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '-=0.2')
  .add(() => { document.body.classList.remove('loading'); lenis.start(); document.querySelector('.loader').remove(); })
  .to(S, { intro: 1, duration: 2.4, ease: 'elastic.out(1, 0.55)' }, '-=0.7')
  .from('.hero .split', { yPercent: 115, rotate: 4, duration: 1.4, ease: 'expo.out', stagger: 0.1 }, '<0.1')
  .from('.nav__bar', { y: -40, opacity: 0, duration: 1.2, ease: 'expo.out' }, '<0.2')
  .from('.hero__meta span', { y: -20, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.05 }, '<0.1')
  .from('.hero .reveal, .scroll-hint', { y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }, '<0.2')
  .to('.wa-float', { scale: 1, duration: 0.8, ease: 'back.out(2)' }, '<0.4');

gsap.set('.loader', { clipPath: 'inset(0 0 0% 0)' });
fontsReady.then(() => { fitText(); loaderTl.play(); initScroll(); });

/* ---------- Scroll choreography ---------- */
const col = (hex) => { const c = new (S.colA.constructor)(hex); return { r: c.r, g: c.g, b: c.b }; };
// Orb keyframes per section (desktop / phone)
const K = {
  hero:     mob ? { x: 0, y: 1.15, z: 0, scale: 0.62, amp: 0.22, freq: 1.1, speed: 0.125, rotY: 0, ringsOpacity: 0.2, bloom: 0.55, warp: 0 }
                : { x: 1.6, y: 0, z: 0, scale: 1, amp: 0.22, freq: 1.1, speed: 0.125, rotY: 0, ringsOpacity: 0.25, bloom: 0.55, warp: 0 },
  manifesto: mob ? { x: 0.5, y: -1.35, z: 0, scale: 0.45, amp: 0.32, freq: 1.6, speed: 0.2, rotY: 1, ringsOpacity: 0.2, bloom: 0.7, warp: 0 }
                 : { x: 1.9, y: -0.1, z: 0, scale: 1.15, amp: 0.32, freq: 1.6, speed: 0.2, rotY: 1, ringsOpacity: 0.25, bloom: 0.75, warp: 0 },
  work:     mob ? { x: 0, y: 0, z: -3, scale: 0.7, amp: 0.18, freq: 0.9, speed: 0.1, rotY: 2, ringsOpacity: 0.06, bloom: 0.4, warp: 0.4 }
                : { x: 0, y: 0.2, z: -3, scale: 1.3, amp: 0.18, freq: 0.9, speed: 0.1, rotY: 2, ringsOpacity: 0.08, bloom: 0.45, warp: 0.4 },
  process:  mob ? { x: 0.95, y: 1.1, z: 0, scale: 0.4, amp: 0.3, freq: 1.6, speed: 0.3, rotY: 3, ringsOpacity: 0.25, bloom: 0.65, warp: 0 }
                : { x: -1.9, y: 0, z: 0, scale: 0.95, amp: 0.3, freq: 1.6, speed: 0.3, rotY: 3, ringsOpacity: 0.3, bloom: 0.7, warp: 0 },
  contact:  mob ? { x: 0, y: 1.2, z: -1, scale: 0.75, amp: 0.32, freq: 1.2, speed: 0.175, rotY: 4, ringsOpacity: 0.12, bloom: 0.85, warp: 0 }
                : { x: 0, y: -0.3, z: -1.5, scale: 1.4, amp: 0.32, freq: 1.2, speed: 0.175, rotY: 4, ringsOpacity: 0.15, bloom: 0.9, warp: 0 },
};
const PAL = {
  hero: ['#0c0a2a', '#3a1cff', '#d4ff00'], manifesto: ['#1a0500', '#ff4d00', '#ffb800'],
  work: ['#020814', '#0a3cff', '#00e0ff'], process: ['#0a1400', '#5aff00', '#d4ff00'], contact: ['#14000a', '#ff007a', '#7a00ff'],
};
function morph(trigger, start, end, a, b) {
  const o = { ease: 'none', immediateRender: false };
  gsap.timeline({ scrollTrigger: { trigger, start, end, scrub: true } })
    .fromTo(S, K[a], { ...K[b], ...o }, 0)
    .fromTo(S.colA, col(PAL[a][0]), { ...col(PAL[b][0]), ...o }, 0)
    .fromTo(S.colB, col(PAL[a][1]), { ...col(PAL[b][1]), ...o }, 0)
    .fromTo(S.colC, col(PAL[a][2]), { ...col(PAL[b][2]), ...o }, 0);
}

function initScroll() {
  Object.assign(S, K.hero);

  // Hero parallax out
  gsap.to('.hero__title', { yPercent: mob ? -15 : -30, opacity: 0.2, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // Marquee driven by scroll velocity
  const mq = gsap.to('.marquee__track', { xPercent: -50, duration: mob ? 16 : 22, ease: 'none', repeat: -1 });
  let dir = 1;
  // quickTo reuses one tween instead of creating two new tweens on every scroll event
  const mqSpeed = gsap.quickTo(mq, 'timeScale', { duration: 0.3 });
  const mqSkew = gsap.quickTo('.marquee__track', 'skewX', { duration: 0.4 });
  lenis.on('scroll', ({ velocity }) => {
    if (velocity !== 0) dir = velocity > 0 ? 1 : -1;
    mqSpeed(dir * (1 + Math.min(Math.abs(velocity) * 0.1, 2)));
    mqSkew(gsap.utils.clamp(-5, 5, -velocity * 0.15));
  });

  // Manifesto words light up
  gsap.to('.manifesto .w', { opacity: 1, stagger: 0.05, ease: 'none',
    scrollTrigger: { trigger: '.manifesto__text', start: 'top 85%', end: 'bottom 45%', scrub: true } });
  morph('.manifesto', 'top bottom', 'center center', 'hero', 'manifesto');

  // Services
  const mm = gsap.matchMedia();
  mm.add('(min-width: 701px)', () => {
    const track = document.querySelector('.work__track');
    const dist = () => track.scrollWidth - window.innerWidth;
    const hz = gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.work', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set('.work__progress i', { scaleX: self.progress }) } });
    gsap.utils.toArray('.card').forEach((card) => {
      gsap.from(card.querySelector('.card__visual'), { scale: 0.85, rotate: -3, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: hz, start: 'left right', end: 'center center', scrub: true } });
    });
  });
  mm.add('(max-width: 700px)', () => {
    gsap.utils.toArray('.card').forEach((card) => {
      gsap.from(card, { y: 80, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%' } });
      gsap.fromTo(card.querySelector('.card__img'), { yPercent: -6 }, { yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
  morph('.work', 'top bottom', 'top top', 'manifesto', 'work');

  // Process
  morph('.process', 'top bottom', 'center center', 'work', 'process');
  gsap.from('.step', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12,
    scrollTrigger: { trigger: '.steps', start: 'top 85%' } });

  // Contact
  morph('.contact', 'top bottom', 'top top', 'process', 'contact');
  gsap.from('.contact__row > *', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
    scrollTrigger: { trigger: '.contact__row', start: 'top 92%' } });

  // Line reveals for headings outside hero
  gsap.utils.toArray('.process__claim, .contact__big').forEach((h) => {
    gsap.from(h.querySelectorAll('.split'), { yPercent: 115, rotate: 3, duration: 1.3, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  gsap.utils.toArray('.label').forEach((l) => {
    gsap.from(l, { opacity: 0, x: -30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 90%' } });
  });

  initScrollSpy();
  ScrollTrigger.refresh();
}

# ÆTHER — Estudio de experiencias inmersivas (demo)

Landing page ficticia con animaciones 3D en tiempo real.

- **Three.js**: orbe con shader de ruido simplex (desplazamiento + normales recalculadas), color iridiscente con fresnel, anillos orbitales, campo de partículas.
- **Post-procesado**: bloom + aberración cromática y viñeta que reaccionan a la velocidad del scroll.
- **GSAP + ScrollTrigger + Lenis**: smooth scroll, coreografía del orbe por sección, scroll horizontal pinneado, revelado de texto, contadores, marquee sensible a la velocidad.
- Cursor personalizado, botones magnéticos, preloader, grano de película.

```bash
npm install
npm run dev     # desarrollo
npm run build   # build de producción en dist/
```

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const noise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const orbVertex = /* glsl */ `
uniform float uTime; uniform float uAmp; uniform float uFreq; uniform float uSpeed;
uniform vec3 uMouse; uniform float uMouseForce;
varying vec3 vNormal; varying vec3 vView; varying float vDisp; varying vec3 vPos;
${noise}
float field(vec3 p){
  float n = snoise(p*uFreq + uTime);
  n += 0.5*snoise(p*uFreq*2.1 - uTime*1.3);
  float m = smoothstep(1.1, 0.0, distance(normalize(p), uMouse)) * uMouseForce;
  return n*uAmp + m*0.35;
}
vec3 displace(vec3 p){ return p + normalize(p)*field(p); }
void main(){
  vec3 p = position;
  float f = field(p);
  vec3 dp = p + normalize(p)*f;
  vec3 t = normalize(cross(normal, vec3(0.0,1.0,0.0)) + 0.0001);
  vec3 b = normalize(cross(normal, t));
  float e = 0.01;
  float R = length(p);
  vec3 n1 = displace(normalize(p + t*e)*R);
  vec3 n2 = displace(normalize(p + b*e)*R);
  vec3 nrm = normalize(cross(n1 - dp, n2 - dp));
  if(dot(nrm, normal) < 0.0) nrm = -nrm;
  vDisp = f;
  vec4 mv = modelViewMatrix*vec4(dp,1.0);
  vNormal = normalize(normalMatrix*nrm);
  vView = normalize(-mv.xyz);
  vPos = dp;
  gl_Position = projectionMatrix*mv;
}`;

const orbFragment = /* glsl */ `
uniform vec3 uColA; uniform vec3 uColB; uniform vec3 uColC; uniform float uTime;
varying vec3 vNormal; varying vec3 vView; varying float vDisp; varying vec3 vPos;
vec3 pal(float t, vec3 a, vec3 b, vec3 c, vec3 d){ return a + b*cos(6.28318*(c*t+d)); }
void main(){
  float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.4);
  vec3 L = normalize(vec3(0.6, 0.8, 0.9));
  float diff = max(dot(vNormal, L), 0.0);
  float spec = pow(max(dot(reflect(-L, vNormal), vView), 0.0), 48.0);
  float t = vDisp*1.6 + fres*0.8 + vPos.y*0.25 + uTime*0.05;
  vec3 irid = pal(t, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0,0.33,0.67));
  vec3 base = mix(uColA, uColB, smoothstep(-0.3, 0.4, vDisp));
  vec3 col = base*(0.18 + diff*0.75);
  col = mix(col, irid*uColC, fres*0.9);
  col += spec*0.9 + fres*uColC*0.6;
  gl_FragColor = vec4(col, 1.0);
}`;

const finalShader = {
  uniforms: { tDiffuse: { value: null }, uAberration: { value: 0.0 }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uAberration; varying vec2 vUv;
    void main(){
      vec2 dir = vUv - 0.5; float d = length(dir);
      vec2 off = dir * (0.0025 + uAberration) * d * 2.0;
      vec3 c;
      c.r = texture2D(tDiffuse, vUv + off).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv - off).b;
      c *= smoothstep(1.05, 0.25, d);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function createScene(canvas) {
  const isMobile = window.matchMedia('(max-width: 700px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // Adaptive resolution: start at a sane cap, drop it if the GPU can't keep up
  let dpr = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5);
  const MIN_DPR = isMobile ? 0.75 : 0.9;
  renderer.setPixelRatio(dpr);
  const size = () => [canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight];
  renderer.setSize(...size(), false);
  renderer.setClearColor(0x07070a, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07070a, 0.06);
  const camera = new THREE.PerspectiveCamera(35, size()[0] / size()[1], 0.1, 100);
  camera.position.set(0, 0, 7);

  const root = new THREE.Group();
  scene.add(root);

  // ORB
  const orbUniforms = {
    uTime: { value: 0 }, uAmp: { value: 0.22 }, uFreq: { value: 1.1 }, uSpeed: { value: 0.25 },
    uMouse: { value: new THREE.Vector3(0, 0, 1) }, uMouseForce: { value: 0 },
    uColA: { value: new THREE.Color('#0c0a2a') }, uColB: { value: new THREE.Color('#3a1cff') },
    uColC: { value: new THREE.Color('#d4ff00') },
  };
  // Indexed geometry: shared vertices run the (heavy) noise shader once instead of ~6 times
  const orbGeo = new THREE.IcosahedronGeometry(1.35, isMobile ? 40 : 64);
  orbGeo.deleteAttribute('uv');
  const orb = new THREE.Mesh(
    mergeVertices(orbGeo, 1e-4),
    new THREE.ShaderMaterial({ vertexShader: orbVertex, fragmentShader: orbFragment, uniforms: orbUniforms })
  );
  root.add(orb);

  // RINGS
  const rings = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf2f0ea, transparent: true, opacity: 0.25 });
  [2.1, 2.45, 2.9].forEach((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035 + i * 0.001, 8, 256), ringMat);
    ring.rotation.x = Math.PI / 2 + (i - 1) * 0.35;
    ring.rotation.y = (i - 1) * 0.25;
    rings.add(ring);
  });
  // small satellite on outer ring
  const sat = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), new THREE.MeshBasicMaterial({ color: 0xd4ff00 }));
  rings.add(sat);
  root.add(rings);

  // PARTICLES
  const count = isMobile ? 1800 : 4000;
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.pow(Math.random(), 0.6) * 14;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.6, r * Math.cos(ph) - 4], i * 3);
    rnd[i] = Math.random();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const pUniforms = { uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() }, uWarp: { value: 0 } };
  const particles = new THREE.Points(pGeo, new THREE.ShaderMaterial({
    uniforms: pUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uPixel; uniform float uWarp; attribute float aRnd; varying float vA;
      void main(){
        vec3 p = position;
        p.y += sin(uTime*0.3 + aRnd*20.0)*0.15;
        p.z += uWarp*aRnd*2.0;
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        gl_PointSize = (1.0 + aRnd*2.5) * uPixel * (14.0 / -mv.z) * (1.0 + uWarp*0.6);
        vA = 0.35 + 0.65*sin(uTime*1.5 + aRnd*40.0)*0.5 + 0.3;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor = vec4(vec3(0.95,0.94,0.9), smoothstep(0.5,0.0,d)*vA*0.8); }`,
  }));
  scene.add(particles);

  // POSTPROCESSING
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(...size()), 0.55, 0.45, 0.3);
  if (isMobile) {
    // Bloom is a blur anyway: compute it at half resolution on phones
    const setSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => setSize(Math.round(w / 2), Math.round(h / 2));
  }
  composer.addPass(bloom);
  const finalPass = new ShaderPass(finalShader);
  composer.addPass(finalPass);
  composer.addPass(new OutputPass());

  // Scroll-driven state (animated by GSAP in main.js)
  const state = {
    x: isMobile ? 0 : 1.6, y: isMobile ? 0.6 : 0, z: 0, scale: 1, amp: 0.22, freq: 1.1, speed: 0.125,
    rotY: 0, ringsOpacity: 0.25, bloom: 0.55, warp: 0, intro: 0,
    colA: new THREE.Color('#0c0a2a'), colB: new THREE.Color('#3a1cff'), colC: new THREE.Color('#d4ff00'),
  };

  // Smoothed copy of state (scroll writes targets instantly; we ease toward them here)
  const cur = { ...state, colA: state.colA.clone(), colB: state.colB.clone(), colC: state.colC.clone() };
  const NUM = Object.keys(state).filter((k) => typeof state[k] === 'number' && k !== 'intro');

  const mouse = new THREE.Vector2();
  const mouseSmooth = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const hitSphere = new THREE.Sphere(new THREE.Vector3(), 1.5);
  let hover = 0;
  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  });

  let velocity = 0;
  const setVelocity = (v) => { velocity = v; };

  function resize() {
    const [w, h] = size();
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr);
    renderer.setSize(w, h, false); composer.setSize(w, h);
    pUniforms.uPixel.value = dpr;
  }
  // Observe the canvas itself (catches scrollbars, rotation and toolbar changes)
  new ResizeObserver(resize).observe(canvas);

  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  let frames = 0, slowAcc = 0, lastT = 0, phase = 0;
  // Frame-rate independent easing (same feel at 60, 90 or 120 Hz)
  const ease = (base, dt) => 1 - Math.pow(1 - base, dt * 60);

  // t = seconds, called from gsap.ticker (one shared rAF for GSAP, Lenis and WebGL)
  function render(t) {
    const dt = Math.min(t - lastT || 1 / 60, 0.1);
    lastT = t;
    if (document.hidden) return;

    // Adaptive quality: sample 90 frames; if average < ~45 fps, lower resolution
    frames++; slowAcc += dt;
    if (frames === 90) {
      if (slowAcc / frames > 1 / 45 && dpr > MIN_DPR) { dpr = Math.max(MIN_DPR, dpr - 0.25); resize(); }
      frames = 0; slowAcc = 0;
    }

    const k06 = ease(0.035, dt); // slower, calmer transitions between sections
    mouseSmooth.lerp(mouse, k06);
    for (const k of NUM) cur[k] += (state[k] - cur[k]) * k06;
    cur.colA.lerp(state.colA, k06); cur.colB.lerp(state.colB, k06); cur.colC.lerp(state.colC, k06);

    // Orb transform
    const sFit = isMobile ? 1 : Math.max(0.6, Math.min(1, camera.aspect / 1.2));
    const s = cur.scale * sFit * state.intro;
    // Portrait tablets: pull the orb toward the center so it isn't cut off
    const xFit = isMobile ? 1 : Math.min(1, camera.aspect / 1.5);
    root.position.set(cur.x * xFit + mouseSmooth.x * 0.15, cur.y + mouseSmooth.y * 0.1, cur.z);
    root.scale.setScalar(Math.max(s, 0.0001));
    orb.rotation.y = t * 0.05 + cur.rotY + mouseSmooth.x * 0.4;
    orb.rotation.x = -mouseSmooth.y * 0.3;
    rings.rotation.z = t * 0.05;
    rings.rotation.x = mouseSmooth.y * 0.25;
    rings.rotation.y = mouseSmooth.x * 0.25 + cur.rotY * 0.5;
    ringMat.opacity = cur.ringsOpacity;
    sat.position.set(Math.cos(t * 0.6) * 2.9, 0, Math.sin(t * 0.6) * 2.9).applyEuler(rings.children[2].rotation);

    // Mouse interaction: raycast onto orb to bulge it
    raycaster.setFromCamera(mouseSmooth, camera);
    hitSphere.center.copy(root.position); hitSphere.radius = 1.5 * Math.max(s, 0.01);
    const hit = raycaster.ray.intersectSphere(hitSphere, tmp);
    hover += ((hit ? 1 : 0) - hover) * ease(0.05, dt);
    if (hit) {
      const local = orb.worldToLocal(tmp2.copy(tmp)).normalize();
      orbUniforms.uMouse.value.lerp(local, ease(0.15, dt));
    }
    orbUniforms.uMouseForce.value = hover;

    phase += cur.speed * dt;
    orbUniforms.uTime.value = phase;
    orbUniforms.uAmp.value = cur.amp + Math.min(Math.abs(velocity) * 0.001, 0.06);
    orbUniforms.uFreq.value = cur.freq;
    orbUniforms.uSpeed.value = cur.speed;
    orbUniforms.uColA.value.copy(cur.colA);
    orbUniforms.uColB.value.copy(cur.colB);
    orbUniforms.uColC.value.copy(cur.colC);

    pUniforms.uTime.value = t;
    pUniforms.uWarp.value += (Math.min(Math.abs(velocity) * 0.008, 0.5) + cur.warp - pUniforms.uWarp.value) * ease(0.04, dt);
    particles.rotation.y = t * 0.015 + mouseSmooth.x * 0.08;
    particles.rotation.x = mouseSmooth.y * 0.05;

    camera.position.x = mouseSmooth.x * 0.25;
    camera.position.y = mouseSmooth.y * 0.2;
    camera.lookAt(0, 0, 0);

    bloom.strength = cur.bloom + hover * 0.25;
    finalPass.uniforms.uAberration.value += (Math.min(Math.abs(velocity) * 0.0002, 0.006) - finalPass.uniforms.uAberration.value) * ease(0.1, dt);

    composer.render();
  }

  return { state, render, setVelocity, isMobile };
}

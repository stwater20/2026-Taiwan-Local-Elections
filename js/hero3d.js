import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const wrap = document.getElementById('hero-gl');
const hud = document.getElementById('hud-hover');
const APP = window.APP;
const topo = APP && (await APP.topo);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (topo && window.d3 && window.topojson) init();

function init() {
  const mobile = innerWidth < 760;
  /* ---------- sample county shapes on a canvas ---------- */
  const CW = 1000, CH = 1300;
  const feats = topojson.feature(topo, topo.objects.counties).features.filter(f => !['W', 'Z'].includes(f.properties.COUNTYID));
  const pj = d3.geoMercator().fitExtent([[30, 30], [CW - 30, CH - 30]], { type: 'FeatureCollection', features: feats });
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const cx = cv.getContext('2d');
  const path = d3.geoPath(pj, cx);
  feats.forEach((f, i) => { cx.fillStyle = `rgb(${i + 1},0,0)`; cx.beginPath(); path(f); cx.fill(); });
  const px = cx.getImageData(0, 0, CW, CH).data;
  const idAt = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= CW || y >= CH) return -1; const o = (y * CW + x) * 4; return px[o + 3] === 255 ? px[o] - 1 : -1; };
  const recs = feats.map(f => APP.byId[f.properties.COUNTYID]);
  const tMin = 57, tMax = 72.2;
  const heightOf = r => 0.35 + Math.pow(Math.max(0, (r.turnout - tMin) / (tMax - tMin)), 1.15) * 2.6;
  const MAXH = 3.0;

  const step = mobile ? 11 : 7, LEVELS = mobile ? 5 : 7;
  const pos = [], aLevel = [], aRand = [], aCounty = [], aTop = [], aAbs = [];
  for (let y = 0; y < CH; y += step) for (let x = 0; x < CW; x += step) {
    const jx = x + (Math.random() - .5) * step * .6, jy = y + (Math.random() - .5) * step * .6;
    const id = idAt(jx, jy); if (id < 0) continue;
    const h = heightOf(recs[id]), r = Math.random();
    for (let j = 0; j < LEVELS; j++) {
      const lv = j / (LEVELS - 1), yy = h * lv;
      pos.push((jx - CW / 2) / 100, yy, (jy - CH / 2) / 100);
      aLevel.push(lv); aRand.push(r); aCounty.push(id); aTop.push(j === LEVELS - 1 ? 1 : 0); aAbs.push(yy / MAXH);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aLevel', new THREE.Float32BufferAttribute(aLevel, 1));
  geo.setAttribute('aRand', new THREE.Float32BufferAttribute(aRand, 1));
  geo.setAttribute('aCounty', new THREE.Float32BufferAttribute(aCounty, 1));
  geo.setAttribute('aTop', new THREE.Float32BufferAttribute(aTop, 1));
  geo.setAttribute('aAbs', new THREE.Float32BufferAttribute(aAbs, 1));

  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  const uniforms = {
    uTime: { value: 0 }, uProgress: { value: reduced ? 1 : 0 }, uMouse: { value: new THREE.Vector3(99, 0, 99) },
    uHover: { value: -1 }, uPixel: { value: dpr }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uProgress, uHover, uPixel; uniform vec3 uMouse;
      attribute float aLevel, aRand, aCounty, aTop, aAbs;
      varying float vAbs, vA, vHot, vTop;
      void main(){
        vec3 p = position;
        float t = clamp(uProgress * 1.7 - aRand * .7, 0., 1.);
        t = 1. - pow(1. - t, 3.);
        vec3 start = vec3(p.x * 3. + (aRand - .5) * 24., 10. + aRand * 14., p.z * 2. - 6.);
        vec3 q = vec3(p.x, p.y * smoothstep(.4, 1., t), p.z);
        p = mix(start, q, t);
        float d = distance(p.xz, uMouse.xz);
        float wave = exp(-d * d * .9);
        float hov = 1. - step(.5, abs(aCounty - uHover));
        p.y += wave * (.25 + aLevel * .9) + hov * .45 * aLevel;
        p.y += sin(uTime * 1.4 + p.x * .9 + p.z * .7) * .06 * aLevel;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float s = mix(1.1, 2.8, aTop) * (1. + hov * .25 + wave * .4);
        gl_PointSize = s * uPixel * (14. / -mv.z);
        vAbs = aAbs; vA = t; vHot = clamp(hov + wave, 0., 1.); vTop = aTop;
      }`,
    fragmentShader: `
      varying float vAbs, vA, vHot, vTop;
      void main(){
        float d = length(gl_PointCoord - .5); if (d > .5) discard;
        float a = smoothstep(.5, .0, d);
        vec3 low = vec3(.20, .25, .45), mid = vec3(.80, .76, .70), high = vec3(.90, .30, .19);
        vec3 c = vAbs < .5 ? mix(low, mid, vAbs * 2.) : mix(mid, high, (vAbs - .5) * 2.);
        c = mix(c, vec3(1.), vHot * .28);
        gl_FragColor = vec4(c, a * vA * (.22 + .78 * vTop) * (.55 + vAbs * .6) * (1. - vHot * .35));
      }`
  });
  const points = new THREE.Points(geo, mat);

  /* ---------- floor dots ---------- */
  const fp = [];
  for (let x = -14; x <= 14; x += .5) for (let z = -12; z <= 12; z += .5) fp.push(x, -.02, z);
  const floorGeo = new THREE.BufferGeometry(); floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  const floor = new THREE.Points(floorGeo, new THREE.PointsMaterial({ color: 0x2c2b3a, size: 1.6 * dpr, sizeAttenuation: false, transparent: true, opacity: .55, depthWrite: false }));

  /* ---------- scene ---------- */
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0e0d11, .045);
  const camera = new THREE.PerspectiveCamera(mobile ? 50 : 38, 1, .1, 200);
  const group = new THREE.Group(); group.add(points); group.add(floor); scene.add(group);
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr); renderer.setClearColor(0x0e0d11, 0);
  wrap.appendChild(renderer.domElement);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), mobile ? .45 : .55, .5, .22);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const cam = { y: mobile ? 15 : 12, z: mobile ? 13 : 13.5, ry: 0, gx: mobile ? 0 : 3.4, gz: mobile ? -2 : 0 };
  const resize = () => {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize(); addEventListener('resize', resize);

  /* ---------- interaction ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let mx = 0, my = 0, tmx = 0, tmy = 0, hoverId = -1;
  const target = new THREE.Vector3(99, 0, 99);
  const hero = wrap.parentElement;
  const onPoint = e => {
    const b = wrap.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    tmx = ndc.x; tmy = ndc.y;
    ray.setFromCamera(ndc, camera);
    const inv = group.matrixWorld.clone().invert();
    const r2 = ray.ray.clone().applyMatrix4(inv);
    if (r2.intersectPlane(plane, hit)) {
      target.copy(hit);
      const id = idAt(hit.x * 100 + CW / 2, hit.z * 100 + CH / 2);
      if (id !== hoverId) {
        hoverId = id; uniforms.uHover.value = id;
        const r = recs[id];
        hud.innerHTML = r ? `<b>${r.name}</b><span class="t">投票率 ${r.turnout.toFixed(2)}%</span><br>${r.w[0]} · ${window.PARTIES[r.w[2]].short} ${r.w[4]}%` : (coarse ? '點一下地圖<br>看各縣市投票率' : '滑鼠移到地圖上<br>看各縣市投票率');
      }
    }
  };
  hero.addEventListener('pointermove', onPoint);
  hero.addEventListener('pointerdown', onPoint);
  const coarse = matchMedia('(pointer:coarse)').matches;
  if (coarse) hud.innerHTML = '點一下地圖<br>看各縣市投票率';
  if (!coarse) hero.addEventListener('pointerleave', () => { target.set(99, 0, 99); tmx = tmy = 0; hoverId = -1; uniforms.uHover.value = -1; });
  hero.addEventListener('click', () => { if (!coarse && hoverId >= 0 && recs[hoverId]) { APP.showDetail(recs[hoverId].id); APP.lenis ? APP.lenis.scrollTo('#map', { duration: 2 }) : document.getElementById('map').scrollIntoView({ behavior: 'smooth' }); } });

  /* ---------- intro & scroll ---------- */
  const start = () => {
    if (window.gsap && !reduced) gsap.to(uniforms.uProgress, { value: 1, duration: 3.4, ease: 'power2.out', delay: .1 });
    else uniforms.uProgress.value = 1;
  };
  if (APP.ready) start(); else addEventListener('app:ready', start, { once: true });
  if (window.gsap && window.ScrollTrigger) {
    gsap.to(cam, { y: mobile ? 6 : 4.2, z: mobile ? 15 : 13, ry: .9, gx: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1 } });
    gsap.to(bloom, { strength: 1.3, ease: 'none', scrollTrigger: { trigger: hero, start: 'center top', end: 'bottom top', scrub: 1 } });
  }

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(wrap);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    uniforms.uMouse.value.lerp(target, .12);
    group.position.set(cam.gx, 0, cam.gz);
    group.rotation.y = -.22 + Math.sin(t * .15) * .08 + mx * .25 + cam.ry;
    group.rotation.x = my * .06;
    camera.position.set(Math.sin(t * .1) * .4, cam.y, cam.z);
    camera.lookAt(cam.gx * .55, 0, .6);
    composer.render();
  });
}

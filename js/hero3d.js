import * as THREE from 'three';

/* 投票率立體地圖：每根柱子的高度 = 該縣市投票率。淺色＝墨點，深色＝暖光 */
const wrap = document.getElementById('hero-gl');
const readout = document.getElementById('readout');
const APP = window.APP;
const topo = APP && (await APP.topo);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (wrap && topo && window.d3 && window.topojson) {
  try { init(); } catch (e) { console.warn('3D map disabled', e); }
}

function init() {
  const small = innerWidth < 760;
  const coarse = matchMedia('(pointer:coarse)').matches;

  /* ---- 以 canvas 取樣各縣市形狀 ---- */
  const CW = 1000, CH = 1300;
  const feats = topojson.feature(topo, topo.objects.counties).features.filter(f => !['W', 'Z'].includes(f.properties.COUNTYID));
  const pj = d3.geoMercator().fitExtent([[30, 30], [CW - 30, CH - 30]], { type: 'FeatureCollection', features: feats });
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const path = d3.geoPath(pj, cx);
  feats.forEach((f, i) => { cx.fillStyle = `rgb(${i + 1},0,0)`; cx.beginPath(); path(f); cx.fill(); });
  const px = cx.getImageData(0, 0, CW, CH).data;
  const idAt = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= CW || y >= CH) return -1; const o = (y * CW + x) * 4; return px[o + 3] === 255 ? px[o] - 1 : -1; };
  const recs = feats.map(f => APP.byId[f.properties.COUNTYID]);
  const tMin = 57, tMax = 72.2;
  const hOf = r => 0.3 + Math.pow(Math.max(0, (r.turnout - tMin) / (tMax - tMin)), 1.15) * 2.6;

  const step = small ? 13 : 9, LV = small ? 4 : 6;
  const pos = [], aLv = [], aRand = [], aC = [], aTop = [], aAbs = [];
  for (let y = 0; y < CH; y += step) for (let x = 0; x < CW; x += step) {
    const jx = x + (Math.random() - .5) * step * .5, jy = y + (Math.random() - .5) * step * .5;
    const id = idAt(jx, jy); if (id < 0) continue;
    const h = hOf(recs[id]), r = Math.random();
    for (let j = 0; j < LV; j++) {
      const lv = j / (LV - 1);
      pos.push((jx - CW / 2) / 100, h * lv, (jy - CH / 2) / 100);
      aLv.push(lv); aRand.push(r); aC.push(id); aTop.push(j === LV - 1 ? 1 : 0); aAbs.push(h * lv / 2.9);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  [['aLv', aLv], ['aRand', aRand], ['aC', aC], ['aTop', aTop], ['aAbs', aAbs]].forEach(([k, v]) => geo.setAttribute(k, new THREE.Float32BufferAttribute(v, 1)));

  const dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  const U = {
    uTime: { value: 0 }, uP: { value: reduced ? 1 : 0 }, uMouse: { value: new THREE.Vector3(99, 0, 99) },
    uHover: { value: -1 }, uPix: { value: dpr }, uDark: { value: APP.isDark() ? 1 : 0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float uTime,uP,uHover,uPix; uniform vec3 uMouse;
      attribute float aLv,aRand,aC,aTop,aAbs;
      varying float vAbs,vA,vHot,vTop;
      void main(){
        vec3 p = position;
        float t = clamp(uP*1.6 - aRand*.6, 0., 1.); t = 1. - pow(1. - t, 3.);
        p.y *= t;
        p.y += (1. - t) * (2.5 + aRand * 3.);
        float d = distance(p.xz, uMouse.xz), wave = exp(-d*d*.9);
        float hov = 1. - step(.5, abs(aC - uHover));
        p.y += wave * (.15 + aLv * .5) + hov * .35 * aLv;
        p.y += sin(uTime * .9 + p.x * .8 + p.z * .6) * .035 * aLv;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = mix(1.6, 3.4, aTop) * (1. + hov * .35) * uPix * (14. / -mv.z);
        vAbs = aAbs; vA = t; vHot = clamp(hov + wave * .6, 0., 1.); vTop = aTop;
      }`,
    fragmentShader: `
      uniform float uDark;
      varying float vAbs,vA,vHot,vTop;
      void main(){
        float d = length(gl_PointCoord - .5); if (d > .5) discard;
        float a = smoothstep(.5, .15, d);
        vec3 l0 = vec3(.82,.76,.66), l1 = vec3(.70,.47,.18), l2 = vec3(.20,.16,.13);
        vec3 d0 = vec3(.36,.32,.28), d1 = vec3(.89,.66,.34), d2 = vec3(.98,.94,.86);
        vec3 lc = vAbs < .5 ? mix(l0, l1, vAbs*2.) : mix(l1, l2, (vAbs-.5)*2.);
        vec3 dc = vAbs < .5 ? mix(d0, d1, vAbs*2.) : mix(d1, d2, (vAbs-.5)*2.);
        vec3 c = mix(lc, dc, uDark);
        c = mix(c, mix(vec3(.66,.42,.13), vec3(1.,.86,.6), uDark), vHot * .6);
        gl_FragColor = vec4(c, a * vA * mix(.35, 1., vTop) * .88);
      }`
  });
  const setBlend = () => { mat.blending = APP.isDark() ? THREE.AdditiveBlending : THREE.NormalBlending; mat.needsUpdate = true; };
  setBlend();
  const points = new THREE.Points(geo, mat);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(small ? 42 : 36, 1, .1, 100);
  const group = new THREE.Group(); group.add(points); scene.add(group);
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(dpr); renderer.setClearColor(0x000000, 0);
  wrap.appendChild(renderer.domElement);
  const resize = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); new ResizeObserver(resize).observe(wrap);
  window.addEventListener('themechange', () => { U.uDark.value = APP.isDark() ? 1 : 0; setBlend(); });

  /* ---- 互動：滑鼠 / 點選 ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const target = new THREE.Vector3(99, 0, 99);
  let mx = 0, tmx = 0, hoverId = -1;
  const defaultTxt = readout.innerHTML;
  const onPoint = e => {
    const b = wrap.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    tmx = ndc.x;
    ray.setFromCamera(ndc, camera);
    const r2 = ray.ray.clone().applyMatrix4(group.matrixWorld.clone().invert());
    if (!r2.intersectPlane(plane, hit)) return;
    target.copy(hit);
    const id = idAt(hit.x * 100 + CW / 2, hit.z * 100 + CH / 2);
    if (id === hoverId) return;
    hoverId = id; U.uHover.value = id;
    const r = recs[id];
    readout.innerHTML = r ? `<b>${r.name}</b><span>投票率 ${r.turnout.toFixed(2)}%</span><span>${r.w[0]} ${r.w[4]}%</span>` : defaultTxt;
  };
  wrap.addEventListener('pointermove', onPoint);
  wrap.addEventListener('pointerdown', onPoint);
  if (!coarse) wrap.addEventListener('pointerleave', () => { target.set(99, 0, 99); tmx = 0; hoverId = -1; U.uHover.value = -1; readout.innerHTML = defaultTxt; });
  wrap.addEventListener('click', () => { if (!coarse && hoverId >= 0 && recs[hoverId]) { APP.showDetail(recs[hoverId].id); document.getElementById('map').scrollIntoView({ behavior: 'smooth' }); } });

  /* ---- 只在可見時繪製 ---- */
  let visible = true; const t0 = performance.now();
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(wrap);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime();
    if (U.uP.value < 1) U.uP.value = Math.min(1, (performance.now() - t0) / 2600);
    U.uTime.value = t;
    mx += (tmx - mx) * .04;
    U.uMouse.value.lerp(target, .1);
    group.rotation.y = -.18 + Math.sin(t * .12) * .07 + mx * .18;
    camera.position.set(0, small ? 14.5 : 14, small ? 12 : 12);
    camera.lookAt(0, .4, .2);
    renderer.render(scene, camera);
  });
}

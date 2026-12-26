// 다른 차: 앞, 옆, 뒤에서 본 그림의 테두리를 겹쳐 입체를 깎아 내고, 그 그림을 그대로 입힌다
(function (D) {
  'use strict';
  const T3 = THREE, P = D.paint, K3 = D.kit, A = D.auto = {}, geo = {}, mats = {};
  const COLOR = ['#dfe1e3', '#b4b9be', '#2b2e33', '#6a7078', '#f4f3ef', '#24466f', '#7a2220', '#3b4a45', '#948a78'], KINDS = { sedan: ['sedan', 1.46], taxi: ['sedan', 1.46], small: ['suv', 1.5], suv: ['suv', 1.66], van: ['suv', 1.82], truck: ['truck', 1.98] };
  A.height = (k) => (KINDS[k] ? KINDS[k][1] : 3.1);
  function hull(kind) {
    const [base, Ht] = KINDS[kind], S = SHAPE3[base], { len: L, w: W } = D.KIND[kind], N = S.top.length - 1, M = 11, p = [], ix = []; const smooth = (l) => l.map((v, i) => (i && i < l.length - 1 ? (l[i - 1] + v * 2 + l[i + 1]) / 4 : v)), top = smooth(S.top), wide = S.wide, hw = (h) => { const t = D.clamp(h, 0, 1) * (wide.length - 1), i = Math.min(wide.length - 2, Math.floor(t)); return D.lerp(wide[i], wide[i + 1], t - i); };
    // 거울 때문에 튀어나온 폭은 걷어 낸다. 지붕 끝은 둥글게 마무리한다
    const body = (h) => Math.min(1, Math.max(0.5, hw(Math.min(h, 0.9)))) * (h > 0.94 ? 0.97 : 1), cols = 2 * M + 5;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = (u - 0.5) * L, e = Math.abs(u - 0.5) * 2, nose = 1 - 0.13 * Math.pow(e, 9), t = Math.max(0.2, top[i]), lo = Math.min(t - 0.05, Math.max(0, S.low[i] < 0.9 ? S.low[i] : 0.2)), ring = [];
      for (let j = 0; j <= M; j++) { const h = lo + (t - lo) * (j / M), soft = j === M ? 0.93 : j === M - 1 ? 0.985 : 1; ring.push([h * Ht - (j === M ? 0 : 0), body(h) * W / 2 * nose * soft]); }
      const crown = 0.012; for (const [h, z] of ring) p.push(x, h, -z); p.push(x, t * Ht + crown, -ring[M][1] * 0.55, x, t * Ht + crown * 1.4, 0, x, t * Ht + crown, ring[M][1] * 0.55); for (let j = M; j >= 0; j--) p.push(x, ring[j][0], ring[j][1]);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1; ix.push(a, c, b, b, c, d); }
    // 앞뒤 끝을 막는다
    for (const i of [0, N]) { const s = i * cols; for (let j = 0; j < cols / 2 - 1; j++) { const a = s + j, b = s + j + 1, c = s + cols - 1 - j, d = c - 1; if (i) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i) * (g.attributes.position.getY(i) > Ht * 0.7 ? 1 : 0); if (up < 0) { for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } g.setIndex(ix); g.computeVertexNormals(); }
    g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(n.count * 2), 2)); return g;
  }
  function material(kind, color) {
    const [base, Ht] = KINDS[kind], { len: L, w: W } = D.KIND[kind], m = new T3.MeshStandardMaterial({ roughness: 0.42, metalness: 0.1, envMapIntensity: 1.1 }), tex = K3.tex('car_' + base, { once: true }), tint = new T3.Color(kind === 'taxi' ? '#e2842c' : COLOR[color % COLOR.length]); const U = { tCar: { value: tex }, dim: { value: new T3.Vector3(L, Ht, W) }, tint: { value: tint }, keep: { value: base === 'truck' ? 1 : 0 }, stop: { value: 0 } };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vP,vN3;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN3=normal;');
      s.fragmentShader = `varying vec3 vP,vN3;uniform sampler2D tCar;uniform vec3 dim,tint;uniform float keep,stop;float hot=0.,glassK=0.;
        vec3 px(vec2 u,vec4 r){return texture2D(tCar,vec2(r.x+clamp(u.x,.012,.988)*r.z,r.y+clamp(u.y,.012,.988)*r.w)).rgb;}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 n3=normalize(vN3);vec3 an=abs(n3);float h=vP.y/dim.y;vec3 side=px(vec2(vP.x/dim.x+.5,h),vec4(0.,.5,1.,.5));vec2 zz=vec2(vP.z/dim.z,h);
        vec3 fr=px(vec2(.5-zz.x,h),vec4(0.,0.,.5,.5)),bk=px(vec2(.5+zz.x,h),vec4(.5,0.,.5,.5));vec3 fb=n3.x>0.?fr:bk;
        float wf=smoothstep(.34,.62,an.x/max(an.z,.001))*smoothstep(.10,.24,an.x);vec3 c=mix(side,fb,wf);vec3 lid=keep>.5?vec3(.012,.05,.16):vec3(.55);float wt=smoothstep(.86,.965,n3.y)*(1.-smoothstep(.10,.2,an.x));c=mix(c,lid,wt);
        float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,.02);float paint=(1.-smoothstep(.16,.34,sat))*smoothstep(.16,.34,mx);if(keep<.5)c=mix(c,tint*mx*1.35,paint*step(.17,h));
        glassK=(1.-smoothstep(.03,.12,mx))*step(.42,h);hot=wf*step(n3.x,0.)*smoothstep(.12,.3,c.r-max(c.g,c.b))*smoothstep(.45,.8,sat);diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,glassK);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.05,.03)*hot*(.9+stop*5.);'); };
    m.customProgramCacheKey = () => 'car'; m.userData.U = U; return m;
  }
  const lamp = new Map(); A.bus = null;
  A.make = function (kind, color) {
    const o = new T3.Group(); if (kind === 'bus') { const g = P.car('bus', color), m = A.bus || (A.bus = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1, envMapIntensity: 1.1 })); const b = new T3.Mesh(g.body, m); b.castShadow = true; o.add(b, new T3.Mesh(g.head, new T3.MeshBasicMaterial({ vertexColors: true })), new T3.Mesh(g.tail, new T3.MeshBasicMaterial({ color: 0x9c1410 }))); o.U = { stop: { value: 0 } }; o.at = { h: g.h, hy: g.hy, ty: g.ty, hw: g.hw }; return o; }
    const m = material(kind, color), g = geo[kind] || (geo[kind] = hull(kind)), b = new T3.Mesh(g, m), { len: L, w: W } = D.KIND[kind], H = A.height(kind), tr = kind === 'truck'; b.castShadow = true; b.receiveShadow = true; o.add(b); o.U = m.userData.U; o.at = { h: L / 2, hy: H * (tr ? 0.43 : kind === 'sedan' || kind === 'taxi' ? 0.5 : 0.56), ty: H * (tr ? 0.28 : kind === 'sedan' || kind === 'taxi' ? 0.6 : 0.64), hw: W * 0.37 };
    // 차 밑 어둠: 차가 땅에 붙어 보이게 한다
    return o;
  };
  A.under = (scene, list) => { const c = P.canvas(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 22; i++) { g.fillStyle = 'rgba(0,0,0,.09)'; const k = i / 22 * 16; g.beginPath(); g.roundRect(k, k * 0.8, w - k * 2, h - k * 1.6, 14); g.fill(); } }), m = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: P.tex(c), transparent: true, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), list); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; };
})(globalThis.D = globalThis.D || {});

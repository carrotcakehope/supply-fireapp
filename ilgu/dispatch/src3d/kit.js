// 3D 운전 화면의 바탕: 그림 불러오기, 재질, 젖은 길 비침, 불빛 번짐
(function (D) {
  'use strict';
  const T3 = THREE, P = D.paint, K3 = D.kit = {}; const SRGB = T3.SRGBColorSpace;
  // ---- 그림. 다 읽은 뒤에 거리를 만든다
  K3.img = {}; K3.load = () => Promise.all(Object.keys(ART3).map((n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { K3.img[n] = i; ok(); }; i.onerror = () => no(new Error(n)); i.src = ART3[n]; })));
  K3.tex = (n, o) => { o = o || {}; const t = new T3.Texture(typeof n === 'string' ? K3.img[n] : n); t.colorSpace = o.data ? T3.NoColorSpace : SRGB; t.anisotropy = 8; t.wrapS = t.wrapT = o.once ? T3.ClampToEdgeWrapping : T3.MirroredRepeatWrapping; t.needsUpdate = true; return t; };

  // ---- 네모 모으기에 "스스로 내는 빛"을 더한 것. b.lum에 적은 값이 그 뒤에 담는 모든 네모에 붙는다
  K3.Batch = class { constructor() { this.b = new P.Batch(); this.g = []; this.lum = 0; } wrap(f, a) { const n = this.b.p.length; this.b[f](...a); for (let i = (this.b.p.length - n) / 3; i > 0; i--) this.g.push(this.lum); return this; }
    quad(...a) { return this.wrap('quad', a); } flat(...a) { return this.wrap('flat', a); } prism(...a) { return this.wrap('prism', a); } box(...a) { return this.wrap('box', a); } geo(...a) { return this.wrap('geo', a); }
    get size() { return this.g.length; } done() { const g = this.b.done(); g.setAttribute('glow', new T3.BufferAttribute(new Float32Array(this.g), 1)); g.computeBoundingSphere(); return g; } };

  // ---- 모든 거리 재질이 함께 쓰는 값
  const U = K3.U = { uRefl: { value: null }, uReflM: { value: new T3.Matrix4() }, uSpill: { value: null }, uWet: { value: 1 }, uTime: { value: 0 }, uSize: { value: new T3.Vector2(1, 1) } }, K = D.K;
  // 가로등 줄은 34m마다 있다. 가까운 것은 진짜 불빛이, 먼 것은 이 계산이 밝힌다
  const FAR = `float lampX(float x,float s){return mod(x-(${(K.x0 + 20).toFixed(1)}+(s<0.?17.:0.))+17.,34.)-17.;}
    float farK(vec3 w){return smoothstep(38.,62.,distance(w,cameraPosition))*step(abs(w.z),46.);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    vec3 farWall(vec3 w,vec3 n){float s=w.z>0.?1.:-1.;float dx=lampX(w.x,s),dz=abs(w.z)-5.8,dh=w.y-7.6;float d=dx*dx+dz*dz+dh*dh;vec3 l=normalize(vec3(-dx,-dh,-s*dz));return vec3(1.,.74,.5)*max(dot(n,l),0.)*26./(d+6.)*farK(w);}
    vec3 farRoad(vec3 w){float a=0.;for(int i=0;i<2;i++){float s=i==0?1.:-1.;float dx=lampX(w.x,s),dz=w.z-s*5.8;float d=dx*dx+dz*dz;a+=1./((d+52.)*(1.+d*.012));}return vec3(1.,.76,.52)*a*60.*farK(w);}`;
  // kind: wall(벽, 물건) / road(젖은 바닥)
  K3.mat = function (o, kind) {
    const wet = o.wet || 0; delete o.wet; const m = new T3.MeshStandardMaterial(Object.assign({ roughness: 0.86, metalness: 0, envMapIntensity: 0.55 }, o)); kind = kind || 'wall';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.uniforms.uMine = { value: wet };
      s.vertexShader = 'attribute float glow;varying float vGlow;varying vec3 vW;varying vec4 vR;uniform mat4 uReflM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;\n#ifdef USE_INSTANCING\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\nvR=uReflM*vec4(vW,1.);');
      let f = 'varying float vGlow;varying vec3 vW;varying vec4 vR;uniform sampler2D uRefl,uSpill;uniform float uWet,uMine,uTime;' + FAR + '\n' + s.fragmentShader;
      if (kind === 'wall') {
        f = f.replace('#include <color_fragment>', '#include <color_fragment>\n vec3 lumC=diffuseColor.rgb;\n #ifndef CLEAN\n float dirt=noise(vW.xy*.35+vW.zz*.35)*.5+noise(vec2(vW.x*1.7+vW.z*1.7,vW.y*.22))*.5;diffuseColor.rgb*=mix(.62,1.08,dirt)*mix(.72,1.,smoothstep(0.,2.2,vW.y));\n #endif');
        f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=lumC*vGlow+diffuseColor.rgb*farWall(vW,inverseTransformDirection(normal,viewMatrix))*.32;');
      } else {
        // 같은 무늬가 되풀이되어 보이지 않게 두 크기를 섞고, 물 고인 자리를 만든다
        f = f.replace('#include <map_fragment>', `#include <map_fragment>
          #ifdef ROADMIX
          vec3 t2=texture2D(map,vMapUv*.37+vec2(.31,.17)).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,t2,.42)*mix(.72,1.12,noise(vW.xz*.13));
          float track=exp(-pow(abs(abs(abs(vW.z)-3.35)-1.6)-.85,2.)*5.);diffuseColor.rgb*=1.-.16*track*step(abs(vW.z),6.8);
          #endif
          float pud=smoothstep(.5,.78,noise(vW.xz*vec2(.16,.3)+3.7)*.62+noise(vW.xz*.9)*.38);float wetK=uWet*uMine*(.42+.58*pud);diffuseColor.rgb*=1.-.42*wetK;`);
        f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.34,wetK*.8);');
        f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec2 su=vec2((vW.x-(${K.x0.toFixed(1)}))/${(K.x1 - K.x0).toFixed(1)},(vW.z+40.)/80.);vec3 sp=texture2D(uSpill,su).rgb*step(abs(vW.z),39.)*step(0.,su.x)*step(su.x,1.);
          totalEmissiveRadiance+=diffuseColor.rgb*(sp*2.6+farRoad(vW)*.62);`);
        // 비침: 뒤집어 그린 거리 그림을 위아래로 길게 번지게 읽는다. 젖은 아스팔트의 불빛이 길게 늘어지는 것과 같다
        f = f.replace('#include <opaque_fragment>', `
          vec2 ru=vR.xy/vR.w;vec2 wob=(vec2(noise(vW.xz*3.1),noise(vW.xz*3.1+7.))-.5)*.012*(1.-pud*.75);ru+=wob;float sm=mix(.034,.007,pud);vec3 rf=vec3(0.);float ws=0.;
          for(int i=-3;i<=3;i++){float k=float(i)/3.;float w=1.-abs(k)*.72;rf+=min(textureLod(uRefl,ru+vec2(0.,k*sm),mix(3.2,.6,pud)).rgb,vec3(3.5))*w;ws+=w;}
          float cosV=max(dot(normalize(cameraPosition-vW),vec3(0.,1.,0.)),0.);float fr=.035+.965*pow(1.-cosV,4.2);outgoingLight+=rf/ws*fr*wetK*1.15;
          #include <opaque_fragment>`);
      }
      s.fragmentShader = f; m.userData.s = s;
    };
    m.customProgramCacheKey = () => kind + JSON.stringify(m.defines || {}) ; return m;
  };

  // ---- 둘레 빛: 차의 칠과 유리에 비칠 밤거리. 어두운 하늘, 줄지은 가로등, 가게 불빛
  K3.around = function (r) {
    const s = new T3.Scene(), box = (x, y, z, a, b, c, col, k) => { const m = new T3.Mesh(new T3.BoxGeometry(a, b, c), new T3.MeshBasicMaterial({ color: new T3.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
    s.add(new T3.Mesh(new T3.SphereGeometry(60, 24, 16), new T3.ShaderMaterial({ side: T3.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){vec3 c=mix(vec3(.10,.075,.06),vec3(.018,.028,.055),smoothstep(-.02,.45,v.y));c=mix(c,vec3(.012,.012,.014),smoothstep(0.,-.2,v.y));gl_FragColor=vec4(c,1.);}' })));
    for (let i = -3; i <= 3; i++) for (const k of [1, -1]) { box(i * 9 + (k > 0 ? 4 : 0), 9, k * 7, 1.6, 0.25, 0.6, '#ffc58a', 26); box(i * 8, 1.8, k * 15, 4.6, 2.2, 0.3, i % 2 ? '#ffd9a8' : '#cfe4ff', i % 3 ? 1.6 : 0.2); box(i * 8 + 3, 9, k * 16, 5, 13, 0.4, '#3a2f2a', 0.3); }
    const g = new T3.PMREMGenerator(r), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
  };

  // ---- 화면 마무리: 밝은 불빛이 번지고, 어두운 곳은 필름처럼 가라앉는다
  K3.Finish = function (r) {
    const F = this, H = T3.HalfFloatType, cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T3.BufferGeometry(); tri.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new T3.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); const q = new T3.Mesh(tri); q.frustumCulled = false; const sc = new T3.Scene(); sc.add(q);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (u, f) => new T3.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false, toneMapped: false });
    const down = sm({ t: { value: null }, p: { value: new T3.Vector2() }, first: { value: 0 } }, 'uniform sampler2D t;uniform vec2 p;uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*p).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,2.2,l);}return c;}void main(){vec3 c=g(vec2(0.))*4.+g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1))+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.5;gl_FragColor=vec4(c/10.,1.);}');
    const up = sm({ t: { value: null }, p: { value: new T3.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(p.x,0.)).rgb+texture2D(t,v-vec2(p.x,0.)).rgb+texture2D(t,v+vec2(0.,p.y)).rgb+texture2D(t,v-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.,1.);}'); up.blending = T3.AdditiveBlending; up.transparent = true;
    const last = sm({ t: { value: null }, b: { value: null }, k: { value: 0.085 }, e: { value: 1.12 }, z: { value: 0 }, fade: { value: 1 } }, `uniform sampler2D t,b;uniform float k,e,z,fade;
      vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+z)*43758.5453);}
      void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*k;vec2 q=v-.5;c*=e*(1.-dot(q,q)*.75);c=aces(c);c=mix(c,c*vec3(.93,1.,1.09),1.-smoothstep(0.,.35,dot(c,vec3(.3,.6,.1))));c=pow(c,vec3(1./2.2));c+=(h(gl_FragCoord.xy)-.5)*.018;gl_FragColor=vec4(c*fade,1.);}`);
    F.last = last; F.main = new T3.WebGLRenderTarget(4, 4, { type: H, samples: 4 }); F.refl = new T3.WebGLRenderTarget(4, 4, { type: H, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }); U.uRefl.value = F.refl.texture; F.mips = [0, 1, 2, 3, 4, 5].map(() => new T3.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false }));
    F.size = (w, h) => { F.main.setSize(w, h); F.refl.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1)); F.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); };
    const pass = (m, to) => { q.material = m; r.setRenderTarget(to); r.render(sc, cam); }, vc = new T3.PerspectiveCamera(), bias = new T3.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), pos = new T3.Vector3(), at = new T3.Vector3();
    // 바닥을 거울 삼아 거리를 뒤집어 그린다. hide는 바닥 쪽 물건들
    F.mirror = function (scene, c, hide) {
      c.updateMatrixWorld(); pos.setFromMatrixPosition(c.matrixWorld); at.set(0, 0, -1).applyQuaternion(c.quaternion).add(pos); vc.position.set(pos.x, -pos.y, pos.z); vc.up.set(0, 1, 0); vc.up.applyQuaternion(c.quaternion); vc.up.y *= -1; vc.lookAt(at.x, -at.y, at.z); vc.projectionMatrix.copy(c.projectionMatrix); vc.projectionMatrixInverse.copy(c.projectionMatrixInverse); vc.updateMatrixWorld(); U.uReflM.value.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(F.refl); r.clear(); r.render(scene, vc); r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; hide.forEach((o, i) => { o.visible = was[i]; });
    };
    F.draw = function (scene, c, over) { // over: 거리 위에 덧그릴 것(운전석)
      r.setRenderTarget(F.main); r.clear(); r.render(scene, c); if (over) { r.autoClear = false; over(r, c); r.autoClear = true; } const n = F.mips.length; let from = F.main; r.autoClear = true; F.mips.forEach((m, i) => { down.uniforms.t.value = from.texture; down.uniforms.p.value.set(1 / from.width, 1 / from.height); down.uniforms.first.value = i ? 0 : 1; pass(down, m); from = m; });
      r.autoClear = false; for (let i = n - 1; i > 0; i--) { up.uniforms.t.value = F.mips[i].texture; up.uniforms.p.value.set(1 / F.mips[i].width, 1 / F.mips[i].height); pass(up, F.mips[i - 1]); } r.autoClear = true;
      last.uniforms.t.value = F.main.texture; last.uniforms.b.value = F.mips[0].texture; last.uniforms.z.value = Math.random(); pass(last, null);
    };
  };
})(globalThis.D = globalThis.D || {});

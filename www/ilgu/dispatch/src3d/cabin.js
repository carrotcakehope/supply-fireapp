// 1인칭 운전석: 계기판, 앞유리, 내비 단말기, 거울 세 장. 모형은 3D판 fire-dispatch/src/cab.js에서 옮겨 왔다
// 거리와 같은 그림판에 이어 그려서 밝기와 불빛 번짐이 거리와 같이 간다
(function (D) {
  'use strict';
  const T3 = THREE, P = D.paint, T = D.TRUCK, FONT = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  D.SHELL = 2; // 앞머리 껍데기 층: 운전석에서는 숨기고 거울과 바깥 시점에서만 그린다

  // truck: 차 모형, V: 차의 불빛과 부품 모음
  D.Cabin = function (truck, V) {
    const Q = this, SHELL = D.SHELL, W = T.width / 2, f1 = T.base + T.front, black = P.rgb('#0b0c0e');
    const room = new T3.Scene(), seat = new T3.Group(), sky = new T3.HemisphereLight(0xa9b8d6, 0x3a3e48, 3.2); room.add(seat, sky); const std = (o) => new T3.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.42, metalness: 0.15 }, o));

    // ---- 운전석 안. 눈은 앞바퀴 바로 앞, 왼쪽 자리
    const eye = V.eye = new T3.Vector3(4.5, 2.36, -0.58), i = new P.Batch(), soft = P.rgb('#22252a'), soft2 = P.rgb('#191b1f'), edge = P.rgb('#2e3238');
    i.box(5.5, 1.62, 0, 0.42, 0.5, 2.3, soft); i.box(5.42, 1.885, 0, 0.56, 0.05, 2.32, soft2); i.box(5.24, 1.8, -0.58, 0.18, 0.2, 0.56, soft2);
    // 천장과 햇빛 가리개
    const roof = P.rgb('#55585a'), visor = P.rgb('#66696a'); i.box(4.75, 2.86, 0, 1.75, 0.05, 2.44, roof); i.geo(new T3.CylinderGeometry(0.035, 0.035, 2.3, 10), new T3.Matrix4().makeRotationX(Math.PI / 2).setPosition(5.4, 2.815, 0), roof); for (const [z, w] of [[-0.58, 0.72], [0.52, 1.0]]) { i.geo(new T3.BoxGeometry(0.3, 0.022, w), new T3.Matrix4().makeRotationZ(-0.1).setPosition(5.22, 2.8, z), visor); i.box(5.36, 2.785, z, 0.03, 0.03, 0.1, soft2); }
    i.geo(new T3.CylinderGeometry(0.05, 0.05, 2.3, 12), new T3.Matrix4().makeRotationX(Math.PI / 2).setPosition(5.16, 1.865, 0), soft2);
    // 앞유리 테두리: 넓은 한 장에 모서리만 둥글다. 위쪽이 뒤로 살짝 눕는다
    const lie = new T3.Matrix4().makeRotationZ(0.13).setPosition(5.64, 1.86, 0), across = new T3.Matrix4().makeBasis(new T3.Vector3(0, 0, 1), new T3.Vector3(0, 1, 0), new T3.Vector3(-1, 0, 0)), pane = (sh, z0, h0, z1, h1, r) => { sh.moveTo(z0 + r, h0); sh.lineTo(z1 - r, h0); sh.quadraticCurveTo(z1, h0, z1, h0 + r); sh.lineTo(z1, h1 - r); sh.quadraticCurveTo(z1, h1, z1 - r, h1); sh.lineTo(z0 + r, h1); sh.quadraticCurveTo(z0, h1, z0, h1 - r); sh.lineTo(z0, h0 + r); sh.quadraticCurveTo(z0, h0, z0 + r, h0); return sh; };
    const frame0 = pane(new T3.Shape(), -1.215, -0.4, 1.215, 1.12, 0.05); frame0.holes.push(pane(new T3.Path(), -1.15, -0.06, 1.15, 0.905, 0.15)); i.geo(new T3.ExtrudeGeometry(frame0, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 }), lie.clone().multiply(across), P.rgb('#1a1c1f'));
    // 유리에 붙은 것: 위쪽 푸른 띠, 밖에서 읽히게 붙인 글자(안에서는 뒤집혀 보인다)
    const film = (c, z, h, w, t) => { const q = new T3.Mesh(new T3.PlaneGeometry(w, t), new T3.MeshBasicMaterial({ map: P.tex(c), transparent: true, depthWrite: false, toneMapped: false })); q.applyMatrix4(lie.clone().multiply(new T3.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-0.03, h, z))); seat.add(q); };
    film(P.canvas(8, 128, (g) => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(22,58,104,.95)'); q.addColorStop(0.55, 'rgba(26,72,122,.72)'); q.addColorStop(1, 'rgba(30,86,140,0)'); g.fillStyle = q; g.fillRect(0, 0, 8, 128); }), 0, 0.83, 2.3, 0.17);
    film(P.canvas(1024, 150, (g) => { g.translate(1024, 0); g.scale(-1, 1); g.font = `800 116px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(206,212,218,.62)'; g.fillText('송현안전센터', 512, 80); }), 0.6, 0.655, 0.72, 0.105);
    // 룸미러: 천장에서 내려온 봉에 달린 둥근 네모
    { const g = new T3.Group(), rim0 = new T3.ShapeGeometry(pane(new T3.Shape(), -0.135, -0.045, 0.135, 0.045, 0.036), 8), mirror = new T3.ShapeGeometry(pane(new T3.Shape(), -0.125, -0.036, 0.125, 0.036, 0.03), 8), u = mirror.attributes.uv, q = mirror.attributes.position; for (let k = 0; k < u.count; k++) u.setXY(k, q.getX(k) / 0.25 + 0.5, q.getY(k) / 0.072 + 0.5); const a = new T3.Mesh(rim0, new T3.MeshBasicMaterial({ color: 0x07080a, side: T3.DoubleSide })), m = new T3.Mesh(mirror, new T3.MeshBasicMaterial({ toneMapped: false, map: P.tex(P.canvas(256, 74, (c) => { const l = c.createLinearGradient(0, 0, 0, 74); l.addColorStop(0, '#2a3037'); l.addColorStop(0.5, '#171b20'); l.addColorStop(1, '#0e1114'); c.fillStyle = l; c.fillRect(0, 0, 256, 74); c.fillStyle = '#0b0d10'; for (const x of [34, 150]) { c.beginPath(); c.roundRect(x, 30, 72, 60, 14); c.fill(); c.beginPath(); c.roundRect(x + 19, 12, 34, 24, 8); c.fill(); } c.fillStyle = 'rgba(120,150,180,.35)'; c.fillRect(112, 16, 30, 22); })) })); m.position.z = 0.004; g.add(a, m); g.position.set(5.34, 2.61, -0.325); g.scale.setScalar(0.84); g.rotation.order = 'YXZ'; g.rotation.set(0.08, -Math.PI / 2 - 0.24, 0); seat.add(g); i.box(5.36, 2.74, -0.325, 0.014, 0.2, 0.014, black); i.box(5.355, 2.61, -0.325, 0.02, 0.05, 0.1, black); }
    for (const k of [1, -1]) { i.box(4.75, 1.4, k * 1.19, 1.7, 0.94, 0.06, soft); i.box(4.9, 1.5, k * 1.145, 0.5, 0.05, 0.04, soft2); i.box(4.75, 1.88, k * 1.17, 1.7, 0.05, 0.1, soft2); i.box(4.02, 2.3, k * 1.16, 0.12, 0.9, 0.1, soft2); i.box(4.75, 2.76, k * 1.18, 1.75, 0.16, 0.1, soft2); }
    i.box(4.7, 0.98, 0, 1.8, 0.06, 2.36, soft2); i.box(5.55, 1.2, 0, 0.3, 0.5, 2.3, soft2); i.box(4.35, 1.4, 0.6, 0.5, 0.16, 0.95, edge); i.box(4.08, 1.8, 0.6, 0.14, 0.75, 0.95, edge);
    // 태블릿 받침과 무전 단말
    const hold = P.rgb('#c9ccce'); i.box(5.31, 1.93, -0.02, 0.05, 0.14, 0.05, black); i.geo(new T3.BoxGeometry(0.05, 0.1, 0.2), new T3.Matrix4().makeRotationZ(0.3).setPosition(5.24, 1.9, 0.27), soft2); i.geo(new T3.BoxGeometry(0.012, 0.085, 0.16), new T3.Matrix4().makeRotationZ(0.3).setPosition(5.217, 1.905, 0.27), black); i.box(5.3, 1.95, 0.5, 0.06, 0.13, 0.05, black); i.geo(new T3.CylinderGeometry(0.006, 0.006, 0.22, 6), new T3.Matrix4().makeRotationX(0.7).setPosition(5.27, 1.93, 0.4), black);
    seat.add(new T3.Mesh(i.done(), std({ roughness: 0.9, metalness: 0 })));
    V.wheel = new T3.Group(); const sw = new P.Batch(), tr = new T3.TorusGeometry(0.225, 0.017, 10, 40), rim = P.rgb('#1b1d20'); sw.geo(tr, null, rim); sw.geo(new T3.CylinderGeometry(0.06, 0.06, 0.04, 18), new T3.Matrix4().makeRotationX(Math.PI / 2), rim); for (const a of [0, Math.PI * 0.72, -Math.PI * 0.72]) sw.geo(new T3.BoxGeometry(0.03, 0.2, 0.016), new T3.Matrix4().makeRotationZ(a).multiply(new T3.Matrix4().makeTranslation(0, -0.12, 0)), edge); const swm = new T3.Mesh(sw.done(), std({ roughness: 0.75 })); V.wheel.add(swm);
    const tilt = new T3.Group(); tilt.position.set(5.1, 1.93, -0.58); tilt.rotation.set(0, -Math.PI / 2, 0); const tip = new T3.Group(); tip.rotation.x = -0.62; tip.add(V.wheel); tilt.add(tip); seat.add(tilt);
    V.street = new T3.PointLight(0xffc58a, 0, 4, 1.4); V.street.position.set(6.4, 3.1, -0.4); V.blink = new T3.PointLight(0xff2a18, 0, 4, 1.5); V.blink.position.set(6.2, 2.9, 0); seat.add(V.street, V.blink);
    const screen = (c, x, y, z, w, h, ry, rx, rim2) => { const t = P.tex(c); t.generateMipmaps = false; t.minFilter = T3.LinearFilter; const o = new T3.Group(), q = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ map: t, color: new T3.Color(1.7, 1.7, 1.7) })), back = new T3.Mesh(new T3.BoxGeometry(w + 0.024, h + 0.024, 0.016), new T3.MeshStandardMaterial({ color: 0x08090a, roughness: 0.6 })); if (rim2) { const e = new T3.Mesh(new T3.BoxGeometry(w + 0.036, h + 0.036, 0.012), new T3.MeshStandardMaterial({ color: 0xb9bdc0, roughness: 0.4 })); e.position.z = -0.018; o.add(e); } back.position.z = -0.01; o.rotation.order = 'YXZ'; o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.add(q, back); seat.add(o); return t; };
    V.nav = P.canvas(560, 448, () => {}); V.navTex = screen(V.nav, 5.24, 2.055, -0.045, 0.3, 0.24, -Math.PI / 2 - 0.42, -0.2, true); screen(P.canvas(200, 96, (g) => { g.fillStyle = '#0c1a2c'; g.fillRect(0, 0, 200, 96); g.fillStyle = '#bcd6f2'; g.font = `700 34px ${FONT}`; g.textBaseline = 'middle'; g.fillText('지휘 1', 14, 30); g.font = `600 22px ${FONT}`; g.fillStyle = '#7fd39b'; g.fillText('수신 대기', 14, 70); }), 5.206, 1.93, 0.27, 0.1, 0.045, -Math.PI / 2 - 0.3, -0.3); V.dial = P.canvas(384, 128, () => {}); V.dialTex = screen(V.dial, 5.13, 2.0, -0.58, 0.225, 0.075, -Math.PI / 2, -0.4);

    // ---- 거울
    V.mir = [-1, 1].map((k) => { const c = new T3.PerspectiveCamera(38, 0.62, 0.05, 160); c.position.set(f1 + 0.1, 2.35, k * (W + 0.42)); c.rotation.order = 'YXZ'; c.rotation.set(-0.2, Math.PI / 2 - k * -0.07, 0); c.layers.enable(SHELL); truck.add(c); return { c, rt: new T3.WebGLRenderTarget(300, 484, { type: T3.HalfFloatType, samples: 2 }) }; });
    // 앞쪽 거울(사용자가 준 사진대로): 오른쪽 앞 모서리 위에서 우리 차 앞머리를 되비춘다. 오른쪽 위가 앞머리, 대각선이 붉은 범퍼, 왼쪽 아래가 차 바로 앞 바닥
    { const c = V.frontCam = new T3.PerspectiveCamera(100, 1.2, 0.05, 60); c.position.set(6.62, 2.95, 0.95); c.up.set(-1, 0, -0.7); c.lookAt(5.98, 0.4, -0.2); c.layers.enable(SHELL);
      truck.add(c); V.mir.push({ c, rt: new T3.WebGLRenderTarget(560, 466, { type: T3.HalfFloatType, samples: 2 }), front: true }); }
    V.hud = new T3.Scene(); V.hudCam = new T3.OrthographicCamera(0, 1, 1, 0, -1, 1); V.panes = V.mir.map((m) => { const make = () => m.front ? new T3.RingGeometry(0.0001, 0.5, 64, 20) : new T3.PlaneGeometry(1, 1), g = make(), u = g.attributes.uv; const wide = 50 * Math.PI / 180;
      // 볼록거울: 가운데는 크게, 가장자리로 갈수록 눌러 담아 곧은 선이 휘어 보인다. 거울이라 좌우는 뒤집힌다
      for (let q = 0; q < u.count; q++) { if (!m.front) { u.setX(q, 1 - u.getX(q)); continue; } const x = u.getX(q) - 0.5, y = u.getY(q) - 0.5, l = Math.hypot(x, y) * 2, k = l > 0.001 ? Math.tan(l * wide) / Math.tan(wide) / l : wide / Math.tan(wide); u.setXY(q, 0.5 - x * k, 0.5 + y * k); }
       const back = new T3.Mesh(make(), new T3.MeshBasicMaterial({ color: 0x08090a })), q = new T3.Mesh(g, new T3.MeshBasicMaterial({ map: m.rt.texture })); q.position.z = 0.1; V.hud.add(back, q); return { back, q }; });
    V.arm = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ color: 0x08090a })); V.hud.add(V.arm); V.resize = function (w, h) { V.w = w; V.h = h; V.hudCam.right = w; V.hudCam.top = h; V.hudCam.updateProjectionMatrix(); const mh = Math.min(h * 0.3, w * 0.2), mw = mh * 0.62, y = h * 0.52; V.panes.forEach((p, k) => { const x = k ? w - 14 - mw / 2 : 14 + mw / 2; p.back.position.set(x, y, 0); p.back.scale.set(mw + 12, mh + 12, 1); p.q.position.set(x, y, 0.1); p.q.scale.set(mw, mh, 1); if (k === 2) { const fw = Math.min(w * 0.23, h * 0.38), fh = fw / 1.24, fx = w - 16 - fw / 2, fy = h - 16 - fh / 2; V.arm.position.set(w - fw * 0.09, h - fh * 0.08, -0.1); V.arm.scale.set(fw * 0.5, 11, 1); V.arm.rotation.z = 0.85; p.back.position.set(fx, fy, 0); p.back.scale.set(fw + 12, fh + 12, 1); p.q.position.set(fx, fy, 0.1); p.q.scale.set(fw, fh, 1); p.q.rotation.z = p.back.rotation.z = -0.3; } }); };

    // ---- 매 순간. 흔들림과 기울임은 넣지 않는다(어지러움). 방지턱에서는 눈높이만 부드럽게 오르내린다
    const inner = new T3.PerspectiveCamera(62, 1, 0.05, 20); let clock = 0, frame = 0, lift = 0, lean = 0, seen = null; Q.fov = 62;
    Q.update = function (G, dt, cam, lampAt) {
      const t = G.truck, c = Math.cos(t.a), n = Math.sin(t.a); clock += dt; const hill = D.hill || (() => 0), hr = hill(t.x, t.y), hf = hill(t.x + c * T.base, t.y + n * T.base), first = seen !== G, e = first ? 1 : 1 - Math.exp(-dt * 9); seen = G; lift = D.lerp(lift, ((t.zf || 0) - hf + (t.zr || 0) - hr) / 2, e); lean = D.lerp(lean, Math.atan((hf - hr) / T.base), first ? 1 : 1 - Math.exp(-dt * 6));
      // 언덕에서는 차가 비탈을 따라 기운 만큼만 앞을 들어 본다
      const ct = Math.cos(lean), st = Math.sin(lean), fx = eye.x * ct - eye.y * st; cam.position.set(t.x + fx * c - eye.z * n, eye.y * ct + eye.x * st + hr + lift, t.y + fx * n + eye.z * c); cam.rotation.order = 'YXZ'; cam.rotation.set(-0.1 + lean, -t.a - Math.PI / 2, 0);
      seat.position.set(t.x, hr + lift, t.y); seat.rotation.order = 'YZX'; seat.rotation.set(0, -t.a, lean); V.wheel.rotation.z = -t.wheel * 7.5;
      // 운전석 안 밝기: 차고 불빛과 지나가는 가로등이 비쳐 든다
      let lamp = 0; for (const v of lampAt) { const d = Math.hypot(v[0] - t.x - c * 5, v[2] - t.y - n * 5); if (d < 17) lamp = Math.max(lamp, 1 - d / 17); } V.street.intensity = lamp * 5.5; const bay = D.clamp((t.y - 14) / 6, 0, 1); sky.intensity = 3.2 + bay * 2.4;
      const ph = (V.t || 0) * 2.4, p = t.siren ? Math.max(0, Math.sin(ph * Math.PI)) : 0; V.blink.intensity = 0.6 * p * p; V.blink.position.z = 0.4;
      // 옆이 바짝 붙으면 그쪽 거울 테두리가 빨갛게 켜진다
      V.panes.forEach((q, k) => { const w = G.state === 'drive' ? G.warn[k] : 0, on = w > 0.8 && Math.sin(clock * 22) > 0 ? 1.8 : 1; q.back.material.color.setRGB(0.012 + w * on, 0.012 + w * 0.05, 0.014); });
      if (G.toTurn == null) { const C = G.city, s = C.route.near(t.x + c * T.base, t.y + n * T.base).s; G.along = s; G.left = C.route.len - s; G.nextTurn = C.turns.find((q) => q.s > s - 1) || C.turns[C.turns.length - 1]; G.toTurn = Math.max(0, G.nextTurn.s - s); }
      if (frame % 3 === 0) { D.drawNav(V.nav, G); V.navTex.needsUpdate = true; drawDial(V.dial, G); V.dialTex.needsUpdate = true; }
    };
    // 창이 좁으면 위아래를 더 넓게 봐서 내비가 잘리지 않게 한다
    Q.size = (w, h) => { V.resize(w, h); Q.fov = 2 * Math.atan(Math.tan(31 * Math.PI / 180) * Math.max(1, 1.6 / (w / h))) * 180 / Math.PI; };
    // 거울은 한 번에 한 장씩 돌아가며 그린다. 길바닥 비침은 앞을 보는 눈에 맞춘 그림이라 거울에서는 끈다
    Q.mirrors = function (r, scene) {
      const m = V.mir[frame++ % 3], wet = D.kit.U.uWet.value, sh = r.shadowMap.autoUpdate; D.kit.U.uWet.value = 0; r.shadowMap.autoUpdate = false; V.round.visible = !m.front; V.lip.visible = !!m.front; V.bumper.emissiveIntensity = m.front ? 0.5 : 0; V.cabRed.emissiveIntensity = m.front ? 0.2 : 0;
      r.setRenderTarget(m.rt); r.clear(); r.render(scene, m.c); r.setRenderTarget(null); V.round.visible = true; V.lip.visible = false; V.bumper.emissiveIntensity = V.cabRed.emissiveIntensity = 0; r.shadowMap.autoUpdate = sh; D.kit.U.uWet.value = wet;
    };
    // 거리를 다 그린 그림판 위에 운전석과 거울을 덧그린다
    Q.over = function (r, cam) { inner.fov = cam.fov; inner.aspect = cam.aspect; inner.updateProjectionMatrix(); inner.position.copy(cam.position); inner.quaternion.copy(cam.quaternion); r.clearDepth(); r.render(room, inner); r.clearDepth(); r.render(V.hud, V.hudCam); };
  };

  function drawDial(c, G) {
    const g = c.getContext('2d'), t = G.truck, w = c.width, h = c.height; g.fillStyle = '#07090b'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef2f4'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `700 92px ${FONT}`; g.fillText(Math.round(Math.abs(t.v) * 3.6), 178, 60); g.textAlign = 'left'; g.font = `500 26px ${FONT}`; g.fillStyle = '#9aa4ab'; g.fillText('km/h', 190, 36);
    g.fillStyle = t.rev ? '#ff8a5a' : '#8fd6a4'; g.font = `800 50px ${FONT}`; g.textAlign = 'center'; g.fillText(t.rev ? 'R' : 'D', 318, 52); g.font = `700 21px ${FONT}`; g.fillStyle = t.siren ? '#ff5a44' : '#4a5258'; g.fillText('사이렌', 318, 102);
  }
})(globalThis.D = globalThis.D || {});

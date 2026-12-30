import * as T from '../vendor/three.min.js';
import { STOCK, SWATCH } from './skier.js';
import { RADIUS } from './safe.js';
import { walk } from './plan.js';
import { CELL, LANE, smooth, lerp, clamp, rng } from './terrain.js';
import { CLEAR } from './weather.js';
import { Pace } from './pace.js';
import { facing, open, strength, tail } from './windsign.js';
import { makePuffTexture, makeRealCloudMat, makeRealDebrisGeo, makeRealRockGeo, makeRealSkier, makeRealSky, makeRealSnowMat, makeRealSprayMat, makeRealTrackMat, makeRealTreeGeos, makeSkyEnv, poseRealHiker, poseRealSkier } from './realism.js';

const TILE = 48, N = TILE / CELL;
const WHITE = 64, FOG = 0xc3d3ea, SUN = new T.Vector3(0.55, 0.5, 0.42).normalize(), PALE = new T.Color(0xe2e7f0), VIOLET = new T.Color(0xb9b0e6);

function disposeGroup(obj) {
  if (!obj) return;
  const geos = new Set(), mats = new Set(), texs = new Set();
  obj.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      mats.add(m);
      if (m.map) texs.add(m.map);
    }
    if (o.isInstancedMesh) o.dispose();
  });
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  for (const t of texs) t.dispose();
}

// An arm signal (signals.js): both arms up, one out, or both out. Eased in from whatever the skier was doing
const SIGN = { up: [2.6, 2.6], out: [0, 1.5], wide: [1.5, 1.5] };
function signal(q, { pose, k }) {
  q.torso.rotation.x = lerp(q.torso.rotation.x, 0.08, k); q.arms.forEach((a, i) => { const z = SIGN[pose][i]; if (!z) return; const o = a.rotation, f = q.forearms?.[i]?.rotation; o.set(lerp(o.x, 0, k), lerp(o.y, 0, k), lerp(o.z, (i ? 1 : -1) * z, k)); f?.set(lerp(f.x, 0, k), lerp(f.y, 0, k), lerp(f.z, 0, k)); });
}
export class Renderer {
  constructor(canvas) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new T.Scene();
    this.scene.fog = new T.Fog(FOG, 90, 430);
    this.cam = new T.PerspectiveCamera(62, 1, 0.3, 2400);
    this.hemi = new T.HemisphereLight(0xcfe0ff, 0xb4c4e6, 2.0); this.scene.add(this.hemi);
    const sun = this.sun = new T.DirectionalLight(0xffecd0, 2.0); sun.position.copy(SUN); this.scene.add(sun, sun.target);
    // A headlamp. It is only in the scene on climbs and runs that touch the dark, so daylight pays nothing for it
    const lamp = this.lamp = new T.SpotLight(0xfff0cf, 0, 75, 0.62, 0.75, 1); lamp.visible = false; this.scene.add(lamp, lamp.target);
    this.real = false; this.realReady = false; this._realMats = {};
    this.lens = { value: 0 }; this.alt = { value: 0 }; this.groom = { value: 0 }; this.clock = { value: 0 }; this.flat = { value: 0 }; this.haze = { value: new T.Vector3() }; this.murk = { value: 0 }; this.open = 0; this.reach = { value: 7.8 }; this.sunDir = SUN.clone(); this.dusk = { value: 0 }; this.night = { value: 0 }; this.thaw = { value: 0 }; this.blow = { value: new T.Vector2() }; this.blowS = 0;
    this.sky(); this.materials(); this.makeSkier(); this.makeFx();
    this.camPos = new T.Vector3(); this.camYaw = 0; this.shake = 0; this.lean = 0; this.baseFov = 60; this.flyZoom = 1; this.flyZ = 1;
    this._f = { up: new T.Vector3(0, 1, 0), nrm: new T.Vector3(), tilt: new T.Quaternion(), yaw: new T.Quaternion(), m: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), P: new T.Vector3(), S: new T.Vector3() };
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
  }

  resize() {
    const w = Math.floor(window.innerWidth * (this.share || 1)), h = window.innerHeight;
    if (!(w > 0 && h > 0)) return;
    this.gl.setPixelRatio(this.dpr); this.gl.setSize(w, h, false);
    this.cam.aspect = w / h; this.baseFov = w < h ? 74 : 60; this.cam.updateProjectionMatrix();
  }
  // Drop resolution on slow devices rather than dropping frames.
  adapt(ms) { if (this.pace?.dpr !== this.dpr) this.pace = new Pace(this.dpr); if (this.pace.see(ms)) { this.dpr = this.pace.dpr; this.resize(); } }

  sky() {
    const mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: this.sunDir }, haze: this.haze, murk: this.murk, dusk: this.dusk, night: this.night },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 sun, haze; uniform float murk, dusk, night; void main(){ vec3 n=normalize(d); float h=clamp(n.y*1.5+.18,0.,1.);
        vec3 c=mix(vec3(.80,.85,.93),vec3(.20,.42,.74),pow(h,.75)); c=mix(c,mix(mix(vec3(.98,.66,.52),vec3(.80,.58,.74),smoothstep(.12,.42,h)),vec3(.24,.30,.58),smoothstep(.36,.95,h)),dusk); float s=max(dot(n,sun),0.);
        c+=vec3(1.,.78,.5)*(pow(s,6.)*.22+pow(s,400.)*1.2)*(1.-murk)*(1.-night); c=mix(c,vec3(.13,.18,.36),night*.8); c=mix(c,haze,murk); gl_FragColor=vec4(c,1.); }`,
    });
    this.dome = new T.Mesh(new T.SphereGeometry(1800, 24, 16), mat); this.dome.renderOrder = -3;
    this.far = new T.Group(); this.far.add(this.dome);
    const layer = (rad, base, amp, seed, low, high, order) => {
      const pos = [], col = [], idx = [], r = rng(seed), k = [r() * 9, r() * 9, r() * 9, r() * 9], S = 260;
      const a = new T.Color(low), b = new T.Color(high);
      for (let i = 0; i <= S; i++) {
        const t = i / S * Math.PI * 2;
        const tri = v => Math.abs(((v / Math.PI) % 2 + 2) % 2 - 1);
        const y = base + amp * (0.5 * tri(t * 5 + k[0]) + 0.28 * tri(t * 13 + k[1]) + 0.14 * tri(t * 31 + k[2]) + 0.08 * tri(t * 67 + k[3]));
        pos.push(Math.sin(t) * rad, -900, Math.cos(t) * rad, Math.sin(t) * rad, y, Math.cos(t) * rad);
        col.push(a.r, a.g, a.b, b.r, b.g, b.b);
        if (i < S) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide, depthWrite: false }));
      m.renderOrder = order; m.frustumCulled = false; this.far.add(m); m.userData.col = col;
    };
    layer(1500, -160, 330, 5, 0xc3d3ea, 0xa9bfe0, -2);
    layer(1200, -260, 300, 11, 0xc3d3ea, 0x8da9d3, -1);
    this.scene.add(this.far);
  }

  materials() {
    const m = this.snowMat = new T.MeshLambertMaterial({ color: 0xf1f5ff });
    m.onBeforeCompile = s => {
      s.uniforms.uLens = this.lens; s.uniforms.uAlt = this.alt; s.uniforms.uGroom = this.groom; s.uniforms.uFlat = this.flat; s.uniforms.uThaw = this.thaw; s.uniforms.uBlow = this.blow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; attribute vec2 marks; varying vec3 vInfo; varying vec3 vW; varying vec2 vM;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo=info; vM=marks; vW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vInfo; varying vec3 vW; varying vec2 vM; uniform vec2 uBlow; uniform float uLens, uGroom, uFlat, uThaw, uAlt;
        float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float dist=length(vW-cameraPosition), nearF=(1.-smoothstep(25.,120.,dist))*(1.-.75*uFlat);
        float load=vInfo.y*(1.-.6*uFlat*(1.-uLens)), tex=vn(vW.xz*vec2(1.1,.45))*.6+vn(vW.xz*3.1)*.4;
        // wind-scoured snow is rough; loaded pillows are smooth and slightly blue
        float lee=smoothstep(.2,.6,vM.x)*vM.y; diffuseColor.rgb*=1.-nearF*(.13*(1.-load))*(1.-.75*lee)*(1.-tex);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.93,1.03),load*.75);
        // marks from the wind: ridges along it where it hit, ripples across it on open ground, nothing on the far side (windsign.js)
        vec2 wq=vec2(dot(vW.xz,uBlow),dot(vW.xz,vec2(-uBlow.y,uBlow.x))); float wf=fwidth(wq.x)+fwidth(wq.y);
        float mf=(1.-smoothstep(25.,120.,dist))*(1.-.5*uFlat); if(vM.y>.02&&mf>.01){ float hit=smoothstep(.2,.6,-vM.x), sk=wq.y+vn(wq*.3)*1.2; vec2 rq=vec2(wq.x*.42,sk*2.3);
          float ridge=vn(rq)-vn(rq+vec2(.10,.42)), rip=sin(wq.x*7.5+vn(wq*vec2(.35,.5))*6.)*(1.-smoothstep(.10,.32,wf))*smoothstep(.25,.6,vn(wq*.16+7.));
          diffuseColor.rgb*=1.+vM.y*mf*(hit*(ridge*.42*(1.-smoothstep(.3,.9,wf))-.04)+(1.-hit)*(1.-smoothstep(.15,.5,vM.x))*rip*.06); }
        // spring snow: blue-gray glaze while it is frozen, warm and speckled as corn, dull and pocked once it is soaked
        if(uThaw>.5){ float s=vInfo.z+(tex-.5)*.25, ice=1.-smoothstep(-.12,.12,s), mush=smoothstep(1.05,1.45,s), grain=h2(floor(vW.xz*26.));
          vec3 c=mix(vec3(1.02,.985,.93)*(1.-.10*nearF*grain),vec3(.80,.88,.97)*(1.-.16*nearF*smoothstep(.45,.75,vn(vW.xz*vec2(5.,.7)))),ice); c=mix(c,vec3(.86,.83,.79)*(1.-.22*nearF*smoothstep(.55,.8,vn(vW.xz*2.3))),mush); diffuseColor.rgb*=c; }
        // corduroy: fine ridges down the groomed lane, fading to plain packed snow in the distance
        if(vW.z<uGroom){ float lane=(1.-smoothstep(${(LANE-.5).toFixed(1)},${(LANE+.3).toFixed(1)},abs(vW.x)))*(1.-smoothstep(uGroom-3.,uGroom,vW.z)), cw=fwidth(vW.x*3.4), cord=.5+.5*sin(vW.x*21.36);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.905,.985)*(1.-.17*cord*(1.-smoothstep(.12,.5,cw))),lane); }
        float rock=smoothstep(50.,57.,vInfo.x+(vn(vW.xz*.9+vW.y*.6)-.5)*9.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.20,.23)*(.7+.6*vn(vW.xy*vec2(.8,2.2))),rock);
        if(uLens>.001){ float a=vInfo.x; vec3 c=vec3(.93,.95,.98);
          c=mix(c,vec3(.98,.86,.25),smoothstep(26.6,27.4,a)); c=mix(c,vec3(.96,.55,.13),smoothstep(29.6,30.4,a));
          c=mix(c,vec3(.86,.16,.14),smoothstep(34.6,35.4,a)); c=mix(c,vec3(.36,.16,.42),smoothstep(44.6,45.4,a));
          if(uAlt>.5){ c=vec3(.93,.95,.98); vec2 g=vW.xz*.55, d=abs(fract(g)-.5); float close=1.-smoothstep(60.,140.,dist);
            c=mix(c,vec3(1.,.79,.22),smoothstep(26.6,27.4,a)); c=mix(c,vec3(.12,.45,.78),smoothstep(29.6,30.4,a)); c=mix(c,vec3(.015,.115,.52),smoothstep(34.6,35.4,a)); c=mix(c,vec3(.01,.006,.036),smoothstep(44.6,45.4,a));
            float bars=step(.36,d.y)*step(30.,a)*(1.-step(35.,a)), dots=step(length(d),.2)*step(35.,a)*(1.-step(45.,a)), cross_=max(step(.42,d.x),step(.42,d.y))*step(45.,a); c=mix(c,vec3(.93,.95,.98),max(bars*.75,max(dots,cross_*.8))*close); }
          float hatch=step(.62,fract((vW.x+vW.z)*.42)); c=mix(c,vec3(.05,.04,.10),hatch*smoothstep(.12,.3,load)*.85);
          float e=vW.y/10., w=fwidth(e); float line=1.-smoothstep(w*.8,w*1.8,abs(fract(e-.5)-.5));
          c*=1.-.35*line*(1.-smoothstep(150.,300.,dist)); diffuseColor.rgb=mix(diffuseColor.rgb,c,uLens*.86); }`);
    };
    // Tree: snow-laden conifer from merged cones
    const parts = [], tint = (g, lo, hi) => {
      const p = g.attributes.position, c = []; g.computeBoundingBox(); const b = g.boundingBox;
      const A = new T.Color(lo), B = new T.Color(hi);
      for (let i = 0; i < p.count; i++) { const t = clamp((p.getY(i) - b.min.y) / (b.max.y - b.min.y), 0, 1), q = A.clone().lerp(B, smooth(0.1, 0.75, t)); c.push(q.r, q.g, q.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
    };
    const trunk = tint(new T.CylinderGeometry(0.03, 0.045, 0.2, 5), 0x3a2b26, 0x3a2b26); trunk.translate(0, 0.08, 0); parts.push(trunk);
    for (const [y, r, h] of [[0.32, 0.23, 0.36], [0.52, 0.18, 0.34], [0.71, 0.135, 0.3], [0.87, 0.085, 0.26]]) {
      const c = tint(new T.ConeGeometry(r, h, 7, 3), 0x24504a, 0xf4f8ff); c.rotateY(y * 9); c.translate(0, y, 0); parts.push(c);
    }
    const tree = T.mergeGeometries(parts.map(g => g.toNonIndexed())); tree.computeVertexNormals();
    this.treeCap = 9000;
    // The branches of a tree between the lens and the skier dissolve, a whole tree at a time. Its trunk stays as a ghost, so you know it is there
    const bark = () => { const q = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); q.onBeforeCompile = s => {
      s.uniforms.uReach = this.reach; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGone; uniform float uReach;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGone = (1. - smoothstep(uReach, uReach + 2., distance(instanceMatrix[3].xz, cameraPosition.xz))) * (position.y < .2 && length(position.xz) < .05 ? .72 : 1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGone;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vGone > .001 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < vGone) discard;');
    }; return q; };
    this.treeMesh = new T.InstancedMesh(tree, bark(), this.treeCap);
    // Distant trees: two plain cones
    const lite = T.mergeGeometries([[0.36, 0.23, 0.62], [0.74, 0.14, 0.52]].map(([y, r, h]) => { const c = tint(new T.ConeGeometry(r, h, 5, 1, true), 0x2a554f, 0xe6eefb); c.rotateY(y * 9); c.translate(0, y, 0); return c.toNonIndexed(); })); lite.computeVertexNormals();
    this.farMesh = new T.InstancedMesh(lite, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 11000); this.farMesh.frustumCulled = false; this.scene.add(this.farMesh);
    // Boulder: dark rock with a snow cap
    const bg = new T.IcosahedronGeometry(1, 1), bp = bg.attributes.position, bc = [];
    for (let i = 0; i < bp.count; i++) { const a = bp.getX(i), b = bp.getY(i), c = bp.getZ(i), w = 0.86 + 0.2 * Math.sin(a * 5 + b * 3) * Math.cos(c * 4); bp.setXYZ(i, a * w, b * w, c * w); }
    for (let i = 0; i < bp.count; i += 3) { const c = new T.Color((bp.getY(i) + bp.getY(i + 1) + bp.getY(i + 2)) / 3 > 0.55 ? 0xf4f8ff : 0x4a4650); for (let k = 0; k < 3; k++) bc.push(c.r, c.g, c.b); }
    bg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); bg.computeVertexNormals();
    // A boulder right between the lens and the skier goes see-through too. Ones off to the side stay solid
    const stone = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); stone.onBeforeCompile = s => {
      s.uniforms.uReach = this.reach; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGone; uniform float uReach;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 mid = (viewMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; vGone = .8 * (1. - smoothstep(uReach - .4, uReach + .8, length(mid))) * (1. - smoothstep(.5, 1.3, abs(mid.x) - length(instanceMatrix[0].xyz)));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGone;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vGone > .001 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < vGone) discard;');
    };
    this.rockMesh = new T.InstancedMesh(bg, stone, 600);
    this.rockMesh.frustumCulled = false; this.scene.add(this.rockMesh);
    const sh = new T.CircleGeometry(1, 10); sh.rotateX(-Math.PI / 2);
    this.shadowMat = new T.MeshBasicMaterial({ color: 0x5f7fb8, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.shadowMesh = new T.InstancedMesh(sh, this.shadowMat, this.treeCap);
    this.treeMesh.frustumCulled = this.shadowMesh.frustumCulled = false;
    this.scene.add(this.shadowMesh, this.treeMesh);
    // Drift tail: a low mound that starts at a trunk and thins out downwind (+z), fading into the snow at its edges
    const dp = [], dc = [], di = [], U = 6, V = 6; for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { const u = i / U, v = j / V * 2 - 1, r = 1 - v * v; dp.push(v * 0.5 * (1 - u * 0.75), r * Math.min(1, u * 5) * (1 - u) ** 1.3, u); const e = 1 - 0.2 * smooth(0, 0.8, v); dc.push(e, 0.3 + e * 0.7, 0.6 + e * 0.4, i === U || j === 0 || j === V ? 0 : 1 - u * 0.6); if (i && j) { const n = i * (V + 1) + j; di.push(n - V - 2, n - 1, n - V - 1, n - V - 1, n - 1, n); } }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setAttribute('color', new T.Float32BufferAttribute(dc, 4)); dg.setIndex(di); dg.computeVertexNormals();
    this.tailMesh = new T.InstancedMesh(dg, new T.MeshLambertMaterial({ color: 0xf1f5ff, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 700); this.tailMesh.frustumCulled = false; this.scene.add(this.tailMesh);
  }

  // Build photorealistic assets lazily the first time "Realistic look" is turned on
  initReal() {
    if (this.realReady) return;
    this.realReady = true;
    this.skyEnvRT = makeSkyEnv(this.gl);
    this.farReal = makeRealSky(this);
    this.scene.add(this.farReal);
    this.snowRealMat = makeRealSnowMat(this);
    this.treeStockGeo = this.treeMesh.geometry; this.treeStockMat = this.treeMesh.material;
    this.farStockGeo = this.farMesh.geometry; this.farStockMat = this.farMesh.material;
    this.rockStockGeo = this.rockMesh.geometry; this.rockStockMat = this.rockMesh.material;
    this.debStockGeo = this.deb.geometry; this.debStockMat = this.deb.material;
    this.tailStockMat = this.tailMesh.material;
    this.trackStockMat = this.trackMesh.material;
    this.sprayStockMat = this.sprayMesh.material;
    this.cloudStockMat = this.cloudMesh.material;
    const { near, timber, sapling, far } = makeRealTreeGeos();
    this.treeRealGeo = near; this.timberRealGeo = timber; this.saplingRealGeo = sapling; this.farRealGeo = far;
    this.rockRealGeo = makeRealRockGeo();
    this.debRealGeo = makeRealDebrisGeo();
    // Preserve camera-between-skier dissolve per-fragment (zero branch slivers, lens-adjacent trunks vanish cleanly) + evergreen needle & bark micro-texture
    const makeTreeMat = (trunkY, isSapling = false) => {
      const q = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.0 });
      q.onBeforeCompile = s => {
        s.uniforms.uReach = this.reach;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal; varying float vDistCam; varying float vDiss; varying vec3 vTW; varying float vTreeId; uniform float uReach;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vTW = (instanceMatrix * vec4(position, 1.)).xyz; vTreeId = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453); vDistCam = distance(instanceMatrix[3].xz, cameraPosition.xz); vDiss = 1. - smoothstep(uReach, uReach + 2., vDistCam);');
        const clip = isSapling
          ? 'if (vDiss > .001 && (vDiss > .90 || fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < vDiss)) discard;'
          : `if (vDiss > .001) { float isTrunk = step(vLocal.y, ${trunkY.toFixed(2)}) * step(length(vLocal.xz), .048) * smoothstep(2.4, 4.8, vDistCam); float gone = vDiss * mix(1., .74, isTrunk); if (gone > .92 || fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < gone) discard; }`;
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal; varying float vDistCam; varying float vDiss; varying vec3 vTW; varying float vTreeId;\nfloat th2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }')
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${clip}`)
          .replace('#include <color_fragment>', '#include <color_fragment>\nfloat tn = th2(floor(vTW.xz * 8.5 + vTW.y * 6.0)); float isSnow = smoothstep(.42, .68, diffuseColor.b); float isBark = smoothstep(.04, .14, diffuseColor.r - diffuseColor.g); vec3 tint = mix(vec3(.84, .95, .90), vec3(1.12, 1.04, .92), vTreeId); vec3 needle = tint * (.78 + .42 * tn); vec3 bark = vec3(.86 + .28 * th2(floor(vec2(vTW.x * 16. + vTW.z * 16., vTW.y * 5.)))); diffuseColor.rgb *= mix(mix(needle, bark, isBark), vec3(.94 + .08 * tn), isSnow);');
      };
      return q;
    };
    this.treeRealMat = makeTreeMat(0.16);
    this.timberRealMat = makeTreeMat(0.28);
    this.saplingRealMat = makeTreeMat(0, true);
    this.timberMesh = new T.InstancedMesh(this.timberRealGeo, this.timberRealMat, 5500);
    this.timberMesh.frustumCulled = false; this.timberMesh.castShadow = this.timberMesh.receiveShadow = true; this.timberMesh.visible = false; this.timberMesh.count = 0;
    this.saplingMesh = new T.InstancedMesh(this.saplingRealGeo, this.saplingRealMat, 2500);
    this.saplingMesh.frustumCulled = false; this.saplingMesh.castShadow = false; this.saplingMesh.receiveShadow = true; this.saplingMesh.visible = false; this.saplingMesh.count = 0;
    this.scene.add(this.timberMesh, this.saplingMesh);
    this.farRealMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.0 });
    const rockMat = this.rockRealMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.04 });
    rockMat.onBeforeCompile = s => {
      s.uniforms.uReach = this.reach;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGone; uniform float uReach;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 mid = (viewMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; vGone = .8 * (1. - smoothstep(uReach - .4, uReach + .8, length(mid))) * (1. - smoothstep(.5, 1.3, abs(mid.x) - length(instanceMatrix[0].xyz)));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGone;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vGone > .001 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < vGone) discard;');
    };
    this.debRealMat = new T.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.78, metalness: 0.0 });
    this.tailRealMat = new T.MeshStandardMaterial({ color: 0xf4f8ff, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.78, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.realPuff = makePuffTexture();
    this.sprayRealMat = makeRealSprayMat(this.realPuff, this);
    this.cloudRealMat = makeRealCloudMat(this.realPuff, this);
    this.trackRealMat = makeRealTrackMat(this);
    const small = (this.share && this.share < 1) || window.innerWidth < 700, sz = small ? 1024 : 2048, S = small ? 36 : 48;
    this.sun.shadow.mapSize.set(sz, sz);
    this.sun.shadow.camera.left = -S; this.sun.shadow.camera.right = S;
    this.sun.shadow.camera.top = S; this.sun.shadow.camera.bottom = -S;
    this.sun.shadow.camera.near = 10; this.sun.shadow.camera.far = 210;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.07;
  }

  setReal(on) {
    const want = !!on;
    if (this.real === want) return;
    this.real = want;
    if (want) this.initReal();
    this.gl.toneMapping = want ? T.ACESFilmicToneMapping : T.NoToneMapping;
    this.gl.toneMappingExposure = want ? 0.96 : 1.0;
    this.gl.shadowMap.enabled = want;
    this.gl.shadowMap.type = T.PCFSoftShadowMap;
    this.gl.shadowMap.needsUpdate = true;
    this.sun.castShadow = want;
    this.scene.environment = want ? this.skyEnvRT.texture : null;
    this.far.visible = !want;
    if (this.farReal) this.farReal.visible = want;
    const sm = want ? this.snowRealMat : this.snowMat;
    for (const c of this.chunks?.values() || []) { c.material = sm; c.receiveShadow = want; }
    this.treeMesh.geometry = want ? this.treeRealGeo : this.treeStockGeo; this.treeMesh.material = want ? this.treeRealMat : this.treeStockMat; this.treeMesh.castShadow = this.treeMesh.receiveShadow = want;
    if (this.timberMesh) this.timberMesh.visible = want;
    if (this.saplingMesh) this.saplingMesh.visible = want;
    this.shadowMesh.visible = !want;
    this.farMesh.geometry = want ? this.farRealGeo : this.farStockGeo; this.farMesh.material = want ? this.farRealMat : this.farStockMat;
    this.rockMesh.geometry = want ? this.rockRealGeo : this.rockStockGeo; this.rockMesh.material = want ? this.rockRealMat : this.rockStockMat; this.rockMesh.castShadow = this.rockMesh.receiveShadow = want;
    this.deb.geometry = want ? this.debRealGeo : this.debStockGeo; this.deb.material = want ? this.debRealMat : this.debStockMat; this.deb.castShadow = this.deb.receiveShadow = want;
    this.tailMesh.material = want ? this.tailRealMat : this.tailStockMat; this.tailMesh.receiveShadow = want;
    this.trackMesh.material = want ? this.trackRealMat : this.trackStockMat;
    this.sprayMesh.material = want ? this.sprayRealMat : this.sprayStockMat;
    this.cloudMesh.material = want ? this.cloudRealMat : this.cloudStockMat;
    if (!want) { this.sun.target.position.set(0, 0, 0); this.sun.position.copy(this.sunDir); }
    this._anim = null;
    this.makeSkier(this.skierLook || STOCK);
    if (this.sim?.sled) { this.skis.forEach(k => { k.visible = false; }); this.thighs.forEach(k => { k.visible = false; }); this.leanG.add(this.makeSled()); }
    if (this.ghostSim) this.setGhost(this.ghostSim, this.ghostLook, this.ghostSolid);
    if (this.t && this.lastC != null) this.placeTrees(this.lastC, this.lastX);
    if (this.w) this.light(this.lit);
  }

  // The skier is seven little meshes, each baked from boxes with the colours in its corners, so extra detail costs no extra draws
  makeSkier(look = STOCK) {
    this.skierLook = look;
    if (this.skier) { if (this.sledMesh?.parent === this.leanG) this.sledMesh.removeFromParent(); this.scene.remove(this.skier); this.skier.traverse(m => m.geometry?.dispose()); }
    if (this.real) {
      Object.assign(this, makeRealSkier(look, this._realMats));
      this.scene.add(this.skier);
      if (!this.blob) { const g = new T.CircleGeometry(0.75, 16); g.rotateX(-Math.PI / 2); this.blob = new T.Mesh(g, this.shadowMat.clone()); this.scene.add(this.blob); }
      return;
    }
    this.hips = this.head = this.forearms = null;
    const C = k => SWATCH[look[k]], shade = (c, f) => new T.Color(c).multiplyScalar(f).getHex(), DARK = 0x20242e, mat = this.skierMat ??= new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const paint = (g, c) => { const n = g.attributes.position.count, k = new T.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
    // top: how much narrower the upper end is
    const box = (w, h, d, c, x, y, z, rx = 0, top = 1) => { const g = new T.BoxGeometry(w, h, d), p = g.attributes.position; if (top !== 1) for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * top, p.getY(i), p.getZ(i) * top); if (rx) g.rotateX(rx); g.translate(x, y, z); return paint(g, c); };
    const ball = (r, c, x, y, z, sy = 1, a = 10, b = 7) => { const g = new T.SphereGeometry(r, a, b); g.scale(1, sy, 1); g.translate(x, y, z); return paint(g, c); };
    const add = (parent, parts, x = 0, y = 0, z = 0) => { const m = new T.Mesh(T.mergeGeometries(parts), mat); for (const g of parts) g.dispose(); m.position.set(x, y, z); parent.add(m); return m; };
    const root = this.skier = new T.Group(), lean = this.leanG = new T.Group(), body = this.body = new T.Group(); root.add(lean); lean.add(body);
    const wide = { fat: 1.45, light: 0.8 }[look.ride] ?? 1, ski = C('skis'), trim = look.skis === 'white' || look.skis === 'yellow' ? DARK : 0xf5f1e6, coat = C('jacket'), low = shade(coat, 0.72), leg = C('pants'), knee = shade(leg, 0.7), hat = C('hatColor'), stripe = look.jacket === 'yellow' || look.jacket === 'white' ? 0xd8432a : 0xf4c430;
    this.skis = [-1, 1].map(s => {
      const k = new T.Group(); k.position.x = s * 0.17; lean.add(k);
      add(k, [box(0.135 * wide, 0.035, 1.75, ski, 0, 0.05, 0.08), box(0.135 * wide, 0.03, 0.27, ski, 0, 0.12, 1.03, -0.55), box(0.12 * wide, 0.03, 0.16, ski, 0, 0.09, -0.85, 0.5), box(0.05, 0.012, 1.5, trim, 0, 0.073, 0.08), box(0.137 * wide, 0.012, 0.12, trim, 0, 0.073, 0.72),
        box(0.13, 0.05, 0.42, DARK, 0, 0.09, -0.02), box(0.155, 0.17, 0.33, 0x39404f, 0, 0.18, 0), box(0.15, 0.13, 0.2, 0x39404f, 0, 0.31, -0.04, 0.2, 0.92), box(0.16, 0.03, 0.21, stripe, 0, 0.27, -0.01, 0.2), box(0.2, 0.36, 0.22, leg, 0, 0.5, 0.05, 0.22, 0.82)]); return k;
    });
    this.thighs = [-1, 1].map(s => { const m = add(body, [box(0.21, 0.42, 0.24, leg, 0, 0, 0, 0, 1.08), box(0.17, 0.13, 0.05, knee, 0, -0.16, 0.12)], s * 0.15, 0.8, -0.03); m.rotation.x = -0.35; return m; });
    const torso = this.torso = new T.Group(); torso.position.set(0, 0.96, -0.1); body.add(torso);
    const t = [box(0.45, 0.24, 0.3, low, 0, 0.11, 0, 0, 0.96), box(0.43, 0.36, 0.28, coat, 0, 0.41, 0, 0, 1.08), box(0.47, 0.05, 0.31, stripe, 0, 0.27, 0), box(0.03, 0.5, 0.02, DARK, 0, 0.3, 0.155), box(0.24, 0.12, 0.24, low, 0, 0.62, 0.01, 0, 0.85)];
    const bag = C('packColor');
    if (look.pack !== 'none') {
      const big = look.pack === 'airbag' || look.pack === 'twin'; if (look.pack === 'twin') t.push(box(0.05, 0.32, 0.05, 0xb9c2cf, -0.22, 0.42, -0.3), box(0.13, 0.05, 0.06, 0xf07a1c, -0.22, 0.6, -0.3)); t.push(box(0.055, 0.42, 0.03, shade(bag, 0.6), -0.13, 0.4, 0.165), box(0.055, 0.42, 0.03, shade(bag, 0.6), 0.13, 0.4, 0.165));
      if (big) t.push(box(0.37, 0.54, 0.22, bag, 0, 0.32, -0.25, 0, 0.88), box(0.3, 0.2, 0.08, shade(bag, 0.75), 0, 0.2, -0.38), box(0.38, 0.05, 0.02, 0xf4d35e, 0, 0.44, -0.355), box(0.07, 0.1, 0.05, 0xe0382b, 0.13, 0.42, 0.19), box(0.05, 0.32, 0.05, 0xb9c2cf, 0.22, 0.42, -0.3), box(0.13, 0.05, 0.06, 0xf07a1c, 0.22, 0.6, -0.3));
      else t.push(box(0.3, 0.38, 0.15, bag, 0, 0.36, -0.21, 0, 0.85), box(0.32, 0.08, 0.17, shade(bag, 0.75), 0, 0.56, -0.2), box(0.2, 0.1, 0.05, shade(bag, 0.75), 0, 0.28, -0.3));
    }
    // Head: buff, goggles, then whatever goes on top
    t.push(ball(0.145, low, 0, 0.75, 0.03), box(0.27, 0.105, 0.07, DARK, 0, 0.79, 0.145), box(0.23, 0.07, 0.03, 0xf4a53a, 0, 0.79, 0.175), box(0.325, 0.045, 0.27, DARK, 0, 0.79, 0.01));
    if (look.hat === 'pom') t.push(ball(0.165, hat, 0, 0.83, 0.02, 0.95), box(0.33, 0.07, 0.33, shade(hat, 0.72), 0, 0.85, 0.02), ball(0.075, look.hatColor === 'white' ? 0xd8432a : 0xf5f1e6, 0, 1.02, 0.01));
    else { t.push(ball(0.172, hat, 0, 0.82, 0.015, 0.95, 12, 8), box(0.24, 0.03, 0.09, shade(hat, 0.72), 0, 0.875, 0.16)); if (look.hat === 'fin') for (let i = 0; i < 4; i++) t.push(box(0.045, 0.07, 0.2 - i * 0.045, i < 3 ? shade(hat, 0.72) : 0xf5f1e6, 0, 0.99 + i * 0.06, -0.02 - i * 0.035)); }
    add(torso, t);
    this.arms = [-1, 1].map(s => {
      const a = new T.Group(); a.position.set(s * 0.27, 0.5, 0); torso.add(a);
      add(a, [box(0.15, 0.36, 0.16, coat, 0, -0.14, 0.05, 0, 1.08), box(0.125, 0.125, 0.32, coat, 0, -0.32, 0.18), box(0.14, 0.14, 0.05, stripe, 0, -0.32, 0.31), box(0.13, 0.14, 0.14, DARK, 0, -0.32, 0.4), ...(look.sled ? [] : [box(0.022, 1.12, 0.022, 0xb9c2cf, s * 0.03, -0.74, 0.2, 0.5), box(0.034, 0.13, 0.034, ski, s * 0.03, -0.3, 0.43, 0.5), box(0.11, 0.015, 0.11, DARK, s * 0.03, -1.2, -0.05, 0.5)])]); a.rotation.z = s * 0.28; return a;
    });
    this.bag = new T.Mesh(new T.SphereGeometry(0.62, 14, 10), this.bagMat ??= new T.MeshLambertMaterial({ color: 0xe0382b })); this.bag.scale.set(1, 0.85, 0.5); this.bag.position.set(0, 0.62, -0.42); this.bag.visible = false; torso.add(this.bag);
    root.scale.setScalar(1.12); this.scene.add(root); if (this.blob) return;
    const g = new T.CircleGeometry(0.75, 16); g.rotateX(-Math.PI / 2);
    this.blob = new T.Mesh(g, this.shadowMat.clone()); this.scene.add(this.blob);
  }

  // Another skier on the hill: the same body in see-through blue, posed simply
  setGhost(sim, look, solid = false) {
    if (this.ghost) { this.scene.remove(this.ghost); this.ghost.traverse(m => m.geometry?.dispose()); } this.ghost = null; this.ghostSim = sim; this.ghostLook = look; this.ghostSolid = solid; if (!sim) return;
    const keep = {}, parts = ['skier', 'leanG', 'body', 'hips', 'skis', 'thighs', 'torso', 'head', 'arms', 'forearms', 'bag', 'skierLook']; for (const k of parts) keep[k] = this[k];
    this.skier = null; this.makeSkier(look); const g = this.ghost = this.skier;
    const mat = this.real ? (this.ghostRealMat ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.52, emissive: 0x2f5fc4, emissiveIntensity: 0.45, depthWrite: false }))
      : (this.ghostMat ??= new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.55, emissive: 0x2f5fc4, emissiveIntensity: 0.45, depthWrite: false }));
    if (!solid) g.traverse(m => { if (m.isMesh && m !== this.bag) { m.material = mat; m.castShadow = false; } });
    this.ghostLean = this.leanG; this.ghostParts = Object.fromEntries(parts.filter(k => k !== 'skierLook').map(k => [k, this[k]])); this.torso.rotation.x = 0.45; for (const a of this.arms) a.rotation.x = -0.35; this.ghostRest = [this.torso, ...this.arms, ...this.forearms || []].map(q => [q, q.rotation.clone()]); Object.assign(this, keep);
  }
  poseGhost() {
    const s = this.ghostSim, g = this.ghost; if (!g) return; const n = this.t.grad(s.p.x, s.p.z), { up, nrm, yaw } = this._f; g.position.set(s.p.x, s.p.y, s.p.z);
    g.quaternion.setFromUnitVectors(up, nrm.set(-n.x, 1, -n.z).normalize()).multiply(yaw.setFromAxisAngle(up, s.heading));
    if (this.real && !s.hike && this.ghostParts) {
      const edge = s.steer * 0.55; this.ghostLean.rotation.z = edge;
      this.ghostParts.torso.rotation.set(0.38, -s.steer * 0.25, -edge * 0.45);
      if (this.ghostParts.head) this.ghostParts.head.rotation.set(-0.18, -s.steer * 0.18, -edge * 0.15);
      this.ghostParts.skis.forEach(k => { k.rotation.z = edge * 0.22; });
    } else this.ghostLean.rotation.z = s.steer * 0.45;
    if (s.hike) { const keep = {}, seen = this.blob.visible; for (const k in this.ghostParts) { keep[k] = this[k]; this[k] = this.ghostParts[k]; } if (this.real) poseRealHiker(this, s); else this.poseHiker(s); Object.assign(this, keep); this.blob.visible = seen; }
    if (s.arms) { this.ghostRest.forEach(([q, was], i) => { if (i || !this.real) q.rotation.copy(was); }); if (s.arms.k) signal(this.ghostParts, s.arms); }
    const d = Math.hypot(s.p.x - this.cam.position.x, s.p.z - this.cam.position.z); g.visible = d > 3.2;
  }

  makeFx() {
    // Ski tracks: a ring buffer of quads per ski (static cross-track UVs power realistic trench shading)
    this.trackMax = 1500; const n = this.trackMax * 2;
    const g = this.trackGeo = new T.BufferGeometry(); this.trackPos = new Float32Array(n * 4 * 3);
    const tUv = new Float32Array(n * 4 * 2);
    for (let i = 0; i < n; i++) tUv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8);
    g.setAttribute('position', new T.BufferAttribute(this.trackPos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('uv', new T.BufferAttribute(tUv, 2));
    const idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(idx);
    const m = this.trackMesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x86a2d4, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.frustumCulled = false; this.scene.add(m); this.trackI = 0; this.trackLast = null;
    // Snow spray
    this.pMax = 900; this.pp = new Float32Array(this.pMax * 3).fill(-9999); this.pv = new Float32Array(this.pMax * 3); this.pl = new Float32Array(this.pMax); this.pMaxL = new Float32Array(this.pMax).fill(1); this.pSize = new Float32Array(this.pMax).fill(0.45); this.pRot = new Float32Array(this.pMax); this.pi = 0; this.hasSpray = false; this.sprayDirty = false;
    const pg = this.pGeo = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(this.pp, 3)); pg.setAttribute('life', new T.BufferAttribute(this.pl, 1)); pg.setAttribute('maxLife', new T.BufferAttribute(this.pMaxL, 1)); pg.setAttribute('psize', new T.BufferAttribute(this.pSize, 1)); pg.setAttribute('rot', new T.BufferAttribute(this.pRot, 1));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.puff = new T.CanvasTexture(c);
    const pts = this.sprayMesh = new T.Points(pg, new T.PointsMaterial({ map: this.puff, size: 0.34, transparent: true, opacity: 0.7, depthWrite: false })); pts.frustumCulled = false; this.scene.add(pts);
    // Falling snow: one box of flakes that wraps around the camera, moved entirely on the graphics card
    const fn = 2600, fp = new Float32Array(fn * 3), fr = new Float32Array(fn), rr = rng(77); for (let i = 0; i < fn; i++) { fp.set([rr(), rr(), rr()], i * 3); fr[i] = rr(); }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setAttribute('r', new T.BufferAttribute(fr, 1));
    this.flakes = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, amt: { value: 0 }, px: { value: 1 }, blow: { value: new T.Vector2() } },
      vertexShader: `attribute float r; uniform float t, amt, px; uniform vec2 blow; varying float a;
        void main(){ vec3 box=vec3(46.,30.,46.), q=position*box; q.xz+=blow*t*(.7+.6*r)+vec2(sin(t*.9+r*40.),cos(t*.7+r*31.))*.7; q.y-=t*(1.5+r*1.3);
          q=mod(q-cameraPosition,box)-box*.5; float d=length(q); vec4 mv=viewMatrix*vec4(q+cameraPosition,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(px*(.05+.06*fract(r*7.))/max(.1,-mv.z),2.2*px/900.,px*.018); a=fract(r*13.)<amt?smoothstep(1.,3.,d)*(1.-smoothstep(15.,23.,d)):0.; if(a<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'varying float a; void main(){ float k=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,1.,1.,a*(1.-smoothstep(.45,1.,k))*.92); }' }));
    this.flakes.frustumCulled = false; this.flakes.visible = false; this.scene.add(this.flakes);
    // Avalanche: solid debris plus a powder cloud
    this.debMax = 360;
    this.deb = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xf3f7ff, flatShading: true }), this.debMax);
    this.deb.frustumCulled = false; this.deb.count = 0; this.hadSnow = false; this.scene.add(this.deb);
    this.cloudPos = new Float32Array(this.debMax * 3 * 3).fill(-9999);
    const cSeed = new Float32Array(this.debMax * 3), cr = rng(91); for (let i = 0; i < cSeed.length; i++) cSeed[i] = cr();
    this.cloudGeo = new T.BufferGeometry(); this.cloudGeo.setAttribute('position', new T.BufferAttribute(this.cloudPos, 3)); this.cloudGeo.setAttribute('cSeed', new T.BufferAttribute(cSeed, 1));
    const cl = this.cloudMesh = new T.Points(this.cloudGeo, new T.PointsMaterial({ map: this.puff, size: 13, transparent: true, opacity: 0.34, depthWrite: false, color: 0xf6f9ff })); cl.frustumCulled = false; this.scene.add(cl);
  }

  // The day's sky: cloud, haze and falling snow. The light itself is set every frame, because trees bring some of it back
  setWeather(w) {
    this.w = w; this.murk.value = clamp(Math.max(w.cloud * 0.75, w.flat), 0, 1);
    this.thaw.value = this.t.thaw ? 1 : 0; this.castV = (this.castV || 0) + 1; this.recast = Infinity; this.lamp.visible = !!this.t.lamp; this.light(this.t.sun);
    const f = this.flakes, u = f.material.uniforms; f.visible = w.fall > 0; u.amt.value = clamp(w.fall * 1.15, 0, 1); u.blow.value.set(this.t.wind.x, this.t.wind.z).normalize().multiplyScalar(1 + w.fall * 3); this.open = w.flat;
  }
  // The sun as it moves on the climb. The colors follow every quarter of a degree, and tree shadows every eight, a few at a time
  setSun(d) {
    const a = this.lit; if (a && (a.x - d.x) ** 2 + (a.y - d.y) ** 2 + (a.z - d.z) ** 2 < 2e-5) return; const c = this.castDir; if (!c || (c.x - d.x) ** 2 + (c.y - d.y) ** 2 + (c.z - d.z) ** 2 > 0.02) { this.castV++; this.castDir = d; } this.light(d);
  }
  // Sun and sky for a sun at `d`, or a plain bright morning without one. Below the horizon it gets dark, but never black
  light(d) {
    const w = this.w, haze = new T.Color(FOG).lerp(new T.Color(0xbfc9d9), this.murk.value), low = this.dusk.value = d ? (1 - smooth(5, 16, d.high)) * (1 - 0.8 * smooth(0.5, 0.95, w.cloud)) : 0, dark = this.night.value = d ? 1 - smooth(-8, 3, d.high) : 0; this.lit = d;
    this.sunDir.copy(d || SUN); if (d) this.sunDir.y = Math.max(0.07, this.sunDir.y); this.sunDir.normalize(); if (!this.real) this.sun.position.copy(this.sunDir); this.sun.color.setHex(this.real ? 0xfff3de : 0xffecd0).lerp(new T.Color(this.real ? 0xff8246 : 0xff8a55), low); haze.lerp(new T.Color(0xd9b3bd), low); if (dark) haze.lerp(new T.Color(0x3d4f7d), dark * 0.85); this.scene.fog.color.copy(haze);
    const pink = new T.Color(0xf2a98f), dusky = new T.Color(0x8f86b8), raw = haze.clone().convertLinearToSRGB(); this.haze.value.set(raw.r, raw.g, raw.b);
    for (const m of this.far.children) if (m.userData.col) { const a = m.geometry.attributes.color, c = m.userData.col, h = [haze.r, haze.g, haze.b], k = clamp(w.cloud * 0.35 + w.flat, 0, 1), top = m.renderOrder === -1 ? dusky.clone().lerp(pink, 0.45) : pink, tip = [top.r, top.g, top.b]; for (let i = 0; i < c.length; i++) a.array[i] = lerp(lerp(c[i], (i / 3 | 0) % 2 ? tip[i % 3] : h[i % 3], low * 0.85), h[i % 3], Math.max(k, dark * 0.7)); a.needsUpdate = true; }
  }
  // Flat light: no shadows, no far side of the valley. In the trees there is something dark to judge the snow against
  daylight(dt) {
    const p = this.sim.p, w = this.w, flat = this.flying ? w.flat * 0.35 : w.flat, near = this.t.cover ? smooth(0.08, 0.38, this.t.cover(p.x, p.z)) : 0; this.open += (flat * (1 - 0.6 * near) - this.open) * Math.min(1, dt * 1.2); const o = this.open;
    this.flat.value = o; const back = this.flying ? Math.max(0, this.flyZ - 1) : 0; this.scene.fog.near = lerp(90, 10, o) + back * 120; this.scene.fog.far = lerp(430, 105, Math.sqrt(o)) + (this.flying ? 260 + back * 320 : 0); if (this.sim.nav) { this.scene.fog.near = 5; this.scene.fog.far = WHITE; } const low = this.dusk.value;
    if (this.real) {
      this.sun.intensity = (lerp(2.55, 1.25, w.cloud) + low * 1.55) * (1 - o * 0.92);
      this.hemi.intensity = lerp(1.05, 1.85, w.cloud) + o * 0.72 - low * 0.22;
      this.hemi.color.setHex(0x6ca0ea).lerp(PALE, Math.max(o, w.cloud * 0.45));
      this.hemi.groundColor.setHex(0x98b2d6).lerp(PALE, o * 0.65);
    } else {
      this.sun.intensity = (lerp(2, 1.15, w.cloud) + low * 1.5) * (1 - o * 0.95);
      this.hemi.intensity = lerp(2, 2.4, w.cloud) + o * 0.65 - low * 0.35;
      this.hemi.color.setHex(0xcfe0ff).lerp(PALE, Math.max(o, w.cloud * 0.4));
      this.hemi.groundColor.setHex(0xb4c4e6).lerp(PALE, o * 0.7);
    }
    if (low) this.hemi.color.lerp(VIOLET, low * 0.6);
    const dark = this.night.value; if (dark) { this.sun.intensity *= 1 - dark; this.hemi.intensity *= 1 - dark * 0.8; }
    if (this.lamp.visible) {
      const on = this.flying ? 0 : smooth(0.4, 0.9, dark), l = this.lamp, a = this.sim.heading + (this.sim.look?.yaw || 0); l.intensity = on * 34; this.scene.fog.near = lerp(this.scene.fog.near, 12, on); this.scene.fog.far = lerp(this.scene.fog.far, 105, on);
      if (on) { const x = Math.sin(a), z = Math.cos(a), y = p.y ?? 0; l.position.set(p.x + x * 0.4, y + 2.1, p.z + z * 0.4); l.target.position.set(p.x + x * 15, this.t.height(p.x + x * 15, p.z + z * 15) + 0.8, p.z + z * 15); }
    }
    this.shadowMat.opacity = (this.real ? 0.14 : 0.38) * (1 - w.cloud * 0.35) * (1 - o * 0.85) * (1 - dark);
    const px = this.gl.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360));
    const u = this.flakes.material.uniforms; u.t.value = this.clock.value % 3600; u.px.value = px;
    if (this.real) {
      for (const m of [this.sprayRealMat, this.cloudRealMat, this.trackRealMat]) {
        m.uniforms.fogNear.value = this.scene.fog.near; m.uniforms.fogFar.value = this.scene.fog.far;
        if (m.uniforms.px) m.uniforms.px.value = px;
      }
      // Keep the directional shadow frustum centered ahead of the skier, snapped to a 1 m grid to stop shimmer
      const fwd = this.flying || this.sim?.hike ? 0 : 14;
      const sx = Math.round(p.x + Math.sin(this.camYaw) * fwd), sy = Math.round(p.y), sz = Math.round(p.z + Math.cos(this.camYaw) * fwd);
      this.sun.target.position.set(sx, sy, sz);
      this.sun.position.set(sx + this.sunDir.x * 115, sy + this.sunDir.y * 115, sz + this.sunDir.z * 115);
    }
  }

  // Build everything that depends on the seed
  load(sim) {
    this.sim = sim; this.t = sim.t; if (!sim.replay) { this.flying = false; this.flyZoom = this.flyZ = 1; } { const w = sim.t.weather || CLEAR; this.setWeather(sim.nav ? { ...w, cloud: 1, flat: Math.max(w.flat, 0.95) } : w); } this.blowS = strength(this.t); this.blow.value.set(this.t.wind.x, this.t.wind.z).normalize(); this.point(); this.groom.value = this.t.rope ? this.t.rope - 6 : -1e6;
    for (const c of this.chunks?.values() || []) { this.scene.remove(c); c.geometry.dispose(); }
    this.chunks = new Map(); this.queue = [];
    this.trackPos.fill(0); this.trackGeo.attributes.position.needsUpdate = true; this.trackLast = null;
    this.pp.fill(-9999); this.pl.fill(0); this.pGeo.attributes.position.needsUpdate = true; this.hasSpray = this.sprayDirty = false; this.sprayAcc = 0;
    if (this.hadSnow) { this.deb.count = 0; this.cloudPos.fill(-9999); this.cloudGeo.attributes.position.needsUpdate = true; this.hadSnow = false; }
    this.bag.visible = false; this.camYaw = 0; this.first = true; this.roadOn = null; this.pull = 0;
    if (this.props) { this.scene.remove(this.props); disposeGroup(this.props); }
    this.props = this.makeProps(); this.props.visible = !sim.hike; this.scene.add(this.props);
    if (this.wands) { this.scene.remove(this.wands); disposeGroup(this.wands); this.wands = null; }
    if (sim.marks && !sim.nav) {
      // Bamboo wands along the planned line
      const pole = new T.BoxGeometry(0.09, 2.3, 0.09), flag = new T.BoxGeometry(0.62, 0.34, 0.05); pole.translate(0, 1.1, 0); flag.translate(0.33, 2.05, 0);
      const list = sim.marks.filter((q, i) => i && i % 2 === 0), w = this.wands = new T.InstancedMesh(T.mergeGeometries([pole, flag]), new T.MeshBasicMaterial({ color: 0xf4c430 }), Math.max(1, list.length)), m = new T.Matrix4();
      pole.dispose(); flag.dispose();
      w.count = list.length; w.frustumCulled = false; list.forEach((q, i) => w.setMatrixAt(i, m.makeTranslation(q.x, this.t.height(q.x, q.z), q.z))); this.scene.add(w);
    }
    if (this.old) { this.scene.remove(this.old); this.old.geometry.dispose(); this.old = null; }
    if (sim.skin) {
      // Somebody's skin track: two grooves pressed into the snow, all the way up
      const t = this.t, P = [], idx = [], q = sim.skin; let n = 0; const S = []; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], k = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.5)); for (let j = 0; j < k; j++) S.push([a.x + (b.x - a.x) * j / k, a.z + (b.z - a.z) * j / k]); }
      for (const off of [-0.24, 0.24]) S.forEach(([x, z], i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const w of [off - 0.1, off + 0.1]) { const X = x + dz / l * w, Z = z - dx / l * w; P.push(X, t.height(X, Z) + 0.05, Z); } if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); this.old = new T.Mesh(g, this.oldMat ??= new T.MeshBasicMaterial({ color: 0x7f99c8, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.old.frustumCulled = false; this.scene.add(this.old);
    }
    if (this.rings) { this.scene.remove(this.rings); disposeGroup(this.rings); this.rings = null; }
    if (this.meetFlags) { this.scene.remove(this.meetFlags); disposeGroup(this.meetFlags); this.meetFlags = null; }
    if (sim.spots?.length) {
      // A ring of short wands around each safe spot, and one tall flag you can see from above
      const pole = new T.BoxGeometry(0.1, 1.1, 0.1), tall = new T.BoxGeometry(0.16, 5, 0.16), flag = new T.BoxGeometry(1.7, 1, 0.06), G = this.rings = new T.Group(); pole.translate(0, 0.5, 0); tall.translate(0, 2.4, 0); flag.translate(0.9, 4.4, 0); const sign = T.mergeGeometries([tall, flag]); tall.dispose(); flag.dispose();
      for (const s of sim.spots) {
        const mat = new T.MeshBasicMaterial({ color: 0xf4c430 }), w = new T.InstancedMesh(pole, mat, 14), m = new T.Matrix4(), f = new T.Mesh(sign, mat); w.frustumCulled = false;
        for (let i = 0; i < 14; i++) { const x = s.x + Math.cos(i / 7 * Math.PI) * RADIUS, z = s.z + Math.sin(i / 7 * Math.PI) * RADIUS; w.setMatrixAt(i, m.makeTranslation(x, this.t.height(x, z), z)); }
        f.position.set(s.x, this.t.height(s.x, s.z), s.z); G.add(w, f);
      }
      this.scene.add(G);
    }
    if (sim.meets?.list.length) {
      // Your own planned stops: a tall blue flag each, white once you have stopped there
      const tall = new T.BoxGeometry(0.13, 5.6, 0.13), flag = new T.BoxGeometry(1.5, 0.85, 0.06); tall.translate(0, 2.7, 0); flag.translate(0.8, 5, 0); const sign = T.mergeGeometries([tall, flag]), G = this.meetFlags = new T.Group(); tall.dispose(); flag.dispose();
      for (const q of sim.meets.list) { const f = new T.Mesh(sign, new T.MeshBasicMaterial({ color: 0x2f62b8 })); f.position.set(q.x, this.t.height(q.x, q.z), q.z); G.add(f); } this.scene.add(G);
    }
    for (const q of this.lines || []) { this.scene.remove(q.line, q.pin); q.line.geometry.dispose(); q.pin.geometry.dispose(); } this.lines = [];
    if (this.notes) { this.scene.remove(this.notes); disposeGroup(this.notes); this.notes = null; }
    this.skis.forEach(k => { k.visible = !sim.sled; }); this.thighs.forEach(k => { k.visible = !sim.sled; }); if (this.sledMesh) this.sledMesh.removeFromParent(); if (sim.sled) { this.leanG.add(this.makeSled()); this.camYaw = Math.PI; this.climbY = null; }
    this.skis.forEach(k => { k.position.set(k.position.x, 0, 0); k.rotation.y = 0; }); this.body.rotation.x = 0; this.thighs.forEach(k => { k.rotation.x = -0.35; }); this.body.visible = this.blob.visible = true; this.crack(null);
    if (sim.replay) { this.drawLine(sim.run.pts, 0xd8432a, sim.twin ? 0xd8432a : 0xf4c430); if (sim.twin) { this.drawLine(sim.twin.run.pts, 0x2f62b8, 0x2f62b8, sim.twin); this.drawMoments(sim); } }
    this.stream(true);
  }
  // Two skis, a tunnel, a nose and a seat, in one draw
  makeSled() {
    if (this.sledMesh) return this.sledMesh; const B = (w, h, d, c, x, y, z, rx = 0) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new T.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
    const D = 0x20242e, Y = 0xf4c430; const g = T.mergeGeometries([B(0.5, 0.26, 2, D, 0, 0.18, -0.55), B(0.46, 0.2, 1.15, 0x39404f, 0, 0.62, -0.45, 0.06), B(0.7, 0.36, 1, Y, 0, 0.5, 0.72, 0.16), B(0.56, 0.24, 0.5, Y, 0, 0.72, 0.42, 0.45), B(0.5, 0.3, 0.05, 0x9fc3e8, 0, 0.98, 0.42, -0.5), B(0.84, 0.05, 0.05, D, 0, 1.02, 0.14), B(0.16, 0.05, 1.15, 0xd8432a, -0.48, 0.06, 1.05), B(0.16, 0.05, 1.15, 0xd8432a, 0.48, 0.06, 1.05), B(0.05, 0.4, 0.05, D, -0.44, 0.26, 0.95), B(0.05, 0.4, 0.05, D, 0.44, 0.26, 0.95), B(0.34, 0.1, 0.06, 0xf5f1e6, 0, 0.62, 1.24), B(0.4, 0.1, 0.3, 0xd8432a, 0, 0.5, -1.5)]); g.computeVertexNormals();
    this.legs = null; return (this.sledMesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }
  // A race watched back: a ball where someone stood still, a yellow diamond where one went by, a dark block where a slide let go
  drawMoments(sim) {
    const G = this.notes = new T.Group(), ink = [0xd8432a, 0x2f62b8], shape = { stop: [T.SphereGeometry, 2.1, 12, 8], pass: [T.OctahedronGeometry, 2.8], slide: [T.BoxGeometry, 4, 4, 4] };
    for (const e of sim.moments) { const k = shape[e.kind]; if (!k) continue; const m = new T.Mesh(new k[0](...k.slice(1)), new T.MeshBasicMaterial({ color: e.kind === 'pass' ? 0xf4c430 : e.kind === 'slide' ? 0x14202e : ink[e.side], fog: false })); m.position.set(e.x, this.t.height(e.x, e.z) + 2.2, e.z); m.userData.t = e.t; G.add(m); }
    // The stops you agreed on before the race (pact.js), big enough to see from out there
    if (sim.stops?.length) { const pole = new T.BoxGeometry(0.7, 17, 0.7), flag = new T.BoxGeometry(7, 4.2, 0.5); pole.translate(0, 8, 0); flag.translate(3.6, 14.4, 0); const g = T.mergeGeometries([pole, flag]); pole.dispose(); flag.dispose(); for (const q of sim.stops) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x2f62b8, fog: false })); m.position.set(q.x, this.t.height(q.x, q.z), q.z); m.userData.t = 0; G.add(m); } }
    // The line you drew together: yellow posts all the way down
    if (sim.route) { const g = new T.BoxGeometry(0.9, 7, 0.9), list = walk(sim.route, 25), w = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xf4c430, fog: false }), list.length), m = new T.Matrix4(); w.frustumCulled = false; w.userData.t = 0; list.forEach((q, i) => w.setMatrixAt(i, m.makeTranslation(q.x, this.t.height(q.x, q.z) + 3, q.z))); G.add(w); }
    this.scene.add(G);
  }
  // Your whole line as a ribbon on the snow, for looking at from above. It is drawn as the skier gets there
  drawLine(pts, ink = 0xd8432a, tip = 0xf4c430, of = null) {
    const t = this.t, P = [], q = []; pts.forEach((p, i) => { const n = pts[i + 1]; if (!n) { q.push([p.x, p.z, i]); return; } const k = Math.max(1, Math.ceil(Math.hypot(n.x - p.x, n.z - p.z) / 2)); for (let j = 0; j < k; j++) q.push([p.x + (n.x - p.x) * j / k, p.z + (n.z - p.z) * j / k, i + j / k]); });
    const at = [], idx = []; q.forEach(([x, z, i], n) => { const a = q[Math.max(0, n - 1)], b = q[Math.min(q.length - 1, n + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = 0.75; for (const s of [-1, 1]) { const X = x + dz / l * w * s, Z = z - dx / l * w * s; P.push(X, t.height(X, Z) + 0.7, Z); } at.push(i); if (n) idx.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); const mats = (this.inks ??= {})[ink + '.' + tip] ??= [new T.MeshBasicMaterial({ color: ink, side: T.DoubleSide, fog: false }), new T.MeshBasicMaterial({ color: ink, side: T.DoubleSide, fog: false, transparent: true, opacity: 0.34, depthTest: false, depthWrite: false }), new T.MeshBasicMaterial({ color: tip, fog: false })];
    const line = new T.Mesh(g, mats[0]); line.frustumCulled = false;
    const under = new T.Mesh(g, mats[1]); under.frustumCulled = false; under.renderOrder = 4; line.add(under);   // shows faintly through the trees
    const c = new T.ConeGeometry(2, 5, 4); c.rotateX(Math.PI); const pin = new T.Mesh(c, mats[2]); this.scene.add(line, pin); this.lines.push({ line, pin, at, of, n: 0, was: 0 });
  }
  // Looking back up at the slope needs the ground above you, not below
  setFly(on) { if (this.flying === !!on) return; this.flying = !!on; this.first = true; if (on) this.flyZ = this.flyZoom; if (this.sim) this.stream(true); }
  setFlyZoom(z) {
    const next = clamp(Number.isFinite(z) ? z : 1, 0.7, 3.5), prev = this.span;
    this.flyZoom = next; if (this.first) this.flyZ = next;
    const now = this.span;
    if (this.flying && this.sim && (prev[0] !== now[0] || prev[1] !== now[1])) { this.lastC = null; this.stream(false); }
    return next;
  }
  get span() {
    if (this.flying) { const z = Math.max(0, this.flyZoom - 1); return [-9 - Math.round(z * 5), 5 + Math.round(z * 3)]; }
    return this.sim?.sled || this.sim?.hike ? [-9, 5] : [-2, 9];
  }
  // Cracks running out over the snow from the ski tips. They grow in half a second. Call with nothing to clear them
  crack(s) {
    if (this.cracks) { this.scene.remove(this.cracks); this.cracks.geometry.dispose(); this.cracks = null; } if (!s) return; const P = [], idx = [], t = this.t, r = rng(Math.floor(s.p.x * 7 + s.p.z * 13) >>> 0);
    const rays = [-1.25, -0.7, -0.2, 0.3, 0.8, 1.3].map(a => { let way = s.heading + a, x = s.p.x + Math.sin(s.heading) * 1.1 + Math.sin(way) * 0.3, z = s.p.z + Math.cos(s.heading) * 1.1 + Math.cos(way) * 0.3; return Array.from({ length: 13 }, (_, i) => { const q = [x, z, way, 0.045 * (1 - i / 13) + 0.012]; way = s.heading + a + (r() - 0.5) * 1.5; x += Math.sin(way) * 0.62; z += Math.cos(way) * 0.62; return q; }); });
    for (let i = 0; i < 12; i++) for (const ray of rays) { const n = P.length / 3; for (const [x, z, way, w] of [ray[i], ray[i + 1]]) for (const k of [-1, 1]) { const X = x + Math.cos(way) * w * k, Z = z - Math.sin(way) * w * k; P.push(X, t.height(X, Z) + 0.06, Z); } idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.setDrawRange(0, 0); const m = this.cracks = new T.Mesh(g, this.crackMat ??= new T.MeshBasicMaterial({ color: 0x4a6596, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.userData = { n: idx.length, f: 0 }; this.scene.add(m);
  }
  // Skinning: skis slide one after the other, poles swing across. In a kick turn one ski comes round, then the other
  poseHiker(s) {
    const a = Math.sin(s.step), k = Math.min(1, s.speed / 0.5), w = s.swing, g = this.t.grad(s.p.x, s.p.z), sh = Math.sin(s.heading), ch = Math.cos(s.heading), { up, yaw, q: nod, S } = this._f;
    // Upright on the slope: the skis tip with the track, and the uphill one stands higher
    const pitch = Math.atan(clamp(g.x * sh + g.z * ch, -0.8, 0.8)), roll = clamp(g.x * ch - g.z * sh, -0.9, 0.9); this.skier.quaternion.copy(yaw.setFromAxisAngle(up, s.heading)).multiply(nod.setFromAxisAngle(S.set(1, 0, 0), -pitch)); this.body.rotation.x = pitch * 0.55; this.leanG.rotation.set(0, 0, 0); this.body.position.set(0, -0.03 - Math.abs(a) * 0.02 * k, 0); this.torso.rotation.set(0.3 + 0.12 * k, a * 0.1 * k, 0);
    this.skis.forEach((q, i) => { const d = i ? 1 : -1, first = w && (w.by > 0) === !!i, turned = w ? w.by * ((first ? w.a : w.b) - w.a * 0.4 - w.b * 0.6) : 0; q.position.set(d * 0.17, d * 0.17 * roll + (w ? Math.sin(Math.PI * (first ? w.a : w.b)) * 0.3 : 0), a * d * 0.3 * k + (s.first ? 0.75 : 0)); q.rotation.y = turned; });
    this.thighs.forEach((q, i) => { q.rotation.x = -0.25 - a * (i ? 1 : -1) * 0.32 * k; }); this.arms.forEach((q, i) => { q.rotation.x = -0.42 + a * (i ? 1 : -1) * 0.5 * k; }); this.body.visible = this.blob.visible = !s.first;
  }
  // Low behind the skier, or through their eyes, looking up the hill. Dragging turns your head
  hikeCam(s, dt, o) {
    const t = this.t, p = s.p, yaw = s.view + s.look.yaw, sx = Math.sin(yaw), cz = Math.cos(yaw), snap = this.first || this.wasFirst !== s.first; this.first = false; this.wasFirst = s.first; let y;
    if (s.first) { y = p.y + 1.78 + (o.calm ? 0 : Math.abs(Math.sin(s.step)) * 0.03 * Math.min(1, s.speed)); this.cam.position.set(p.x, snap ? y : this.cam.position.y + (y - this.cam.position.y) * Math.min(1, dt * 12), p.z); }
    else { const R = this.cam.aspect < 1 ? 6.4 : 5.6, x = p.x - sx * R, z = p.z - cz * R; y = Math.max(p.y + 1.5, t.height(x, z) + 1.4, t.height(p.x - sx * R / 2, p.z - cz * R / 2) + 1.2); this.cam.position.set(x, snap ? y : this.cam.position.y + (y - this.cam.position.y) * Math.min(1, dt * (s.rush ? 30 : 7)), z); }
    const D = 14, h = t.height(p.x + sx * D, p.z + cz * D), cy = this.cam.position.y; let want = lerp(cy, h + (s.first ? 0 : 1.2), 0.65);
    if (!s.first) { const R = Math.hypot(p.x - this.cam.position.x, p.z - this.cam.position.z), most = Math.atan2(p.y + 1 - cy, R) + this.baseFov * Math.PI / 180 * (s.climb.ask ? 0.04 : 0.15); want = Math.min(want, cy + Math.tan(most) * (D + R)); }   // never so high that the skier drops out of the picture
    this.aim = snap ? want : this.aim + (want - this.aim) * Math.min(1, dt * (s.rush ? 20 : 4));
    this.shake = Math.max(0, this.shake - dt * 1.6); const j = o.calm ? 0 : this.shake * 0.25, w = this.clock.value; this.cam.position.y += Math.sin(w * 53) * j; this.cam.lookAt(p.x + sx * D, this.aim, p.z + cz * D); this.cam.rotateX(s.look.tilt); this.cam.fov = this.baseFov;
    if (this.cracks) { const u = this.cracks.userData; u.f = Math.min(1, u.f + dt * 2.2); this.cracks.geometry.setDrawRange(0, Math.floor(u.n * u.f / 3) * 3); }
  }
  markStops(list) { list.forEach((q, i) => { if (q.done) this.meetFlags?.children[i].material.color.set(0xffffff); }); }
  // Banked spots turn white
  bankSpot(spots) { spots.forEach((s, i) => { if (s.done) for (const o of [0, 1]) this.rings?.children[i * 2 + o].material.color.set(0xffffff); }); }
  makeProps() {
    const G = new T.Group(), t = this.t, mats = new Map(), geos = new Map();
    const mat = c => mats.get(c) ?? mats.set(c, new T.MeshLambertMaterial({ color: c })).get(c);
    const geo = (w, h, d) => { const k = `${w},${h},${d}`; return geos.get(k) ?? geos.set(k, new T.BoxGeometry(w, h, d)).get(k); };
    const box = (w, h, d, c, x, y, z) => { const m = new T.Mesh(geo(w, h, d), mat(c)); m.position.set(x, y, z); G.add(m); return m; };
    if (t.real) {
      // Flags across the bottom, and a van if there is a road
      const n = Math.floor(t.half / 30); for (let i = -n; i <= n; i++) { const x = i * 30, y = t.height(x, t.length - 2); box(0.12, 2.6, 0.12, 0xe8641b, x, y + 1.3, t.length - 2); box(1.5, 0.8, 0.05, 0xe8641b, x + 0.8, y + 2.2, t.length - 2); }
      if (t.meta.road) { const y = t.height(7, t.length + 9); box(5.4, 1.5, 2.4, 0x2f7f86, 7, y + 1.25, t.length + 9); box(3.7, 0.75, 2.2, 0xf3ead7, 7.4, y + 2.3, t.length + 9); }
      this.roadFrom = 0; return G;
    }
    // Boundary rope with an open gate, right across the hill
    const zr = t.rope, W = 312, posts = [], ropes = [[], []], M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), many = (g, c, list) => { const m = new T.InstancedMesh(g, mat(c), list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; G.add(m); };
    for (let x = -W; x <= W; x += 8) {
      if (x === 0) continue;
      const y = t.height(x, zr), nx = x + 8; posts.push(M.clone().makeTranslation(x, y + 0.85, zr)); if (nx === 0 || nx > W) continue;
      const y2 = t.height(nx, zr); Q.setFromAxisAngle(Z, Math.atan2(y2 - y, 8));
      for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4; ropes[k % 2].push(M.clone().compose(new T.Vector3(x + 8 * u, lerp(y, y2, u) + 1.35 - Math.sin(u * Math.PI) * 0.18, zr), Q, new T.Vector3(Math.hypot(1, (y2 - y) / 8), 1, 1))); }
    }
    many(geo(0.12, 1.7, 0.12), 0xe8641b, posts); many(geo(2.02, 0.07, 0.07), 0xf4c430, ropes[0]); many(geo(2.02, 0.07, 0.07), 0x20242e, ropes[1]);
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d');
    q.fillStyle = '#f4c430'; q.fillRect(0, 0, 512, 256); q.fillStyle = '#14202e'; q.textAlign = 'center';
    q.font = '800 82px "Barlow Condensed", sans-serif'; q.fillText('BOUNDARY GATE', 256, 100); q.font = '700 46px "Barlow Condensed", sans-serif'; q.fillText('No patrol past this point', 256, 172); q.fillText('Check your partner', 256, 224);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const y0 = t.height(0, zr);
    for (const s of [-1, 1]) box(0.18, 4.6, 0.18, 0x5b4636, s * 2.9, y0 + 2.3, zr);
    const sign = new T.Mesh(new T.PlaneGeometry(5.4, 1.7), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); sign.position.set(0, y0 + 4.2, zr - 0.12); sign.rotation.y = Math.PI; G.add(sign);
    // Road, van and finish at the bottom, shown once their terrain is streamed in
    const gate = G.children.slice(); this.roadFrom = gate.length;
    const yr = t.height(0, t.length + 6);
    box(620, 0.3, 9, 0x474d59, 0, yr + 0.05, t.length + 9); for (let x = -300; x < 300; x += 9) box(3.4, 0.05, 0.22, 0xf4c430, x, yr + 0.24, t.length + 9);
    for (const vx of [-60, 0, 60]) {
      box(2.4, 1.5, 5.4, 0x2f7f86, vx + 7, yr + 1.35, t.length + 8.6).rotation.y = Math.PI / 2; const top = box(2.2, 0.75, 3.7, 0xf3ead7, vx + 7.4, yr + 2.4, t.length + 8.6); top.rotation.y = Math.PI / 2;
    }
    for (let x = -240; x <= 240; x += 40) { const y = t.height(x, t.length - 4); box(0.12, 2.6, 0.12, 0xe8641b, x, y + 1.3, t.length - 4); box(1.5, 0.8, 0.05, 0xe8641b, x + 0.8, y + 2.2, t.length - 4); }
    return G;
  }

  // One tile of ground. Built a few rows at a time, so a slow phone never stops to make a whole one in the middle of a turn
  chunk(cx, cz) { const S = N + 1; return { cx, cz, j: 0, pos: new Float32Array(S * S * 3), nor: new Float32Array(S * S * 3), info: new Float32Array(S * S * 3), marks: new Float32Array(S * S * 2) }; }
  row(w) {
    const t = this.t, S = N + 1, { cx, cz, j, pos, nor, info, marks } = w;
    for (let i = 0, k = j * S; i < S; i++, k++) {
      const ix = cx * N + i, iz = cz * N + j, x = ix * CELL, z = iz * CELL, g = { x: (t.node(ix + 1, iz) - t.node(ix - 1, iz)) / (2 * CELL), z: (t.node(ix, iz + 1) - t.node(ix, iz - 1)) / (2 * CELL) }, l = 1 / Math.sqrt(1 + g.x * g.x + g.z * g.z), a = t.slopeOf(g), o = k * 3;
      pos[o] = x; pos[o + 1] = t.node(ix, iz); pos[o + 2] = z; nor[o] = -g.x * l; nor[o + 1] = l; nor[o + 2] = -g.z * l; info[o] = t.pillowAt(x, z) ? Math.min(46, a) : a; info[o + 1] = t.load(x, z, g); info[o + 2] = t.thaw ? t.soft(x, z, g) : 9; if (this.blowS) { marks[k * 2] = facing(t, x, z, g); marks[k * 2 + 1] = open(t, x, z) * this.blowS; }
    }
    if (++w.j < S) return false; const idx = []; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = b * S + a; idx.push(k, k + S, k + 1, k + 1, k + S, k + S + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('info', new T.BufferAttribute(info, 3)); g.setAttribute('marks', new T.BufferAttribute(marks, 2)); g.setIndex(idx);
    const m = new T.Mesh(g, this.real ? this.snowRealMat : this.snowMat); m.receiveShadow = this.real; this.scene.add(m); this.chunks.set(cx + ',' + cz, m); m.userData = { cx, cz }; return true;
  }
  stream(all) {
    const p = this.sim.p, pc = Math.floor(p.z / TILE), px = Math.floor(p.x / TILE), [s0, s1] = this.span, hx = this.flying ? 7 + Math.round(Math.max(0, this.flyZoom - 1) * 2) : 7, now = performance.now(); if (all) this.work = null;
    if (all || pc !== this.lastC || px !== this.lastX) {
      const dir = pc >= this.lastC || all ? 1 : -1; this.lastC = pc; this.lastX = px; this.queue = []; const at = this.work && this.work.cx + ',' + this.work.cz;
      for (let cz = Math.max(-5, pc + s0); cz <= pc + s1; cz++) for (let cx = Math.max(this.t.real ? -11 : -(hx + 1), px - hx); cx <= Math.min(this.t.real ? 10 : hx, px + hx); cx++) if (!this.chunks.has(cx + ',' + cz) && cx + ',' + cz !== at) this.queue.push([cx, cz, Math.abs(cz - pc) + Math.abs(cx - px)]);
      this.queue.sort((a, b) => b[2] - a[2]);
      for (const [k, c] of this.chunks) if (c.userData.cz < pc + s0 - 1 || c.userData.cz > pc + s1 + 2 || Math.abs(c.userData.cx - px) > hx + 2) { this.scene.remove(c); c.geometry.dispose(); this.chunks.delete(k); }
      this.recast = all ? Infinity : 250; this.placeTrees(pc, px); this.soon = []; const far = dir > 0 ? pc + s1 - (this.flying ? 0 : 1) + 1 : pc + s0 - 1; for (let cx = -6; cx <= 6; cx++) this.soon.push([px + cx, far, !this.t.real]); if (this.t.real) for (let cx = -3; cx <= 3; cx++) this.soon.push([px + cx, pc + 3 * dir, true]);
    }
    const stop = all ? Infinity : now + 2.5;   // at least five rows a frame, more if there is time
    for (let i = 0; (i < 5 || performance.now() < stop) && (this.work || this.queue.length); i++) { this.work ??= this.chunk(...this.queue.pop()); if (this.row(this.work)) this.work = null; }
    // Nothing left to build: get the next trees ready, so crossing into the next tile only has to copy them
    while (!all && !this.work && this.soon?.length && performance.now() < stop) { const [cx, cz, near] = this.soon.pop(); if (Math.abs(cx) > 11 || cz < -5) continue; for (const k of this.t.tile(cx, cz)) if (!k.rock) { this.dress(k); if (near) { this.cast(k); if (this.blowS) this.drift(k); } } }
  }
  // Each tree's place, and its shadow's, worked out once and kept
  dress(k) {
    if (k.m) return k.m; const { m, q, e, P, S } = this.tmp ??= { m: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), P: new T.Vector3(), S: new T.Vector3(), up: new T.Vector3(0, 1, 0), nrm: new T.Vector3(), tilt: new T.Quaternion(), yaw: new T.Quaternion() }, wide = this.t.real ? (0.95 + k.h * 0.055) / 0.23 : k.wide || k.h;
    q.setFromEuler(e.set(0, k.rot, 0)); return (k.m = new Float32Array(m.compose(P.set(k.x, k.y - 0.2, k.z), q, S.set(wide, k.h, wide)).elements));
  }
  cast(k) {
    if (k.s && (k.v === this.castV || this.recast-- <= 0)) return k.s; k.v = this.castV; this.dress(k); const { m, P, S, up, nrm, tilt, yaw } = this.tmp, wide = this.t.real ? (0.95 + k.h * 0.055) / 0.23 : k.wide || k.h, a = Math.atan2(-this.sunDir.x, -this.sunDir.z), long = this.lit ? clamp(0.62 / Math.tan(Math.asin(this.sunDir.y)), 0.5, 3) : 1;
    const len = k.h * 0.42 * long, x = k.x + Math.sin(a) * len * 0.8, z = k.z + Math.cos(a) * len * 0.8, g = this.t.grad(x, z); nrm.set(-g.x, 1, -g.z).normalize(); tilt.setFromUnitVectors(up, nrm); yaw.setFromAxisAngle(up, a); tilt.multiply(yaw);
    return (k.s = new Float32Array(m.compose(P.set(x, this.t.height(x, z) + 0.12, z), tilt, S.set(wide * 0.17, 1, len)).elements));
  }
  // The drift behind a tree or rock, worked out once and kept
  drift(k) {
    if (k.d !== undefined) return k.d; const s = this.blowS * open(this.t, k.x, k.z); if (s < 0.15) return (k.d = null); this.tmp || this.dress(k); const { m, P, S, up, nrm, tilt, yaw } = this.tmp, w = this.blow.value, q = tail(k, s), h = d => this.t.height(k.x + w.x * d, k.z + w.y * d), a = h(0), rise = (h(q.long) - a) / q.long, g = this.t.grad(k.x + w.x * q.long / 2, k.z + w.y * q.long / 2);
    nrm.set(-g.x, 1, -g.z).normalize(); tilt.setFromUnitVectors(up, nrm); const d = P.set(w.x, rise, w.y).normalize().applyQuaternion(tilt.clone().invert()); yaw.setFromAxisAngle(up, Math.atan2(d.x, d.z)); tilt.multiply(yaw);
    return (k.d = new Float32Array(m.compose(P.set(k.x, a + 0.03, k.z), tilt, S.set(q.wide * 1.5, 0.22 + q.wide * 0.3, q.long * Math.hypot(1, rise))).elements));
  }
  // The ground under a point on the screen, or null for sky and anything far off
  pick(x, y, most = 90) {
    const { P, S } = this._f, c = this.cam, o = c.position; P.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(c); S.copy(P).sub(o).normalize(); let was = 0;
    for (let d = 1; d < most; d += 0.4 + d * 0.012) { if (o.y + S.y * d <= this.t.height(o.x + S.x * d, o.z + S.z * d)) { let a = was, b = d; for (let i = 0; i < 8; i++) { const h = (a + b) / 2; if (o.y + S.y * h <= this.t.height(o.x + S.x * h, o.z + S.z * h)) b = h; else a = h; } return { x: o.x + S.x * b, z: o.z + S.z * b }; } was = d; } return null;
  }
  // A ring around the patch of snow being read, or a `big` one to judge from a distance. Call with nothing to clear it
  point(p) {
    if (!p) { if (this.ring) this.ring.visible = false; return; } if (!this.ring) { const g = new T.RingGeometry(0.62, 0.74, 36); g.rotateX(-Math.PI / 2); this.ring = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xf4c430, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); this.scene.add(this.ring); }
    const g = this.t.grad(p.x, p.z), { up, nrm } = this._f; this.ring.visible = true; this.ring.position.set(p.x, this.t.height(p.x, p.z) + 0.08, p.z); this.ring.quaternion.setFromUnitVectors(up, nrm.set(-g.x, 1, -g.z).normalize()); this.ring.scale.setScalar(clamp(this.cam.position.distanceTo(this.ring.position) / 9, 0.8, 4) * (p.big || 1));
  }
  placeTrees(pc, px) {
    const m = new T.Matrix4(), q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), up = new T.Vector3(0, 1, 0), real = this.t.real, me = this.sim.p, tx = this.flying ? Math.min(9, 6 + Math.round(Math.max(0, this.flyZoom - 1) * 2)) : 6;
    const small = (this.share && this.share < 1) || window.innerWidth < 700, nearLim = this.real && !this.flying ? (small ? 72 : 105) : 125;
    let n = 0, nt = 0, ns = 0, nr = 0, nf = 0, nd = 0;
    for (let cz = Math.max(-5, pc + this.span[0]); cz <= pc + this.span[1] - (this.flying ? 0 : 1); cz++) for (let cx = Math.max(this.t.real ? -11 : -(tx + 1), px - tx); cx <= Math.min(this.t.real ? 10 : tx, px + tx); cx++) for (const k of this.t.tile(cx, cz)) {
      if (this.blowS && nd < 700 && (k.x - me.x) ** 2 + (k.z - me.z) ** 2 < 6400) { const d = this.drift(k); if (d) this.tailMesh.instanceMatrix.array.set(d, nd++ * 16); }
      if (k.rock) { if (nr < 600) { q.setFromAxisAngle(up, k.rot); m.compose(P.set(k.x, k.y + k.h * (k.h > 2 ? 0.45 : 0.2), k.z), q, S.set(k.r * 1.25, k.h * 0.85, k.r * 1.05)); this.rockMesh.setMatrixAt(nr++, m); } continue; }
      if (n >= this.treeCap) break;
      const away = real ? Math.hypot(k.x - me.x, k.z - me.z) : 0; if (this.w.flat > 0.9 && !this.flying && away > 340) continue;   // lost in the cloud anyway
      if (away > nearLim) { if (nf < 11000) this.farMesh.instanceMatrix.array.set(this.dress(k), nf++ * 16); continue; }
      if (this.real && this.timberMesh && k.h >= 12) { if (nt < 5500) this.timberMesh.instanceMatrix.array.set(this.dress(k), nt++ * 16); continue; }
      if (this.real && this.saplingMesh && k.h < 3.6) { if (ns < 2500) this.saplingMesh.instanceMatrix.array.set(this.dress(k), ns++ * 16); continue; }
      this.treeMesh.instanceMatrix.array.set(this.dress(k), n * 16); if (!this.real) this.shadowMesh.instanceMatrix.array.set(this.cast(k), n * 16); n++;
    }
    // Send only the part that is used: the full buffers are over 2 MB
    const batches = [[this.farMesh, nf], [this.rockMesh, nr], [this.treeMesh, n], [this.shadowMesh, this.real ? 0 : n], [this.tailMesh, nd]];
    if (this.timberMesh) batches.push([this.timberMesh, nt], [this.saplingMesh, ns]);
    for (const [q, c] of batches) { q.count = c; if (!c) continue; const a = q.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, c * 16); a.needsUpdate = true; }
  }

  spray(x, y, z, vx, vy, vz, spread) {
    const i = this.pi = (this.pi + 1) % this.pMax, j = i * 3, r = () => (Math.random() - 0.5) * spread;
    this.pp[j] = x; this.pp[j + 1] = y; this.pp[j + 2] = z;
    this.pv[j] = vx + r(); this.pv[j + 1] = vy + Math.random() * spread * 0.6; this.pv[j + 2] = vz + r();
    const life = this.real ? 0.65 + Math.random() * 0.72 : 0.5 + Math.random() * 0.6;
    this.pl[i] = this.pMaxL[i] = life;
    this.pSize[i] = 0.42 + Math.random() * 0.48;
    this.pRot[i] = Math.random() * 6.283;
    this.hasSpray = this.sprayDirty = this.sprayAttrDirty = true;
  }
  burst(n, spread) { const p = this.sim.p; for (let i = 0; i < n; i++) this.spray(p.x, p.y + 0.3, p.z, this.sim.v.x * 0.5, 1.5, this.sim.v.z * 0.5, spread); }

  frame(dt, o) {
    const s = this.sim, t = this.t, p = s.p, sp = s.speed;
    this.clock.value += dt; this.lens.value += ((o.lens ? 1 : 0) - this.lens.value) * Math.min(1, dt * 10);
    this.stream(false); this.daylight(o.calm ? dt * 4 : dt);
    const road = p.z > t.length - 400 * (o.fly ? Math.max(1, this.flyZ) : 1); if (road !== this.roadOn) { this.roadOn = road; this.props.children.forEach((c, i) => { if (i >= this.roadFrom) c.visible = road; }); }
    // Skier pose
    const g = t.grad(p.x, p.z), { up, nrm, tilt, yaw, m, q, e, P, S } = this._f;
    nrm.set(-g.x, 1, -g.z).normalize();
    tilt.setFromUnitVectors(up, nrm); if (!this.tilt) this.tilt = tilt.clone();
    if (s.grounded) this.tilt.slerp(tilt, Math.min(1, dt * 14));
    this.skier.position.set(p.x, p.y, p.z);
    this.skier.quaternion.copy(this.tilt).multiply(yaw.setFromAxisAngle(up, s.heading + s.yaw)); const kick = s.kick * s.skidDir;
    this.lean += (s.steer * clamp(sp / 16, 0.1, 1) - this.lean) * Math.min(1, dt * 10);
    if (this.real) {
      poseRealSkier(this, dt, s, o);
    } else {
      const tum = s.tumble > 0 ? s.tumble * 9 : 0, crouch = s.grounded ? (o.tuck ? 0.75 : 0.22 + Math.abs(this.lean) * 0.25 + s.kick * 0.5) : 0.5;
      this.leanG.rotation.set(tum, 0, this.lean * 0.62 * (1 - s.kick) + kick * 0.5 + tum * 0.6); this.leanG.position.y = tum ? 0.4 : 0;
      this.body.position.y = -crouch * 0.22; this.torso.rotation.set(0.32 + crouch * 0.75, -this.lean * 0.35 + kick * 0.75, -this.lean * 0.3 - kick * 0.25);
      this.arms.forEach((a, i) => { a.rotation.set(-0.35 - crouch * 0.3 + (s.grounded ? Math.sin(s.time * 6 + i * 3) * 0.05 : -0.5), 0, (i ? 1 : -1) * 0.28); });
      this.skis.forEach((k, i) => { k.rotation.y = o.brake ? (i ? -0.32 : 0.32) : 0; k.position.x = (i ? 1 : -1) * (o.brake ? 0.3 : 0.17 - s.kick * 0.045); });
      if (s.sled) { this.leanG.rotation.set(0, 0, this.lean * 0.3); this.body.position.set(0, 0.02, -0.28); this.torso.rotation.set(0.42, -this.lean * 0.2, -this.lean * 0.3); this.arms.forEach(a => { a.rotation.x = -0.75; }); } else this.body.position.z = 0;
    }
    if (s.hike) { if (this.real) poseRealHiker(this, s); else this.poseHiker(s); }
    if (s.arms?.k) signal(this, s.arms);
    this.skier.visible = !s.still; this.bag.visible = !!s.popped; this.poseGhost();
    this.blob.position.set(p.x, t.height(p.x, p.z) + 0.1, p.z); this.blob.quaternion.copy(tilt); const gap = p.y - t.height(p.x, p.z); this.blob.scale.setScalar(1 / (1 + gap * 0.12));
    this.blob.material.opacity = this.real ? 0.12 * (1 - this.open * 0.7) * (1 - this.night.value) : this.shadowMat.opacity;

    // Tracks and spray
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading), rx = -fz, rz = fx;
    if (s.grounded && s.tumble <= 0 && !o.paused) {
      const L = this.trackLast;
      if (!L || Math.hypot(p.x - L.x, p.z - L.z) > 0.7) {
        if (L && Math.hypot(p.x - L.x, p.z - L.z) < 5) for (const k of [-1, 1]) {
          const w = 0.055 + Math.abs(this.lean) * 0.075 + s.kick * 0.5, q = (this.trackI++ % (this.trackMax * 2)) * 12;
          [[L.x, L.z, L.rx, L.rz, L.w], [p.x, p.z, rx, rz, w]].forEach(([x, z, a, b, ww], e) => [-1, 1].forEach((d, f) => {
            const X = x + a * (k * 0.2 + d * ww), Z = z + b * (k * 0.2 + d * ww); this.trackPos.set([X, t.height(X, Z) + 0.045, Z], q + (e * 2 + f) * 3);
          }));
        }
        this.trackLast = { x: p.x, z: p.z, rx, rz, w: 0.055 + Math.abs(this.lean) * 0.075 + s.kick * 0.5 }; this.trackGeo.attributes.position.needsUpdate = true;
      }
      const amt = clamp((sp - 4) / 16, 0, 1) * (0.25 + Math.abs(this.lean) * 1.6 + (o.brake ? 1.4 : 0) + s.kick * 3) * (s.fresh ? 1 : 0.4) * (1 - 0.8 * (s.ice || 0) - 0.45 * (s.corn || 0));
      this.sprayAcc = (this.sprayAcc || 0) + amt * dt * (this.real ? 270 : 230);
      while (this.sprayAcc > 1) { this.sprayAcc--; const k = -this.lean * 3.4, b = Math.random() - 0.5; this.spray(p.x + fx * b, p.y + 0.12, p.z + fz * b, s.v.x * (0.55 + s.kick * 0.55) + rx * (k + b * s.kick * 6), s.v.y * 0.55 + 1.3 + amt * 1.7, s.v.z * (0.55 + s.kick * 0.55) + rz * (k + b * s.kick * 6), this.real ? 2.1 : 1.9); }
    } else if (!s.grounded) this.trackLast = null;
    let sprayMoved = this.sprayDirty, sprayAlive = false;
    if (!o.paused && this.hasSpray) {
      const grav = this.real ? 4.8 : 6.5, drag = 1 - (this.real ? 1.85 : 1.4) * dt;
      for (let i = 0; i < this.pMax; i++) if (this.pl[i] > 0) {
        sprayMoved = true;
        this.pl[i] -= dt; const j = i * 3; if (this.pl[i] <= 0) { this.pp[j + 1] = -9999; continue; }
        sprayAlive = true;
        this.pv[j + 1] -= grav * dt; this.pv[j] *= drag; this.pv[j + 2] *= drag; for (let k = 0; k < 3; k++) this.pp[j + k] += this.pv[j + k] * dt;
      }
      this.hasSpray = sprayAlive;
    }
    if (sprayMoved) {
      this.pGeo.attributes.position.needsUpdate = true;
      if (this.real) {
        this.pGeo.attributes.life.needsUpdate = true;
        if (this.sprayAttrDirty) { this.pGeo.attributes.maxLife.needsUpdate = this.pGeo.attributes.psize.needsUpdate = this.pGeo.attributes.rot.needsUpdate = true; this.sprayAttrDirty = false; }
      }
      this.sprayDirty = false;
    }

    // Avalanche
    if (s.snow.length) {
      let n = 0; this.cloudPos.fill(-9999);
      for (const d of s.snow) {
        if (n >= this.debMax) break;
        const y = t.height(d.x, d.z), v = Math.hypot(d.vx, d.vz), r = d.r * clamp(d.life * 1.5, 0, 1) * clamp((Math.hypot(d.x - this.cam.position.x, d.z - this.cam.position.z) - 3) / 5, 0.01, 1), roll = (d.x + d.z) * 0.6;
        q.setFromEuler(e.set(roll, d.seed * 6, roll * 0.5)); m.compose(P.set(d.x, y + r * 0.35, d.z), q, S.set(r * 1.2, r * 0.8, r)); this.deb.setMatrixAt(n, m);
        const c = clamp(v / 12, 0, 1) * d.life; if (c > 0.15) for (let k = 0; k < 3; k++) { const w = this.clock.value * 1.3 + d.seed * 40 + k * 2.1, ci = (n * 3 + k) * 3; this.cloudPos[ci] = d.x - d.vx * k * 0.16 + Math.sin(w) * 1.8; this.cloudPos[ci + 1] = y + 1 + c * (1.5 + k * 2.1) + Math.sin(w * 1.4); this.cloudPos[ci + 2] = d.z - d.vz * k * 0.16 + Math.cos(w) * 1.8; }
        n++;
      }
      this.deb.count = n; this.deb.instanceMatrix.needsUpdate = true; this.cloudGeo.attributes.position.needsUpdate = true; this.hadSnow = true;
    } else if (this.hadSnow) {
      this.deb.count = 0; this.cloudPos.fill(-9999); this.cloudGeo.attributes.position.needsUpdate = true; this.hadSnow = false;
    }

    // Camera
    if (this.puck) this.puck.visible = !!o.closet;
    if (o.closet) {
      // Up in the clear air on a puck of snow, turning slowly
      if (!this.puck) { this.puck = new T.Mesh(new T.CylinderGeometry(1.25, 1.1, 0.35, 28), new T.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.78 })); this.puck.receiveShadow = true; this.scene.add(this.puck); }
      const tall = this.cam.aspect < 1, a = o.calm ? 0.6 : 0.5 + this.clock.value * 0.45, R = tall ? 7.6 : 4.6, Y = p.y + 60;
      this.skier.position.y = Y; this.skier.rotation.set(0, a, 0); this.leanG.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0); this.torso.rotation.set(0.12, 0, 0);
      if (this.real) {
        if (this.hips) { this.hips.position.set(0, 0.88, -0.04); this.hips.rotation.set(0, 0, 0); }
        if (this.head) this.head.rotation.set(-0.08, 0, 0);
        this.skis.forEach((k, i) => { k.position.set((i ? 1 : -1) * 0.16, 0, 0); k.rotation.set(0, 0, 0); if (k.userData.shin) k.userData.shin.rotation.x = 0.08; });
        this.thighs.forEach(th => th.rotation.set(-0.22, 0, 0));
        this.arms.forEach((sh, i) => { const dir = i ? 1 : -1; sh.rotation.set(-0.18, dir * 0.08, dir * 0.24); if (this.forearms?.[i]) this.forearms[i].rotation.set(-0.32, -dir * 0.12, 0); });
        this.sun.target.position.set(p.x, Y, p.z); this.sun.position.set(p.x + this.sunDir.x * 40, Y + this.sunDir.y * 40, p.z + this.sunDir.z * 40);
      }
      this.puck.position.set(p.x, Y - 0.14, p.z); this.blob.position.set(p.x, Y + 0.05, p.z); this.blob.quaternion.identity(); this.blob.scale.setScalar(1);
      this.cam.position.set(p.x, Y + 1.5, p.z + R); this.cam.fov = 45; this.cam.lookAt(p.x + (tall ? 0 : -1.25), tall ? Y - 0.55 : Y + 0.95, p.z); this.first = true;
    } else if (o.fly) {
      this.flyZ = this.first || o.calm ? this.flyZoom : this.flyZ + (this.flyZoom - this.flyZ) * Math.min(1, dt * 8);
      const Z = this.flyZ, a = o.calm ? 0.25 : Math.sin(this.clock.value * 0.16) * 0.75, R = 120 * Z, k = this.first ? 1 : Math.min(1, dt * 2.6), f = this.eye ??= new T.Vector3(); const w = s.twin?.p, m = w ? Math.min(0.5, 130 / Math.max(1, Math.hypot(w.x - p.x, w.z - p.z))) : 0; f.lerp(w ? P.set(p.x + (w.x - p.x) * m, p.y + (w.y - p.y) * m, p.z + (w.z - p.z) * m) : P.set(p.x, p.y, p.z), k); this.first = false;
      const cx = f.x + Math.sin(a) * R, cz = f.z + Math.cos(a) * R, up = (this.cam.aspect < 1 ? 62 : 46) * Z; this.cam.position.set(cx, Math.max(f.y + up, t.height(cx, cz) + 40 * Math.min(Z, 2.2)), cz); this.cam.lookAt(f.x, f.y - 4, f.z); this.cam.fov = this.cam.aspect < 1 ? 62 : 48;
    } else if (s.hike) this.hikeCam(s, dt, o); else if (o.title) {
      const a = Math.PI + Math.sin(this.clock.value * 0.11) * 0.5, R = 15; const cx = p.x + Math.sin(a) * R, cz = p.z + Math.cos(a) * R;
      this.cam.position.set(cx, Math.max(t.height(cx, cz) + 3, p.y + 7), cz); this.cam.lookAt(p.x, p.y + 1, p.z + 14); this.cam.fov = this.baseFov; this.first = true;
    } else {
      const vy = sp > 2 && s.tumble <= 0 ? Math.atan2(s.v.x, s.v.z) : this.camYaw; let d = Math.atan2(Math.sin(vy - this.camYaw), Math.cos(vy - this.camYaw));
      this.camYaw += d * Math.min(1, dt * (this.real ? 2.3 : 2.6));
      // Pull back while a slide is chasing, so it can be seen
      this.pull += (((s.nearest ?? 999) < 70 ? 1 : 0) - this.pull) * Math.min(1, dt * 1.5);
      // In Realistic mode, swing slightly to the outside of carved turns and lift/look down on steep pitches so exposure reads naturally
      const slDeg = Math.atan(Math.hypot(g.x, g.z)) * 180 / Math.PI;
      this.steepCam = (this.steepCam || 0) + (smooth(26, 42, slDeg) - (this.steepCam || 0)) * Math.min(1, dt * 3);
      const steep = this.real && !o.calm && !s.sled ? this.steepCam : 0;
      const sideOff = this.real && !o.calm && !s.sled ? -this.lean * 0.95 : 0;
      const R = 6.8 + sp * 0.07 + this.pull * 6 - steep * 0.7;
      const cx = p.x - Math.sin(this.camYaw) * R - Math.cos(this.camYaw) * sideOff, cz = p.z - Math.cos(this.camYaw) * R + Math.sin(this.camYaw) * sideOff;
      const want = P.set(cx, s.sled ? p.y + 2.1 : Math.max(p.y + 3.7 + this.pull * 4.5 + steep * 0.75, t.height(cx, cz) + 1.7 + steep * 0.45), cz);
      if (this.first) { this.camPos.copy(want); this.first = false; } else { this.camPos.x = want.x; this.camPos.z = want.z; this.camPos.y += (want.y - this.camPos.y) * Math.min(1, dt * 9); }
      this.camPos.y = Math.max(this.camPos.y, t.height(cx, cz) + 1.2);
      const near = s.nearest ?? 999; this.shake = Math.max(this.shake - dt * 1.6, near < 45 ? (1 - near / 45) * 0.5 : 0);
      const k = o.calm ? 0 : this.shake * 0.35, w = this.clock.value;
      this.cam.position.set(this.camPos.x + Math.sin(w * 41) * k, this.camPos.y + Math.sin(w * 53) * k, this.camPos.z);
      const lookFwd = 9 + steep * 4.5, lookDrop = 1.6 + steep * 2.8;
      this.cam.lookAt(p.x + Math.sin(this.camYaw) * lookFwd, s.sled ? (this.climbY = lerp(this.climbY ?? p.y + 4, t.height(p.x + Math.sin(this.camYaw) * 14, p.z + Math.cos(this.camYaw) * 14), Math.min(1, dt * 4))) - 1.2 : p.y - lookDrop, p.z + Math.cos(this.camYaw) * lookFwd);
      this.cam.rotateZ(-this.lean * (o.calm ? 0 : this.real ? 0.055 : 0.045));
      this.cam.fov += (this.baseFov + clamp(sp - 8, 0, 22) * 0.55 + steep * 3.5 - this.cam.fov) * Math.min(1, dt * 3);
    }
    for (const q of this.lines || []) {
      const w = q.of || s; q.line.visible = q.pin.visible = !!o.fly; if (!o.fly) continue; let n = w.at < q.was ? 0 : q.n; while (n < q.at.length - 1 && q.at[n] < w.at) n++; q.n = n; q.was = w.at; q.line.geometry.setDrawRange(0, n * 6); const ps = 0.4 + 0.6 * this.flyZ; q.pin.scale.setScalar(ps); q.pin.position.set(w.p.x, w.p.y + 5 + 2 * ps + (o.calm || w.run.how === 'buried' || s.run.how === 'buried' ? 0 : Math.sin(this.clock.value * 4) * 0.8 * ps), w.p.z);
    }
    if (this.notes) { this.notes.visible = !!o.fly; for (const q of this.notes.children) { q.visible = q.userData.t <= s.time; if (!q.isInstancedMesh) q.scale.setScalar(0.5 + 0.5 * this.flyZ); } }
    this.reach.value = o.fly || o.title || o.closet || s.first ? 2 : Math.max(7.6, Math.hypot(p.x - this.cam.position.x, p.z - this.cam.position.z) + 0.3);   // as far as the skier, even when the camera pulls back
    this.cam.updateProjectionMatrix();
    this.far.position.set(this.cam.position.x, this.cam.position.y - 60, this.cam.position.z);
    if (this.farReal) this.farReal.position.set(this.cam.position.x, this.cam.position.y - 60, this.cam.position.z);
    if (this.real) this.gl.shadowMap.autoUpdate = !o.paused;
    this.gl.render(this.scene, this.cam);
  }
}

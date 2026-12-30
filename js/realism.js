// Procedural photorealistic shaders, geometry, articulated skier rig and animation solver.
// Loaded only when the player turns on "Realistic look" in Settings; default mode pays nothing.
import * as T from '../vendor/three.min.js';
import { STOCK, SWATCH } from './skier.js';
import { LANE, clamp, lerp, rng, smooth } from './terrain.js';

const SUN_DEF = new T.Vector3(0.55, 0.5, 0.42).normalize();

// Bake a lightweight procedural alpine sky environment texture once for glossy reflections
// (goggles, ski topsheets, boot shells, spring ice glaze).
export function makeSkyEnv(gl) {
  const pmrem = new T.PMREMGenerator(gl);
  const sc = new T.Scene();
  const geo = new T.SphereGeometry(20, 24, 16);
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { sun: { value: SUN_DEF } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; uniform vec3 sun;
      void main(){
        vec3 n=normalize(vP);
        float up=clamp(n.y,0.,1.), dn=clamp(-n.y,0.,1.);
        vec3 sky=mix(vec3(.76,.85,.97),vec3(.13,.31,.68),pow(up,.62));
        vec3 ground=mix(vec3(.78,.85,.94),vec3(.56,.67,.84),pow(dn,.7));
        vec3 c=n.y>=0.?sky:ground;
        float s=max(dot(n,sun),0.);
        c+=vec3(1.4,1.25,1.0)*(pow(s,10.)*.35+pow(s,180.)*2.4);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  sc.add(new T.Mesh(geo, mat));
  const rt = pmrem.fromScene(sc, 0.035);
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return rt;
}

// Organic multi-lobe puffy cloud sprite for powder spray and avalanche billows
export function makePuffTexture() {
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const lobes = [
    [0.50, 0.50, 0.46, 0.65],
    [0.37, 0.42, 0.31, 0.45],
    [0.64, 0.44, 0.30, 0.42],
    [0.46, 0.34, 0.28, 0.38],
    [0.56, 0.60, 0.30, 0.34],
    [0.36, 0.58, 0.25, 0.30],
    [0.64, 0.58, 0.24, 0.28],
  ];
  for (const [cx, cy, rad, a] of lobes) {
    const g = ctx.createRadialGradient(cx * S, cy * S, 0, cx * S, cy * S, rad * S);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.45, `rgba(248,252,255,${a * 0.55})`);
    g.addColorStop(1, 'rgba(240,248,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Photorealistic sky dome (Rayleigh/Mie scattering + drifting volumetric alpine clouds + night stars)
// and 3D sculpted Cascade mountain horizon rings lit by the sun.
export function makeRealSky(u) {
  const g = new T.Group();
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: u.sunDir }, haze: u.haze, murk: u.murk, dusk: u.dusk, night: u.night, time: u.clock, blow: u.blow },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d;
      uniform vec3 sun, haze; uniform float murk, dusk, night, time; uniform vec2 blow;
      float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float v=0., a=.52; mat2 R=mat2(.8,-.6,.6,.8);
        for(int i=0;i<4;i++){ v+=a*vn(p); p=R*p*2.03+vec2(17.1,31.7); a*=.49; } return v; }
      void main(){
        vec3 n=normalize(d);
        float y=max(n.y, 0.), h=clamp(n.y*1.45+.14, 0., 1.);
        // Rayleigh alpine sky gradient: crisp horizon haze to deep cobalt high-altitude zenith
        vec3 zen=vec3(.09,.24,.56), mid=vec3(.28,.52,.82), hor=vec3(.82,.89,.97);
        vec3 c=mix(hor, mid, smoothstep(0.,.28,h));
        c=mix(c, zen, smoothstep(.20,.92,h));
        // Golden hour / alpenglow palette
        vec3 dHor=vec3(1.02,.58,.36), dMid=vec3(.78,.48,.66), dZen=vec3(.13,.19,.44);
        vec3 dc=mix(dHor, dMid, smoothstep(.04,.34,h));
        dc=mix(dc, dZen, smoothstep(.28,.90,h));
        c=mix(c, dc, dusk);
        // Mie scattering halo + crisp solar disc
        float s=max(dot(n, normalize(sun)), 0.);
        vec3 sunCol=mix(vec3(1.,.93,.78), vec3(1.,.58,.28), dusk);
        float sunVis=(1.-murk*.85)*(1.-night);
        c+=sunCol*(pow(s,5.)*.24+pow(s,48.)*.45+smoothstep(.9986,.9996,s)*2.2)*sunVis;
        // Night sky + subtle stars overhead
        vec3 nSky=mix(vec3(.11,.15,.27), vec3(.03,.05,.12), smoothstep(.05,.75,h));
        c=mix(c, nSky, night*.92);
        if(night>.25 && n.y>.08){
          vec2 sg=floor(n.xz/(n.y+.25)*140.);
          float st=smoothstep(.9955, 1., h2(sg))*smoothstep(.08,.35,n.y)*(1.-murk);
          c+=vec3(.85,.92,1.)*st*night*.9;
        }
        // Layered alpine clouds (wispy cirrus + sunlit cumulus deck)
        if(n.y>.01){
          vec2 drift=blow*time*.00085;
          vec2 uv=n.xz/(n.y+.18)*1.55 + drift;
          float c1=fbm(uv*1.15);
          float c2=fbm(uv*2.6 - drift*1.6 + vec2(4.2,9.1));
          float cov=mix(.46, .20, murk);
          float dens=smoothstep(cov, cov+.36, c1*.72 + c2*.36);
          float horFade=smoothstep(.015, .16, n.y);
          // Directional self-shadowing inside clouds
          vec2 sStep=normalize(sun.xz+vec2(.0001))*.14;
          float litSample=fbm((uv+sStep)*1.15)*.72 + fbm((uv+sStep)*2.6 - drift*1.6 + vec2(4.2,9.1))*.36;
          float shadow=clamp((litSample - (c1*.72+c2*.36))*2.4 + .55, 0., 1.);
          vec3 clLit=mix(vec3(1.,.99,.97), vec3(1.,.74,.56), dusk);
          vec3 clDark=mix(vec3(.56,.65,.78), vec3(.42,.38,.56), dusk);
          clLit=mix(clLit, vec3(.22,.27,.40), night*.88);
          clDark=mix(clDark, vec3(.10,.13,.22), night*.9);
          vec3 clCol=mix(clDark, clLit, shadow) + sunCol*pow(s,10.)*.28*(1.-night)*(1.-dens*.5);
          float amt=dens*horFade*mix(.68, .96, murk);
          c=mix(c, clCol, amt);
        }
        // Blend cleanly into atmospheric horizon haze
        float lowHaze=1.-smoothstep(-.02, mix(.14,.42,murk), n.y);
        c=mix(c, haze, max(lowHaze*.75, murk*.82));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(1800, 32, 20), skyMat);
  dome.renderOrder = -4;
  g.add(dome);

  // Sculpted 3D craggy Cascade peak rings shaded dynamically by sunDir + aerial perspective
  const peakMat = (fade, rockScale) => new T.ShaderMaterial({
    side: T.DoubleSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: u.sunDir }, haze: u.haze, murk: u.murk, dusk: u.dusk, night: u.night, fade: { value: fade }, rScale: { value: rockScale } },
    vertexShader: `attribute float ridge; varying vec3 vN, vP; varying float vR, vY;
      void main(){ vN=normal; vP=position; vR=ridge; vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vN, vP; varying float vR, vY;
      uniform vec3 sun, haze; uniform float murk, dusk, night, fade, rScale;
      float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float v=0., a=.52; mat2 R=mat2(.8,-.6,.6,.8);
        for(int i=0;i<3;i++){ v+=a*vn(p); p=R*p*2.08+vec2(13.7,29.3); a*=.48; } return v; }
      void main(){
        vec3 N=normalize(vN);
        vec3 L=normalize(sun);
        float ang=atan(vP.x, vP.z);
        // Steep vertical alpine snow flutes + layered geological granite faces
        float flute=fbm(vec2(ang*64. + vY*.0025, vY*.0065));
        float strata=fbm(vec2(ang*32. - vY*.004, vY*.022));
        float fine=vn(vec2(ang*165., vY*.095));
        // Natural faceted rock normal perturbation
        vec3 tang=normalize(vec3(-vP.z, 0., vP.x));
        vec3 pert=normalize(N + tang*((flute-.5)*.85 + (strata-.5)*.45) + vec3(0., (strata-.5)*.30 + (fine-.5)*.18, 0.));
        float ndl=dot(pert, L);
        float lit=smoothstep(-.06, .66, ndl)*(1.-murk*.75)*(1.-night);
        // Snow settles along upper crests, couloir flutes & gentle bowls; exposed granite breaks through steep lower walls
        float steep=1.-abs(N.y);
        float rockMask=smoothstep(.50, .74, steep*.82 + (strata-.5)*.42 - (flute-.45)*.38 - smoothstep(.62, .96, vR)*.32) * rScale;
        vec3 snowLit=mix(vec3(.98,.99,1.), vec3(1.,.70,.50), dusk*.92);
        vec3 snowShd=mix(vec3(.34,.50,.76), vec3(.32,.30,.52), dusk*.85);
        vec3 rockLit=mix(vec3(.24,.28,.36), vec3(.38,.27,.30), dusk*.75)*(0.78+0.42*fine);
        vec3 rockShd=vec3(.11,.16,.27)*(0.82+0.36*fine);
        vec3 snow=mix(snowShd, snowLit, lit);
        vec3 rock=mix(rockShd, rockLit, lit);
        vec3 col=mix(snow, rock, rockMask);
        // Timberline evergreen darkening low on the valley walls
        float lowForest=1.-smoothstep(-210., -15., vY);
        col=mix(col, vec3(.10,.20,.23)*(0.5+0.5*lit), lowForest*.65);
        col*=1.-night*.74;
        // Crisp peaks above alpine mist: haze hugs the lower valleys, keeping high crests dimensional
        float valleyMist=1.-smoothstep(-260., 45., vY);
        float fogAmt=clamp(fade + valleyMist*.44 + murk*.62, 0., .95);
        col=mix(col, haze, fogAmt);
        gl_FragColor=vec4(col, 1.);
      }`,
  });

  const makeRing = (rad, base, amp, seed, fade, rockScale, order) => {
    const S = 360, R = 8, r = rng(seed);
    const ph = Array.from({ length: 7 }, () => r() * 6.283);
    const ridged = a => {
      const f = (k, p) => 1 - Math.abs(Math.sin(a * k + p));
      return (0.44 * f(3, ph[0]) ** 1.45 + 0.27 * f(7, ph[1]) ** 1.6 + 0.16 * f(15, ph[2]) ** 1.55 + 0.08 * f(31, ph[3]) + 0.05 * f(63, ph[4]));
    };
    const pos = [], rid = [], idx = [];
    for (let i = 0; i <= S; i++) {
      const a = (i / S) * Math.PI * 2;
      const sx = Math.sin(a), cz = Math.cos(a);
      const hPeak = ridged(a);
      const topY = base + amp * hPeak;
      const buttress = Math.sin(a * 13 + ph[5]) * 0.55 + Math.cos(a * 29 + ph[6]) * 0.45;
      for (let j = 0; j <= R; j++) {
        const t = j / R; // 0 = base, 1 = ridge crest
        const y = lerp(-920, topY, t);
        // Pyramidal 3D spurs & ribs extending forward down the mountain flanks so sun catches alternating facets
        const rib = (1 - t) * (190 + 115 * hPeak + 78 * buttress * (0.35 + 0.65 * t));
        const rr = rad - rib;
        pos.push(sx * rr, y, cz * rr);
        rid.push(t);
      }
    }
    const stride = R + 1;
    for (let i = 0; i < S; i++) {
      for (let j = 0; j < R; j++) {
        const a = i * stride + j, b = (i + 1) * stride + j;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('ridge', new T.Float32BufferAttribute(rid, 1));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, peakMat(fade, rockScale));
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    g.add(mesh);
  };
  makeRing(1560, -140, 410, 19, 0.22, 0.85, -3);
  makeRing(1260, -240, 355, 41, 0.08, 1.0, -2);
  g.visible = false;
  return g;
}

// PBR terrain snow shader: world-space micro-normals (sastrugi, powder grain, corduroy, granite cliffs),
// view-dependent sunlit snow crystal sparkles, blue subsurface scatter, and crisp slope-lens overlay.
export function makeRealSnowMat(u) {
  const m = new T.MeshStandardMaterial({ color: 0xe3ebf8, roughness: 0.78, metalness: 0.0 });
  m.onBeforeCompile = s => {
    s.uniforms.uLens = u.lens; s.uniforms.uAlt = u.alt; s.uniforms.uGroom = u.groom;
    s.uniforms.uFlat = u.flat; s.uniforms.uThaw = u.thaw; s.uniforms.uBlow = u.blow;
    s.uniforms.uSunDir = { value: u.sunDir }; s.uniforms.uDusk = u.dusk; s.uniforms.uNight = u.night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 info; attribute vec2 marks; varying vec3 vInfo; varying vec3 vW; varying vec2 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo=info; vM=marks; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vInfo; varying vec3 vW; varying vec2 vM;
        uniform vec2 uBlow; uniform vec3 uSunDir; uniform float uLens, uGroom, uFlat, uThaw, uAlt, uDusk, uNight;
        float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
        vec2 h22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
        float snowRelief(vec2 p, vec2 wDir, float hit, float lee, float openM, float load){
          vec2 wq=vec2(dot(p,wDir), dot(p,vec2(-wDir.y,wDir.x)));
          float h=vn(p*.34)*.46 + vn(p*1.35)*.28 + vn(p*4.2)*.14;
          // Wind-carved sastrugi ridges on windward faces, ripples on open flats, pillowy drifts on lee slopes
          float sk=wq.y + vn(wq*.28)*1.3;
          float sastrugi=vn(vec2(wq.x*.40, sk*2.2));
          float ripples=sin(wq.x*7.2 + vn(wq*vec2(.35,.5))*5.5)*.5+.5;
          h+=openM*(hit*sastrugi*.58 + (1.-hit)*(1.-lee)*ripples*.16);
          return h*(1.-.42*load*(1.-hit));
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rDist=length(vW-cameraPosition), nearF=(1.-smoothstep(24.,140.,rDist))*(1.-.72*uFlat);
        float load=vInfo.y*(1.-.55*uFlat*(1.-uLens));
        float tex=vn(vW.xz*vec2(1.05,.48))*.58 + vn(vW.xz*3.3)*.42;
        float lee=smoothstep(.2,.6,vM.x)*vM.y;
        float hit=smoothstep(.2,.6,-vM.x);
        // Albedo variation: crisp cold snow, subtly cool-blue loaded pillows, wind-scoured texture
        diffuseColor.rgb*=1.-nearF*(.14*(1.-load))*(1.-.65*lee)*(1.-tex);
        diffuseColor.rgb*=mix(vec3(1.), vec3(.84,.92,1.04), load*.75);
        vec2 wq=vec2(dot(vW.xz,uBlow), dot(vW.xz,vec2(-uBlow.y,uBlow.x)));
        float wf=fwidth(wq.x)+fwidth(wq.y);
        float mf=(1.-smoothstep(25.,135.,rDist))*(1.-.5*uFlat);
        if(vM.y>.02 && mf>.01){
          float sk=wq.y+vn(wq*.3)*1.2; vec2 rq=vec2(wq.x*.42, sk*2.3);
          float ridge=vn(rq)-vn(rq+vec2(.10,.42));
          float rip=sin(wq.x*7.5+vn(wq*vec2(.35,.5))*6.)*(1.-smoothstep(.10,.32,wf))*smoothstep(.25,.6,vn(wq*.16+7.));
          diffuseColor.rgb*=1.+vM.y*mf*(hit*(ridge*.42*(1.-smoothstep(.3,.9,wf))-.03)+(1.-hit)*(1.-smoothstep(.15,.5,vM.x))*rip*.07);
        }
        // Spring snow conditions: glassy ice, warm golden-cream corn, damp dimpled mush
        float rIce=0., rMush=0., rCorn=0.;
        if(uThaw>.5){
          float s=vInfo.z+(tex-.5)*.25;
          rIce=1.-smoothstep(-.12,.12,s); rMush=smoothstep(1.05,1.45,s); rCorn=clamp(1.-rIce-rMush,0.,1.);
          float grain=h2(floor(vW.xz*26.));
          vec3 c=mix(vec3(1.02,.985,.93)*(1.-.09*nearF*grain), vec3(.78,.87,.98)*(1.-.14*nearF*smoothstep(.45,.75,vn(vW.xz*vec2(5.,.7)))), rIce);
          c=mix(c, vec3(.84,.81,.77)*(1.-.22*nearF*smoothstep(.55,.8,vn(vW.xz*2.3))), rMush);
          diffuseColor.rgb*=c;
        }
        // Groomed corduroy lane on practice mountain
        float rLane=0.;
        if(vW.z<uGroom){
          rLane=(1.-smoothstep(${(LANE - 0.5).toFixed(1)},${(LANE + 0.3).toFixed(1)},abs(vW.x)))*(1.-smoothstep(uGroom-3.,uGroom,vW.z));
          float cw=fwidth(vW.x*3.4), cord=.5+.5*sin(vW.x*21.36);
          diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.86,.91,.99)*(1.-.16*cord*(1.-smoothstep(.12,.5,cw))), rLane);
        }
        // Stratified Cascade granite faces on steep > 46 deg slopes (visual only, no invented boulders)
        float strata=vn(vec2(vW.x*.35+vW.z*.35, vW.y*1.45))*.65 + vn(vW.xz*1.8+vW.y*.9)*.35;
        float rRock=smoothstep(46., 54., vInfo.x + (strata-.5)*11.);
        float ledge=smoothstep(.64, .82, vn(vec2(vW.x*.5-vW.z*.4, vW.y*2.4)))*(1.-smoothstep(64.,76.,vInfo.x));
        vec3 granite=mix(vec3(.16,.17,.20), vec3(.34,.35,.39), strata);
        granite=mix(granite, vec3(.88,.93,.99), ledge*.65);
        diffuseColor.rgb=mix(diffuseColor.rgb, granite, rRock);
        if(uLens>.001){
          float a=vInfo.x; vec3 c=vec3(.93,.95,.98);
          c=mix(c,vec3(.98,.86,.25),smoothstep(26.6,27.4,a)); c=mix(c,vec3(.96,.55,.13),smoothstep(29.6,30.4,a));
          c=mix(c,vec3(.86,.16,.14),smoothstep(34.6,35.4,a)); c=mix(c,vec3(.36,.16,.42),smoothstep(44.6,45.4,a));
          if(uAlt>.5){ c=vec3(.93,.95,.98); vec2 g=vW.xz*.55, d=abs(fract(g)-.5); float close=1.-smoothstep(60.,140.,rDist);
            c=mix(c,vec3(1.,.79,.22),smoothstep(26.6,27.4,a)); c=mix(c,vec3(.12,.45,.78),smoothstep(29.6,30.4,a)); c=mix(c,vec3(.015,.115,.52),smoothstep(34.6,35.4,a)); c=mix(c,vec3(.01,.006,.036),smoothstep(44.6,45.4,a));
            float bars=step(.36,d.y)*step(30.,a)*(1.-step(35.,a)), dots=step(length(d),.2)*step(35.,a)*(1.-step(45.,a)), cross_=max(step(.42,d.x),step(.42,d.y))*step(45.,a); c=mix(c,vec3(.93,.95,.98),max(bars*.75,max(dots,cross_*.8))*close); }
          float hatch=step(.62,fract((vW.x+vW.z)*.42)); c=mix(c,vec3(.05,.04,.10),hatch*smoothstep(.12,.3,load)*.85);
          float e=vW.y/10., w=fwidth(e); float line=1.-smoothstep(w*.8,w*1.8,abs(fract(e-.5)-.5));
          c*=1.-.38*line*(1.-smoothstep(150.,300.,rDist));
          // Convert sRGB legend palette to linear PBR space so ACESFilmic preserves vivid red/orange/yellow hues
          c=pow(max(c, vec3(.001)), vec3(2.2));
          diffuseColor.rgb=mix(diffuseColor.rgb, c, uLens*.92);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float snowRough=mix(.78, .62, load);
        if(uThaw>.5){ snowRough=mix(snowRough, .20, rIce); snowRough=mix(snowRough, .48, rCorn); snowRough=mix(snowRough, .68, rMush); }
        roughnessFactor=mix(snowRough, .93, rRock);
        roughnessFactor=mix(roughnessFactor, .92, uLens);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // World-space finite-difference micro-normal perturbation (zero 2x2 quad blockiness)
        float bumpFade=(1.-smoothstep(24.,125.,rDist))*(1.-.65*uFlat)*(1.-.85*uLens);
        if(bumpFade>.01){
          float eps=.14;
          float h0=snowRelief(vW.xz, uBlow, hit, lee, vM.y, load);
          float hx=snowRelief(vW.xz+vec2(eps,0.), uBlow, hit, lee, vM.y, load);
          float hz=snowRelief(vW.xz+vec2(0.,eps), uBlow, hit, lee, vM.y, load);
          vec3 wPert=vec3((h0-hx)/eps, 0., (h0-hz)/eps) * (.52 + .26*vM.y*hit);
          // Groomed corduroy normal ridges
          if(rLane>.01){ float cw=fwidth(vW.x*3.4); wPert.x+=cos(vW.x*21.36)*.55*rLane*(1.-smoothstep(.14,.55,cw)); }
          // Jagged rock fracture normals on cliffs
          if(rRock>.01){
            float rx=vn(vec2((vW.x+.18)*.9, vW.y*1.6)) - vn(vec2((vW.x-.18)*.9, vW.y*1.6));
            float ry=vn(vec2(vW.x*.9, (vW.y+.18)*1.6)) - vn(vec2(vW.x*.9, (vW.y-.18)*1.6));
            wPert=mix(wPert, vec3(rx*2.2, ry*1.8, (rx-ry)*1.2), rRock);
          }
          normal=normalize(normal + (mat3(viewMatrix)*wPert)*bumpFade);
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Cool alpine blue subsurface bounce in snow shadows + backlit powder rim + pinpoint diamond sparkles
        vec3 sunV=normalize((viewMatrix*vec4(normalize(uSunDir),0.)).xyz);
        float ndl=dot(normal, sunV);
        float snowMask=(1.-rRock)*(1.-uLens);
        if(uLens>.001){
          // Keep Slope Lens colors legible and true-to-legend without sun glare bleaching
          reflectedLight.directSpecular*=(1.-uLens*.92);
          reflectedLight.indirectSpecular*=(1.-uLens*.92);
          reflectedLight.directDiffuse*=mix(1., .76, uLens);
          reflectedLight.indirectDiffuse*=mix(1., .68, uLens);
        }
        // Cool cyan-blue subsurface scatter tint in shadow terminators
        float sss=smoothstep(.45, -.25, ndl)*(1.-uFlat)*(1.-uNight)*snowMask;
        reflectedLight.indirectDiffuse*=mix(vec3(1.), vec3(.78,.89,1.10), sss*.48);
        // Grazing Fresnel powder rim glow when looking toward the sun
        float rim=pow(1.-max(dot(normal, geometryViewDir), 0.), 3.5)*max(dot(-geometryViewDir, sunV)*.5+.5, 0.);
        reflectedLight.directSpecular+=mix(vec3(.88,.94,1.), vec3(1.,.76,.55), uDusk)*rim*.18*snowMask*(1.-uFlat)*(1.-uNight);
        // View-dependent pinpoint snow crystal sparkles (tiny sub-cm circular glints, never blocky squares)
        float glintFade=(1.-smoothstep(4., 32., rDist))*smoothstep(.15, .48, ndl)*snowMask*(1.-uFlat)*(1.-uNight)*(1.-rMush*.85);
        if(glintFade>.01){
          vec3 H=normalize(sunV + geometryViewDir);
          vec2 gUv1=vW.xz*58., gUv2=vW.xz*112. + 17.3;
          vec2 c1=floor(gUv1), f1=fract(gUv1)-.5, c2=floor(gUv2), f2=fract(gUv2)-.5;
          vec2 rnd1=h22(c1), rnd2=h22(c2);
          float dot1=1.-smoothstep(.04, .24, length(f1 - (rnd1-.5)*.45));
          float dot2=1.-smoothstep(.04, .24, length(f2 - (rnd2-.5)*.45));
          vec3 mn1=normalize(normal + vec3(rnd1.x-.5, rnd1.y-.5, 0.)*.85);
          vec3 mn2=normalize(normal + vec3(rnd2.x-.5, rnd2.y-.5, 0.)*.95);
          float g1=pow(max(dot(mn1, H), 0.), 130.)*dot1;
          float g2=pow(max(dot(mn2, H), 0.), 150.)*dot2;
          float sp=(smoothstep(.35,.92,g1)*.95 + smoothstep(.42,.95,g2)*1.25)*(1.+rIce*.7);
          reflectedLight.directSpecular+=mix(vec3(1.,.98,.94), vec3(1.,.82,.65), uDusk)*sp*glintFade*1.2;
        }`);
  };
  return m;
}

// Helper: assign per-vertex colors and return non-indexed geometry
function paintGeo(g, fn) {
  const geo = g.index ? g.toNonIndexed() : g;
  const p = geo.attributes.position, n = p.count;
  const c = new Float32Array(n * 3), tmp = new T.Color();
  for (let i = 0; i < n; i++) {
    fn(tmp, p.getX(i), p.getY(i), p.getZ(i), i);
    c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(c, 3));
  geo.deleteAttribute('uv');
  return geo;
}

function buildBoughTier(ty, rad, h, rot, ox, oz, seg, deepPine, midPine, litePine, snowEdge, snowTop, snowBias = 0, closed = false) {
  const cone = new T.ConeGeometry(rad, h, seg, 2, !closed);
  const p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const u = clamp((y + h * 0.5) / h, 0, 1);
    const swell = 1.0 + 0.16 * Math.sin(u * Math.PI);
    // 3-lobe bough cluster stays smooth at 7-10 radial segments (zero Nyquist spikes)
    const bough = 0.85 + 0.16 * Math.cos(a * 3 + rot) + 0.06 * Math.sin(a * 5 - rot * 1.3);
    const scale = lerp(bough, 1.0, u * u) * swell;
    const droop = (1 - u) * (1 - u) * rad * 0.24 * (0.65 + 0.35 * Math.cos(a * 3 + rot));
    x = x * scale + ox * (1 - u * 0.6);
    z = z * scale + oz * (1 - u * 0.6);
    y -= droop;
    p.setXYZ(i, x, y, z);
  }
  cone.rotateY(rot);
  cone.translate(0, ty, 0);
  const geo = cone.toNonIndexed();
  cone.dispose();
  geo.computeVertexNormals();
  const gp = geo.attributes.position, gn = geo.attributes.normal;
  const col = new Float32Array(gp.count * 3), tmp = new T.Color(), sCol = new T.Color();
  const minY = ty - h * 0.62, maxY = ty + h * 0.5;
  for (let i = 0; i < gp.count; i++) {
    const vx = gp.getX(i), vy = gp.getY(i), vz = gp.getZ(i), ny = gn.getY(i);
    const u = clamp((vy - minY) / (maxY - minY), 0, 1);
    const rNorm = clamp(Math.hypot(vx, vz) / Math.max(0.01, rad), 0, 1.2);
    const patch = 0.5 + 0.5 * Math.sin(Math.atan2(vz, vx) * 3 + rot * 2.1 + ty * 9);
    const snowW = smooth(0.46 - snowBias, 0.80 - snowBias, u * 0.72 + ny * 0.42 + (patch - 0.5) * 0.14);
    tmp.copy(deepPine).lerp(midPine, smooth(0.08, 0.58, u * 0.75 + rNorm * 0.35));
    tmp.lerp(litePine, clamp(ny * 0.55 + rNorm * 0.25, 0, 1) * 0.55);
    if (snowW > 0.01) {
      sCol.copy(snowEdge).lerp(snowTop, smooth(0.25, 0.9, snowW));
      tmp.lerp(sCol, snowW);
    }
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.deleteAttribute('uv');
  return geo;
}

// Lean organic Cascade conifer geometries (~150 tris near, ~24 tris far — matching stock budget for 60 fps on phones):
// - near: mid/high-elevation snow-plastered subalpine fir spire ("snow ghosts")
// - timber: tall lower/mid-elevation Pacific silver fir / hemlock with clear bark lower trunk
// - sapling: bushy snow-mounded treeline krummholz (visual scenery only)
// - far: lightweight 2-tier notched distant spire (24 tris)
export function makeRealTreeGeos() {
  const deepPine = new T.Color(0x0c211a), midPine = new T.Color(0x1b3f30), litePine = new T.Color(0x285440), snowEdge = new T.Color(0xc5d8ee), snowTop = new T.Color(0xf6faff);

  // 1. Subalpine fir / snow ghost (2.5 - 12 m): 6 open bough whorls + 6-sided trunk (~159 tris)
  const parts = [];
  const tr = new T.CylinderGeometry(0.018, 0.042, 0.34, 6, 1, true);
  tr.translate(0, 0.13, 0);
  tr.computeVertexNormals();
  parts.push(paintGeo(tr, (c, x, y) => c.setHex(0x261a14).lerp(new T.Color(0x433025), clamp((y + 0.04) / 0.34, 0, 1) * 0.7)));
  const alpineTiers = [
    [0.21, 0.245, 0.28, 0.2, 0.008, -0.004, 10],
    [0.36, 0.212, 0.26, 1.7, -0.006, 0.007, 9],
    [0.51, 0.178, 0.25, 3.1, 0.005, 0.005, 9],
    [0.65, 0.142, 0.23, 0.9, -0.005, -0.005, 8],
    [0.78, 0.102, 0.21, 2.4, 0.003, -0.003, 7],
    [0.90, 0.058, 0.19, 1.1, 0, 0, 6],
  ];
  for (const [ty, rad, h, rot, ox, oz, seg] of alpineTiers) parts.push(buildBoughTier(ty, rad, h, rot, ox, oz, seg, deepPine, midPine, litePine, snowEdge, snowTop, 0.06));
  const near = T.mergeGeometries(parts);
  for (const g of parts) g.dispose();

  // 2. Tall Cascade skiable timber (>= 12 m): clear fissured bark lower trunk + 6 overarching tiers (~150 tris)
  const tParts = [];
  const tallTr = new T.CylinderGeometry(0.022, 0.046, 0.46, 7, 1, true);
  tallTr.translate(0, 0.19, 0);
  tallTr.computeVertexNormals();
  tParts.push(paintGeo(tallTr, (c, x, y) => {
    const t = clamp((y + 0.04) / 0.46, 0, 1);
    c.setHex(0x271913).lerp(new T.Color(0x52392c), smooth(0.06, 0.78, t));
  }));
  const timberTiers = [
    [0.35, 0.295, 0.24, 0.4, 0.006, -0.005, 9, true],
    [0.46, 0.264, 0.23, 1.9, -0.006, 0.006, 9, false],
    [0.57, 0.228, 0.22, 3.2, 0.005, 0.004, 8, false],
    [0.68, 0.186, 0.20, 1.1, -0.004, -0.004, 7, false],
    [0.79, 0.136, 0.19, 2.5, 0.003, 0.002, 6, false],
    [0.89, 0.078, 0.17, 0.7, 0, 0, 5, false],
  ];
  for (const [ty, rad, h, rot, ox, oz, seg, closed] of timberTiers) tParts.push(buildBoughTier(ty, rad, h, rot, ox, oz, seg, deepPine, midPine, litePine, snowEdge, snowTop, -0.02, closed));
  const timber = T.mergeGeometries(tParts);
  for (const g of tParts) g.dispose();

  // 3. Bushy snow-mounded treeline saplings / krummholz (2.5 - 3.6 m, ~54 tris)
  const sParts = [];
  const sapTiers = [
    [0.28, 0.34, 0.42, 0.3, 0.012, -0.008, 7],
    [0.56, 0.24, 0.36, 2.0, -0.009, 0.008, 6],
    [0.80, 0.13, 0.28, 1.1, 0, 0, 5],
  ];
  for (const [ty, rad, h, rot, ox, oz, seg] of sapTiers) sParts.push(buildBoughTier(ty, rad, h, rot, ox, oz, seg, deepPine, midPine, litePine, snowEdge, snowTop, 0.12));
  const sapling = T.mergeGeometries(sParts);
  for (const g of sParts) g.dispose();

  // 4. Far conifer: 3 notched evergreen cones with subtle snow-dusted tips (30 tris — seamless near->far handoff)
  const fParts = [];
  for (const [ty, rad, h, rot] of [[0.28, 0.25, 0.44, 0.3], [0.56, 0.19, 0.40, 1.9], [0.81, 0.12, 0.34, 0.9]]) {
    const c = new T.ConeGeometry(rad, h, 5, 1, true);
    c.rotateY(rot); c.translate(0, ty, 0); c.computeVertexNormals();
    const lo = ty - h * 0.5, hi = ty + h * 0.5;
    fParts.push(paintGeo(c, (col, x, y) => {
      const u = clamp((y - lo) / (hi - lo), 0, 1);
      col.copy(deepPine).lerp(midPine, clamp(u * 0.9, 0, 1));
      if (u > 0.72) col.lerp(snowEdge, smooth(0.72, 1, u) * 0.48);
    }));
  }
  const far = T.mergeGeometries(fParts);
  for (const g of fParts) g.dispose();
  return { near, timber, sapling, far };
}

// Craggy fractured Cascade granite boulder with smooth drifted snow cap and crevice AO (80 tris, matching stock)
export function makeRealRockGeo() {
  const g = new T.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // Ridged angular fracture displacement
    const f1 = Math.abs(Math.sin(x * 3.1 + y * 2.2) * Math.cos(z * 2.9 - x * 1.4));
    const f2 = Math.sin(x * 6.7 - z * 5.3 + y * 4.1) * 0.5 + 0.5;
    const w = 0.78 + 0.24 * (1 - f1) + 0.09 * f2;
    // Slightly flatten bottom & widen shoulders like real alpine talus
    const sy = y < 0 ? y * 0.82 : y * (0.94 + 0.08 * (1 - f1));
    p.setXYZ(i, x * w, sy * w, z * w);
  }
  const geo = g.toNonIndexed();
  g.dispose();
  geo.computeVertexNormals();
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const darkRock = new T.Color(0x282b33), midRock = new T.Color(0x4b4f5a), liteRock = new T.Color(0x666a75), snowC = new T.Color(0xf3f7ff), tmp = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nrm.getY(i);
    const rad = Math.hypot(x, y, z);
    const grain = 0.5 + 0.5 * Math.sin(x * 9.3 + y * 7.1 + z * 8.4);
    tmp.copy(darkRock).lerp(midRock, smooth(0.75, 1.05, rad)).lerp(liteRock, grain * 0.35);
    // Drifted snow cap on upward-facing top surfaces
    const snowMask = smooth(0.46, 0.72, ny + (y - 0.15) * 0.42);
    tmp.lerp(snowC, snowMask);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.deleteAttribute('uv');
  return geo;
}

// Sculpted angular snow-slab avalanche debris geometry
export function makeRealDebrisGeo() {
  const g = new T.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const w = 0.78 + 0.28 * Math.abs(Math.sin(x * 4.2 + z * 3.7) * Math.cos(y * 3.5));
    p.setXYZ(i, x * w * 1.15, y * w * 0.72, z * w);
  }
  const geo = g.toNonIndexed();
  g.dispose();
  geo.computeVertexNormals();
  return geo;
}

// Smooth organic articulated skier built with capsules, rounded cylinders & spheres,
// PBR materials (satin ski shell, matte helmet, glossy topsheets, metallic reflective goggles),
// and two-joint arms + independent knee/hip/head pivots for natural carving animation.
export function makeRealSkier(look = STOCK, mats) {
  const C = k => SWATCH[look[k]];
  const shade = (c, f) => new T.Color(c).multiplyScalar(f).getHex();
  const DARK = 0x1e222b, STEEL = 0xa9b4c4;
  const bodyMat = mats.body ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.70, metalness: 0.04 });
  const glossMat = mats.gloss ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.14 });
  const lensMat = mats.lens ??= new T.MeshStandardMaterial({ color: 0xf49d2a, roughness: 0.10, metalness: 0.82 });

  const tint = (g, c) => {
    const geo = g.index ? g.toNonIndexed() : g;
    const n = geo.attributes.position.count, k = new T.Color(c), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; }
    geo.setAttribute('color', new T.BufferAttribute(a, 3));
    geo.deleteAttribute('uv');
    return geo;
  };
  const cap = (r, len, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sz = 1) => {
    const g = new T.CapsuleGeometry(r, len, 6, 12);
    g.scale(sx, 1, sz);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return tint(g, c);
  };
  const cyl = (rt, rb, h, c, x, y, z, rx = 0, rz = 0, sx = 1, sz = 1, seg = 12) => {
    const g = new T.CylinderGeometry(rt, rb, h, seg);
    g.scale(sx, 1, sz);
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return tint(g, c);
  };
  const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, a = 14, b = 10) => {
    const g = new T.SphereGeometry(r, a, b);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    return tint(g, c);
  };
  const box = (w, h, d, c, x, y, z, rx = 0, top = 1) => {
    const g = new T.BoxGeometry(w, h, d), p = g.attributes.position;
    if (top !== 1) for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * top, p.getY(i), p.getZ(i) * top);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    return tint(g, c);
  };
  const add = (parent, parts, mat = bodyMat, x = 0, y = 0, z = 0) => {
    const merged = T.mergeGeometries(parts);
    for (const g of parts) g.dispose();
    const m = new T.Mesh(merged, mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const root = new T.Group(), lean = new T.Group(), body = new T.Group();
  root.add(lean); lean.add(body);
  const wide = { fat: 1.42, light: 0.82 }[look.ride] ?? 1;
  const ski = C('skis'), trim = look.skis === 'white' || look.skis === 'yellow' ? DARK : 0xf5f1e6;
  const coat = C('jacket'), low = shade(coat, 0.76), leg = C('pants'), knee = shade(leg, 0.72);
  const hat = C('hatColor'), stripe = look.jacket === 'yellow' || look.jacket === 'white' ? 0xd8432a : 0xf4c430;

  // Independent sculpted skis + touring bindings + alpine boots + lower shins
  const skis = [-1, 1].map(s => {
    const k = new T.Group(); k.position.x = s * 0.16; lean.add(k);
    // Glossy parabolic ski + curved rockered tip & tail + steel edges
    const skiParts = [
      box(0.132 * wide, 0.024, 1.72, ski, 0, 0.042, 0.08),
      box(0.140 * wide, 0.014, 1.74, DARK, 0, 0.032, 0.08),
      box(0.128 * wide, 0.020, 0.28, ski, 0, 0.105, 1.03, -0.48, 0.86),
      cyl(0.058 * wide, 0.058 * wide, 0.020, ski, 0, 0.165, 1.14, -0.52, 0, 1, 1.05, 14),
      box(0.118 * wide, 0.020, 0.18, ski, 0, 0.080, -0.84, 0.44, 0.85),
      box(0.042 * wide, 0.008, 1.48, trim, 0, 0.056, 0.08),
      box(0.130 * wide, 0.008, 0.14, trim, 0, 0.056, 0.72),
      // Touring bindings (toe + heel towers)
      box(0.095, 0.042, 0.12, DARK, 0, 0.072, 0.14),
      box(0.095, 0.055, 0.14, DARK, 0, 0.078, -0.15),
      box(0.065, 0.022, 0.34, STEEL, 0, 0.062, -0.01),
      // Contoured ski boot shell + buckles
      cap(0.072, 0.17, 0x2c3340, 0, 0.145, 0.03, Math.PI / 2, 0, 0, 1.05, 0.9),
      cyl(0.072, 0.078, 0.22, 0x353e4e, 0, 0.26, -0.02, 0.18, 0, 1.02, 1.12),
      box(0.145, 0.024, 0.17, stripe, 0, 0.26, 0.00, 0.18),
      box(0.142, 0.020, 0.15, STEEL, 0, 0.19, 0.02, 0.18),
    ];
    add(k, skiParts, glossMat);
    // Lower leg / ski pant shin with cuff guard
    const shin = new T.Group(); shin.position.set(0, 0.30, -0.01); k.add(shin);
    add(shin, [
      cyl(0.092, 0.086, 0.36, leg, 0, 0.20, 0.04, 0.18, 0, 1.0, 1.08),
      cyl(0.090, 0.094, 0.08, DARK, 0, 0.04, 0.01, 0.18, 0, 1.02, 1.10),
    ], bodyMat);
    k.userData.shin = shin;
    return k;
  });

  // Articulated hips/pelvis in ski pants color (tailored jacket hem sits cleanly over them) + thighs with knees
  const hips = new T.Group(); hips.position.set(0, 0.88, -0.04); body.add(hips);
  add(hips, [
    sph(0.168, leg, 0, 0.0, 0, 1.18, 0.72, 0.84),
    cyl(0.184, 0.194, 0.13, shade(leg, 0.86), 0, 0.055, 0, 0, 0, 1.08, 0.78, 14),
    // Subtle dark pant waist belt
    cyl(0.188, 0.188, 0.032, DARK, 0, 0.115, 0, 0, 0, 1.09, 0.79, 14),
  ], bodyMat);

  const thighs = [-1, 1].map(s => {
    const th = new T.Group(); th.position.set(s * 0.132, -0.04, 0.01); hips.add(th);
    add(th, [
      cap(0.094, 0.24, leg, 0, -0.17, 0.02, 0.06, 0, 0, 1.02, 1.08),
      sph(0.086, knee, 0, -0.33, 0.05, 0.98, 0.95, 1.04, 10, 8),
    ], bodyMat);
    th.rotation.x = -0.35;
    return th;
  });

  // Athletic contoured ski shell torso (tailored powder skirt hem + smooth shoulder yoke) + backcountry pack
  const torso = new T.Group(); torso.position.set(0, 0.10, -0.02); hips.add(torso);
  const tParts = [
    // Tailored jacket lower hem / powder skirt flaring gently over upper ski pants
    cyl(0.194, 0.214, 0.15, low, 0, 0.045, 0, 0, 0, 1.11, 0.78, 16),
    cyl(0.214, 0.215, 0.022, DARK, 0, -0.030, 0, 0, 0, 1.12, 0.79, 16),
    // Athletic tapered upper ski jacket shell
    cyl(0.228, 0.194, 0.40, coat, 0, 0.30, 0, 0, 0, 1.12, 0.72, 16),
    sph(0.224, coat, 0, 0.47, 0, 1.15, 0.46, 0.70, 16, 10),
    // Chest stripe + high storm collar + waterproof center zipper
    cyl(0.212, 0.204, 0.052, stripe, 0, 0.25, 0, 0, 0, 1.13, 0.75, 16),
    box(0.022, 0.50, 0.018, DARK, 0, 0.24, 0.158),
    cyl(0.096, 0.118, 0.12, low, 0, 0.55, 0.01, 0, 0, 1.06, 1.02, 14),
    cyl(0.098, 0.102, 0.038, DARK, 0, 0.60, 0.01, 0, 0, 1.04, 1.02, 14),
  ];
  const bagCol = C('packColor');
  if (look.pack !== 'none') {
    const big = look.pack === 'airbag' || look.pack === 'twin';
    // Ergonomic shoulder straps + sternum strap + hip belt
    tParts.push(
      cap(0.025, 0.34, shade(bagCol, 0.55), -0.135, 0.35, 0.148, 0.08, 0, 0.06, 1.2, 0.5),
      cap(0.025, 0.34, shade(bagCol, 0.55), 0.135, 0.35, 0.148, 0.08, 0, -0.06, 1.2, 0.5),
      box(0.24, 0.026, 0.024, DARK, 0, 0.34, 0.164),
      cyl(0.206, 0.208, 0.052, shade(bagCol, 0.55), 0, 0.075, 0, 0, 0, 1.13, 0.79, 16),
    );
    if (big) {
      tParts.push(
        cap(0.145, 0.26, bagCol, 0, 0.29, -0.22, 0.06, 0, 0, 1.24, 0.72),
        cap(0.115, 0.12, shade(bagCol, 0.78), 0, 0.19, -0.32, 0.1, 0, 0, 1.15, 0.55),
        box(0.32, 0.036, 0.02, 0xf4d35e, 0, 0.39, -0.325),
        // Airbag trigger handle on shoulder strap + shovel shaft & T-grip
        cap(0.022, 0.075, 0xe0382b, 0.14, 0.38, 0.178, 0, 0, -0.2),
        cyl(0.018, 0.018, 0.34, STEEL, 0.19, 0.39, -0.26),
        cap(0.020, 0.08, 0xf07a1c, 0.19, 0.57, -0.26, 0, 0, Math.PI / 2),
      );
      if (look.pack === 'twin') {
        tParts.push(
          cyl(0.018, 0.018, 0.34, STEEL, -0.19, 0.39, -0.26),
          cap(0.020, 0.08, 0xf07a1c, -0.19, 0.57, -0.26, 0, 0, Math.PI / 2),
        );
      }
    } else {
      tParts.push(
        cap(0.12, 0.20, bagCol, 0, 0.31, -0.19, 0.05, 0, 0, 1.16, 0.62),
        sph(0.11, shade(bagCol, 0.76), 0, 0.46, -0.18, 1.18, 0.55, 0.68, 10, 8),
      );
    }
  }
  add(torso, tParts, bodyMat);

  // Articulated head + helmet/beanie + reflective curved ski goggles
  const head = new T.Group(); head.position.set(0, 0.61, 0.02); torso.add(head);
  const hParts = [
    // Neck gaiter / buff covering lower face
    sph(0.130, low, 0, 0.088, 0.01, 0.96, 1.04, 1.02, 14, 10),
    // Goggle wrap-around strap + frame + rear strap clip
    cyl(0.140, 0.140, 0.042, DARK, 0, 0.13, 0.0, 0, 0, 1.03, 1.07, 18),
    cap(0.046, 0.132, DARK, 0, 0.13, 0.112, 0, 0, Math.PI / 2, 1.0, 0.75),
    box(0.046, 0.052, 0.024, DARK, 0, 0.13, -0.150),
  ];
  if (look.hat === 'pom') {
    hParts.push(
      sph(0.148, hat, 0, 0.175, 0.0, 1.02, 0.94, 1.04, 14, 10),
      cyl(0.152, 0.150, 0.055, shade(hat, 0.76), 0, 0.17, 0.0, 0, 0, 1.03, 1.05, 16),
      sph(0.068, look.hatColor === 'white' ? 0xd8432a : 0xf5f1e6, 0, 0.34, -0.01, 1, 0.95, 1, 10, 8),
    );
  } else {
    // Sleek alpine ski helmet shell + visor brim + ear pads
    hParts.push(
      sph(0.156, hat, 0, 0.172, -0.005, 1.03, 0.96, 1.08, 18, 12),
      box(0.20, 0.022, 0.085, shade(hat, 0.72), 0, 0.218, 0.135, 0.12, 0.85),
      sph(0.042, DARK, -0.138, 0.095, -0.005, 0.55, 1.15, 1.0, 8, 6),
      sph(0.042, DARK, 0.138, 0.095, -0.005, 0.55, 1.15, 1.0, 8, 6),
    );
    if (look.hat === 'fin') {
      for (let i = 0; i < 4; i++) {
        hParts.push(box(0.038, 0.068, 0.18 - i * 0.04, i < 3 ? shade(hat, 0.74) : 0xf5f1e6, 0, 0.31 + i * 0.055, -0.02 - i * 0.035));
      }
    }
  }
  add(head, hParts, look.hat === 'pom' ? bodyMat : glossMat);
  // Metallic reflective curved ski goggle lens (separate glossy mesh catching sky IBL)
  const gogGeo = new T.SphereGeometry(0.128, 18, 10, -0.68, 1.36, 1.24, 0.54);
  gogGeo.rotateY(Math.PI / 2);
  gogGeo.scale(1.06, 0.95, 1.08);
  const gog = new T.Mesh(gogGeo, lensMat);
  gog.position.set(0, 0.13, 0.026);
  head.add(gog);

  // Two-joint articulated arms tucked smoothly into shoulder yoke (upper arm -> elbow -> forearm + glove + tapered pole)
  const forearms = [];
  const arms = [-1, 1].map(s => {
    const sh = new T.Group(); sh.position.set(s * 0.232, 0.445, 0.0); torso.add(sh);
    add(sh, [
      sph(0.078, coat, -s * 0.015, 0.005, 0, 1.08, 0.96, 1.0, 10, 8),
      cap(0.064, 0.21, coat, 0, -0.14, 0.01, 0.08, 0, 0, 1.02, 1.0),
    ], bodyMat);
    const fa = new T.Group(); fa.position.set(0, -0.27, 0.03); sh.add(fa);
    const fParts = [
      cap(0.052, 0.18, coat, 0, -0.01, 0.12, Math.PI / 2 - 0.12),
      cyl(0.058, 0.054, 0.042, stripe, 0, -0.025, 0.21, Math.PI / 2),
      sph(0.060, DARK, 0, -0.03, 0.27, 0.92, 0.86, 1.15, 10, 8),
    ];
    add(fa, fParts, bodyMat);
    if (!look.sled) {
      add(fa, [
        cyl(0.0085, 0.006, 1.14, STEEL, s * 0.015, -0.40, 0.06, 0.46, 0, 1, 1, 8),
        cyl(0.017, 0.015, 0.13, ski, s * 0.015, 0.02, 0.28, 0.46, 0, 1, 1, 8),
        cyl(0.058, 0.058, 0.012, DARK, s * 0.015, -0.85, -0.18, 0.46, 0, 1, 1, 12),
      ], glossMat);
    }
    sh.rotation.z = s * 0.22;
    forearms.push(fa);
    return sh;
  });

  // Avalanche airbag balloon
  const bagMat = mats.bag ??= new T.MeshStandardMaterial({ color: 0xe0382b, roughness: 0.45, metalness: 0.02 });
  const bag = new T.Mesh(new T.SphereGeometry(0.62, 18, 12), bagMat);
  bag.scale.set(1, 0.85, 0.5); bag.position.set(0, 0.54, -0.40); bag.visible = false; bag.castShadow = true;
  torso.add(bag);

  root.scale.setScalar(1.12);
  return { skier: root, leanG: lean, body, hips, skis, thighs, torso, head, arms, forearms, bag };
}

// Physics-driven realistic alpine skiing animation solver.
// Drives hip angulation, upper-body counter-rotation, inside/outside leg differentiation,
// ski edging + chatter, landing knee absorption, air tuck/balance, and dynamic pole plants.
export function poseRealSkier(r, dt, s, o) {
  const a = r._anim ??= { prevLean: 0, wasGround: true, prevVy: 0, land: 0, landV: 0, side: 0, poleL: 0, poleR: 0, unwt: 0 };
  const sp = s.speed, kick = s.kick * s.skidDir;
  const dtc = Math.max(0.001, Math.min(0.05, dt));
  const leanVel = clamp((r.lean - a.prevLean) / dtc, -8, 8);
  a.prevLean = r.lean;

  // Landing spring compression when touching down from air
  if (!a.wasGround && s.grounded && s.tumble <= 0) {
    a.land = Math.min(1, a.land + clamp(-a.prevVy / 9, 0.18, 0.95));
    a.landV = 0;
  }
  a.wasGround = s.grounded;
  a.prevVy = s.v.y;
  // Critically damped spring recovery for landing knee flex
  const kSpring = 42, cDamp = 11.5;
  a.landV += (-kSpring * a.land - cDamp * a.landV) * dtc;
  a.land = clamp(a.land + a.landV * dtc, 0, 1.1);

  // Edge transition up-unweighting & inside-arm pole plant trigger
  const curSide = Math.abs(r.lean) > 0.22 ? Math.sign(r.lean) : 0;
  if (s.grounded && s.tumble <= 0 && !s.sled && !o.tuck && sp > 5) {
    if (curSide && a.side && curSide !== a.side) {
      a.unwt = 0.75;
      if (curSide > 0) a.poleL = 1; else a.poleR = 1;
    }
    if (curSide) a.side = curSide;
  }
  a.unwt = Math.max(0, a.unwt - dtc * 3.2);
  a.poleL = Math.max(0, a.poleL - dtc * 2.9);
  a.poleR = Math.max(0, a.poleR - dtc * 2.9);

  const tum = s.tumble > 0 ? s.tumble * 9 : 0;
  const edge = r.lean * 0.76 * (1 - s.kick) + kick * 0.62;
  const airK = s.grounded ? 0 : clamp(s.air * 3.5, 0, 1);

  // Overall athletic crouch: higher on edge transitions, deeper in carves, tucks, skids & landings
  const baseCrouch = o.tuck ? 0.78 : (0.24 + Math.abs(r.lean) * 0.24 + s.kick * 0.42 + a.land * 0.48 - a.unwt * 0.14);
  const crouch = s.grounded ? clamp(baseCrouch, 0.10, 0.98) : 0.42 + airK * 0.26;

  // Lower-body roll into the turn (edge angle)
  r.leanG.rotation.set(tum, 0, edge * 0.72 + tum * 0.6);
  r.leanG.position.y = tum ? 0.4 : 0;

  // Pelvis / hip angulation (shifts slightly into turn, drops with knee compression)
  const hipDrop = -crouch * 0.24;
  r.body.position.set(0, hipDrop, 0);
  if (r.hips) {
    r.hips.position.set(-edge * 0.08, 0.88, -0.04 - crouch * 0.05);
    r.hips.rotation.set(crouch * 0.22, -r.lean * 0.16 + kick * 0.35, edge * 0.18);
  }

  // Torso counter-angulation (keeps shoulders level over the downhill ski and facing the fall line!)
  r.torso.rotation.set(
    0.26 + crouch * 0.64 + a.land * 0.18 - airK * 0.15,
    -r.lean * 0.32 + kick * 0.65,
    -edge * 0.56 - kick * 0.18,
  );

  // Head anticipation: looks into the upcoming turn and stays level against body roll
  if (r.head) {
    r.head.rotation.set(-crouch * 0.28, -r.lean * 0.22 - kick * 0.3, -edge * 0.18);
  }

  // Independent left/right ski edging, lead stagger, braking wedge & surface micro-chatter
  const chatter = s.grounded && !o.calm && sp > 6 ? (0.010 + (s.ice || 0) * 0.018) * clamp(sp / 22, 0, 1) * (1 - (s.fresh ? 0.65 : 0)) : 0;
  r.skis.forEach((k, i) => {
    const dir = i ? 1 : -1; // -1 = right (-x), +1 = left (+x); remember +x is skier's LEFT
    const inside = dir * Math.sign(r.lean) > 0 ? Math.abs(r.lean) : 0;
    const vib = chatter ? Math.sin(s.time * 34 + i * 2.1) * chatter : 0;
    k.position.x = dir * (o.brake ? 0.29 : 0.165 - s.kick * 0.035);
    k.position.z = inside * 0.14 * (1 - s.kick);
    k.position.y = airK * 0.10 + (s.grounded ? vib * 0.3 : 0);
    k.rotation.set(
      airK * (-0.18 + Math.sin(s.air * 3) * 0.08) + vib,
      o.brake ? (i ? -0.32 : 0.32) : 0,
      o.brake ? -dir * 0.18 : edge * 0.24,
    );
    if (k.userData.shin) {
      k.userData.shin.rotation.x = crouch * 0.32 + inside * 0.16;
    }
  });

  // Independent inside/outside thigh & knee flexion
  r.thighs.forEach((th, i) => {
    const dir = i ? 1 : -1;
    const inside = dir * Math.sign(r.lean) > 0 ? Math.abs(r.lean) : 0;
    th.rotation.set(-0.24 - crouch * 0.62 - inside * 0.22 - airK * 0.28, 0, -edge * 0.12);
  });

  // Two-joint articulated arms: forward athletic ski stance, dynamic pole plant, aero tuck, air balance
  r.arms.forEach((sh, i) => {
    const dir = i ? 1 : -1;
    const tap = i ? a.poleL : a.poleR;
    const tapWave = Math.sin(tap * Math.PI);
    const sway = s.grounded ? Math.sin(s.time * 5.2 + i * 3.1) * 0.035 : 0;
    const tuckArm = o.tuck ? 1 : 0;
    // Upper arm pitch & outward balance spread
    sh.rotation.set(
      -0.28 - crouch * 0.26 - tapWave * 0.38 - airK * 0.42 + tuckArm * 0.18 + sway,
      dir * (0.14 - tuckArm * 0.28),
      dir * (0.28 + Math.abs(edge) * 0.16 + airK * 0.55 - tuckArm * 0.24),
    );
    if (r.forearms?.[i]) {
      const fa = r.forearms[i];
      // Elbow flexes forward & wrist flicks downward during a pole plant
      fa.rotation.set(
        -0.38 - crouch * 0.16 + tapWave * 0.52 - tuckArm * 0.48 + airK * 0.22,
        -dir * (0.18 + tuckArm * 0.35),
        -dir * (0.10 + tapWave * 0.18),
      );
    }
  });

  // Snowmobile riding posture
  if (s.sled) {
    r.leanG.rotation.set(0, 0, r.lean * 0.32);
    r.body.position.set(0, 0.02, -0.28);
    if (r.hips) { r.hips.position.set(0, 0.88, -0.04); r.hips.rotation.set(0, 0, 0); }
    r.torso.rotation.set(0.42, -r.lean * 0.22, -r.lean * 0.28);
    if (r.head) r.head.rotation.set(-0.22, -r.lean * 0.18, 0);
    r.arms.forEach((sh, i) => {
      sh.rotation.set(-0.68, 0, (i ? 1 : -1) * 0.16);
      if (r.forearms?.[i]) r.forearms[i].rotation.set(-0.22, 0, 0);
    });
  } else {
    r.body.position.z = 0;
  }
}

// Natural articulated uphill skinning animation (knee bend, hip sway, diagonal pole push-off)
export function poseRealHiker(r, s) {
  const a = Math.sin(s.step), c = Math.cos(s.step), k = Math.min(1, s.speed / 0.5), w = s.swing;
  const g = r.t.grad(s.p.x, s.p.z), sh = Math.sin(s.heading), ch = Math.cos(s.heading), { up, yaw, q: nod, S } = r._f;
  const pitch = Math.atan(clamp(g.x * sh + g.z * ch, -0.8, 0.8)), roll = clamp(g.x * ch - g.z * sh, -0.9, 0.9);
  r.skier.quaternion.copy(yaw.setFromAxisAngle(up, s.heading)).multiply(nod.setFromAxisAngle(S.set(1, 0, 0), -pitch));
  r.body.rotation.x = pitch * 0.55;
  r.leanG.rotation.set(0, 0, 0);
  r.body.position.set(0, -0.04 - Math.abs(a) * 0.028 * k, 0);
  if (r.hips) {
    r.hips.position.set(a * 0.025 * k, 0.88, -0.04);
    r.hips.rotation.set(0.08 * k, -a * 0.12 * k, a * 0.05 * k);
  }
  r.torso.rotation.set(0.28 + 0.16 * k + pitch * 0.18, a * 0.14 * k, -a * 0.04 * k);
  if (r.head) r.head.rotation.set(-0.22 - pitch * 0.18, s.look?.yaw ? clamp(s.look.yaw * 0.5, -0.6, 0.6) : 0, 0);
  r.skis.forEach((q, i) => {
    const d = i ? 1 : -1, first = w && (w.by > 0) === !!i;
    const turned = w ? w.by * ((first ? w.a : w.b) - w.a * 0.4 - w.b * 0.6) : 0;
    q.position.set(d * 0.165, d * 0.165 * roll + (w ? Math.sin(Math.PI * (first ? w.a : w.b)) * 0.3 : 0), a * d * 0.32 * k + (s.first ? 0.75 : 0));
    q.rotation.set(0, turned, 0);
    if (q.userData.shin) q.userData.shin.rotation.x = Math.max(0, a * d * 0.28 * k);
  });
  r.thighs.forEach((q, i) => {
    const d = i ? 1 : -1;
    q.rotation.set(-0.22 - a * d * 0.34 * k - Math.max(0, c * d) * 0.08 * k, 0, 0);
  });
  r.arms.forEach((q, i) => {
    const d = i ? 1 : -1;
    q.rotation.set(-0.36 + a * d * 0.52 * k, 0, d * 0.22);
    if (r.forearms?.[i]) r.forearms[i].rotation.set(-0.45 - Math.max(0, -a * d) * 0.35 * k, -d * 0.12, 0);
  });
  r.body.visible = r.blob.visible = !s.first;
}

// Sun-lit billowing volumetric powder spray shader (grows & softens with age, rotated organic clouds)
export function makeRealSprayMat(puff, u) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { map: { value: puff }, px: { value: 600 }, sun: { value: u.sunDir }, dusk: u.dusk, uFlat: u.flat, night: u.night, fogColor: u.haze, fogNear: { value: 90 }, fogFar: { value: 430 } },
    vertexShader: `attribute float life, maxLife, psize, rot;
      uniform float px, fogNear, fogFar;
      varying float vAge, vRot, vFog;
      void main(){
        if(life<=0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vAge=1.; vRot=0.; vFog=0.; return; }
        vAge=clamp(1.-life/max(.01,maxLife), 0., 1.);
        vRot=rot + vAge*1.5;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float dist=max(.3, -mv.z);
        float sz=psize*(.48 + vAge*1.95);
        gl_PointSize=clamp(px*sz/dist, 2., px*.16);
        vFog=smoothstep(fogNear, fogFar, dist);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sun, fogColor; uniform float dusk, uFlat, night;
      varying float vAge, vRot, vFog;
      void main(){
        vec2 uv=gl_PointCoord - .5;
        float c=cos(vRot), s=sin(vRot);
        vec2 ruv=vec2(c*uv.x - s*uv.y, s*uv.x + c*uv.y) + .5;
        vec4 tex=texture2D(map, ruv);
        if(tex.a < .02) discard;
        // Directional warm sunlight on upper-sun side + cool alpine sky shadow on underside
        float topLit=clamp(.58 - uv.y*.85 + uv.x*sun.x*.35, 0., 1.);
        vec3 litC=mix(vec3(1.,.99,.97), vec3(1.,.78,.60), dusk);
        vec3 shdC=mix(vec3(.68,.79,.94), vec3(.62,.54,.72), dusk);
        vec3 col=mix(shdC, litC, mix(topLit, .65, uFlat))*(1.-night*.78);
        col=mix(col, fogColor, vFog*.85);
        float fadeIn=smoothstep(0.,.08,vAge), fadeOut=1.-smoothstep(.28,1.,vAge);
        gl_FragColor=vec4(col, tex.a*fadeIn*fadeOut*.76*(1.-vFog*.65));
      }`,
  });
}

// Dramatic billowing sun-lit avalanche powder cloud shader
export function makeRealCloudMat(puff, u) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { map: { value: puff }, px: { value: 600 }, sun: { value: u.sunDir }, dusk: u.dusk, uFlat: u.flat, night: u.night, fogColor: u.haze, fogNear: { value: 90 }, fogFar: { value: 430 } },
    vertexShader: `attribute float cSeed;
      uniform float px, fogNear, fogFar;
      varying float vRot, vFog, vLayer;
      void main(){
        if(position.y < -9000.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vRot=0.; vFog=0.; vLayer=0.; return; }
        vRot=cSeed*6.283; vLayer=fract(cSeed*13.7);
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float dist=max(1.5, -mv.z);
        gl_PointSize=clamp(px*(10.5 + vLayer*7.5)/dist, 6., px*.48);
        vFog=smoothstep(fogNear, fogFar, dist);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sun, fogColor; uniform float dusk, uFlat, night;
      varying float vRot, vFog, vLayer;
      void main(){
        vec2 uv=gl_PointCoord - .5;
        float c=cos(vRot), s=sin(vRot);
        vec2 ruv=vec2(c*uv.x - s*uv.y, s*uv.x + c*uv.y) + .5;
        vec4 tex=texture2D(map, ruv);
        if(tex.a < .02) discard;
        float lit=clamp(.62 - uv.y*1.05 + uv.x*sun.x*.3, 0., 1.);
        vec3 topC=mix(vec3(.99,.99,1.), vec3(1.,.76,.58), dusk);
        vec3 botC=mix(vec3(.52,.64,.82), vec3(.48,.42,.60), dusk);
        vec3 col=mix(botC, topC, mix(lit, .58, uFlat))*(1.-night*.78);
        col=mix(col, fogColor, vFog*.82);
        gl_FragColor=vec4(col, tex.a*(.42 + .18*vLayer)*(1.-vFog*.6));
      }`,
  });
}

// Sculpted shaded ski track trench shader: recessed cool alpine-blue groove + soft sunlit outer rim
export function makeRealTrackMat(u) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    uniforms: { dusk: u.dusk, uFlat: u.flat, night: u.night, fogColor: u.haze, fogNear: { value: 90 }, fogFar: { value: 430 } },
    vertexShader: `varying vec2 vUv; varying float vFog;
      uniform float fogNear, fogFar;
      void main(){
        vUv=uv;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        vFog=smoothstep(fogNear, fogFar, -mv.z);
      }`,
    fragmentShader: `varying vec2 vUv; varying float vFog;
      uniform float dusk, uFlat, night; uniform vec3 fogColor;
      void main(){
        float x=vUv.x; // 0..1 across width of ski track
        float edgeFade=smoothstep(0.,.14,x)*(1.-smoothstep(.86,1.,x));
        float trough=smoothstep(.08,.40,x)*(1.-smoothstep(.58,.88,x));
        float rim=smoothstep(.60,.82,x)*(1.-smoothstep(.86,1.,x));
        vec3 shd=mix(vec3(.28,.43,.68), vec3(.36,.32,.52), dusk);
        vec3 hi=mix(vec3(1.,1.,1.), vec3(1.,.82,.68), dusk);
        vec3 col=mix(shd, hi, rim*.75)*(1.-night*.75);
        col=mix(col, fogColor, vFog*.9);
        float a=(trough*.72 + rim*.34)*edgeFade*(1.-uFlat*.48)*(1.-vFog*.85);
        gl_FragColor=vec4(col, a);
      }`,
  });
}

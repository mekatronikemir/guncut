// Deniz uses the same absolute-time controls as GunduzRig. Each shot owns its pose.
import * as T from '../three.module.js';
import { actionPose } from './humanActions.js';
import { GLTFLoader } from './vendor/three-addons.js';
import { resolveAssetUrl } from './cinema/assetPaths.js';
import { createPbrMaterial } from './cinema/pbrTextures.js';

const V = T.Vector3;
const up = new V(0, 1, 0);
const { sin, cos, exp, abs, PI } = Math;
const heads = new Map();

function add(parent, node, x = 0, y = 0, z = 0) {
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}
function mesh(parent, geo, mat, ...xyz) {
  const m = add(parent, new T.Mesh(geo, mat), ...xyz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function oval(parent, mat, x, y, z, w, h, d) {
  const m = mesh(parent, new T.SphereGeometry(1, 24, 16), mat, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const solid = (color, roughness = 0.58) => new T.MeshStandardMaterial({ color, roughness });

// Elliptical loft with tailored cross-sections [height, half-width, half-depth].
function loft(parent, mat, profile) {
  const pos = [], uv = [], indices = [];
  const segments = 40;
  profile.forEach(([y, w, d], row) => {
    for (let i = 0; i <= segments; i++) {
      const a = 2 * PI * i / segments;
      const fold = 1 + 0.027 * sin(13 * a + 4 * y) * cos(8 * y) + 0.014 * sin(37*y + 6*a);
      pos.push(w * sin(a) * fold, y, d * cos(a) * fold);
      uv.push(i / segments, y);
      const n = pos.length / 3 - 1, prev = n - segments - 1;
      if (row && i) indices.push(prev - 1, prev, n, prev - 1, n, n - 1);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat);
}

function align(m, a, b) {
  const delta = b.clone().sub(a);
  m.position.copy(a);
  m.scale.y = delta.length();
  m.quaternion.setFromUnitVectors(up, delta.normalize());
}

async function loadHead() {
  const url = resolveAssetUrl('models/deniz/base.glb');
  if (!heads.has(url)) {
    heads.set(url, Promise.all([
      new GLTFLoader().loadAsync(url),
      new T.TextureLoader().loadAsync(resolveAssetUrl('models/deniz/skin.jpg')),
    ]).then(([gltf, map]) => {
      map.colorSpace = T.SRGBColorSpace;
      map.flipY = true;
      let geo;
      gltf.scene.traverse(o => { if (o.isMesh) geo = o.geometry.clone(); });
      const p = geo.attributes.position;
      const colors = [], jaw = [], smile = [], brows = [];
      // Scan coordinates. Narrow the temples, broaden the jaw and taper the neck.
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i) + 0.085, y = p.getY(i), z = p.getZ(i);
        x *= 0.96 + 0.12 * exp(-y * y * 2);
        // Blend the bottom of the scan into a short neck inside the collar.
        if (y < -0.75) {
          const blend = T.MathUtils.smoothstep(-y,0.75,1.6);
          const scale = Math.min(1, 1.04 / Math.hypot(x,z));
          x *= 1-blend*(1-scale);
          z *= 1-blend*(1-scale);
          y = -0.75 + (y+0.75)*0.49;
        }
        if (y > 2) y = 2 + (y - 2) * 0.91;
        z -= 0.15 * Math.max(0, z - 2);
        p.setXYZ(i, x, y, z);
        const hairline = 1.28 + 1.41 * Math.tanh(z * 1.5) + 0.1 * sin(5 * x);
        const hair = T.MathUtils.smoothstep(y - hairline, -0.05, 0.13);
        const beard = y < 0.81 && z > 0.88
          ? T.MathUtils.smoothstep(abs(x) - y * 0.9, 0.19, 0.7) * 0.77 : 0;
        const tint = (1 - beard) * (1 - hair * (0.93 + 0.043 * sin(i * 173)));
        colors.push(tint, tint * 0.92, tint * 0.85);
        const front = T.MathUtils.smoothstep(z, 1.1, 1.95);
        const open = front * (1 - T.MathUtils.smoothstep(y, 0.41, 0.55));
        jaw.push(0, -open * 0.22, -open * 0.065);
        const corner = front * exp(-14 * ((abs(x) - 0.45) ** 2 + (y - 0.39) ** 2));
        smile.push(x * corner * 0.17, corner * 0.12, 0);
        brows.push(0, front * 0.12 * exp(-28 * (y - 2.03) ** 2), 0);
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.morphTargetsRelative = true;
      geo.morphAttributes.position = [jaw, smile, brows].map(a => new T.Float32BufferAttribute(a, 3));
      geo.computeVertexNormals();
      // Seeded short strands follow the scalp, sharing geometry across shots.
      const strands = [], shades = [];
      const normal = geo.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        if (colors[i*3] > 0.31 || p.getY(i) < 0.24 || (p.getY(i) < 2.1 && p.getZ(i) > -0.5)) continue;
        const base = new V().fromBufferAttribute(p,i);
        const n = new V().fromBufferAttribute(normal,i);
        const tangent = new V(0.7,0.24,-0.54).projectOnPlane(n).normalize();
        const across = new V().crossVectors(n,tangent);
        for (let j = 0; j < 76; j++) {
          const seed = i * 39 + j;
          const start = base.clone().addScaledVector(tangent,0.092*sin(seed*31))
            .addScaledVector(across,0.086*cos(seed*732));
          const end = start.clone().addScaledVector(n,0.035 + 0.015*sin(seed))
            .addScaledVector(tangent,0.072 + 0.035*cos(seed));
          strands.push(...start.toArray(),...end.toArray());
          const v = 0.014 + 0.009*sin(seed*63);
          shades.push(v,v*0.68,v*0.46,v*2,v*1.4,v);
        }
      }
      const hair = new T.BufferGeometry();
      hair.setAttribute('position',new T.Float32BufferAttribute(strands,3));
      hair.setAttribute('color',new T.Float32BufferAttribute(shades,3));
      return { geo, map, hair };
    }));
  }
  return heads.get(url);
}

// A deterministic fibre pattern modulates the albedo over the PBR normals.
const fabrics = new Map();
function grain(leather) {
  if (fabrics.has(leather)) return fabrics.get(leather);
  const size = 512;
  const rgb = new Uint8Array(size*size*4);
  let seed=1207;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const wear=leather ? sin(x*0.07+2*sin(y*0.028))*6+cos(y*0.1+x*0.04)*7 :
      13*cos(x*PI/2)*sin(y*PI/2)+7*cos((x+y)*PI/4);
    const brightness=218+wear+(seed/4294967296-0.5)*31;
    rgb.set([brightness,brightness,brightness,255],(y*size+x)*4);
  }
  const map=new T.DataTexture(rgb,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.repeat.set(leather?1:2,1);
  map.needsUpdate=true;
  fabrics.set(leather,map);
  return map;
}

// Cloth, stitching and rivets are attached to the torso rather than the scene.
function addWorkApron(body,color) {
  const hide = createPbrMaterial('dark_leather', {
    useDiffuseMap:false, color:color??0x773c21, repeat:[2,2], normalScale:0.55, roughness:0.72,
  });
  hide.side=T.DoubleSide;
  hide.map=grain(true);
  const thread = solid(0xc4945f);
  const brass = new T.MeshStandardMaterial({ color:0xdca360, metalness:0.79, roughness:0.3 });
  const depth = (x,y) => 0.157 - 0.55*(x*x) - 0.28*Math.max(0,y-0.46) + 0.002*sin(x*89+y*17);
  function panel(bottom,top,w0,w1,offset) {
    const g = new T.PlaneGeometry(1,1,36,28);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const u=p.getY(i)+0.5, y=bottom+(top-bottom)*u;
      const x=p.getX(i)*2*(w0+(w1-w0)*u);
      p.setXYZ(i,x,y,depth(x,y)+offset);
    }
    g.computeVertexNormals();
    mesh(body,g,hide);
    const line=[];
    for(let side of [-1,1]) for(let i=0;i<44;i++) {
      for(let v of [i,i+0.61]) {
        const u=v/44, x=side*(w0+(w1-w0)*u-0.005), y=bottom+(top-bottom)*u;
        line.push(x,y,depth(x,y)+offset+0.0016);
      }
    }
    const seam=new T.BufferGeometry();
    seam.setAttribute('position',new T.Float32BufferAttribute(line,3));
    body.add(new T.LineSegments(seam,new T.LineBasicMaterial({color:0xe7c491})));
  }
  panel(-0.21,0.026,0.21,0.182,0);
  panel(0.025,0.5,0.182,0.106,0);
  panel(0.28,0.395,0.086,0.087,0.009);
  mesh(body,new T.BoxGeometry(0.173,0.004,0.004),thread,0,0.395,0.166);
  for(const side of [-1,1]){
    const strap = mesh(body,new T.BoxGeometry(0.028,0.19,0.012),hide,side*0.105,0.547,0.115);
    strap.rotation.x=-0.55;
    strap.rotation.z=-side*0.25;
    for(const [x,y] of [[0.088,0.476],[0.072,0.378]]) {
      oval(body,brass,side*x,y,depth(x,y)+(y<0.4?0.009:0.015),0.006,0.006,0.0035);
    }
    const buckle=mesh(body,new T.TorusGeometry(0.017,0.003,8,28),brass,side*0.101,0.533,0.134);
    buckle.scale.y=0.72;
  }
  for(let j=0;j<2;j++) {
    const pencil=mesh(body,new T.CylinderGeometry(0.004,0.004,0.07,12),j?thread:brass,0.034+j*0.016,0.42,0.159);
    pencil.rotation.z=-0.09-j*0.06;
  }
}

export class HumanActorRig {
  constructor({actorPreset, outfit=actorPreset, shirtColor, appearance:a={}} = {}) {
    this.root = new T.Group();
    this.root.scale.setScalar(a.heightScale ?? 1);
    this.root.userData.rcRig = this;
    this.body = add(this.root, new T.Group());
    this.head = add(this.body, new T.Group(), 0, 0.69, 0.035);
    const artisan = outfit === "artisan";
    const cloth = createPbrMaterial('woven_fabric', {
      repeat: [4, 3], useDiffuseMap: false, color: a.shirtColor || shirtColor || ({waiter:0xfff8ea,chef:0xffffff,lab:0xf9ffff,office:0x98b3ce,student:0x415e88})[outfit] || (artisan ? 0x364e5c : 0x203538), sheen: 0.17, normalScale: 0.7,
    });
    cloth.map=grain(false);
    const trim = solid(0x142d32), pants = solid(a.pantsColor??0x22282f);
    const skin = new T.MeshPhysicalMaterial({color:a.skinTone??0xc1998c,roughness:0.57,sheen:0.08});
    const nail = solid(0xd9ab99);
    loft(this.body, cloth, [
      [-0.085, 0.18, 0.129], [-0.043, 0.179, 0.127], [0, 0.187, 0.134], [0.07, 0.166, 0.123],
      [0.13, 0.174, 0.128], [0.17, 0.165, 0.122], [0.32, 0.179, 0.139],
      [0.45, 0.207, 0.145], [0.535, 0.206, 0.119], [0.574, 0.204, 0.101],
      [0.61, 0.148, 0.087], [0.64, 0.085, 0.081], [0.64, 0, 0],
    ]);
    loft(this.body, trim, [[0.59,0.106,0.099],[0.664,0.087,0.086],[0.667,0.068,0.072]]);
    mesh(this.body, new T.CylinderGeometry(0.062,0.075,0.146,36),skin,0,0.69,0.01);
    loft(this.body,trim,[[-0.087,0.183,0.131],[-0.055,0.184,0.132]]);
    this.pelvis = loft(this.body,pants,[[-0.17,0,0],[-0.15,0.14,0.105],[-0.10,0.181,0.133],[-0.06,0.178,0.128]]);
    this.pelvis.name = 'pelvis';
    const zip = mesh(this.body, new T.BoxGeometry(0.012,0.224,0.006),trim,0,0.535,0.121);
    zip.rotation.x = -0.26;
    mesh(this.body, new T.BoxGeometry(0.012,0.025,0.005),solid(0xc5a16a,0.25),0,0.615,0.106);
    if (artisan) addWorkApron(this.body,a.apronColor);
    if (outfit==='waiter'||outfit==='office') {
      loft(this.body,solid(0x191921),[[0,.194,.146],[.22,.19,.146],[.44,.218,.164],[.54,.216,.139],[.6,.16,.105]]);
      if(outfit==='waiter') {
        for(const d of [-1,1]) oval(this.body,trim,d*.037,.581,.121,.043,.027,.018);
        loft(this.body,solid(a.apronColor??0xfff5e3),[[-.21,.219,.189],[-.08,.211,.185],[.077,.20,.154]]);
      } else mesh(this.body,new T.BoxGeometry(.054,.32,.016),solid(0x732436),0,.45,.155);
    }
    if(outfit==='student') {
      oval(this.body,cloth,0,.566,-.095,.175,.111,.091);
      for(const d of [-1,1]) mesh(this.body,new T.CylinderGeometry(.004,.004,.18),nail,d*.047,.521,.145);
    }
    if(outfit==='chef'||outfit==='lab') {
      if(outfit==='lab') loft(this.body,cloth,[[-.23,.202,.157],[.14,.177,.131]]);
      for(const d of outfit==='chef'?[-1,1]:[0]) for(let i=0;i<5;i++)
        oval(this.body,trim,d*.072,.2+i*.078,.144,.009,.009,.009);
    }
    const frames = solid(0x29221b, 0.32);
    if(a.glasses!==false) {
    mesh(this.head, new T.BoxGeometry(0.4,0.044,0.044), frames,0,1.71,2.245);
    for (const side of [-1,1]) {
      const rim = mesh(this.head, new T.TorusGeometry(0.505,0.032,8,56),frames,side*0.68,1.61,2.16);
      rim.scale.y = 0.81;
      rim.rotation.y = side*0.14;
      const lens = mesh(this.head,new T.CircleGeometry(0.485,48),new T.MeshPhysicalMaterial({
        color:0xc7dded,transparent:true,opacity:0.074,depthWrite:false,roughness:0.08,clearcoat:1,
      }),side*0.68,1.61,2.16);
      lens.scale.y=0.81;
      lens.rotation.y=side*0.14;
      lens.castShadow=false;
      const temple = mesh(this.head,new T.BoxGeometry(0.055,0.081,1.89),frames,1.384*side,1.725,1.16);
      temple.rotation.y = -side*0.196;
    }
    }
    this.legs = [];
    this.arms = [];
    this.eyes = [];
    this.head.scale.setScalar(0.054);
    this.root.userData.rigReady = loadHead().then(({ geo, map, hair }) => {
      this.head.add(new T.LineSegments(hair,new T.LineBasicMaterial({color:a.hairColor??0xffffff, vertexColors: !a.hairColor })));
      this.face = mesh(this.head, geo, new T.MeshStandardMaterial({
        map, color:a.skinTone ? new T.Color(a.skinTone).multiplyScalar(1.9) : 0xffffff, vertexColors: true, roughness: 0.61, bumpMap: map, bumpScale: 0.002,
      }));
    });
    this.mouth = oval(this.head, solid(0x3c1716), 0,0.474,2.204,0.347,0.01,0.059);
    for (const side of [-1, 1]) {
      const eye = add(this.head, new T.Group(), side * 0.69, 1.619, side < 0 ? 1.943 : 1.94);
      eye.rotation.y = side * 0.27;
      oval(eye, solid(0xc7aea2,0.32),0,0,0,0.285,0.098,0.088);
      const iris = oval(eye, solid(0x36261d,0.17),0,0,0.069,0.108,0.095,0.03);
      const pupil=oval(eye,solid(0x16100b,0.2),0,0,0.095,0.055,0.056,0.013);
      oval(eye, solid(0xfff5df),-0.032,0.036,0.101,0.014,0.013,0.009);
      const lid = solid(0x986354);
      for (const dir of [-1,1]) {
        const points = [];
        for (let i = -10; i <= 10; i++) {
          const u = i / 10;
          points.push(new V(u*0.287,dir*(1-u*u)*0.085,0.032+0.033*(1-u*u)));
        }
        mesh(eye, new T.TubeGeometry(new T.CatmullRomCurve3(points),20,dir > 0 ? 0.023 : 0.015,6),lid);
      }
      const brow = new T.CatmullRomCurve3([
        new V(0.32*side,1.98,2.085),new V(0.74*side,2.05,1.956),new V(1.12*side,1.975,1.61),
      ]);
      mesh(this.head,new T.TubeGeometry(brow,12,0.033,6),frames);
      this.eyes.push({eye,iris,pupil});
      const thigh = loft(this.body, pants, [[0,0.094,0.102],[0.54,0.09,0.088],[1,0.067,0.065]]);
      const shin = loft(this.body, pants, [[0,0.067,0.066],[0.36,0.077,0.074],[1,0.051,0.055]]);
      const shoe = add(this.body,new T.Group());
      oval(shoe,trim,0,0,0,0.069,0.056,0.145);
      oval(shoe,pants,0,-0.043,0,0.072,0.02,0.15);
      for(let l=0;l<4;l++) mesh(shoe,new T.CapsuleGeometry(0.0028,0.065,3,6),solid(0x8f8674),0,0.052-l*0.002,0.009+l*0.015).rotation.z=PI/2;
      const joint = oval(this.body,pants,0,0,0,0.068,0.071,0.067);
      this.legs.push({ side, thigh, shin, shoe, joint });
      oval(this.body,cloth,side*0.19,0.52,0,0.099,0.091,0.104).name = 'deltoid';
      const sleeve = loft(this.body, cloth, [[-0.19,0,0],[-0.16,0.047,0.046],[-0.09,0.069,0.065],[0,0.087,0.091],[0.5,0.071,0.072],[1.05,0.058,0.06]]);
      const forearm = loft(this.body, cloth, [[-0.08,0.041,0.041],[0,0.062,0.064],[0.33,0.065,0.065],[0.74,0.05,0.052],[0.79,0.055,0.055],[0.84,0.047,0.047],[0.87,0.051,0.051],[0.9,0.043,0.046],[1,0.038,0.039]]);
      for (const y of [0.72,0.765,0.82,0.875]) {
        const crease = mesh(forearm,new T.TorusGeometry(0.053-(y-0.72)*0.036,0.0045,6,36),cloth,0,y,0);
        crease.rotation.x=PI/2+0.18*cos(y*120);
      }
      const elbow = oval(this.body, cloth,0,0,0,0.062,0.062,0.062);
      const hand = add(this.body, new T.Group());
      oval(hand,skin,0,0,0.043,0.043,0.021,0.057);
      // Overlap the palm and two tapered phalanges so fingers stay joined in a curl.
      const fingers = [];
      for (let i = 0; i < 4; i++) {
        const finger = add(hand,new T.Group(),side * (i - 1.5) * 0.02,0,0.079);
        const length = [0.075,0.081,0.073,0.061][i];
        finger.rotation.y = side * (i-1.5) * 0.052;
        const segment = mesh(finger,new T.CapsuleGeometry(0.0098,length*0.45,4,10),skin,0,0,length*0.2);
        segment.rotation.x = PI/2;
        const tip = add(finger,new T.Group(),0,0,length*0.43);
        const digit = mesh(tip,new T.CapsuleGeometry(0.0087,length*0.4,4,10),skin,0,0,length*0.2);
        digit.rotation.x = PI/2;
        oval(tip,nail,0,0.008,length*0.355,0.0058,0.0015,0.0068);
        finger.userData.tip = tip;
        fingers.push(finger);
      }
      const thumb = oval(hand,skin,-side*0.043,0.019,0.035,0.016,0.017,0.045);
      thumb.rotation.y = -side * 0.55;
      const cuff = mesh(hand,new T.CylinderGeometry(0.041,0.042,0.041,28),trim,0,0,-0.012);
      cuff.rotation.x = PI/2;
      const phone = mesh(hand,new T.BoxGeometry(0.076,0.155,0.012),pants,0,0.065,0.09);
      const pen = mesh(hand,new T.CylinderGeometry(0.005,0.004,0.145,12),trim,0,0.031,0.094);
      phone.visible = pen.visible = false;
      const socket = add(hand,new T.Group(),0,0,.075);
      socket.name = side<0?'rightHandSocket':'leftHandSocket';
      this[socket.name]=socket;
      this.arms.push({ phone, pen, side, sleeve, forearm, elbow, hand, fingers, thumb });
    }
  }

  getFramingAnchorsWorld() {
    return {
      topPos: this.head.localToWorld(new V(0, 3.95, 0)),
      headCenterPos: this.head.localToWorld(new V(0, 1.6, 0)),
      sideRadius: 0.112,
    };
  }

  setExpression(value) { this.expression = value; }

  applySeatedNarrator(t, p) {
    const action=p.action || (p.gesture==='operate'?'operate_gears':null);
    const pose=actionPose(action,t,p.actionTarget);
    const working=!!pose;
    const walking = pose ? pose.walk : p.poseMode === 'walk';
    const seated = pose ? pose.seated : !walking && (p.poseMode === 'seated' || (p.poseMode !== 'standing' && p.deskTopY != null));
    this.body.position.z=pose?.advance??0;
    const step = t*5.7 + p.seed;
    const phase = t * 3.2 + p.seed;
    const beat = sin(phase) * p.energy;
    const g = p.gesture;
    const hip = seated ? 0.56 : 0.94;
    this.body.position.y = hip + (walking ? 0.023*Math.cos(2*step) : 0.002*sin(2*t));
    this.body.rotation.y = walking ? 0.061*sin(step) : working ? -0.045+0.056*sin(1.26*t) : 0;
    this.body.rotation.x = pose?.lean??0;
    this.head.rotation.set(
      p.lookPitch + (pose?.pitch??0) + 0.024 * beat + (g === 'chin_think' ? 0.11 : 0),
      p.lookYaw + (pose?.yaw??0) + 0.055 * sin(phase * 0.42), 0.025 * cos(phase * 0.55)
    );
    const speech = p.speaking ? p.mouthOpen ?? 0.48 + 0.32 * sin(19*t) + 0.19 * sin(31*t) : 0;
    const surprise = ['surprised','shock','idea','panic'].includes(this.expression);
    const smile = ['happy','victory','smile'].includes(this.expression);
    const sad = this.expression === 'sad';
    const focused = ['focused','thinking','glow_focus'].includes(this.expression);
    const open = surprise ? 0.8 : speech;
    if (this.face) this.face.morphTargetInfluences.splice(0,3,open,smile ? 1 : sad ? -0.85 : 0,surprise ? 1 : focused ? -0.48 : 0.2 * beat);
    this.mouth.scale.y = 0.003 + 0.069 * open;
    this.mouth.position.y = 0.474 - 0.083 * open;
    for (const { eye, iris, pupil } of this.eyes) {
      eye.scale.y = (1 - 0.98 * Math.max(0,cos(phase * 0.6)) ** 180) * (focused ? 0.67 : smile ? 0.91 : 1);
      iris.position.x = 0.016 * sin(phase * 0.62) + 0.055 * Math.sin(p.lookYaw);
      iris.position.y = working ? -0.021 : 0;
      pupil.position.set(iris.position.x,iris.position.y,0.095);
    }
    for (const { side, thigh, shin, shoe, joint } of this.legs) {
      const knee = new V(0.115 * side, seated ? -0.038 : -0.43, seated ? 0.42 : 0.025);
      const ankle = new V(side * 0.13, 0.08 - hip, seated ? 0.38 : 0);
      if (walking) {
        const swing=Number(walking)*side*sin(step);
        ankle.z=0.27*swing;
        ankle.y+=Number(walking)*0.11*Math.max(0,side*cos(step));
        knee.z=0.13+0.135*swing;
        knee.y+=Number(walking)*0.062*Math.max(0,side*cos(step));
      }
      align(thigh,new V(0.085*side,0,0),knee);
      joint.position.copy(knee);
      align(shin,knee,ankle);
      shoe.position.copy(ankle).add(new V(0,-0.017,0.05));
    }
    for (const {phone, pen, side, sleeve, forearm, elbow, hand, fingers, thumb} of this.arms) {
      const active = side === -1;
      phone.visible = active && (p.handProp === 'phone' || g === 'hold_phone');
      pen.visible = active && (p.handProp === 'pen' || g === 'hold_pen');
      const point = active && g === 'point_screen';
      const thumbUp = active && g === 'thumbs_up';
      const wave = active && g === 'wave';
      const raised = g === 'panic_head' || wave;
      const shoulder = new V(side*0.201,0.52,0);
      const bend = new V(side*0.248,0.342,0.148);
      const wrist = new V(side*0.153,0.383 + beat*side*0.042,0.39);
      if (g === 'desk_lean' || g === 'idle') wrist.set(side*0.16, seated ? 0.301 : 0.18, 0.38);
      if (g === 'open_hands') wrist.set(side*0.41,0.39 + beat*0.032,0.36);
      if (phone.visible) wrist.set(-0.14,0.51,0.36);
      if (pen.visible) wrist.set(-0.11,0.35,0.39);
      if (point) wrist.set(-0.36,0.58,0.36);
      if (thumbUp) wrist.set(-0.17,0.49,0.31);
      if (!active && seated && g === 'chin_think') wrist.set(.19,.282,.36);
      if (active && g === 'chin_think') wrist.set(-0.075,0.545,0.225);
      if (raised) {
        bend.set(side*0.32,0.49,0.16);
        wrist.set(side*(wave ? 0.3 + beat*0.054 : 0.145),0.73,0.14);
      }
      if (walking) wrist.set(side*0.22,0.025,-side*0.19*sin(step));
      const socket=active?this.rightHandSocket:this.leftHandSocket;
      const writing=active && ['study_write','waiter_write_order','carpentry_measure'].includes(action);
      const carrying=active && action==='waiter_serve';
      const mobile=active && action==='study_phone_distract';
      socket.position.set(0,0,.075);
      socket.rotation.set(0,0,0);
      if(writing) socket.position.set(.047,-.009,.091);
      if(carrying) socket.position.set(0,.032,.08);
      if(mobile) {
        // Grip the edge, keeping the palm behind the glass even at pickup.
        socket.position.set(.063,-.012,.093);
        socket.rotation.x=pose.tilt;
      }
      const gripRotation = new T.Quaternion();
      if (pose) {
        gripRotation.setFromEuler(new T.Euler(active&&!mobile?pose.tilt??0:0,0,active?pose.roll??0:0));
        wrist.fromArray(active?pose.right:pose.left);
        wrist.y-=this.body.position.y;
        if(!pose.wrist) wrist.sub(socket.position.clone().applyQuaternion(gripRotation));
        wrist.applyQuaternion(this.body.quaternion.clone().invert());
      }
      // Solve the elbow in the preferred bend plane instead of stretching
      // the upper arm as the hand moves. Relax the reach near the desk.
      const axis = wrist.clone().sub(shoulder);
      const reach = axis.length();
      axis.normalize();
      const pole = bend.clone().sub(shoulder).projectOnPlane(axis).normalize();
      const radius = Math.sqrt(Math.max(0,0.274 ** 2 - (reach/2) ** 2));
      bend.copy(shoulder).addScaledVector(axis,reach/2).addScaledVector(pole,radius);
      if (seated) bend.y = Math.max(bend.y, (p.actionTarget?.workSurface??p.deskTopY??.81) - hip + 0.064);
      align(sleeve,shoulder,bend);
      align(forearm,bend,wrist);
      elbow.position.copy(bend);
      hand.position.copy(wrist);
      hand.rotation.set(raised ? -1.5 : g === 'desk_lean' ? 0 : -0.235,
        point ? -0.72 : -side*0.86, g === 'open_hands' ? PI : side*0.54);
      if (active && g === 'chin_think') hand.rotation.set(-1.06,0.15,0.28);
      if (g === 'open_hands') hand.rotation.z = side * 2.48;
      if (working) hand.rotation.set(0.29,-side*0.74,side*0.18);
      if (walking) hand.rotation.set(1.48,0,side*0.16);
      if(pose&&!pose.wrist) hand.quaternion.copy(this.body.quaternion).invert().multiply(gripRotation);
      fingers.forEach((f,i) => {
        const closed = (working && !pose.typing && !carrying && (i>0||writing) && socket.children.length>0) || thumbUp || (point && i !== 0) || phone.visible || pen.visible;
        const flat = carrying || wave || point || g === 'desk_lean';
        f.rotation.x = pose?.typing ? .32+.21*sin(t*18+i*2+side) : closed ? 1.32 : flat ? 0.02 : 0.09 + i*0.065;
        f.userData.tip.rotation.x = closed ? 1.48 : flat ? 0.04 : 0.26 + 0.084*i;
      });
      thumb.rotation.x = thumbUp ? -1.4 : 0;
    }
  }
}

export { HumanActorRig as DenizRig };

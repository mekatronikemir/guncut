// Deniz uses the same absolute-time controls as GunduzRig. Each shot owns its pose.
import * as T from '../three.module.js';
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
      const fold = 1 + 0.016 * sin(13 * a + 4 * y) * cos(8 * y);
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
        if (y < -1) x *= Math.min(1, 1.13 / abs(x));
        if (y > 2) y = 2 + (y - 2) * 0.91;
        z -= 0.15 * Math.max(0, z - 2);
        p.setXYZ(i, x, y, z);
        const hairline = 1.35 + 1.44 * Math.tanh(z * 1.5) + 0.1 * sin(5 * x);
        const hair = T.MathUtils.smoothstep(y - hairline, -0.05, 0.13);
        const beard = y < 0.81 && z > 0.88
          ? T.MathUtils.smoothstep(abs(x) - y * 0.9, 0.19, 0.7) * 0.58 : 0;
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
        for (let j = 0; j < 38; j++) {
          const seed = i * 39 + j;
          const start = base.clone().addScaledVector(tangent,0.092*sin(seed*31))
            .addScaledVector(across,0.086*cos(seed*732));
          const end = start.clone().addScaledVector(n,0.045 + 0.018*sin(seed))
            .addScaledVector(tangent,0.072 + 0.035*cos(seed));
          strands.push(...start.toArray(),...end.toArray());
          const v = 0.021 + 0.013*sin(seed*63);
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

export class DenizRig {
  constructor() {
    this.root = new T.Group();
    this.root.userData.rcRig = this;
    this.body = add(this.root, new T.Group());
    this.head = add(this.body, new T.Group(), 0, 0.69, 0.035);
    const cloth = createPbrMaterial('woven_fabric', {
      repeat: [4, 3], useDiffuseMap: false, color: 0x203538, sheen: 0.12, normalScale: 0.7,
    });
    const trim = solid(0x142d32), pants = solid(0x22282f);
    const skin = solid(0xbf917c);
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
    const zip = mesh(this.body, new T.BoxGeometry(0.012,0.224,0.006),trim,0,0.535,0.121);
    zip.rotation.x = -0.26;
    mesh(this.body, new T.BoxGeometry(0.012,0.025,0.005),solid(0xc5a16a,0.25),0,0.615,0.106);
    const frames = solid(0x29221b, 0.32);
    mesh(this.head, new T.BoxGeometry(0.4,0.044,0.044), frames,0,1.71,2.245);
    for (const side of [-1,1]) {
      const rim = mesh(this.head, new T.TorusGeometry(0.505,0.032,8,56),frames,side*0.68,1.61,2.16);
      rim.scale.y = 0.81;
      rim.rotation.y = side*0.14;
      const temple = mesh(this.head,new T.BoxGeometry(0.055,0.081,1.89),frames,1.384*side,1.725,1.16);
      temple.rotation.y = -side*0.196;
    }
    this.legs = [];
    this.arms = [];
    this.eyes = [];
    this.head.scale.setScalar(0.054);
    this.root.userData.rigReady = loadHead().then(({ geo, map, hair }) => {
      this.head.add(new T.LineSegments(hair,new T.LineBasicMaterial({ vertexColors: true })));
      this.face = mesh(this.head, geo, new T.MeshStandardMaterial({
        map, vertexColors: true, roughness: 0.61, bumpMap: map, bumpScale: 0.002,
      }));
    });
    this.mouth = oval(this.head, solid(0x3c1716), 0,0.474,2.204,0.347,0.01,0.059);
    for (const side of [-1, 1]) {
      const eye = add(this.head, new T.Group(), side * 0.69, 1.619, side < 0 ? 1.943 : 1.94);
      eye.rotation.y = side * 0.27;
      oval(eye, solid(0xc7aea2,0.32),0,0,0,0.285,0.098,0.088);
      const iris = oval(eye, solid(0x36261d,0.17),0,0,0.069,0.108,0.095,0.03);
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
      this.eyes.push({ eye, iris });
      const thigh = loft(this.body, pants, [[0,0.094,0.102],[0.54,0.09,0.088],[1,0.067,0.065]]);
      const shin = loft(this.body, pants, [[0,0.067,0.066],[0.36,0.077,0.074],[1,0.051,0.055]]);
      const shoe = oval(this.body, trim,0,0,0,0.069,0.063,0.145);
      const joint = oval(this.body,pants,0,0,0,0.068,0.071,0.067);
      this.legs.push({ side, thigh, shin, shoe, joint });
      const sleeve = loft(this.body, cloth, [[-0.19,0,0],[-0.16,0.047,0.046],[-0.09,0.069,0.065],[0,0.076,0.077],[0.5,0.071,0.072],[1.05,0.058,0.06]]);
      const forearm = loft(this.body, cloth, [[-0.08,0.041,0.041],[0,0.062,0.064],[0.33,0.065,0.065],[0.74,0.05,0.052],[0.79,0.055,0.055],[0.84,0.047,0.047],[0.87,0.051,0.051],[0.9,0.043,0.046],[1,0.038,0.039]]);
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
    const seated = p.deskTopY != null;
    const phase = t * 3.2 + p.seed;
    const beat = sin(phase) * p.energy;
    const g = p.gesture;
    const hip = seated ? 0.56 : 0.94;
    this.body.position.y = hip;
    this.head.rotation.set(
      p.lookPitch + 0.024 * beat + (g === 'chin_think' ? 0.11 : 0),
      p.lookYaw + 0.055 * sin(phase * 0.42), 0.025 * cos(phase * 0.55)
    );
    const speech = p.speaking ? 0.48 + 0.32 * sin(19*t) + 0.19 * sin(31*t) : 0;
    const surprise = ['surprised','shock','idea','panic'].includes(this.expression);
    const smile = ['happy','victory','smile'].includes(this.expression);
    const sad = this.expression === 'sad';
    const focused = ['focused','thinking','glow_focus'].includes(this.expression);
    const open = surprise ? 0.8 : speech;
    if (this.face) this.face.morphTargetInfluences.splice(0,3,open,smile ? 1 : sad ? -0.85 : 0,surprise ? 1 : focused ? -0.48 : 0.2 * beat);
    this.mouth.scale.y = 0.003 + 0.069 * open;
    this.mouth.position.y = 0.474 - 0.083 * open;
    for (const { eye, iris } of this.eyes) {
      eye.scale.y = (1 - 0.98 * Math.max(0,cos(phase * 0.6)) ** 180) * (focused ? 0.67 : smile ? 0.91 : 1);
      iris.position.x = 0.016 * sin(phase * 0.62) + 0.055 * Math.sin(p.lookYaw);
    }
    for (const { side, thigh, shin, shoe, joint } of this.legs) {
      const knee = new V(0.115 * side, seated ? -0.038 : -0.43, seated ? 0.42 : 0.025);
      const ankle = new V(side * 0.13, 0.08 - hip, seated ? 0.38 : 0);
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
      if (active && g === 'chin_think') wrist.set(-0.05,0.57,0.178);
      if (raised) {
        bend.set(side*0.32,0.49,0.16);
        wrist.set(side*(wave ? 0.3 + beat*0.054 : 0.145),0.73,0.14);
      }
      // Solve the elbow in the preferred bend plane instead of stretching
      // the upper arm as the hand moves. Relax the reach near the desk.
      const axis = wrist.clone().sub(shoulder);
      const reach = axis.length();
      axis.normalize();
      const pole = bend.clone().sub(shoulder).projectOnPlane(axis).normalize();
      const radius = Math.sqrt(Math.max(0,0.274 ** 2 - (reach/2) ** 2));
      bend.copy(shoulder).addScaledVector(axis,reach/2).addScaledVector(pole,radius);
      if (seated) bend.y = Math.max(bend.y, p.deskTopY - hip + 0.064);
      align(sleeve,shoulder,bend);
      align(forearm,bend,wrist);
      elbow.position.copy(bend);
      hand.position.copy(wrist);
      hand.rotation.set(raised ? -1.5 : g === 'desk_lean' ? 0 : -0.235,
        point ? -0.72 : -side*0.86, g === 'open_hands' ? PI : side*0.54);
      if (active && g === 'chin_think') hand.rotation.set(-1.06,0.15,0.28);
      if (g === 'open_hands') hand.rotation.z = side * 2.48;
      fingers.forEach((f,i) => {
        const closed = thumbUp || (point && i !== 0) || phone.visible || pen.visible;
        const flat = wave || point || g === 'desk_lean';
        f.rotation.x = closed ? 1.32 : flat ? 0.02 : 0.09 + i*0.065;
        f.userData.tip.rotation.x = closed ? 1.48 : flat ? 0.04 : 0.26 + 0.084*i;
      });
      thumb.rotation.x = thumbUp ? -1.4 : 0;
    }
  }
}

import * as T from '../../three.module.js';
import { createBeveledBox } from './environments/realisticProps.js';

const tau = 2 * Math.PI;
const pitch = 1 / 300;
const ease = (t,a,b) => T.MathUtils.smoothstep(t,a,b);

// Time in seconds on the mechanism's own clock. The operator uses exactly
// these same coordinates, including when a shot is sought out of order.
export function gearPose(t) {
  const slide = ease(t,5.45,7.03);
  const lower = ease(t,8.4,10.25);
  const turn = tau * ease(t,0,5.2);
  const drive = Math.max(0,t-10.98) * 1.54;
  return {
    spacing: 0.10 + 0.06 * slide,
    lift: 0.215 * (1-lower),
    left: -turn - drive,
    right: turn + Math.PI/30 * (1-slide) - drive,
    middle: Math.PI/18 + drive * 30/18,
    approach: 1-ease(t,7.25,8.35),
    pickup: ease(t,6.48,7.25) * (1-ease(t,10.32,10.95)),
  };
}

function wheelGeometry(n) {
  const r = n*pitch;
  const shape = new T.Shape();
  for (let i=0;i<n;i++) {
    for (const [u,h] of [[-0.5,-2.4],[-0.34,-2.4],[-0.18,1.84],[0.18,1.84],[0.34,-2.4]]) {
      const a = tau*(i+u)/n;
      const radius = r+h*pitch;
      if (i===0 && u===-0.5) shape.moveTo(radius*Math.cos(a),radius*Math.sin(a)); else shape.lineTo(radius*Math.cos(a),radius*Math.sin(a));
    }
  }
  shape.closePath();
  for (let i=0;i<6;i++) {
    const a = tau*i/6;
    const hole = new T.Path();
    hole.absarc(r*0.56*Math.cos(a),r*0.56*Math.sin(a),r*0.183,0,tau,false);
    shape.holes.push(hole);
  }
  const geo = new T.ExtrudeGeometry(shape,{
    depth:0.014,bevelThickness:0.0008,bevelSize:0.00055,bevelSegments:2,curveSegments:16,
  });
  geo.center();
  return geo;
}

export class GearTrain {
  constructor() {
    this.root = new T.Group();
    const metal = (color,roughness=0.27) => new T.MeshStandardMaterial({color,roughness,metalness:0.84});
    const brass = metal(0xe8af50), steel = metal(0xb6c6ca), black = metal(0x223138,0.38);
    const red = new T.MeshStandardMaterial({color:0xdb3821,roughness:0.35});
    function part(parent,geo,mat,x,y,z) {
      const m = new T.Mesh(geo,mat);
      m.position.set(x,y,z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    const box = (w,h,d) => createBeveledBox(w,h,d,0.004);
    part(this.root,box(0.6,0.038,0.21),black,0,-0.151,-0.046);
    part(this.root,box(0.574,0.263,0.034),black,0,-0.002,-0.057);
    for(const y of [-0.116,0.111]) {
      part(this.root,box(0.56,0.004,0.004),brass,0,y,-0.039);
      for(const x of [-0.275,0.275]) part(this.root,new T.SphereGeometry(0.006,16,12),steel,x,y,-0.038);
    }
    part(this.root,box(0.42,0.023,0.013),steel,0,0,-0.04);
    const big = wheelGeometry(30);
    this.wheels = [30,18,30].map(n=>{
      const w = new T.Group();
      const r = pitch*n;
      this.root.add(w);
      part(w,n===30?big:wheelGeometry(n),n===30?brass:steel,0,0,0);
      for(const radius of [r*0.78,r*0.32]) {
        part(w,new T.TorusGeometry(radius,0.0011,8,80),black,0,0,0.0071);
      }
      part(w,new T.CylinderGeometry(0.016,0.016,0.063,40),black,0,0,-0.012).rotation.x=Math.PI/2;
      part(w,new T.CylinderGeometry(0.011,0.011,0.008,6),steel,0,0,0.022).rotation.x=Math.PI/2;
      part(w,box(0.016,0.002,0.001),black,0,0,0.026);
      part(w,box(0.012,r*0.5,0.004),red,0,r*0.54,0.01);
      return w;
    });
    this.update(0);
  }
  update(t) {
    const p = gearPose(t);
    const [a,b,c] = this.wheels;
    a.position.x = -p.spacing;
    c.position.x = p.spacing;
    b.visible = t >= 7.25;
    const approach = p.approach;
    b.position.x = approach * 0.272;
    b.position.y = p.lift - 0.13*approach;
    b.position.z = -0.13*approach;
    a.rotation.z=p.left;
    b.rotation.z=p.middle;
    c.rotation.z=p.right;
  }
}

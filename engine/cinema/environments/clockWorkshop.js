import * as T from '../../../three.module.js';
import { createPbrMaterial } from '../pbrTextures.js';
import { createDustMotes } from '../volumetrics.js';
import {
  createArchitecturalWindow, createBeveledBox, createBookRow, createCeramicMug,
  createRealisticPlant, createWarmDeskLamp,
} from './realisticProps.js';

export function buildClockWorkshop() {
  const group = new T.Group();
  function put(o,x,y,z) {
    o.position.set(x,y,z);
    group.add(o);
    return o;
  }
  const material = (color,metalness=0,roughness=0.48) => new T.MeshStandardMaterial({color,metalness,roughness});
  const gold = material(0xb8813c,0.78,0.28);
  const iron = material(0x252a2c,0.73);
  const ivory = material(0xe7d9ad);
  const timber = createPbrMaterial('walnut_wood',{repeat:[2,1],roughness:0.58});
  const oak = createPbrMaterial('oak_wood',{roughness:0.55});
  const plaster = createPbrMaterial('plaster_wall',{color:0x416561,repeat:[2,2]});
  const brick = createPbrMaterial('brick_wall',{repeat:[2,1]});
  const leather = createPbrMaterial('dark_leather',{color:0x9bcebc});
  function mesh(g,m,x,y,z) {
    const obj = put(new T.Mesh(g,m),x,y,z);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
  const box = (m,w,h,d,x,y,z) => mesh(createBeveledBox(w,h,d,0.006,2),m,x,y,z);
  const rod = (m,r,h,x,y,z) => mesh(new T.CylinderGeometry(r,r,h,24),m,x,y,z);
  const ring = (m,r,t,x,y,z) => mesh(new T.TorusGeometry(r,t,8,64),m,x,y,z);
  box(createPbrMaterial('wood_floor',{repeat:[4,4]}),7,0.1,7,0,-0.05,0);
  box(brick,6.4,3.6,0.14,0,1.8,-2.6);
  box(plaster,2.74,3.57,0.09,0,1.78,-2.47);
  box(timber,6.4,0.18,0.18,0,0.09,-2.45);
  box(timber,6.4,0.2,0.2,0,3.05,-2.43);
  // Work surface is at 1.00 m. The mechanism's axle sits 17 cm above it.
  box(timber,2.46,0.09,0.82,0,0.955,0.58);
  box(leather,1.29,0.005,0.61,0,1.002,0.57);
  box(gold,2.43,0.006,0.006,0,0.976,0.991);
  for(const s of [-1,1]) {
    box(timber,0.44,0.91,0.68,s*0.93,0.455,0.57);
    for(let j=0;j<5;j++) {
      box(oak,0.405,0.15,0.04,s*0.93,0.126+j*0.17,0.92);
      box(gold,0.14,0.023,0.042,s*0.93,0.13+j*0.17,0.95);
    }
    box(brick,0.1,3.7,6,s*3.1,1.83,0);
    const win = put(createArchitecturalWindow({width:1.93,height:2.34,lightIntensity:3.2,beamOpacity:0.062}),s*2.99,1.82,-0.9);
    win.rotation.y=-s*Math.PI/2;
    const x=s*1.42;
    for (const edge of [-1,1]) box(timber,0.065,2.88,0.48,x+edge*0.65,1.44,-2.05);
    for(let j=0;j<=5;j++) {
      const y=0.19+0.51*j;
      box(oak,1.32,0.051,0.5,x,y,-2.05);
      if(j===5) continue;
      if(j===3 && s===1) {
        put(createRealisticPlant(0.92),x,y+0.03,-1.96);
      } else if(j%2===0) {
        for(let k=-1;k<=1;k++) for(let row=0;row<2;row++){
          const cx=x+k*0.405, cy=y+0.14+row*0.216;
          box(timber,0.392,0.205,0.38,cx,cy,-2.03);
          box(gold,0.145,0.066,0.014,cx,cy,-1.83);
          box(ivory,0.122,0.042,0.013,cx,cy,-1.822);
          rod(iron,0.013,0.029,cx,cy-0.055,-1.82).rotation.x=Math.PI/2;
        }
      } else put(createBookRow({count:16,widthSpan:1.12,seed:7+j+s}),x,y+0.03,-2.02);
    }
    // Copper supply pipes, with unions and collars.
    rod(gold,0.024,3.2,s*0.72,1.6,-2.27);
    for (let k=0;k<6;k++) rod(iron,0.034,0.048,s*0.72,0.4+k*0.46,-2.27);
  }
  // Enamel workshop clock with raised indices, bezel and two hands.
  const cx=-0.32, cy=2.52;
  rod(iron,0.422,0.15,cx,cy,-2.29).rotation.x=Math.PI/2;
  rod(ivory,0.39,0.018,cx,cy,-2.2).rotation.x=Math.PI/2;
  ring(gold,0.394,0.024,cx,cy,-2.18);
  const majorTickGeo = new T.BoxGeometry(0.014, 0.06, 0.009);
  const minorTickGeo = new T.BoxGeometry(0.005, 0.016, 0.009);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30;
    const tick = put(new T.Mesh(i%5 ? minorTickGeo : majorTickGeo, iron), cx+0.34*Math.sin(a), cy+0.34*Math.cos(a), -2.185);
    tick.rotation.z = -a;
  }
  for(const [a,h] of [[-1,0.19],[1.15,0.293]]) {
    box(iron,0.018,h,0.012,cx+h/2*Math.sin(a),cy+h/2*Math.cos(a),-2.17).rotation.z=-a;
  }
  rod(gold,0.028,0.07,cx,cy,-2.17).rotation.x=Math.PI/2;
  put(createWarmDeskLamp({lightIntensity:1.8,shadeColor:0x143832}),-0.68,1,0.44);
  put(createCeramicMug(0x264947),0.61,1.006,0.46);
  for(let i=0;i<5;i++) {
    const x=0.34+0.038*i;
    rod(iron,0.004,0.155,x,1.014,0.625).rotation.x=Math.PI/2;
    rod(i%2?gold:timber,0.013,0.091,x,1.016,0.724).rotation.x=Math.PI/2;
    for(const z of [0.682,0.766]) rod(gold,0.014,0.006,x,1.016,z).rotation.x=Math.PI/2;
    ring(gold,0.019,0.003,-x,1.011,0.72+Math.sin(i*3)*0.052).rotation.x=Math.PI/2;
  }
  put(new T.HemisphereLight(0xffeed4,0x553925,0.35),0,2,0);
  const key=put(new T.SpotLight(0xffe1bb,21,8,0.69,0.6),-1.7,2.9,1.67);
  key.target=put(new T.Object3D(),0,1.26,0.34);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.normalBias=0.0015;
  key.shadow.bias=-0.00015;
  const edge=put(new T.RectAreaLight(0x9bceff,8.4,1.4,1.9),1.12,2.25,-0.98);
  edge.lookAt(0,1.48,0);
  const soft=put(new T.RectAreaLight(0xffe3bd,1.9,1.4,0.4),0.55,2.28,1.45);
  soft.lookAt(0,1.28,0.45);
  put(new T.PointLight(0xffa455,3.6,3.3),-0.54,2.8,-1.34);
  const dust=createDustMotes({count:125,bounds:[4,2,2],center:[0,1.7,-1],seed:71,size:8,opacity:0.22,color:0xffedd1});
  group.add(dust.points);
  return {group,hdri:'warm_interior',background:new T.Color(0x211811),fog:new T.FogExp2(0x352719,0.038)};
}

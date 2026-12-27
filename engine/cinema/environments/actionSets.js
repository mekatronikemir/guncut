import * as T from '../../../three.module.js';
import { createPbrMaterial } from '../pbrTextures.js';
import {
  createArchitecturalWindow,
  createBeveledBox,
  createWarmDeskLamp,
  createCinemaLaptop,
  createBookRow,
} from './realisticProps.js';
import { stages } from '../../actionCatalog.js';

function kit(group) {
  const mat = (color, metalness = 0) =>
    new T.MeshStandardMaterial({ color, metalness, roughness: metalness ? 0.29 : 0.62 });
  const wood = createPbrMaterial('oak_wood'),
    metal = mat(0xb7c4cf, 0.8),
    ink = mat(0x18242c),
    paper = mat(0xfff5de),
    brass = mat(0xc78639, 0.6),
    red = mat(0x993622);
  function put(obj, x = 0, y = 0, z = 0) {
    obj.position.set(x, y, z);
    group.add(obj);
    return obj;
  }
  function mesh(geo, m, ...pos) {
    const o = put(new T.Mesh(geo, m), ...pos);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  const box = (m, w, h, d, ...pos) =>
    mesh(createBeveledBox(w, h, d, Math.min(0.008, w / 5, h / 5, d / 5), 1), m, ...pos);
  const cyl = (m, r, h, ...pos) => mesh(new T.CylinderGeometry(r, r, h, 32), m, ...pos);
  const ring = (m, r, b, ...pos) => mesh(new T.TorusGeometry(r, b, 8, 32), m, ...pos);
  function cup(x, y, z) {
    cyl(paper, 0.068, 0.007, x, y, z);
    cyl(paper, 0.042, 0.075, x, y + 0.04, z);
    cyl(mat(0x472916), 0.038, 0.002, x, y + 0.078, z);
    ring(paper, 0.021, 0.006, x + 0.048, y + 0.044, z);
  }
  function chair(x, z, turn) {
    const g = put(new T.Group(), x, 0, z);
    g.rotation.y = turn;
    const seat = new T.Mesh(new T.CylinderGeometry(0.205, 0.21, 0.05, 32), wood);
    seat.position.y = 0.44;
    g.add(seat);
    for (const d of [-1, 1])
      for (const e of [-1, 1]) {
        const h = e === 1 ? 0.44 : 0.82;
        const leg = new T.Mesh(new T.CylinderGeometry(0.017, 0.014, h), wood);
        leg.position.set(d * 0.134, h / 2, e * 0.138);
        g.add(leg);
      }
    const back = new T.Mesh(new T.TorusGeometry(0.14, 0.018, 8, 32), wood);
    back.position.set(0, 0.79, -0.14);
    g.add(back);
  }
  return { mat, wood, metal, ink, paper, brass, red, put, box, cyl, ring, cup, chair };
}

export function actionProp(id, p = {}) {
  const g = new T.Group();
  g.name = id;
  g.userData.actionProp = true;
  const { mat, wood, metal, ink, paper, brass, red, put, box, cyl, ring, cup, chair } = kit(g);
  const updates = [];
  switch (id) {
    case 'tool_handsaw':
      box(wood, 0.034, 0.105, 0.104, 0, 0.008, 0);
      box(ink, 0.036, 0.058, 0.055, 0, 0.01, 0);
      box(metal, 0.005, 0.091, 0.42, 0, -0.009, 0.24);
      for (let i = 0; i < 36; i++)
        box(metal, 0.005, 0.01, 0.01, 0, -0.056, 0.039 + i * 0.0115).rotation.x = 0.78;
      break;
    case 'tool_hammer':
      box(wood, 0.033, 0.036, 0.31, 0, 0, 0.058);
      cyl(ink, 0.036, 0.153, 0, 0, 0.188);
      cyl(metal, 0.04, 0.021, 0, -0.075, 0.188);
      break;
    case 'tool_wood_plane':
      box(metal, 0.134, 0.044, 0.28, 0.04, -0.053, 0.074);
      for (let i = 0; i < 2; i++) cyl(wood, 0.032, 0.08, 0.08 * i, 0, 0.15 * i);
      break;
    case 'tool_ruler':
      box(brass, 0.4, 0.005, 0.037, -0.1, -0.019, 0);
      break;
    case 'tool_pen':
      cyl(ink, 0.006, 0.156, 0, 0, 0);
      cyl(brass, 0.007, 0.024, 0, 0.066, 0);
      break;
    case 'prop_wood_plank_hold':
      box(wood, 0.48, 0.045, 0.12, 0, 0, 0);
      break;
    case 'prop_wood_plank': {
      box(wood, 0.96, 0.065, 0.26, 0, -0.0325, 0);
      box(ink, 0.07, 0.158, 0.34, 0.41, -0.071, 0);
      cyl(metal, 0.016, 0.14, 0.41, 0.041, 0);
      if (p.action === 'carpentry_saw') {
        const line = box(ink, 0.006, 0.002, 0.26, -0.12, 0.001, 0);
        updates.push((t) => {
          line.scale.z = Math.min(1, t / 5);
          line.position.z = 0.13 * (line.scale.z - 1);
        });
      }
      if (p.action === 'carpentry_hammer') cyl(metal, 0.005, 0.018, -0.12, 0.009, 0.038);
      break;
    }
    case 'fx_sawdust':
      for (let i = 0; i < 38; i++) {
        const flake = box(wood, 0.005, 0.003, 0.014);
        updates.push((t) => {
          const u = (t * 2 + i * 0.618) % 1;
          flake.visible = Math.abs(Math.cos(t * (p.action === 'carpentry_plane' ? 5 : 8))) > 0.23;
          flake.position.set(0.13 * Math.sin(i * 32) * u, 0.15 * u - 0.71 * u * u, 0.11 + 0.23 * u);
          flake.rotation.x = u * 14 + i;
        });
      }
      break;
    case 'prop_serving_tray':
      cyl(metal, 0.213, 0.019, 0, 0, 0);
      ring(brass, 0.21, 0.009, 0, 0.012, 0).rotation.x = Math.PI / 2;
      cup(-0.083, 0.014, 0);
      cup(0.083, 0.014, 0);
      break;
    case 'prop_cafe_table_set':
      cyl(wood, 0.48, 0.056, 0, 0.782, 0);
      cyl(brass, 0.05, 0.77, 0, 0.385, 0);
      cyl(ink, 0.26, 0.036, 0, 0.018, 0);
      chair(-0.61, 0, 1.57);
      chair(0.61, 0, -1.57);
      cup(0.28, 0.815, 0);
      cup(-0.28, 0.815, 0);
      break;
    case 'prop_cup':
      cup(0, -0.04, 0);
      break;
    case 'prop_pitcher': {
      cyl(metal, 0.059, 0.145, 0, 0, 0);
      ring(ink, 0.042, 0.01, -0.065, 0, 0);
      if (p.action === 'barista_pour') {
        const stream = cyl(mat(0x583016), 0.005, 0.19, 0.061, -0.015, 0);
        updates.push((t) => {
          const angle = g.parent?.parent?.getWorldQuaternion(new T.Quaternion());
          if (!angle) return;
          stream.visible = Math.abs(angle.z) > 0.48;
          stream.quaternion.copy(angle).invert();
          stream.position
            .set(0.048, 0.061, 0)
            .add(new T.Vector3(0.019, -0.095, 0).applyQuaternion(stream.quaternion));
        });
      }
      break;
    }
    case 'prop_notepad_pen':
      box(red, 0.208, 0.022, 0.16, -0.045, 0, 0);
      box(paper, 0.2, 0.006, 0.15, -0.045, 0.012, 0);
      if (!p.held) put(actionProp('tool_pen'), 0.03, 0.022, 0).rotation.x = 1.57;
      break;
    case 'prop_smartphone': {
      box(ink, 0.084, 0.167, 0.013, 0, 0, 0);
      const screen = mat(0x2858af);
      screen.emissive.setHex(0x43baff);
      box(screen, 0.076, 0.153, 0.002, 0, 0, 0.007);
      for (let i = 0; i < 3; i++) box(paper, 0.057, 0.014, 0.001, 0, 0.051 - i * 0.021, 0.009);
      updates.push((t) => (screen.emissiveIntensity = 0.22 + 0.7 * Math.max(0, Math.cos(6 * t)) ** 6));
      break;
    }
    case 'prop_book': {
      box(red, 0.32, 0.03, 0.21, 0.12, 0, 0);
      box(paper, 0.31, 0.029, 0.201, 0.12, 0.011, 0);
      const page = put(new T.Group(), 0.12, 0.028, 0);
      const sheet = new T.Mesh(new T.BoxGeometry(0.15, 0.002, 0.2), paper);
      sheet.position.x = 0.075;
      page.add(sheet);
      updates.push((t) => (page.rotation.z = Math.PI * (0.5 - 0.5 * Math.cos(2 * t))));
      break;
    }
    case 'prop_study_desk_kit': {
      if (p.action === 'study_write') {
        for (let i = 0; i < 32; i++) {
          const mark = box(
            ink,
            0.004,
            0.001,
            0.006,
            -0.09 + i * 0.00375,
            0.014,
            0.41 + 0.011 * Math.cos((19 * i) / 16),
          );
          updates.push((t) => (mark.visible = t >= i / 16));
        }
      }
      if (p.action === 'type_laptop') {
        const laptop = put(createCinemaLaptop(), 0, 0, 0.51);
        laptop.rotation.y = Math.PI;
        laptop.scale.setScalar(0.76);
      } else if (p.action !== 'read_book') {
        box(ink, 0.387, 0.009, 0.28, 0, 0.005, 0.43);
        for (const d of [-1, 1]) {
          box(paper, 0.18, 0.006, 0.27, 0.093 * d, 0.01, 0.43);
          for (let i = 0; i < 12; i++)
            box(mat(0x9ca4b1), 0.155, 0.0005, 0.001, 0.093 * d, 0.013, 0.317 + 0.02 * i);
        }
      }
      for (let i = 0; i < 4; i++)
        box([red, ink, wood, paper][i], 0.24, 0.042, 0.32, 0.44, 0.021 + i * 0.043, 0.53).rotation.y =
          0.09 * i;
      cyl(brass, 0.051, 0.12, -0.46, 0.06, 0.55);
      for (let i = 0; i < 4; i++)
        put(actionProp('tool_pen'), -0.48 + 0.012 * i, 0.117, 0.55).rotation.z = 0.13 * i;
      cyl(ink, 0.072, 0.041, 0.45, 0.25, 0.5).rotation.x = 1.57;
      cyl(paper, 0.064, 0.042, 0.45, 0.25, 0.5).rotation.x = 1.57;
      box(ink, 0.005, 0.051, 0.003, 0.45, 0.274, 0.522);
      box(ink, 0.034, 0.005, 0.003, 0.465, 0.25, 0.522);
      if (p.action !== 'study_phone_distract')
        put(actionProp('prop_smartphone'), -0.24, 0.011, 0.44).rotation.x = -1.57;
      break;
    }
    default:
      throw Error('Unknown prop ' + id);
  }
  g.update = (t) => updates.forEach((fn) => fn(t));
  return g;
}

export function buildActionSet(id, p = {}) {
  if (!Object.hasOwn(stages, id)) return null;
  const group = new T.Group();
  const { mat, wood, metal, ink, paper, brass, red, put, box, cyl, chair } = kit(group);
  const shop = id === 'realistic_carpentry_shop',
    cafe = id === 'realistic_cafe_1927',
    study = id === 'realistic_study_room';
  const wall = createPbrMaterial(p.wall ?? (shop ? 'brick_wall' : 'plaster_wall'), {
    color: cafe ? 0x46655e : 0xe2d4bf,
  });
  box(wall, 10, 4, 0.12, 0, 2, -2.45);
  box(createPbrMaterial(p.floor ?? 'wood_floor'), 11, 0.1, 10, 0, -0.05, 0);
  for (let i = -4; i <= 4; i++) box(wood, 0.068, 3.4, 0.086, i, 1.7, -2.35);
  if (p.windowLight !== false)
    put(createArchitecturalWindow({ lightIntensity: p.windowLight ?? 3 }), -1.46, 1.79, -2.24);
  group.add(new T.HemisphereLight(0xfff4de, 0x9f8072, 1.16));
  const sun = put(new T.DirectionalLight(0xffdfba, 2.1), -3, 5, 3);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.006;
  const bulb = mat(0xffddad);
  bulb.emissive.setHex(0xffb55e);
  bulb.emissiveIntensity = 1.9;
  for (const x of [-1, 0, 1]) {
    cyl(brass, 0.009, 1, x, 2.97, -1.31);
    cyl(ink, 0.178, 0.104, x, 2.47, -1.31);
    cyl(bulb, 0.134, 0.082, x, 2.39, -1.31);
  }
  put(new T.PointLight(0xffc980, 4, 5), 0.71, 2.34, -0.6);
  const h = p.workSurface ?? (shop ? 1.04 : study ? 0.81 : 0.95);
  if (cafe) {
    for (const x of [-1.62, 1.62]) put(actionProp('prop_cafe_table_set'), x, 0, -0.82);
    put(actionProp('prop_cafe_table_set'), 0, 0, 0.75);
    box(wood, 5, 1, 0.55, 0, 0.5, -1.97);
    box(brass, 5.1, 0.045, 0.6, 0, 1, -1.97);
    box(metal, 1.12, 0.46, 0.42, 0.62, 1.25, -1.97);
    for (let i = 0; i < 7; i++) {
      cyl(brass, 0.055, 0.14, 0.19 + 0.14 * i, 1.2, -1.72);
      put(actionProp('prop_cup'), 0.19 + 0.14 * i, 1.53, -1.88);
    }
  } else if (p.table !== 'none') {
    const top = h - (shop ? 0.065 : 0);
    box(
      p.table === 'steel' || id === 'realistic_kitchen' ? metal : wood,
      1.94,
      0.075,
      0.68,
      0,
      top - 0.0375,
      0.56,
    );
    for (const x of [-0.82, 0.82]) for (const z of [0.31, 0.81]) box(wood, 0.09, top, 0.09, x, top / 2, z);
  }
  if (shop) {
    put(actionProp('prop_wood_plank', p), 0, h, 0.46);
    if (['carpentry_saw', 'carpentry_plane'].includes(p.action))
      put(actionProp('fx_sawdust', p), p.action === 'carpentry_saw' ? -0.12 : 0, h, 0.46);
    box(wood, 2.1, 1.18, 0.065, 0.47, 1.52, -2.16);
    for (let i = 0; i < 6; i++) {
      box(wood, 1.65, 0.093, 0.23, 0.8, 0.05 + i * 0.1, -1.97);
      const tool = put(
        actionProp(['tool_handsaw', 'tool_hammer', 'tool_ruler'][i % 3]),
        -0.33 + i * 0.32,
        1.74,
        -2.05,
      );
      tool.rotation.set(1.57, 0, 1.57);
    }
    for (let i = 0; i < 80; i++)
      box(wood, 0.014, 0.006, 0.04, Math.sin(i * 9), 0.006, 0.5 + 0.52 * Math.cos(i * 5)).rotation.y = i;
  } else if (study) {
    chair(0, -0.065, 0);
    put(actionProp('prop_study_desk_kit', p), 0, h, 0);
    put(createWarmDeskLamp({ lightIntensity: 0.52 }), -0.62, h, 0.59);
    box(wood, 1.7, 0.89, 0.06, 0.46, 1.55, -2.23);
    for (let i = 0; i < 6; i++)
      box(
        i % 2 ? paper : red,
        0.22,
        0.27,
        0.01,
        0.12 + (i % 3) * 0.35,
        1.36 + 0.35 * (i % 2),
        -2.19,
      ).rotation.z = 0.1 * i;
    put(createBookRow(), 0.53, 0.88, -2);
    box(wood, 2, 0.055, 0.36, 0.5, 0.85, -2);
  } else if (id === 'realistic_kitchen') {
    box(wood, 0.57, 0.034, 0.35, 0, h + 0.017, 0.51);
    for (const y of [1, 1.65]) {
      box(wood, 3, 0.05, 0.4, 0, y, -2.1);
      for (let i = 0; i < 10; i++)
        cyl(i % 2 ? paper : brass, 0.068, 0.196, i * 0.21 - 0.87, y + 0.125, -2.07);
    }
  }
  return { group, background: new T.Color(0x3c3026), fog: new T.FogExp2(0xcaa780, 0.042) };
}

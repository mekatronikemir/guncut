// engine/gunduz.js — Tam 3B Heykel İskeletli & Animasyonlu Ana Gündüz Karakteri (v4: Bug'sız 3B Sculta Heykel + Tam İskelet + 9 İfade + Lip-Sync + 3B Aksesuarlar)
// gunduz_3d.glb içindeki 11 gerçek 3B heykel parçasını (head_sculpt, nose, ear_l, ear_r, hair_sculpt, cap_crown,
// cap_board, tassel_cord/bead/skirt, robe_body) tam eklemli 3B iskelete böler:
//  - Tüm eski heykel bugları (saç yan zigzag dikişi, kahverengi kulak lekeleri, mavi püskül taşması,
//    alındaki çift bukle, burun kenar taşması, kep/püskül şeritleri) 360° tamamen giderilmiştir.
//  - Bağımsız hareketli 3B kafa, gövde, omuz/dirsek/el/parmaklar, salınan 3B püskül, 9 resmi ifade,
//    diş morph hedefi, kavisli 3B konuşan ağız (lip-sync), 3B el aksesuarları ve 3B fikir ampulü/kulaklık/? içerir.
// Yerel yön: +Z kameraya bakar; tüm sahneler, kameralar ve ShortDirector.guardCharacterFraming ile %100 uyumludur.

import * as THREE from '../three.module.js';
import { GLTFLoader, MeshoptDecoder } from './vendor/three-addons.js';
import {
  addToothFlattenMorph,
  create3DHeadAccessories,
  createSculptMouthOverlay,
  getOrBuildSculptFaceMaterial,
  getSharedSculptPartMaterials,
} from './cinema/gunduzSculptMaterials.js';

export const GUNDUZ_EXPRESSION_FILES = {
  default: 'default.png',
  happy: 'default.png',
  talking: 'default.png',
  focused: 'focused.png',
  glow_focus: 'glow_focus.png',
  idea: 'idea.png',
  sad: 'sad.png',
  smug: 'smug.png',
  thinking: 'thinking.png',
  victory: 'victory.png',
  panic: 'panic.png',
};

// 3B diş çıkıntısının korunduğu ifadeler (diğerlerinde morph ile pürüzsüz düzlenir)
const BUCK_TEETH_VISIBLE_EXPRS = new Set(['default', 'happy', 'talking', 'victory', 'smug']);

const SCULPT_SCALE = 0.60;
const NECK_Y_GLB = 0.44;

const _loadedImages = new Map();
const _loadedSculptTemplates = new Map();
const _sculptLoadPromises = new Map();
const _gltfLoader = new GLTFLoader();
if (MeshoptDecoder) _gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const _deskTmp = new THREE.Vector3();
const _deskCheckPoints = [
  ['elbow', new THREE.Vector3(0, 0, 0), 0.115],
  ['elbow', new THREE.Vector3(0, -0.22, 0), 0.125],
  ['hand', new THREE.Vector3(0, -0.075, 0.01), 0.095],
  ['hand', new THREE.Vector3(0, -0.175, 0.015), 0.045],
];
const _anchorScale = new THREE.Vector3();

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function loadSculptGlb(baseUrl) {
  const base = baseUrl.replace(/\/+$/, '');
  const url = `${base}/gunduz_3d.glb`;
  if (_loadedSculptTemplates.has(url)) {
    return Promise.resolve(_loadedSculptTemplates.get(url));
  }
  if (_sculptLoadPromises.has(url)) {
    return _sculptLoadPromises.get(url);
  }
  const p = new Promise((resolve) => {
    _gltfLoader.load(
      url,
      (gltf) => {
        _loadedSculptTemplates.set(url, gltf.scene);
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        console.error('gunduz_3d.glb yükleme hatası:', err);
        resolve(null);
      }
    );
  });
  _sculptLoadPromises.set(url, p);
  return p;
}

// =============================================================================
// 1. RESMİ İFADE KAPLAMALARI + 3B SCULTA HEYKEL ÖN-YÜKLEME
// =============================================================================

export async function preloadGunduzTextures(
  baseUrl = './assets/gunduz',
  expressions = ['default', 'focused', 'idea', 'thinking', 'victory', 'smug', 'sad', 'panic', 'glow_focus']
) {
  const uniqueFiles = new Set();
  for (const expr of expressions) {
    const f = GUNDUZ_EXPRESSION_FILES[expr] || GUNDUZ_EXPRESSION_FILES.default;
    uniqueFiles.add(f);
  }
  uniqueFiles.add('default.png');

  const base = baseUrl.replace(/\/+$/, '');
  const defaultKey = `${base}/default.png`;

  // Açılış hızı için önce SADECE default.png + 3B Sculta GLB yüklenir; diğer 8 ifade arka planda sessizce önbelleklenir!
  const [defImg] = await Promise.all([
    _loadedImages.has(defaultKey) ? Promise.resolve(_loadedImages.get(defaultKey)) : loadImage(defaultKey),
    loadSculptGlb(base),
  ]);
  if (defImg) {
    _loadedImages.set(defaultKey, defImg);
    getOrBuildSculptFaceMaterial(defaultKey, defImg, defImg, 'default.png');
  }

  // Deterministik HyperFrames render için tüm istenen ifade PNG'lerini Frame 0 öncesinde tam yükle ve önbellekle!
  const tasks = [];
  for (const file of uniqueFiles) {
    const key = `${base}/${file}`;
    if (!_loadedImages.has(key)) {
      tasks.push(
        loadImage(key).then((img) => {
          if (img) {
            _loadedImages.set(key, img);
            getOrBuildSculptFaceMaterial(key, img, defImg || img, file);
          }
        })
      );
    }
  }
  if (tasks.length > 0) await Promise.all(tasks);
}

// =============================================================================
// 2. 3B EL AKSESUARLARI VE EKLEMLİ KOLLAR
// =============================================================================

function createHandPropMesh(type) {
  const g = new THREE.Group();
  if (type === 'pen' || type === 'glow_pen') {
    const isGlow = type === 'glow_pen';
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.013, 0.24, 14),
      new THREE.MeshPhysicalMaterial({
        color: isGlow ? 0x38bdf8 : 0x2559a3,
        emissive: isGlow ? 0x0ea5e9 : 0x000000,
        emissiveIntensity: isGlow ? 1.6 : 0,
        roughness: 0.28,
        metalness: 0.45,
        clearcoat: 0.5,
      })
    );
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.09, 0.018),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 })
    );
    clip.position.set(0, 0.055, 0.014);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.013, 0.045, 12),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.82 })
    );
    tip.position.y = -0.14;
    tip.rotation.x = Math.PI;
    g.add(body, clip, tip);
    g.rotation.set(0.35, 0, -0.55);
    g.position.set(0.02, -0.02, 0.045);
  } else if (type === 'phone') {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.215, 0.018),
      new THREE.MeshPhysicalMaterial({ color: 0x161d29, roughness: 0.26, metalness: 0.72, clearcoat: 0.6 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.10, 0.195),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
        roughness: 0.12,
        metalness: 0.15,
      })
    );
    screen.position.z = 0.01;
    g.add(frame, screen);
    g.rotation.set(-0.2, -0.18, 0.08);
    g.position.set(0.01, 0.03, 0.04);
  } else if (type === 'flashlight') {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.018, 0.19, 14),
      new THREE.MeshStandardMaterial({ color: 0x2a3444, roughness: 0.35, metalness: 0.78 })
    );
    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.024, 0.045, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 })
    );
    head.position.y = 0.11;
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.03, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 2.6,
        roughness: 0.1,
      })
    );
    lens.rotation.x = -Math.PI / 2;
    lens.position.y = 0.134;
    g.add(tube, head, lens);
    g.rotation.set(Math.PI * 0.45, 0, 0);
    g.position.set(0, -0.02, 0.05);
  }
  return g;
}

function buildArticulatedArm(side, sleeveMat, furMat) {
  const s = side === 'left' ? -1 : 1;

  const shoulder = new THREE.Group();
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14), sleeveMat);
  shoulderCap.scale.set(1.0, 1.05, 0.92);
  shoulderCap.castShadow = true;
  shoulderCap.receiveShadow = true;
  shoulder.add(shoulderCap);

  const upperGeo = new THREE.CylinderGeometry(0.098, 0.11, 0.265, 18);
  upperGeo.translate(0, -0.132, 0);
  const upperSleeve = new THREE.Mesh(upperGeo, sleeveMat);
  upperSleeve.castShadow = true;
  upperSleeve.receiveShadow = true;
  shoulder.add(upperSleeve);

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.255, 0);
  shoulder.add(elbow);

  const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.102, 16, 12), sleeveMat);
  elbowCap.castShadow = true;
  elbow.add(elbowCap);

  const foreGeo = new THREE.CylinderGeometry(0.10, 0.124, 0.225, 20);
  foreGeo.translate(0, -0.112, 0);
  const foreSleeve = new THREE.Mesh(foreGeo, sleeveMat);
  foreSleeve.castShadow = true;
  foreSleeve.receiveShadow = true;
  elbow.add(foreSleeve);

  const cuffInner = new THREE.Mesh(
    new THREE.CircleGeometry(0.112, 18),
    new THREE.MeshStandardMaterial({ color: 0x0a1730, roughness: 0.92 })
  );
  cuffInner.rotation.x = Math.PI / 2;
  cuffInner.position.y = -0.224;
  elbow.add(cuffInner);

  const hand = new THREE.Group();
  hand.position.set(0, -0.23, 0.01);
  elbow.add(hand);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.062, 0.07, 16), furMat);
  wrist.position.y = -0.025;
  wrist.castShadow = true;
  hand.add(wrist);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.076, 18, 16), furMat);
  palm.scale.set(1.06, 1.12, 0.72);
  palm.position.set(0, -0.074, 0.01);
  palm.castShadow = true;
  palm.receiveShadow = true;
  hand.add(palm);

  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const fPivot = new THREE.Group();
    const fx = (i - 1.5) * 0.032 * s;
    fPivot.position.set(fx, -0.132, 0.015);
    const fLen = i === 1 || i === 2 ? 0.066 : 0.055;
    const fMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0165, fLen * 0.55, 6, 12), furMat);
    fMesh.position.y = -fLen * 0.44;
    fMesh.castShadow = true;
    fPivot.add(fMesh);
    hand.add(fPivot);
    fingers.push(fPivot);
  }

  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-s * 0.07, -0.066, 0.028);
  const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0185, 0.046, 6, 12), furMat);
  thumbMesh.position.set(-s * 0.018, -0.024, 0.012);
  thumbMesh.rotation.z = s * 0.52;
  thumbMesh.castShadow = true;
  thumbPivot.add(thumbMesh);
  hand.add(thumbPivot);

  const propAnchor = new THREE.Group();
  propAnchor.position.set(0, -0.092, 0.045);
  hand.add(propAnchor);

  const props = {
    pen: createHandPropMesh('pen'),
    glow_pen: createHandPropMesh('glow_pen'),
    phone: createHandPropMesh('phone'),
    flashlight: createHandPropMesh('flashlight'),
  };
  for (const p of Object.values(props)) {
    p.visible = false;
    propAnchor.add(p);
  }

  return { shoulder, elbow, hand, fingers, thumbPivot, propAnchor, props };
}

// =============================================================================
// 3. ANA SINIF: GunduzRig (v4 — İskeletli Tam 3B Sculta Heykel Gündüz!)
// =============================================================================

export class GunduzRig {
  constructor(opts = {}) {
    const {
      expression = 'default',
      assetsBaseUrl = './assets/gunduz',
      scale = 1.0,
    } = opts;

    this.assetsBaseUrl = assetsBaseUrl.replace(/\/+$/, '');
    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    this.root.userData.rcRig = this;

    const partMats = getSharedSculptPartMaterials();
    this._partMats = partMats;

    // 1. Pelvis / Oturma ve Gövde Kökü
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, 0.68, 0);
    this.root.add(this.pelvis);

    // 2. BAĞIMSIZ 3B GÖVDE (TORSO) — Sculta robe_body + tam boy alt cübbe uzantısı
    this.torsoGroup = new THREE.Group();
    this.pelvis.add(this.torsoGroup);

    // Alt cübbe uzantısı (masa arkasında veya sokakta tam gövde silueti sağlar; robe_body altına kusursuz oturur)
    const lowerGownProf = [
      new THREE.Vector2(0.0, -0.58),
      new THREE.Vector2(0.425, -0.58),
      new THREE.Vector2(0.415, -0.22),
      new THREE.Vector2(0.398, 0.16),
      new THREE.Vector2(0.34, 0.24),
      new THREE.Vector2(0.0, 0.24),
    ];
    const lowerGeo = new THREE.LatheGeometry(lowerGownProf, 36);
    lowerGeo.scale(1.0, 1.0, 0.635);
    this.lowerGownMesh = new THREE.Mesh(lowerGeo, partMats.robeLower);
    this.lowerGownMesh.castShadow = true;
    this.lowerGownMesh.receiveShadow = true;
    this.torsoGroup.add(this.lowerGownMesh);

    // 3B Boyun Bağlantısı (kafa eğildiğinde gövdeyle kesintisiz kürk bağlantısı — omuz/yaka içine temiz gizlenir)
    const neckGeo = new THREE.CylinderGeometry(0.115, 0.145, 0.14, 20);
    this.neckMesh = new THREE.Mesh(neckGeo, partMats.fur);
    this.neckMesh.position.set(0, 0.40, 0.01);
    this.neckMesh.castShadow = true;
    this.torsoGroup.add(this.neckMesh);

    // Sculta robe_body yuvası (y=0.44 boyun hizası -> local y=0.42'ye hizalanır)
    this.sculptTorsoHolder = new THREE.Group();
    this.sculptTorsoHolder.scale.setScalar(SCULPT_SCALE);
    this.sculptTorsoHolder.position.set(0, 0.42 - NECK_Y_GLB * SCULPT_SCALE, 0);
    this.torsoGroup.add(this.sculptTorsoHolder);

    // 3. BAĞIMSIZ 3B SOL VE SAĞ EKLEMLİ KOLLAR
    this.leftArm = buildArticulatedArm('left', partMats.sleeve, partMats.fur);
    this.leftArm.shoulder.position.set(-0.345, 0.315, 0.02);
    this.torsoGroup.add(this.leftArm.shoulder);

    this.rightArm = buildArticulatedArm('right', partMats.sleeve, partMats.fur);
    this.rightArm.shoulder.position.set(0.345, 0.315, 0.02);
    this.torsoGroup.add(this.rightArm.shoulder);

    // 4. BAĞIMSIZ 3B KAFA İSKELETİ (Boyun Pivotu -> Kafa Grubu -> 3B Sculta Parçaları + Salınan Püskül + 3B Aksesuarlar)
    this.neckPivot = new THREE.Group();
    this.neckPivot.position.set(0, 0.42, 0.02);
    this.torsoGroup.add(this.neckPivot);

    this.headGroup = new THREE.Group();
    this.neckPivot.add(this.headGroup);

    this.figureContainer = new THREE.Group();
    this.headGroup.add(this.figureContainer);

    this.sculptHeadHolder = new THREE.Group();
    this.sculptHeadHolder.scale.setScalar(SCULPT_SCALE);
    this.sculptHeadHolder.position.set(0, -NECK_Y_GLB * SCULPT_SCALE, 0);
    this.figureContainer.add(this.sculptHeadHolder);

    // Salınan 3B püskül pivotu (kep düğmesi noktası: [0, 1.87, 0.04] GLB uzayında)
    this.tasselPivot = new THREE.Group();
    this.tasselPivot.position.set(0, 1.87, 0.04);
    this.sculptHeadHolder.add(this.tasselPivot);

    // Gerçek 3B İfade Aksesuarları (Ampul, Kulaklık, Soru İşareti)
    this._accessories = create3DHeadAccessories();
    this.sculptHeadHolder.add(
      this._accessories.ideaBulb,
      this._accessories.headphones,
      this._accessories.questionMark
    );

    // "idea" ifadesinde kepteki 3B ampul gerçekten sıcak altın ışık yayar!
    this._ideaLight = new THREE.PointLight(0xffd060, 0, 3.4, 1.8);
    this._ideaLight.position.set(0, 1.12, 0.22);
    this.headGroup.add(this._ideaLight);

    // Karanlık dramatik sahnelerde dahi gözlerde nazik canlılık koruyan mikro dolgu
    this._catchLight = new THREE.PointLight(0xfff4e4, 0.16, 2.4, 2.0);
    this._catchLight.position.set(0.65, 0.95, 1.45);
    this.headGroup.add(this._catchLight);

    this._headSculptMesh = null;
    this._mouth = null;
    this.mouthMesh = null;
    this._sculptMounted = false;
    this._currentExpr = 'default';
    this._lastMouthOpen = 0;
    this._activeHandProp = 'none';
    this._activeHandSide = 'right';

    // Önbellekte hazırsa anında 3B heykeli kur, değilse asenkron yükleyip hemen bağla
    const glbUrl = `${this.assetsBaseUrl}/gunduz_3d.glb`;
    if (_loadedSculptTemplates.has(glbUrl)) {
      this._mountSculptTemplate(_loadedSculptTemplates.get(glbUrl));
    } else {
      loadSculptGlb(this.assetsBaseUrl).then((tpl) => {
        if (tpl) this._mountSculptTemplate(tpl);
      });
    }

    this.setExpression(expression);
  }

  _mountSculptTemplate(template) {
    if (this._sculptMounted) return;
    this._sculptMounted = true;

    const partMats = this._partMats;
    const headPartNames = new Set([
      'head_sculpt',
      'nose',
      'ear_l',
      'ear_r',
      'hair_sculpt',
      'cap_crown',
      'cap_board',
    ]);
    const tasselPartNames = new Set(['tassel_cord', 'tassel_bead', 'tassel_skirt']);

    template.traverse((child) => {
      if (!child.isMesh) return;
      const name = child.name || '';
      const geo = child.geometry.clone();

      if (name === 'robe_body') {
        const mesh = new THREE.Mesh(geo, partMats.robe);
        mesh.name = 'gunduz_robe_sculpt';
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.sculptTorsoHolder.add(mesh);
        return;
      }

      if (tasselPartNames.has(name)) {
        // Kep düğmesi pivotuna göre konumlandır -> kafa sallandıkça püskül fiziksel salınır!
        geo.translate(0, -1.87, -0.04);
        const mesh = new THREE.Mesh(geo, partMats.tassel);
        mesh.name = `gunduz_${name}`;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.tasselPivot.add(mesh);
        return;
      }

      if (!headPartNames.has(name)) return;

      let mat = partMats.ear;
      if (name === 'hair_sculpt') mat = partMats.hair;
      else if (name === 'nose') mat = partMats.nose;
      else if (name === 'ear_l' || name === 'ear_r') mat = partMats.ear;
      else if (name === 'cap_crown' || name === 'cap_board') mat = partMats.cap;
      else if (name === 'head_sculpt') {
        // 3B diş morph hedefini ekle + kavisli konuşma ağzını yüzeye 1:1 oturt!
        addToothFlattenMorph(geo);
        const defaultImg = _loadedImages.get(`${this.assetsBaseUrl}/default.png`) || null;
        const pack = getOrBuildSculptFaceMaterial(
          `${this.assetsBaseUrl}/default.png`,
          defaultImg,
          defaultImg,
          'default.png'
        );
        mat = pack.material;
      }

      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `gunduz_${name}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (name === 'head_sculpt') {
        mesh.updateMorphTargets();
        this._headSculptMesh = mesh;
        this._mouth = createSculptMouthOverlay(geo);
        this.mouthMesh = this._mouth.mesh;
        this.sculptHeadHolder.add(mesh, this.mouthMesh);
      } else {
        this.sculptHeadHolder.add(mesh);
      }
    });

    // Seçili ifadeyi ve morfları hemen uygula
    this._applyExpressionVisuals(this._currentExpr);
  }

  _updateToothMorph() {
    if (!this._headSculptMesh?.morphTargetInfluences) return;
    const keepStaticTeeth =
      BUCK_TEETH_VISIBLE_EXPRS.has(this._currentExpr) && this._lastMouthOpen < 0.04;
    this._headSculptMesh.morphTargetInfluences[0] = keepStaticTeeth ? 0 : 1;
  }

  _applyExpressionVisuals(expr) {
    const fileName = GUNDUZ_EXPRESSION_FILES[expr] || 'default.png';
    const fullKey = `${this.assetsBaseUrl}/${fileName}`;
    const defaultImg = _loadedImages.get(`${this.assetsBaseUrl}/default.png`) || null;

    // 3B İfade aksesuarlarını güncelle
    this._accessories.ideaBulb.visible = expr === 'idea';
    this._accessories.headphones.visible = expr === 'focused' || expr === 'glow_focus';
    this._accessories.questionMark.visible = expr === 'thinking';
    if (this._ideaLight) {
      this._ideaLight.intensity = expr === 'idea' ? 1.55 : 0;
    }

    if (!this._headSculptMesh) return;

    const applyImg = (img) => {
      const pack = getOrBuildSculptFaceMaterial(fullKey, img, defaultImg, fileName);
      if (this._headSculptMesh && this._currentExpr === expr) {
        this._headSculptMesh.material = pack.material;
      }
    };

    if (_loadedImages.has(fullKey)) {
      applyImg(_loadedImages.get(fullKey));
    } else {
      loadImage(fullKey).then((img) => {
        if (!img) return;
        _loadedImages.set(fullKey, img);
        applyImg(img);
      });
    }

    this._updateToothMorph();
  }

  /**
   * 9 resmi Gündüz ifadesinden birine geçer (3B heykel yüz atlası, diş morph'u ve 3B aksesuarlar güncellenir).
   */
  setExpression(expr = 'default') {
    const normalized = GUNDUZ_EXPRESSION_FILES[expr] ? expr : 'default';
    this._currentExpr = normalized;
    this._applyExpressionVisuals(normalized);
  }

  setAccessories({ headphones, lightbulb, questionMark, handProp = 'none', handSide = 'right' } = {}) {
    if (lightbulb) this.setExpression('idea');
    else if (questionMark) this.setExpression('thinking');
    else if (headphones) this.setExpression('focused');

    this.setHandProp(handProp, handSide);
  }

  setHandProp(handProp = 'none', handSide = 'right') {
    this._activeHandProp = handProp || 'none';
    this._activeHandSide = handSide === 'left' ? 'left' : 'right';
    for (const [sideName, arm] of [
      ['left', this.leftArm],
      ['right', this.rightArm],
    ]) {
      for (const [propKey, mesh] of Object.entries(arm.props)) {
        mesh.visible = sideName === this._activeHandSide && propKey === this._activeHandProp;
      }
    }
  }

  // ===========================================================================
  // DOĞRUDAN 3B POZ API'Sİ
  // ===========================================================================

  poseTorso({ pitch = 0, yaw = 0, roll = 0 } = {}) {
    this.torsoGroup.rotation.set(pitch, yaw, roll);
  }

  poseHead({ pitch = 0, yaw = 0, roll = 0 } = {}) {
    this.headGroup.rotation.set(pitch, yaw, roll);
  }

  poseArm(
    side,
    { sx = 0, sy = 0, sz = 0, ex = 0, ey = 0, ez = 0, curl = 0.25, thumbUp = 0, pointIndex = 0 } = {}
  ) {
    const arm = side === 'left' ? this.leftArm : this.rightArm;
    if (!arm) return;
    const s = side === 'left' ? -1 : 1;

    arm.shoulder.rotation.set(sx, sy, sz);
    arm.elbow.rotation.set(ex, ey, ez);

    for (let i = 0; i < arm.fingers.length; i++) {
      const f = arm.fingers[i];
      const isIndex = i === 0;
      const fCurl = isIndex && pointIndex > 0.5 ? 0.04 : curl;
      f.rotation.x = -fCurl * 1.45;
    }

    arm.thumbPivot.rotation.set(
      thumbUp > 0.5 ? -0.35 : -curl * 0.4,
      0,
      thumbUp > 0.5 ? -s * 0.95 : s * 0.15
    );
  }

  setMouth(open = 0, wide = 0.65) {
    this._lastMouthOpen = clamp01(open);
    this._updateToothMorph();
    if (!this._mouth) return;
    const mood =
      this._currentExpr === 'panic'
        ? 'panic'
        : this._currentExpr === 'sad'
          ? 'sad'
          : 'happy';
    this._mouth.drawMouth(open, wide, mood);
  }

  applyLipSync(t = 0, { speaking = true, energy = 1.0, seed = 0, mouthOpen = null, mouthWide = null } = {}) {
    if (!speaking && mouthOpen === null) {
      this.setMouth(0, 0.5);
      return 0;
    }

    let open = 0;
    let wide = 0.65;

    if (typeof mouthOpen === 'number') {
      open = clamp01(mouthOpen);
      wide = typeof mouthWide === 'number' ? clamp01(mouthWide) : 0.65;
    } else {
      const ph = t + seed * 1.37;
      const syl1 = Math.sin(ph * 13.4) * 0.5 + 0.5;
      const syl2 = Math.sin(ph * 21.1 + 1.1) * 0.5 + 0.5;
      const syl3 = Math.sin(ph * 7.3 + 2.4) * 0.5 + 0.5;
      const phraseGate = smoothGate(Math.sin(ph * 3.15 + 0.4), -0.68, -0.35);

      const raw = (syl1 * 0.52 + syl2 * 0.30 + syl3 * 0.18) * phraseGate;
      open = clamp01(Math.pow(raw, 1.18) * (0.82 + 0.22 * energy));
      wide = clamp01(0.32 + 0.68 * (Math.sin(ph * 5.9 + 0.8) * 0.5 + 0.5));
    }

    this.setMouth(open, wide);
    return open;
  }

  /**
   * Masa başında veya ayakta tam 3B iskeletli Gündüz anlatıcı animasyonu (%100 deterministik).
   */
  applySeatedNarrator(
    t = 0,
    {
      speaking = true,
      gesture = 'explain',
      energy = 1.0,
      lookYaw = 0,
      lookPitch = 0,
      handProp = 'none',
      handSide = 'right',
      mouthOpen = null,
      mouthWide = null,
      deskTopY = this._deskTopY ?? null,
      seed = 0,
    } = {}
  ) {
    const ph = t * 2.3 + seed * 1.7;
    const breath = Math.sin(ph);

    // 1. Konuşma Ağzı (Lip-Sync + 3B diş morph uyumu!)
    const activeMouthOpen = this.applyLipSync(t, { speaking, energy, seed, mouthOpen, mouthWide });

    // 2. Gövde Nefes, Eğilim ve Dönüş
    const talkPulse = speaking ? activeMouthOpen * 0.7 + (Math.sin(t * 9.4 + seed) * 0.5 + 0.5) * 0.3 : 0;
    const bounceY = speaking ? talkPulse * 0.014 * energy : 0;
    this.pelvis.position.y = 0.68 + breath * 0.008 + bounceY;
    this.torsoGroup.scale.set(1.0 + breath * 0.012, 1.0 + breath * 0.01, 1.0 + breath * 0.014);

    let torsoPitch = 0.03;
    let torsoYaw = lookYaw * 0.24;
    let torsoRoll = Math.sin(t * 1.45 + seed) * 0.028 * energy;

    if (gesture === 'desk_lean') torsoPitch = 0.16;
    else if (gesture === 'point_screen') {
      torsoPitch = 0.05;
      torsoYaw = 0.22 + lookYaw * 0.2;
    } else if (gesture === 'open_hands') torsoPitch = -0.02;
    else if (gesture === 'panic_head') {
      torsoPitch = 0.07;
      torsoRoll = Math.sin(t * 19.5 + seed) * 0.035;
    }

    this.poseTorso({
      pitch: torsoPitch + (speaking ? talkPulse * 0.018 * energy : 0),
      yaw: torsoYaw + Math.sin(t * 1.15 + seed) * 0.055 * energy,
      roll: torsoRoll,
    });

    // 3. Kafa Bağımsız 3B Hareket + Püskül İkincil Fizik Salınımı + Yüzen 3B Aksesuar Canlılığı!
    const talkNod = speaking ? Math.sin(t * 7.6 + seed) * 0.042 * energy + activeMouthOpen * 0.028 : 0;
    let headPitch = lookPitch * 0.32 + talkNod - torsoPitch * 0.35;
    let headYaw = lookYaw * 0.45 + Math.sin(t * 1.75 + seed * 0.9) * 0.095 * energy;
    let headRoll = Math.sin(t * 2.05 + seed * 0.6) * 0.048 * energy;

    if (gesture === 'chin_think') {
      headPitch -= 0.04;
      headRoll += 0.07;
    } else if (gesture === 'panic_head') {
      headYaw += Math.sin(t * 24.0 + seed) * 0.055;
      headRoll += Math.cos(t * 21.0 + seed) * 0.045;
    } else if (gesture === 'point_screen') {
      headYaw += 0.14;
    }

    this.poseHead({ pitch: headPitch, yaw: headYaw, roll: headRoll });

    // Kep püskülü kafa hareketine gecikmeli ikincil sarkaç salınımı yapar!
    this.tasselPivot.rotation.set(
      -headPitch * 0.45 + Math.sin(t * 3.1 + seed) * 0.04,
      0,
      -headRoll * 0.75 + Math.cos(t * 2.6 + seed) * 0.055
    );

    // 3B Fikir ampulü ve soru işareti nazikçe havada süzülür
    if (this._accessories.ideaBulb.visible) {
      this._accessories.ideaBulb.position.y = 2.26 + Math.sin(t * 4.2) * 0.045;
      this._accessories.ideaBulb.rotation.y = Math.sin(t * 1.8) * 0.22;
    }
    if (this._accessories.questionMark.visible) {
      this._accessories.questionMark.position.y = 1.98 + Math.sin(t * 3.6) * 0.055;
      this._accessories.questionMark.rotation.z = Math.sin(t * 2.4) * 0.12;
    }

    const headStretch = 1.0 + (speaking ? activeMouthOpen * 0.012 * energy : 0);
    this.figureContainer.scale.set(1.0 - (headStretch - 1.0) * 0.35, headStretch, 1.0);

    // 4. 3B El Aksesuarı
    this.setHandProp(handProp, handSide);

    // 5. BAĞIMSIZ 3B SOL & SAĞ KOL JEST ANİMASYONLARI
    const gWave1 = Math.sin(t * 4.4 + seed * 1.1) * energy;
    const gWave2 = Math.cos(t * 3.6 + seed * 0.8) * energy;
    const talkBeat = speaking ? Math.sin(t * 6.8 + seed) * 0.14 * energy : 0;

    let L = {
      sx: -0.68 + gWave1 * 0.12 - talkBeat * 0.5,
      sy: 0.18,
      sz: -0.24 - Math.abs(gWave1) * 0.08,
      ex: -1.04 + gWave2 * 0.14,
      ey: 0.25,
      ez: 0.14,
      curl: 0.22,
      thumbUp: 0,
      pointIndex: 0,
    };
    let R = {
      sx: -0.72 - gWave2 * 0.14 - talkBeat * 0.8,
      sy: -0.18,
      sz: 0.24 + Math.abs(gWave2) * 0.08,
      ex: -1.08 - gWave1 * 0.16,
      ey: -0.25,
      ez: -0.14,
      curl: 0.22,
      thumbUp: 0,
      pointIndex: 0,
    };

    if (gesture === 'point_screen') {
      R = {
        sx: -1.14 + Math.sin(t * 5.2) * 0.06,
        sy: 0.36,
        sz: 0.56,
        ex: -0.68 + Math.sin(t * 5.2) * 0.08,
        ey: -0.15,
        ez: -0.14,
        curl: 0.78,
        thumbUp: 0,
        pointIndex: 1,
      };
      L = {
        sx: -0.64,
        sy: 0.14,
        sz: -0.2,
        ex: -1.02,
        ey: 0.22,
        ez: 0.1,
        curl: 0.35,
        thumbUp: 0,
        pointIndex: 0,
      };
    } else if (gesture === 'open_hands') {
      L = {
        sx: -0.74 + talkBeat * 0.45,
        sy: 0.32,
        sz: -0.52 - gWave1 * 0.08,
        ex: -0.96 + gWave2 * 0.12,
        ey: 0.45,
        ez: 0.25,
        curl: 0.1,
        thumbUp: 0,
        pointIndex: 0,
      };
      R = {
        sx: -0.74 + talkBeat * 0.45,
        sy: -0.32,
        sz: 0.52 + gWave1 * 0.08,
        ex: -0.96 - gWave2 * 0.12,
        ey: -0.45,
        ez: -0.25,
        curl: 0.1,
        thumbUp: 0,
        pointIndex: 0,
      };
    } else if (gesture === 'chin_think') {
      R = {
        sx: -1.18 + Math.sin(t * 2.6) * 0.04,
        sy: -0.48,
        sz: -0.18,
        ex: -1.52 + Math.sin(t * 2.6) * 0.05,
        ey: -0.35,
        ez: 0.22,
        curl: 0.65,
        thumbUp: 0,
        pointIndex: 1,
      };
      L = {
        sx: -0.64,
        sy: 0.18,
        sz: -0.16,
        ex: -1.04,
        ey: 0.32,
        ez: 0.12,
        curl: 0.38,
        thumbUp: 0,
        pointIndex: 0,
      };
    } else if (gesture === 'desk_lean') {
      L = { sx: -0.78, sy: 0.16, sz: -0.24, ex: -0.86, ey: 0.24, ez: 0.1, curl: 0.28, thumbUp: 0, pointIndex: 0 };
      R = { sx: -0.78, sy: -0.16, sz: 0.24, ex: -0.86, ey: -0.24, ez: -0.1, curl: 0.28, thumbUp: 0, pointIndex: 0 };
    } else if (gesture === 'thumbs_up') {
      R = {
        sx: -0.98 + Math.sin(t * 5.8) * 0.08,
        sy: -0.18,
        sz: 0.28,
        ex: -1.2 + Math.sin(t * 5.8) * 0.06,
        ey: -0.25,
        ez: -0.12,
        curl: 0.88,
        thumbUp: 1,
        pointIndex: 0,
      };
      L = { sx: -0.66, sy: 0.16, sz: -0.2, ex: -1.04, ey: 0.22, ez: 0.1, curl: 0.3, thumbUp: 0, pointIndex: 0 };
    } else if (gesture === 'panic_head') {
      const jitter = Math.sin(t * 26.0 + seed) * 0.08;
      L = { sx: -1.65 + jitter, sy: 0.25, sz: -0.78, ex: -1.35 - jitter, ey: 0.3, ez: -0.45, curl: 0.2, thumbUp: 0, pointIndex: 0 };
      R = { sx: -1.65 - jitter, sy: -0.25, sz: 0.78, ex: -1.35 + jitter, ey: -0.3, ez: 0.45, curl: 0.2, thumbUp: 0, pointIndex: 0 };
    } else if (gesture === 'hold_pen') {
      R = {
        sx: -0.96 + Math.sin(t * 4.2) * 0.08,
        sy: -0.34,
        sz: 0.06,
        ex: -1.32 + Math.cos(t * 4.2) * 0.09,
        ey: -0.28,
        ez: 0.18,
        curl: 0.78,
        thumbUp: 0,
        pointIndex: 0,
      };
      L = { sx: -0.66, sy: 0.18, sz: -0.18, ex: -1.04, ey: 0.24, ez: 0.1, curl: 0.32, thumbUp: 0, pointIndex: 0 };
    } else if (gesture === 'hold_phone') {
      R = {
        sx: -0.96 + Math.sin(t * 3.1) * 0.05,
        sy: -0.14,
        sz: 0.32,
        ex: -1.18,
        ey: -0.18,
        ez: -0.1,
        curl: 0.72,
        thumbUp: 0,
        pointIndex: 0,
      };
      L = { sx: -0.66, sy: 0.16, sz: -0.18, ex: -1.04, ey: 0.22, ez: 0.12, curl: 0.28, thumbUp: 0, pointIndex: 0 };
    } else if (gesture === 'wave') {
      const wave = Math.sin(t * 9.5) * 0.26;
      R = { sx: -1.42, sy: -0.12, sz: 0.65 + wave * 0.4, ex: -1.12, ey: 0.1, ez: -0.25 + wave, curl: 0.08, thumbUp: 0, pointIndex: 0 };
    }

    this.poseArm('left', L);
    this.poseArm('right', R);

    if (deskTopY !== null && Number.isFinite(deskTopY)) {
      this.enforceDeskClearance(deskTopY);
    }
  }

  setDeskClearance(deskTopY) {
    this._deskTopY = deskTopY;
  }

  enforceDeskClearance(deskTopY) {
    this.root.updateMatrixWorld(true);
    for (const arm of [this.leftArm, this.rightArm]) {
      for (let iter = 0; iter < 14; iter++) {
        if (iter > 0) arm.shoulder.updateMatrixWorld(true);
        let worstPenetration = 0;
        let elbowPenetration = 0;

        for (let i = 0; i < _deskCheckPoints.length; i++) {
          const [nodeKey, localOff, clearance] = _deskCheckPoints[i];
          const node = arm[nodeKey];
          _deskTmp.copy(localOff).applyMatrix4(node.matrixWorld);
          const pen = deskTopY + clearance - _deskTmp.y;
          if (pen > worstPenetration) worstPenetration = pen;
          if (nodeKey === 'elbow' && pen > elbowPenetration) elbowPenetration = pen;
        }

        if (worstPenetration <= 0.002) break;

        const liftShoulder = Math.min(0.24, Math.max(0.05, worstPenetration * 1.45));
        arm.shoulder.rotation.x -= liftShoulder;
        if (elbowPenetration < worstPenetration * 0.65) {
          arm.elbow.rotation.x -= Math.min(0.18, worstPenetration * 1.15);
        }
      }
    }
  }

  applyIdle(t = 0, seed = 0) {
    this.applySeatedNarrator(t, { speaking: false, gesture: 'explain', energy: 0.65, seed });
  }

  getFramingAnchorsWorld() {
    this.root.getWorldScale(_anchorScale);
    const s = Math.max(0.05, Math.abs(_anchorScale.y));

    const footPos = new THREE.Vector3();
    const pelvisPos = new THREE.Vector3();
    this.root.getWorldPosition(footPos);
    this.pelvis.getWorldPosition(pelvisPos);

    const chestPos = pelvisPos.clone();
    chestPos.y += 0.28 * s;
    const headCenterPos = pelvisPos.clone();
    headCenterPos.y += 0.72 * s;
    const topExtra = this._currentExpr === 'idea' ? 1.54 : 1.40;
    const topPos = pelvisPos.clone();
    topPos.y += topExtra * s;

    const sideRadius = 0.62 * s;
    return { footPos, pelvisPos, chestPos, headCenterPos, topPos, sideRadius };
  }
}

function smoothGate(x, edge0, edge1) {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
}

// engine/cinema/StudioProjectPlayer.js — GünCut proje.json / Ajan JSON Spec Doğrudan Sinema Oynatıcısı
// Manuel GünCut uygulamasından çıkan veya ajanların JSON olarak yazdığı herhangi bir çok-sahnelli projeyi
// eksiksiz olarak CinemaDirector üzerinde oynatır ve HyperFrames render'a bağlar.
import * as THREE from '../../three.module.js';
import { CinemaDirector } from './CinemaDirector.js';
import {
  createCatalogObject,
  createCinemaEnvironment,
  preloadGunduzTextures,
  updateManagedObjectAnimation,
} from './SceneFactory.js';
import { resolveAssetUrl, setAssetBaseUrl } from './assetPaths.js';
import { resolveCast, validateRealisticProject } from '../realisticStory.js';
import { applyCameraTrack } from '../camera.js';

/**
 * Bir StudioProject (proje.json) nesnesini tamamen otonom olarak CinemaDirector'a kurar,
 * tüm 3B varlıkları Frame 0 öncesinde yükler ve HyperFrames zaman çizelgesine bağlar.
 */
export async function runStudioProject(project, opts = {}) {
  const {
    root = document.getElementById('root'),
    captions = null,
    assetBaseUrl = './assets',
    qualityTier = 'ultra',
    compositionId = 'main',
  } = opts;

  setAssetBaseUrl(assetBaseUrl);

  // 1. Gündüz ifade dokularını & 3B heykeli Frame 0 öncesi yükle
  const style = project.style || 'cinema';
  const report = validateRealisticProject(project);
  report.warnings.forEach((msg) => console.warn(msg));
  if (report.errors.length) throw Error(report.errors.join(' '));
  const scenes = (project.scenes || []).map((sc) => resolveCast(style, sc));
  let narrationLevel = opts.narrationLevel;
  if (!narrationLevel && scenes.some((sc) => sc.objects.some((o) => o.params?.speaking))) {
    try {
      const res = await fetch(resolveAssetUrl('voice_envelope.json'));
      if (res.ok) {
        const { fps, levels } = await res.json();
        if (fps > 0 && Array.isArray(levels)) narrationLevel = (t) => levels[Math.floor(t * fps)] ?? 0;
      }
    } catch {
      /* Silent previews use procedural speech. */
    }
  }
  const neededExpressions = new Set();
  for (const sc of scenes) {
    for (const o of sc.objects) {
      if ((o.catalogId || o.id) !== 'char_gunduz') continue;
      const p = o.params || {};
      neededExpressions.add(String(p.expression || 'default'));
      if (p.expression === 'victory') neededExpressions.add('default');
      if (p.headphones) neededExpressions.add('focused');
      if (p.questionMark) neededExpressions.add('thinking');
      if (p.lightbulb) neededExpressions.add('idea');
    }
  }
  if (neededExpressions.size > 0 || style !== 'realistic_3d') {
    await preloadGunduzTextures(resolveAssetUrl('gunduz'), Array.from(neededExpressions));
  }

  // 2. Altyazıları proje.json veya dış captions.js'den al
  const resolvedCaptions =
    Array.isArray(captions) && captions.length > 0
      ? captions
      : (project.captions || []).map((c) => ({
          start: Number(c.startTime ?? c.start ?? 0),
          end: Number(c.endTime ?? c.end ?? 0),
          text: String(c.text || ''),
          highlight: Boolean(c.highlight),
          words: c.words,
        }));

  const width = Number(project.width || 1080);
  const height = Number(project.height || 1920);
  const director = new CinemaDirector({
    root,
    style,
    width,
    height,
    captions: resolvedCaptions,
    qualityTier,
  });

  // 3. Her sahneyi gerçek 3B sinema seti + nesneler + kamera yolu ile oluştur
  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const dur = Math.max(0.2, Number(sc.duration || 4.0));
    const start = cursor;
    const end = cursor + dur;
    cursor = end;

    const narrator = sc.role === 'narrator';
    const actor = sc.objects.find((o) => o.params?.action)?.params;
    const env = createCinemaEnvironment(sc.environment || 'gunduz_studio_clean', {
      style: narrator && style === 'realistic_3d' ? 'cinema' : style,
      stage: {
        ...sc.stage,
        action: actor?.action,
        workSurface: actor?.actionTarget?.workSurface ?? sc.stage?.workSurface,
      },
      studioMonitor: sc.studioMonitor || null,
      backgroundColor: sc.backgroundColor || null,
      renderer: director.renderer,
    });

    const managedObjects = [];
    for (let spec of [...sc.objects, ...(sc.stage?.props ?? [])]) {
      if (spec.params?.action)
        spec = {
          ...spec,
          params: {
            ...spec.params,
            actionTarget: { duration: dur, workSurface: sc.stage?.workSurface, ...spec.params.actionTarget },
          },
        };
      if (
        narrator &&
        spec.position &&
        (/^(prop_|glb_custom|sculta_)/.test(spec.catalogId || spec.id) || spec.customGlbUrl)
      ) {
        const [x, y, z] = spec.position;
        if (x >= 0.22 && x <= 0.65 && z > -0.55) spec = { ...spec, position: [-0.51, y, z] };
      }
      const m = createCatalogObject(spec, { hideGizmos: true });
      env.scene.add(m.root);
      managedObjects.push(m);
    }

    const animations = [];
    env.scene.traverse((o) => {
      if (o.isGroup && o.userData.actionProp) animations.push(o);
    });
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.08, 180);
    if (style === 'realistic_3d') {
      camera.position.set(0.26, 1.55, narrator ? 1.93 : 2.48);
      camera.lookAt(0, narrator ? 1.24 : 1.28, narrator ? -0.78 : 0);
    }
    const kfs = Array.isArray(sc.cameraKeyframes) ? sc.cameraKeyframes : [];
    const drift = sc.cameraDrift ?? 0.022;
    const fadeMode = i === 0 ? 'cut' : sc.transitionIn || 'cut';
    const fadeIn = i === 0 ? 0 : Number(sc.transitionDuration || 0);

    director.addShot({
      id: sc.id || `sahne_${String(i + 1).padStart(2, '0')}`,
      start,
      end,
      fadeIn,
      fadeMode,
      environment: sc.environment || 'gunduz_studio_clean',
      role: sc.role,
      hud: sc.studioMonitor?.hud ? { text: sc.studioMonitor.title, color: sc.studioMonitor.accent } : null,
      disableFramingGuard: sc.disableFramingGuard === true,
      cinema: sc.cinema,
      hdri: env.hdriId,
      scene: env.scene,
      camera,
      update(localT) {
        if (env.setMonitor && sc.studioMonitor) {
          env.setMonitor({
            ...sc.studioMonitor,
            progress: Math.min(1, Math.max(0.08, localT / Math.max(0.5, dur))),
          });
        }
        for (const m of managedObjects) {
          if (
            narrationLevel &&
            m.data.params?.speaking &&
            ['char_gunduz', 'char_deniz'].includes(m.data.catalogId || m.data.id)
          ) {
            const level = narrationLevel(start + localT);
            const data = { ...m.data, params: { ...m.data.params, mouthOpen: level } };
            updateManagedObjectAnimation({ ...m, data }, localT, env.environmentId);
          } else {
            updateManagedObjectAnimation(m, localT, env.environmentId);
          }
        }
        for (const obj of animations) obj.update(localT);
        if (kfs.length > 0) {
          applyCameraTrack(camera, kfs, localT, {
            drift,
            seed: i + 1,
            autoSpeedRamp: sc.autoSpeedRamp ?? !(style === 'realistic_3d' && (actor || sc.studioMonitor)),
          });
        }
      },
    });
  }

  // 4. Tüm HDRI, PBR, Sculta GLB ve fontları deterministik olarak bekle
  await director.prepare();
  director.mount(compositionId);
  return director;
}

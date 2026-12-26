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
  const neededExpressions = new Set(['default']);
  for (const sc of project.scenes || []) {
    for (const o of sc.objects || []) {
      if (o.catalogId === 'char_gunduz' && o.params?.expression) {
        neededExpressions.add(String(o.params.expression));
      }
    }
  }
  if (style !== 'realistic_3d') {
    await preloadGunduzTextures(resolveAssetUrl('gunduz'), Array.from(neededExpressions));
    await new Promise((r) => setTimeout(r, 40));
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
  for (let i = 0; i < (project.scenes || []).length; i++) {
    const sc = project.scenes[i];
    const dur = Math.max(0.2, Number(sc.duration || 4.0));
    const start = cursor;
    const end = cursor + dur;
    cursor = end;

    const env = createCinemaEnvironment(sc.environment || 'gunduz_studio_clean', {
      style,
      studioMonitor: sc.studioMonitor || null,
      backgroundColor: sc.backgroundColor || null,
      renderer: director.renderer,
    });

    const managedObjects = [];
    for (const objSpec of sc.objects || []) {
      const adapt = style === 'realistic_3d' && (objSpec.catalogId || objSpec.id) === 'char_gunduz';
      const spec = adapt ? { ...objSpec, catalogId: 'char_deniz' } : objSpec;
      const m = createCatalogObject(spec, { hideGizmos: true });
      if ((spec.catalogId || spec.id) === 'char_deniz' && /^(gunduz_|cinema_podcast|cinematic_library)/.test(env.environmentId)
          && (!spec.position || (adapt && spec.position[2] === -0.88))) {
        m.root.position.z = -1.19;
      }
      env.scene.add(m.root);
      managedObjects.push(m);
    }

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.08, 180);
    if (style === 'realistic_3d') {
      camera.position.set(0.26, 1.55, 1.45);
      camera.lookAt(0, 1.31, -0.7);
    }
    const kfs = Array.isArray(sc.cameraKeyframes) ? sc.cameraKeyframes : [];
    const drift = sc.cameraDrift ?? 0.022;
    const fadeMode = i === 0 ? 'cut' : (sc.transitionIn || 'cut');
    const fadeIn = i === 0 ? 0 : Number(sc.transitionDuration || 0);

    director.addShot({
      id: sc.id || `sahne_${String(i + 1).padStart(2, '0')}`,
      start,
      end,
      fadeIn,
      fadeMode,
      environment: sc.environment || 'gunduz_studio_clean',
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
          updateManagedObjectAnimation(m, localT, env.environmentId);
        }
        if (kfs.length > 0) {
          applyCameraTrack(camera, kfs, localT, {
            drift,
            seed: i + 1,
            autoSpeedRamp: true,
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

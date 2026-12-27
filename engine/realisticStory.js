import { ACTION_LIBRARY } from './humanActions.js';
// Keep authored casts intact. Only an explicit narrator cue can add a character.
export function resolveCast(style, scene) {
  let objects = scene.objects || [];
  if (style !== 'realistic_3d') return { ...scene, objects };
  const isGunduz = o => (o.catalogId || o.id) === 'char_gunduz';
  const hasHost = objects.some(isGunduz);
  const role = scene.role ?? (hasHost ? 'narrator' : 'story');
  if (role === 'narrator' && !hasHost) {
    objects = [{ catalogId: 'char_gunduz', params: { speaking: true } }, ...objects];
  }
  const environment = scene.environment || 'gunduz_studio_clean';
  if (/^(gunduz_|cinema_podcast_studio$|cinematic_library_cafe$)/.test(environment)) {
    objects = objects.map(o => {
      if (o.position) return o;
      if (isGunduz(o)) return { ...o, position: scene.studioMonitor ? [-.17,0,-1.13] : [0, 0, -0.88] };
      if ((o.catalogId || o.id) === 'char_deniz') return { ...o, position: [0, 0, -1.19] };
      return o;
    });
  }
  return { ...scene, role, objects };
}

// Plain StudioProject data: the JS starter and JSON projects use the same player.
export function realisticStory(duration = 27) {
  const scale = duration / 27;
  const scenes = [];
  const frame = (t,pos,look,fov=42) => ({t:t*scale,pos,look,fov,ease:'linear'});
  function narrator(id,length,gesture,expression,x) {
    scenes.push({
      id, duration:length*scale, role:'narrator', environment:'gunduz_studio_clean',
      objects:[{
        id:'gunduz', catalogId:'char_gunduz',position:[0,0,-0.88],
        params:{expression,gesture,speaking:true,energy:0.83},
      }],
      cameraKeyframes:[
        frame(0,[x,1.53,1.93],[0,1.24,-0.78],43),
        frame(length,[x*0.28,1.5,1.64],[0,1.28,-0.78],41),
      ],
    });
  }
  function story(id,length,offset,from,to,target,fov,detail=false) {
    const clock={timeOffset:offset,timeScale:1/scale};
    scenes.push({
      id,duration:length*scale,role:'story',environment:'realistic_workshop',
      cameraDrift:0,disableFramingGuard:detail,
      cinema:{dofStrength:detail?0.085:0.19,bloomStrength:0.068,exposure:0.88,envIntensity:0.36,contrast:1.12,temperature:0.014},
      objects:[
        {id:'usta',catalogId:'char_deniz',position:[0,0,0],
          params:{...clock,outfit:'artisan',gesture:'operate',speaking:false,expression:'focused'}},
        {id:'mekanizma',catalogId:'prop_gear_train',position:[0,1.174,0.46],params:clock},
      ],
      cameraKeyframes:[frame(0,from,target,fov),frame(length,to,target,fov-1)],
    });
  }
  narrator('soru',3.2,'explain','default',0.36);
  story('usta',2.65,0,[-0.54,1.56,2.36],[0.05,1.58,2.12],[0,1.397,0.19],41);
  story('ters-yon',2.55,2.65,[0.21,1.32,1.81],[-0.09,1.26,1.75],[0,1.25,0.46],42,true);
  narrator('fikir',2.7,'chin_think','idea',-0.35);
  story('ayir',2.58,5.2,[0.47,1.46,2.15],[0.18,1.42,1.99],[0,1.34,0.25],43);
  story('yerlestir',3.42,7.78,[-0.23,1.52,2.04],[0.13,1.35,1.98],[0,1.342,0.45],44,true);
  narrator('dikkat',1.96,'point_screen','focused',0.22);
  story('aktarim',3.64,11.2,[0.1,1.27,2.025],[-0.09,1.19,1.97],[0,1.178,0.46],41,true);
  story('ayni-yon',2.87,14.84,[-0.33,1.32,2.28],[0,1.28,2.03],[0,1.26,0.46],42,true);
  narrator('sonuc',1.43,'thumbs_up','victory',-0.24);
  return {style:'realistic_3d',width:1080,height:1920,scenes};
}

// Resolve implicit hosts for older JS projects before checking the shot list.
export function validateRealisticProject(project) {
  const errors = [],
    warnings = [];
  if (project.style !== 'realistic_3d') return { errors, warnings };
  const shots = (project.scenes || []).map((s) => resolveCast(project.style, s));
  const office = (s) => s?.role === 'narrator' && /^gunduz_/.test(s.environment || 'gunduz_studio_clean');
  if (project.scenes?.[0]?.role !== 'narrator' || !office(shots[0]))
    errors.push('İlk plan Gündüz ofisinde narrator olmalı.');
  if (!office(shots.at(-1))) errors.push('Son plan Gündüz ofisinde narrator olmalı.');
  const repeats = new Map();
  let count = 0;
  shots.forEach((s, i) => {
    const actors = s.objects.filter((o) => (o.catalogId || o.id)?.startsWith('char_'));
    const poses = actors.map(({ params: p = {} }) => [p.action, p.gesture ?? 'idle', p.poseMode]);
    const key = JSON.stringify([
      s.environment ?? 'gunduz_studio_clean',
      s.cameraKeyframes?.map((k) => [k.pos, k.look, k.fov]),
      poses,
    ]);
    const n = (repeats.get(key) || 0) + 1;
    repeats.set(key, n);
    if (n > 2) errors.push('Tekrarlanan kamera ve poz, plan ' + (i + 1));
    if (s.role !== 'story') return;
    if (
      s.environment === 'night_rain_street' &&
      actors.some((o) => /^(study_|carpentry_|waiter_)/.test(o.params?.action))
    ) {
      errors.push('Eyleme uygun çalışma ortamı gerekli, plan ' + (i + 1));
    }
    const active = [...s.objects, ...(s.stage?.props ?? [])].map((o) => {
      const p = o.params || {};
      if ((o.catalogId || o.id) === 'char_deniz') {
        if (p.action && !Object.hasOwn(ACTION_LIBRARY, p.action)) errors.push('Bilinmeyen eylem ' + p.action);
        if (p.action === 'custom_ik') {
          for (const key of ['leftHandTrack', 'rightHandTrack']) {
            const keys = p.actionTarget?.[key];
            if (
              !Array.isArray(keys) ||
              !keys.length ||
              !keys.every(
                (k, j) =>
                  Number.isFinite(k.t) &&
                  k.t >= 0 &&
                  k.t <= 1 &&
                  (!j || keys[j - 1].t < k.t) &&
                  Array.isArray(k.pos) &&
                  k.pos.length === 3 &&
                  k.pos.every(Number.isFinite),
              )
            ) {
              errors.push('Geçersiz ' + key + ', plan ' + (i + 1));
            }
          }
        }
        return Object.hasOwn(ACTION_LIBRARY, p.action) || p.gesture === 'operate' || p.poseMode === 'walk';
      }
      return ['prop_gear_train', 'fx_sawdust', 'prop_book', 'prop_smartphone'].includes(o.catalogId || o.id);
    });
    if (active.some(Boolean)) count++;
    else warnings.push('Eylemsiz hikâye planı ' + (i + 1));
  });
  if (!count) errors.push('En az bir hareketli story planı gerekli.');
  return { errors, warnings };
}

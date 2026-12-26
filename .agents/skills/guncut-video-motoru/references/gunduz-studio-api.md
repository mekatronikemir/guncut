# 3B Heykel Gündüz Karakteri (v4) & Sinema Ofisleri API Kılavuzu

GünCut Video Motoru, bug'ları 360° tamamen giderilmiş **3B Heykel İskeletli Gündüz (`GunduzRig` v4)** karakterini ve 3 gerçek PBR dokulu sinema ofisini içerir.

## 1. `GunduzRig` v4 Özellikleri
- `assets/gunduz/gunduz_3d.glb` içindeki 11 gerçek 3B heykel parçasını tam eklemli iskelete böler (bağımsız kafa, gövde, omuz/dirsek/el/parmaklar, ikincil fizikle salınan 3B kep püskülü).
- 9 resmi ifade (`default`, `happy`/`talking`, `focused`, `glow_focus`, `idea`, `thinking`, `victory`, `smug`, `sad`, `panic`) temizlenmiş 2048×1024 PBR yüz atlasına ve diş morph hedefine bağlanır.
- Konuşurken (`speaking: true`) hece ritmine göre 3B kavisli ağız (lip-sync) çalışır; masa olan sahnelerde `deskTopY: 0.81` ile kolların masaya saplanması otomatik engellenir.

## 2. Kullanım (Sinema Ofisinde 3B Gündüz)

```js
import {
  createCinemaEnvironment,
  createCatalogObject,
  updateManagedObjectAnimation,
} from './lib/engine/cinema/index.js';

const office = createCinemaEnvironment('gunduz_studio_clean', {
  studioMonitor: { badge: 'YAYINDA ●', title: 'BÜYÜK SIR', subtitle: 'GÜNCUT 3B' },
  renderer: director.renderer,
});

const gunduz = createCatalogObject({
  id: 'gunduz_hero',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: {
    expression: 'default',
    speaking: true,
    gesture: 'explain',
    headphones: false,
    lightbulb: false,
    questionMark: false,
    handProp: 'none',
    lookYaw: 0,
    lookPitch: 0,
  },
});
office.scene.add(gunduz.root);

// Shot update(t) içinde dinamik duygu & jest değişimi:
gunduz.data.params.expression = t > 2.2 ? 'idea' : 'default';
gunduz.data.params.lightbulb = t > 2.2;
gunduz.data.params.gesture = t > 2.2 ? 'point_screen' : 'explain';
gunduz.data.params.lookYaw = t > 2.2 ? 0.22 : 0;
updateManagedObjectAnimation(gunduz, t, office.environmentId);
```

## 3. Tüm İfadeler, Jestler ve Aksesuarlar
- **İfadeler:** `default`, `happy`, `talking`, `focused`, `glow_focus`, `idea`, `thinking`, `victory`, `smug`, `sad`, `panic`
- **Jestler:** `explain`, `point_screen`, `open_hands`, `chin_think`, `desk_lean`, `thumbs_up`, `panic_head`, `hold_pen`, `hold_phone`, `wave`
- **El Aksesuarları (`handProp`):** `none`, `pen`, `glow_pen`, `phone`, `flashlight`
- **3B Kafa Aksesuarları:** `lightbulb: true`, `headphones: true`, `questionMark: true`

## 4. 3 PBR Sinema Gündüz Ofisi + 3 Yeni Dramatik Mekân
- `gunduz_studio_clean` — Sıcak ceviz mimari ofis, pencereden süzülen ışık huzmesi, dinamik laptop ekranı
- `gunduz_night_exec` — Gece Noir ofis, soğuk mavi pencere + sıcak altın lamba kontrastı
- `gunduz_daylight_creator` — Aydınlık doğal gün ışığı stüdyosu
- `cinema_podcast_studio` — Koyu akustik podcast stüdyosu, dikey LED ışık tüpleri ve Edison aplikler
- `night_rain_street` — Islak asfaltlı, neon tabelalı ve yağmurlu gece şehir sokağı
- `cinematic_library_cafe` — Tuğla duvarlı, tavana kadar kitaplıklı sıcak kütüphane/kafe köşesi

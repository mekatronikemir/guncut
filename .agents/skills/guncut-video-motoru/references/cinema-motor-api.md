# GünCut Sinema Motoru API Kılavuzu (`lib/engine/cinema/index.js`)

Bu kılavuz, ajanların `projects/<slug>/scene.js` içinde GünCut'un tam sinema motorunu (AgX, HDRI, PBR, GTAO, Bokeh, Volumetrikler, 15 Ortam, 6 Sinema Renk Paketi, 5 Işık, Tüm Karakterler & Animasyonlar ve JSON Oynatıcı) doğrudan kodla kullanabilmesi içindir.

## 1. Temel İskelet (`CinemaDirector` + `SceneFactory`)

```js
import * as THREE from './lib/three.module.js';
import {
  CinemaDirector,
  createCinemaEnvironment,
  createCatalogObject,
  loadCinemaGlb,
  preloadGunduzTextures,
  setAssetBaseUrl,
  updateManagedObjectAnimation,
} from './lib/engine/cinema/index.js';
import { applyCameraTrack } from './lib/engine/camera.js';
import { CAPTIONS } from './captions.js';

setAssetBaseUrl('./assets');
await preloadGunduzTextures('./assets/gunduz');
await new Promise((r) => setTimeout(r, 40));

const director = new CinemaDirector({
  root: document.getElementById('root'),
  style: 'cinema', // 'cinema' | 'cop-adam' | 'roblox' | 'minecraft' | 'tarih'
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
  qualityTier: 'ultra', // 'fast' | 'balanced' | 'ultra'
});
```

> **Zorunlu Son İki Satır:** Tüm shot'ları ekledikten sonra mutlaka:
> ```js
> await director.prepare(); // Tüm HDRI, PBR doku, GLB ve fontları Frame 0 öncesi garantiler!
> director.mount('main');
> ```

---

## 2. 15 Hazır 3B Ortam (`createCinemaEnvironment`)

```js
const env = createCinemaEnvironment('cinema_podcast_studio', {
  studioMonitor: { badge: 'CANLI ●', title: 'BÜYÜK SIR', subtitle: 'GÜNCUT 3B' },
  renderer: director.renderer,
});
// Dönen nesne: { scene, hdriId, environmentId, setMonitor, updateVolumetrics }
```

| Ortam ID | Kategori | Öne Çıkan Özellikler |
| :--- | :--- | :--- |
| `gunduz_studio_clean` | Sinema Gündüz Ofisi | Ceviz çıta duvar, LED şeritler, jaluzili pencere huzmesi, dinamik laptop ekranı, yayın mikrofonu, sıcak masa lambası |
| `gunduz_night_exec` | Sinema Gündüz Ofisi | Gece Noir yüksek kontrast, soğuk mavi pencere huzmesi + sıcak altın masa lambası havuzu |
| `gunduz_daylight_creator` | Sinema Gündüz Ofisi | Ferah meşe ahşap ve doğal pencere gün ışığı huzmesi |
| `cinema_podcast_studio` | Dramatik Sinema Seti | Koyu akustik kumaş duvar, dikey amber/camgöbeği LED tüpler, vintage Edison aplikler, üst spot huzmesi |
| `night_rain_street` | Dramatik Sinema Seti | Yansımalı ıslak asfalt, su birikintileri, neon tabelalar, sisli sokak lambası konileri, deterministik gece yağmuru |
| `cinematic_library_cafe` | Dramatik Sinema Seti | Gerçek tuğla duvar, tavana kadar dolu 2 dev kitaplık, 3 sarkıt Edison ampulü, zümrüt yeşili kütüphane lambası, akşam penceresi |
| `realistic_workshop` | Gerçekçi 3D | [Saatçi tezgâhı, çarklar ve oyuncu hareketleri](gercekci-3d.md) |
| `empty_stage` | Serbest Stüdyo | Yansımalı koyu brüt beton zemin, yumuşak spot huzmesi, sıfırdan sahne kurulumu |
| `cop_adam_office` | Çöp Adam | Konturlu ofis odası + pencere ışık huzmesi + toz zerrecikleri + HDRI |
| `cop_adam_war_room` | Çöp Adam | Dramatik sıcak spot huzmeli hikâye odası |
| `cop_adam_hangar` | Çöp Adam | Endüstriyel geniş atölye / hangar |
| `cop_adam_storage` | Çöp Adam | Lacivert gölgeli tek sarkıt lambalı gece deposu |
| `roblox_town` | Roblox | Güneşli taş döşeme kasaba meydanı, dükkanlar, ağaçlar, sokak lambası, güneş huzmesi |
| `roblox_room` | Roblox | Kontursuz parlak plastik iç mekân |
| `minecraft_village` | Minecraft | 16×16 `NearestFilter` blok köyü, meşe ağacı, shader-mod altın güneş huzmeleri |

---

## 3. 6 Hazır Sinema Renk & Işık Paketi (`shot.cinema`)

`director.addShot({ ..., cinema: { look: 'noir_night', dofStrength: 0.42, volumetricIntensity: 1.1 } })` şeklinde her shot için özelleştirilebilir:

- `'dramatic_film'` — Yüksek kontrast, derin gölgeler, sıcak altın vurgular
- `'noir_night'` — Gece mavisi gölgeler, keskin sıcak ışık havuzları, belirgin bloom
- `'golden_cinema'` — Sıcak gün batımı kehribar tonu, zengin ahşap/kürk renkleri
- `'clean_studio'` — Modern sinema kamerası netliği, dengeli kontrast
- `'natural_raw'` — Nötr belgesel renkleri, düşük vinyet
- `'stylized_cinema'` — Çöp Adam / Roblox / Minecraft tarzını bozmadan derinlik ve canlılık

Ayarlanabilir alanlar: `look`, `exposure`, `contrast`, `saturation`, `temperature`, `bloomStrength`, `vignetteStrength`, `dofEnabled`, `dofStrength`, `volumetricsEnabled`, `volumetricIntensity`, `filmGrainEnabled`, `filmGrainStrength`, `envIntensity`.

---

## 4. Katalog Nesneleri, Karakterler, Işıklar & Animasyonlar (`createCatalogObject`)

```js
const gunduz = createCatalogObject({
  id: 'gunduz_1',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  rotation: [0, 0, 0], // Derece!
  scale: [1, 1, 1],
  params: { expression: 'default', speaking: true, gesture: 'explain' },
});
env.scene.add(gunduz.root);

// Shot update(t) içinde:
gunduz.data.params.expression = t > 2.0 ? 'idea' : 'default';
gunduz.data.params.lightbulb = t > 2.0;
updateManagedObjectAnimation(gunduz, t, env.environmentId);
```

### 5 Sinematik Işık Kaynağı (`kind: 'light'`)
- `light_spot_beam` (`color`, `intensity`, `distance`, `beamOpacity`) — Görünür konili gölgeli film spotu
- `light_softbox` (`color`, `intensity`) — Gerçek `RectAreaLight` stüdyo panel ışığı
- `light_warm_lamp` (`intensity`, `beamOpacity`) — Sıcak pirinç 3B masa lambası + ışık konisi
- `light_point` (`color`, `intensity`, `distance`) — Sıcak nokta ışık
- `light_rim` (`color`, `intensity`, `distance`) — Soğuk kenar (silüet ayırıcı) ışık

---

## 5. Özel PBR Materyal, HDRI & Volumetrik Yardımcıları

- `createPbrMaterial(id, opts)` — 10 gerçek PBR doku: `oak_wood`, `walnut_wood`, `plaster_wall`, `wood_floor`, `dark_leather`, `brick_wall`, `wet_asphalt`, `concrete`, `woven_fabric`, `brushed_metal`.
- `loadHdriEnvironment(renderer, hdriId)` — 4 çevrimdışı HDRI: `studio_dramatic`, `warm_interior`, `night_street`, `daylight_window`.
- `createVolumetricBeam(opts)`, `createDustMotes(opts)`, `createRainStreaks(opts)` — Sahneye eklendiğinde `CinemaDirector` her karede bunları otomatik canlandırır.

---

## 6. 9 GPU Sahne Geçişi (`fadeMode`)

`cut` | `cut_punch` | `dissolve` | `whip_left` | `whip_right` | `whip_up` | `zoom_in` | `zoom_out` | `flash`

---

## 7. JSON / `proje.json` Doğrudan Oynatma (`StudioProjectPlayer`)

Herhangi bir `StudioProject` JSON dosyası (manuel GünCut çıktısı veya ajan üretimi) tek komutla projeye çevrilip oynatılabilir:
```powershell
npm run from-spec -- --spec path/to/proje.json --slug benim-videom
npm run render -- --project projects/benim-videom --snapshot 1.0,4.5 --render --master
```

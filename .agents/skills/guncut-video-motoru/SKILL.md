---
name: guncut-video-motoru
description: >-
  GünCut Otonom 3B Sinema Video Motoru (c:\Users\User\Desktop\guncut-video-motoru).
  Video üreten yapay zekâ veya ücretli API kullanmadan; AgX sinema renk hattı, 4 HDRI, 10 gerçek fotoğraf PBR doku,
  GTAO, Bokeh alan derinliği, hacimsel ışık huzmeleri, yağmur/toz, 360° tam 3B heykel iskeletli Gündüz v4,
  gerçekçi 3B hikâye oyuncusu Deniz, 15 hazır 3B ortam, 14 Sculta 3B model + anlık Sculta WASM 3B modelleme,
  TTS, stereo Foley/BGM ve -14 LUFS mastering ile tamamen kodla
  (HyperFrames + Three.js 0.187) otonom 1080×1920 @ 30fps Shorts/Reels/Sinema videoları üretir.
  Kullanıcı bir konu verip "güncut video motoruyla video yap", "sinema short yap", "gündüz 3B video üret",
  "proje.json'dan video render al" dediğinde kullan.
---

# GünCut Otonom Ajan 3B Sinema Video Motoru

> **Motor Kök Klasörü:** `c:\Users\User\Desktop\guncut-video-motoru`
> *(Başka bir klasörden çağrıldıysan önce bu klasöre geçerek komutları çalıştır. Manuel masaüstü uygulaması olan `c:\Users\User\Desktop\güncut` klasörüne asla dokunma!)*

Bu motor, **GünCut 3B Sinema Stüdyosunun** tüm görsel, karakter, nesne, ışık, ortam, Sculta 3B ve animasyon gücünü **tamamen otonom ajan kontrolüne** açar. Ajanlar videoları iki modda üretebilir:
1. **Tam Kod Kontrollü Mod (`scene.js` + `CinemaDirector`):** En yüksek yaratıcı özgürlük — her sahneyi, kamerayı, ışık huzmesini, karakter jestini, özel Sculta nesnesini ve kelimeye senkron hareketi doğrudan JS ile yönet.
2. **JSON / `proje.json` Bildirimsel Modu (`npm run from-spec`):** Bir sahne/proje JSON tanımını (veya kullanıcının manuel GünCut'tan çıkardığı `proje.json` dosyasını) tek komutla tam sinema kalitesinde videoya çevir.

---

## Mevcut 2 Görsel Tarz (`--style`)

| Tarz (`--style`) | Görsel Dil | Motor & Altyazı |
| :--- | :--- | :--- |
| `cinema` *(varsayılan)* | AgX ton eşleme, 4 HDRI yansıma, 10 gerçek PBR doku, GTAO, Bokeh DOF, 5 sinema renk paketi, hacimsel ışık huzmeleri, 3B heykel Gündüz v4, 14 Sculta 3B model | `CinemaDirector` + `SceneFactory` + beyaz `76px` pop-in 1–2 kelime altyazı (`Y=%70.55`) |
| `realistic_3d` | Gündüz ofiste anlatır. Hikâye sahnelerinde gerçekçi insan karakterler eylemi canlandırır. | Gündüz ile aynı üretim akışı. [Karakter, mekân ve lisans](references/gercekci-3d.md) |

---

## Hazır Varlık Envanteri (Tek Komutla Gör: `npm run catalog`)

- **15 Hazır 3B Ortam:**
  - Saatçi atölyesi `realistic_workshop` ve hareketli dişli düzeneği `prop_gear_train`
  - Sinema Gündüz Ofisleri (PBR): `gunduz_studio_clean`, `gunduz_night_exec`, `gunduz_daylight_creator`
  - Dramatik Sinema Setleri (PBR): `cinema_podcast_studio`, `night_rain_street` *(ıslak asfalt + neon + yağmur)*, `cinematic_library_cafe` *(tuğla + kitaplıklar + Edison)*, `empty_stage`
  - Gerçekçi PBR Mimari & Dış Mekân Setleri: `realistic_office`, `realistic_briefing`, `realistic_hangar`, `realistic_storage`, `realistic_loft`, `realistic_town`, `realistic_village`
- **5 Hazır Sinema Renk Paketi (`cinema.look`):** `dramatic_film`, `noir_night`, `golden_cinema`, `clean_studio`, `natural_raw`
- **3B Karakterler:** `char_gunduz` *(360° tam 3B heykel iskeletli Gündüz v4 — 9 ifade, 10 jest, lip-sync, salınan püskül, 3B ampul/kulaklık/?, el aksesuarları)*, `char_deniz` *(gerçekçi hikâye oyuncusu)*, `char_gunduz_sculta_glb`
- **5 Sinematik Işık Kaynağı:** `light_spot_beam`, `light_softbox`, `light_warm_lamp`, `light_point`, `light_rim`
- **50 Hazır Açık Kaynaklı CC0 3B `.glb` Model (Poly Haven CC0, Meshopt + WebP Optimize):** `polyhaven_Camera_01`, `polyhaven_vintage_video_camera`, `polyhaven_Television_01`, `polyhaven_boombox`, `polyhaven_cassette_player`, `polyhaven_security_camera_01`, `polyhaven_alarm_clock_01`, `polyhaven_mantel_clock_01`, `polyhaven_vintage_pocket_watch`, `polyhaven_desk_lamp_arm_01`, `polyhaven_CashRegister_01`, `polyhaven_modern_arm_chair_01`, `polyhaven_sofa_02`, `polyhaven_wooden_table_02`, `polyhaven_metal_office_desk`, `polyhaven_Lantern_01`, `polyhaven_brass_candleholders`, `polyhaven_street_lamp_01`, `polyhaven_Drill_01`, `polyhaven_metal_tool_chest`, `polyhaven_chess_set`, `polyhaven_marble_bust_01`, `polyhaven_treasure_chest`, `polyhaven_vintage_suitcase`, `polyhaven_seadogs_compass`, `polyhaven_tea_set_01`, `polyhaven_potted_plant_02`, `polyhaven_fern_02`, `polyhaven_tree_small_02`, `polyhaven_fire_hydrant` ve daha fazlası (tam liste: `npm run catalog`).
- **14 Hazır Sculta 3B `.glb` Modeli + Anlık Sculta WASM Üretici:** `sinema_kamerasi`, `yonetmen_klakesi`, `podcast_mikrofon_pro`, `altin_kupa`, `megafon`, `telefon_gimbal`, `fikir_ampulu_standi`, `kum_saati`, `mini_roket`, `altin_para_yigini`, `espresso_makinesi`, `kronometre`, `buyutecli_kitaplar`, `modern_masa_lambasi`
- **9 GPU Sahne Geçişi:** `cut`, `cut_punch`, `dissolve`, `whip_left`, `whip_right`, `whip_up`, `zoom_in`, `zoom_out`, `flash`

---

## Referans Kılavuzları (İhtiyaç Anında Oku)

| Dosya | Ne Zaman Oku |
| :--- | :--- |
| [references/cinema-motor-api.md](./references/cinema-motor-api.md) | `CinemaDirector`, `SceneFactory`, `StudioProjectPlayer`, 15 ortam, 5 sinema renk paketi, 5 ışık, HDRI/PBR ve volumetrikler için |
| [references/gercekci-3d.md](./references/gercekci-3d.md) | Gerçekçi 3D hikâye akışı, `DenizRig`, saatçi atölyesi ve lisans bilgileri için |
| [references/sculta-ve-katalog-api.md](./references/sculta-ve-katalog-api.md) | 14 hazır Sculta 3B modeli kullanırken veya `.sculta` koduyla sıfırdan yeni 3B `.glb` nesnesi üretirken |
| [references/gunduz-studio-api.md](./references/gunduz-studio-api.md) | 3B heykel `GunduzRig` v4 ifadeleri, jestleri, aksesuarları ve 3 PBR Gündüz ofisi için |
| [references/senaryo-formulu.md](./references/senaryo-formulu.md) | 5 perdeli 45–65 sn hikâye senaryosu, kanca, dönüş ve görsel plan yazarken |
| [references/ses-ve-mikser.md](./references/ses-ve-mikser.md) | TTS, özel ses dosyası bağlama, stereo Foley/BGM sentezi ve -14 LUFS mastering için |

---

## Uçtan Uca Otonom Üretim Akışı (6 Adım)

> Tüm komutları `c:\Users\User\Desktop\guncut-video-motoru` klasöründen çalıştır.

### 1. Senaryo ve Proje İskeleti

**Gerçekçi 3D seçildiyse** [üretim kılavuzunu](references/gercekci-3d.md) izle. Gündüz kendi ofisinde açılışı yapar ve anlatıdaki dönüm noktalarında yeniden kadraja girer. Aradaki aksiyonu konunun gerektirdiği insanlarla, nesnelerle ve yakın planlarla canlandır. Gündüz seslendirmeyi aksiyon boyunca sürdürür. Örnek dişli hikâyesini yeni konuyla değiştir.
```powershell
npm run catalog
npm run new-short -- <proje-slug> 60 --style cinema
```
- Konuyu 5 perdeli senaryoya dök ve `projects/<proje-slug>/script.txt` dosyasına kaydet (selam/giriş klişesi yok, ilk kelime `0.0s`'de!).
- **Alternatif (JSON/Spec Modu):** Hazır bir `proje.json` veya JSON senaryo dosyan varsa tek komutla projeye çevir:
  ```powershell
  npm run from-spec -- --spec <yol/proje.json> --slug <proje-slug>
  ```

### 2. 3 Kademeli 3B Model Çözümleme (Yerel Assets → Poly Haven CC0 API → Sculta WASM)
Hikâyede ihtiyaç duyduğun her 3B nesne için **mutlaka önce `resolve-asset` çalıştır**:
```powershell
npm run resolve-asset -- "<nesne adı>" --project projects/<proje-slug>
```
Bu komut 3 kademeyi sırayla otomatik yürütür:
1. **Kademe 1 — Yerel Assets (`FOUND_LOCAL`):** Önce `engine/assets/models/` (50 hazır Poly Haven CC0 `.glb` + 14 Sculta `.glb` + proje `custom` klasörü) içinde arar.
2. **Kademe 2 — Poly Haven CC0 API (`DOWNLOADED_POLYHAVEN`):** Yerelde yoksa ücretsiz, API anahtarsız **Poly Haven CC0 API**'sinde (`https://api.polyhaven.com`) arar, indirir ve otomatik olarak tek dosyalı **Meshopt + Quantize + WebP `.glb`** biçimine optimize ederek kataloğa ve proje klasörüne ekler.
3. **Kademe 3 — Sculta WASM Fallback (`FALLBACK_SCULTA`):** Poly Haven'da da uygun model yoksa kendi su geçirmez `.glb` modelini Sculta WASM ile üretirsin:
```powershell
npm run sculta-build -- --code <tarif.sculta> --out projects/<proje-slug>/assets/models/custom/<nesne>.glb
```
> İsteğe bağlı doğrudan Poly Haven araması/indirmesi veya toplu model optimizasyonu:
> `npm run polyhaven -- search "<sorgu>" --type models|textures|hdris`
> `npm run polyhaven -- fetch <assetId> --type models|textures|hdris --res 1k --project projects/<proje-slug>`
> `npm run optimize-models`

### 3. Otomatik Gemini Voice Seslendirme ve Altyazı
Varsayılan seslendirme motoru **Gemini Voice (`gemini-3.8-flash-tts`)**'tur (`.env` dosyasındaki `GEMINI_API_KEY` veya `gemini-api` CLI ile otomatik çalışır):
```powershell
npm run tts -- --project projects/<proje-slug> --voice Charon
```
- Diğer hazır Gemini sesleri: `Kore`, `Puck`, `Charon`, `Aoede`, `Fenrir`, `Algenib`, `Gacrux`, `Sulafat`, `Enceladus` (isteğe bağlı `--delivery "energetic, engaging narrator"` ile tonlama verilebilir; `--provider edge` ile çevrimdışı Edge TTS yedeği de desteklenir).
- `projects/<proje-slug>/captions.js` içindeki `VOICE_DURATION` (+0.2 sn nefes payı) değerini `index.html` içindeki `data-duration` ve `_d` ile birebir eşitle!

### 4. Stereo Foley / SFX ve Çok-Ruh-Halli Sidechain BGM Sentezi
```powershell
npm run synth-audio -- --project projects/<proje-slug> --sfx all --bgm-duration <sure> --moods "0-18:curious,18-38:action,38-52:noir,52-60:happy"
```
- `index.html` içine `voice.mp3`, `bgm.wav`, ortam yatağı (`amb_*`) ve fiziksel hareketlere senkron `<audio id="sfx-..." class="clip">` etiketlerini ekle (`crossorigin` koyma, benzersiz `id` ver).

### 5. 3B Sinema Sahnelerini Kodla (`scene.js`)
- `CinemaDirector`, `createCinemaEnvironment`, `createCatalogObject`, `loadCinemaGlb`, `preloadGunduzTextures`, `setAssetBaseUrl('./assets')` ve `applyCameraTrack` kullan.
- **Zorunlu Frame 0 Determinizm Kuralı:** `director.mount('main')` öncesinde **mutlaka** `await director.prepare()` çağır! Bu sayede tüm HDRI, PBR dokular, `gunduz_3d.glb`, ifade PNG'leri, Sculta `.glb` modelleri ve `RCBlack` font Frame 0'dan önce %100 hazır olur.

### 6. Doğrulama, Görsel Snapshot QA, Render, -14 LUFS Mastering ve Nicel Teşhis
Tek komutla tüm hattı çalıştır (Windows `ffprobe-static` yolu otomatik bağlanır):
```powershell
# Önce check + görsel kontrol kareleri al ve PNG'leri gözle incele!
npm run render -- --project projects/<proje-slug> --snapshot 0.8,5.5,12.0,22.0,35.0,48.0

# Görsel QA temizse tam render + -14.0 LUFS mastering + diagnose.py çalıştır:
npm run render -- --project projects/<proje-slug> --render --master --diagnose
```

---

## Kesin Kalite Kapıları (Zorunlu)

1. **Video üreten yapay zekâ veya ücretli API YASAK.** Tüm görseller Three.js + Sculta WASM + Canvas2D ile deterministik kodlanır.
2. **Sıfır Tıkanma, Sıfır Kafa Çakışması, Sıfır Kesik Kafa:**
   - Karakterler `+Z` yönüne bakar; iç mekânda masanın arkasına yerleştir (`z = desk.z - 0.55`).
   - Kamera özneye yakın stüdyoda `>= 1.65m`, genel sahnede `>= 2.1m` mesafede dursun.
   - Yan yana iki karakter merkezi arası `>= 1.08m` olsun.
3. **Dinamik Kamera:** Kamera asla uzun süre donuk kalmasın (`Kamera Medyan Hız >= 5.5 %/sn`, `Ölü/Statik Kare <= %3.0`, her 1.5s+ keyframe aralığında `>= 0.7m` hareket).
4. **Görsel QA Zorunlu:** Final render öncesi mutlaka `--snapshot` PNG karelerini açıp gözle kontrol et (3B Gündüz yüz/kep/püskül temizliği, ışık dengesi, altyazı okunurluğu, boş/karanlık kadraj kontrolü).
5. **Ses Standardı:** `final.mp4` `-14.0 LUFS / -1.8 dBFS` mastered olmalı; kuru `whoosh` spami yerine sahneye uygun ortam yatağı + fiziksel foley + sidechain BGM kullanılmalı.

# GünCut Otonom Ajan 3B Sinema Video Motoru

Yapay zekâ ajanlarının sıfırdan sona tamamen otonom olarak **1080×1920 @ 30fps** sinema kalitesinde YouTube Shorts, Instagram Reels ve dikey hikâye videoları üretebildiği, %100 kod tabanlı ve sıfır ücretli 3B video motoru.

## Öne Çıkan Özellikler

- **Sinema Görüntü Motoru (Three.js 0.187.0):** AgX ton eşleme, 4 çevrimdışı HDRI ortam yansıması, 10 gerçek fotoğraf PBR doku seti, GTAO, seçici Bloom, gerçek derinlik tabanlı Bokeh alan derinliği, 6 hazır sinema renk paketi, 35mm film greni, SMAA ve 9 GPU sahne geçişi (`cut`, `cut_punch`, `dissolve`, `whip_left`, `whip_right`, `whip_up`, `zoom_in`, `zoom_out`, `flash`).
- **15 Hazır 3B Ortam + 2 Tarz (`cinema`, `realistic_3d`):** 3 PBR Sinema Gündüz Ofisi, 3 dramatik sinema mekânı (Podcast Stüdyosu, Yağmurlu Gece Sokağı, Sıcak Kütüphane/Kafe), Sonsuz Fon Stüdyosu, Saatçi Atölyesi ve 7 gerçekçi PBR iç/dış mekân seti.
- **Karakterler ve Animasyonlar:** 360° tam 3B heykel iskeletli **Gündüz v4** (9 ifade, 10 jest, 3B lip-sync, salınan püskül, 3B aksesuarlar) ve gerçekçi hikâye oyuncusu **Deniz** (`DenizRig`).
- **Sculta WASM 3B Model Üretici + 14 Hazır `.glb` Model:** Ajanlar hazır 14 modeli anında kullanabilir veya `.sculta` koduyla hikâyeye özel su geçirmez yeni 3B `.glb` nesneleri üretebilir.
- **İki Yönlü Çalışma:** Hem tam kod kontrollü `scene.js` hem de `proje.json` / JSON spec üzerinden tek komutla render (`npm run from-spec`).
- **Tam Otonom Ses & Kalite Hattı:** Ücretsiz Edge TTS + kelime bazlı altyazı, 48kHz stereo Foley/SFX + konuşmaya göre kısılabilen (sidechain) müzik sentezi, HyperFrames headless render, `-14.0 LUFS` ses mastering ve `diagnose.py` nicel kalite testi.

## Gerçekçi 3D

`npm run new-short -- benim-projem 45 --style realistic_3d` komutuyla Gündüz’ün anlattığı örnek bir proje açılır. Gündüz kendi ofisine ara sahnelerde geri döner. Deniz atölyede dişlileri çalıştırır. JSON projelerinde `"style": "realistic_3d"` seçilir. Varsayılan tarz `cinema` olarak kalır.

[Üretim kılavuzu ve kaynak bilgisi](.agents/skills/guncut-video-motoru/references/gercekci-3d.md) · [Örnek atölye sahnesi](projects/deniz-atolye/scene.js)

Hikâye oyuncusu Deniz’in yüzü Lee Perry-Smith’in [Infinite, 3D Head Scan](https://github.com/mrdoob/three.js/tree/r187/examples/models/gltf/LeePerrySmith) çalışmasından uyarlanmıştır ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). Yayımlanan videolarda bu atfı koruyun.

## Kurulum

```powershell
npm install
npm run build-addons
```

## Hızlı Komutlar

```powershell
# Tüm ortam, karakter, animasyon, ışık ve 3B model kataloğunu gör
npm run catalog

# Yeni proje aç
npm run new-short -- benim-videom 45 --style cinema

# Mevcut bir proje.json dosyasını doğrudan projeye çevir
npm run from-spec -- --spec yol/proje.json --slug benim-videom

# 3 kademeli 3B nesne çözümle (Yerel Assets -> Poly Haven CC0 API -> Sculta WASM fallback)
npm run resolve-asset -- "vintage fener" --project projects/benim-videom

# Doğrudan Poly Haven CC0 araması veya indirmesi (models | textures | hdris)
npm run polyhaven -- search "lantern" --type models
npm run polyhaven -- fetch Lantern_01 --type models --res 1k --project projects/benim-videom

# Poly Haven'da yoksa yeni 3B Sculta nesnesi üret
npm run sculta-build -- --code model.sculta --out projects/benim-videom/assets/models/custom/model.glb

# Seslendirme (varsayılan: Gemini Voice — .env içinde GEMINI_API_KEY gerektirir) + altyazı ve stereo SFX/BGM üret
npm run tts -- --project projects/benim-videom --voice Charon
npm run synth-audio -- --project projects/benim-videom --sfx all --bgm-duration 46 --moods "0-15:curious,15-35:noir,35-46:happy"

# Doğrula, snapshot al, render et, -14 LUFS mastering ve teşhis çalıştır
npm run render -- --project projects/benim-videom --snapshot 1.0,10.0,25.0 --render --master --diagnose
```

## Ajan Skilli

Ajan kullanım talimatları ve tüm API referansları [`.agents/skills/guncut-video-motoru/SKILL.md`](./.agents/skills/guncut-video-motoru/SKILL.md) içindedir.

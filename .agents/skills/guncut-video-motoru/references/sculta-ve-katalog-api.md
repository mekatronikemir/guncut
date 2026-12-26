# Sculta 3B Modelleme & Hazır Model Kataloğu API Kılavuzu

GünCut Video Motoru içinde **14 adet hazır su geçirmez 3B `.glb` modeli** ve sıfırdan yeni 3B nesne üretmek için gömülü **Sculta WASM** motoru bulunur. Tüm yüklenen `.glb` modelleri `upgradeGlbMaterials` ile otomatik olarak fiziksel sinema materyallerine (fırçalanmış metal, cam/lens clearcoat, ahşap mikro-normal, seçici bloom parıltı) yükseltilir.

## 1. Hazır 14 Sculta 3B Modeli

`createCatalogObject` veya `loadCinemaGlb` ile anında sahneye eklenebilir:

| Katalog ID | Dosya Yolu (`assets/...`) | Açıklama |
| :--- | :--- | :--- |
| `sculta_sinema_kamerasi` | `models/sculta/sinema_kamerasi.glb` | Tripodlu, güneşlikli ve parlayan kırmızı REC ışıklı 3B sinema kamerası |
| `sculta_yonetmen_klakesi` | `models/sculta/yonetmen_klakesi.glb` | Siyah-beyaz şeritli klasik film/Reels yönetmen klakesi |
| `sculta_podcast_mikrofon_pro` | `models/sculta/podcast_mikrofon_pro.glb` | Ağır tabanlı, shock-mount halkalı ve mavi LED'li yayın mikrofonu |
| `sculta_altin_kupa` | `models/sculta/altin_kupa.glb` | Mermer kaideli, çift kulplu parlak altın şampiyonluk kupası |
| `sculta_megafon` | `models/sculta/megafon.glb` | Kanca/duyuru sahneleri için kırmızı-beyaz stilize megafon |
| `sculta_telefon_gimbal` | `models/sculta/telefon_gimbal.glb` | Masaüstü dikey Reels çekim standı ve ekranlı telefon |
| `sculta_fikir_ampulu_standi` | `models/sculta/fikir_ampulu_standi.glb` | Sıcak sarı parlayan masaüstü fikir/eureka ampulü |
| `sculta_kum_saati` | `models/sculta/kum_saati.glb` | Zaman/sınav vurguları için ahşap çerçeveli klasik kum saati |
| `sculta_mini_roket` | `models/sculta/mini_roket.glb` | Büyüme/hız metaforları için 3 kanatlı kırmızı-beyaz roket |
| `sculta_altin_para_yigini` | `models/sculta/altin_para_yigini.glb` | Üç kuleli altın sikke ve külçe yığını |
| `sculta_espresso_makinesi` | `models/sculta/espresso_makinesi.glb` | Krom/kobalt modern espresso makinesi |
| `sculta_kronometre` | `models/sculta/kronometre.glb` | Geri sayım/tempo sahneleri için kırmızı düğmeli kronometre |
| `sculta_buyutecli_kitaplar` | `models/sculta/buyutecli_kitaplar.glb` | 3 ciltli kitap + üstünde 3B büyüteç |
| `sculta_modern_masa_lambasi` | `models/sculta/modern_masa_lambasi.glb` | Mafsallı çift kollu, sıcak sarı başlık içi parlayan mimar lambası |

### `scene.js` İçinde Kullanım

```js
import { createCatalogObject, loadCinemaGlb } from './lib/engine/cinema/index.js';

// Yöntem 1: Katalogdan tek satırda
const kupa = createCatalogObject({
  id: 'kupa_1',
  catalogId: 'sculta_altin_kupa',
  kind: 'sculta',
  position: [0.55, 0.80, -0.38],
  rotation: [0, -25, 0],
  scale: [0.85, 0.85, 0.85],
});
office.scene.add(kupa.root);

// Yöntem 2: Özel üretilmiş bir .glb dosyasını doğrudan yükleme
const customObj = loadCinemaGlb('models/custom/antik_anahtar.glb', { isExternal: false });
customObj.position.set(0, 0.8, -0.4);
office.scene.add(customObj);
```

---

## 2. Anlık Sıfırdan 3B Nesne Üretimi (`npm run sculta-build`)

Senaryoda katalogda olmayan bir nesne (ör. altın taç, antik kalkan, roket rampası, kahve fincanı, masa saati) gerektiğinde `.sculta` kodu yazıp doğrudan projeye `.glb` olarak derle:

```powershell
npm run sculta-build -- --code projects/<slug>/custom_prop.sculta --out projects/<slug>/assets/models/custom/custom_prop.glb
```

Veya tek satır inline:
```powershell
npm run sculta-build -- --inline 'base = cyl(0.12, 0.04, segs=24, z0=0) | mat("gold", color=(0.95,0.78,0.22), metallic=0.9, roughness=0.2)' --out projects/<slug>/assets/models/custom/plaka.glb
```

### Sculta-Pipe Kısa Sözdizimi Referansı
- **Koordinat:** Z-up metre (GLB çıktısında otomatik Three.js Y-up'a döner).
- **Temel şekiller:** `box(w, d, h, z0=0)`, `cyl(r, h, segs=24, z0=0, axis=z)`, `cone(r1, r2, h, segs=24, axis=z)`, `sphere(r, segs=24, rings=16)`, `torus(R, r, segs=24, rings=12)`, `revolve([(r, z), ...], segs=28)`, `arc_tube(center=(x,y,z), rx=..., rz=..., start=..., end=..., r=...)`.
- **Dönüşüm & Pah:** `| move(x, y, z)`, `| rot(rx, ry, rz)` *(derece)*, `| bevel(vertical, r, segs=2)`.
- **Materyal:** `| mat("isim", color=(r,g,b), metallic=0.0..1.0, roughness=0.0..1.0)`.
  - İsim ipuçları (`materialUpgrader` otomatik tanır): `gold`/`chrome`/`steel`/`metal` → fırçalanmış metal; `glass`/`lens` → fiziksel cam; `glow`/`bulb`/`led`/`rec_red`/`screen` → seçici parıltı (bloom); `wood`/`walnut`/`oak` → ahşap; `marble`/`ceramic` → cilalı yüzey!

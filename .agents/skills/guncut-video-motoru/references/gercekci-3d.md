# Gerçekçi 3D hikâye üretimi

Gündüz hem sunucu hem dış sestir. Açılışta, sorunun yön değiştirdiği ara sahnelerde ve sonuçta kendi ofisinde görünür. Hikâye sahnelerinde kamera olaya döner. İnsanlar anlatılan işi yapar. Bir karakterin konuşması yalnızca senaryoda repliği varsa açılır.

## Yeni proje

```sh
npm run new-short -- hikayem 27 --style realistic_3d
npm run from-spec -- --spec proje.json --slug hikayem-json
```

İlk komut örnek dişli hikâyesinin süresini verilen saniyeye uyarlar. Yeni konuyu hazırlarken `scene.js` içindeki `realisticStory(...)` çağrısını kendi sahne dizinle değiştir. [Örnek plan](../../../../engine/realisticStory.js) sırayla Gündüz'ü, ustayı, iki çarkı, Gündüz'ün çözümünü ve üç çarkın hareketini gösterir. `new-short` mevcut projelerin elle yazılmış sahne dosyalarını korur.

## Oyuncular ve ara sahneler

- `role: "narrator"` planında `char_gunduz` eksikse oynatıcı onu ekler. Gündüz’ün standart stüdyosu, ışıkları, ifade dokuları, jestleri ve 3B modeli korunur. Mevcut bir Gündüz nesnesinin konumu ve ayarları aynen kullanılır.
- `role: "story"` planında oyuncuları ve nesneleri senaryo belirler. İnsan karakter için `char_deniz`, günlük giysi için `outfit: "casual"`, iş önlüğü için `outfit: "artisan"` kullan. `shirtColor` gömlek rengini belirler. `poseMode` seçenekleri `standing`, `seated` ve `walk`. Yürüme döngüsünde konumu sahne kodundaki rotaya göre güncelle.
- Rol belirtilmezse mevcut Gündüz nesnesi anlatıcı planını belirler. Karakter kimlikleri otomatik olarak başka bir karaktere çevrilmez. Yalnızca nesne veya mekân gösteren planlar boş bırakılabilir.
- Kamera hareketi, altyazı, ses ve render için diğer tarzlardaki `StudioProjectPlayer`, `CinemaDirector` ve `SceneFactory` akışını kullan. İsteğe bağlı `narrationLevel(t)` fonksiyonu, proje zamanında 0 ile 1 arasında ağız açıklığı döndürür. Doğrudan JS ile çalışırken Gündüz dokularını önceden yükle ve Gündüz planına `role: 'narrator'` ver.

## JSON örneği

```json
{
  "style": "realistic_3d",
  "scenes": [
    {"role":"narrator","duration":3,"environment":"gunduz_studio_clean"},
    {
      "role":"story","duration":5,"environment":"realistic_workshop",
      "objects":[
        {"catalogId":"char_deniz","params":{"gesture":"operate","outfit":"artisan","speaking":false}},
        {"catalogId":"prop_gear_train","position":[0,1.174,0.46]}
      ]
    },
    {"role":"narrator","duration":2,"objects":[
      {"catalogId":"char_gunduz","params":{"speaking":true,"expression":"idea","gesture":"chin_think"}}
    ]}
  ]
}
```

## Sahneye özel animasyon

Yeni ortamı senaryoya göre kur. Nesnelerin boyutlarını metre cinsinden ayarla. El teması, yüzey gölgeleri ve kameranın baktığı noktayı örnek karelerde kontrol et. Mekanizmanın ayrıntı çekimlerinde gerekirse `disableFramingGuard: true` ile karakter kadraj korumasını yalnızca o planda kapat.

Atölyede `operate` hareketi ile `prop_gear_train` aynı zaman çizelgesini paylaşır. Aynı eylemi birkaç çekime bölerken ikisine de aynı `timeOffset` ve `timeScale` değerlerini ver. Mekanizma ilk 5,2 saniyede ters yönlü döner. Ardından büyük çarklar ayrılır, usta üçüncü çarkı takar ve 10,98 saniyeden sonra iki dış çark aynı yöne döner.

```sh
npm run new-short -- deniz-atolye 27 --style realistic_3d
npm run render -- --project projects/deniz-atolye --check --snapshot 1,4,9,15,18,21,26
node --test scripts/realistic-3d.test.mjs
```

## Yayınlarda kaynak gösterimi

Deniz’in yüz geometrisi ve dokusu Lee Perry-Smith’in [Infinite, 3D Head Scan](https://github.com/mrdoob/three.js/tree/r187/examples/models/gltf/LeePerrySmith) çalışmasından uyarlanmıştır. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) kapsamında yüz oranları, saç, renklendirme ve mimikler değiştirilmiştir. Bu bilgiyi ve bağlantıları Deniz’in yer aldığı video açıklamalarına ekle.

## Çekim planı ve denetim

Her cümle için anlatıcı veya fiziksel eylem seç. Gündüz ofiste 2,5–5 saniyelik bir soruyla açar. Olayın geçtiği yerde önce hareketi, sonra malzeme ile elin temasını göster. Çözümde 2–4 saniye ofise dön, son 4–7 saniyeyi net bir çağrıya ayır. Aynı ortam, kamera ve pozu üç kez kullanma. İlgisiz sokak yürüyüşü veya hareketsiz masa planı ekleme. `--check` açılışı, kapanışı, eylem varlığını ve tekrarları denetler. Metin ile eylemin anlam bakımından uyuştuğunu karelerden ayrıca doğrula.

[Marangozluk](../../../../projects/carpentry-demo/spec.json) ve [Zeigarnik](../../../../projects/zeigarnik-v2/spec.json) dosyalarını örnek al. Aşağıdaki komutlar iki örneğin çevrimdışı varlıklarını kurar.

```sh
npm run new-short -- carpentry-demo 18 --style realistic_3d
npm run new-short -- zeigarnik-v2 32 --style realistic_3d
npm run render -- --project projects/carpentry-demo --snapshot 1.5,6,11.5,16
npm run render -- --project projects/zeigarnik-v2 --snapshot 1,6,9,12,17,22,25,30
```

Şablonlarda ses kaydı yoktur. `npm run tts -- --project projects/carpentry-demo --custom-audio kayit.wav` ile kaydı işle. `assets/voice.mp3` dosyasını projenin ses kanalına ekle. Oynatıcı aynı dizindeki 30 Hz `voice_envelope.json` dosyasını konuşan karakterler için okur. `narrationLevel(t)` verilirse önceliklidir. Altyazıda `words` dizisinin her elemanı `text`, `start`, `end` taşır. Zamanlar proje başından itibaren saniyedir. Kelime zamanları yoksa süre eşit bölünür.

| Ortam | Eylemler |
| --- | --- |
| `realistic_carpentry_shop` | `carpentry_saw`, `carpentry_hammer`, `carpentry_plane`, `carpentry_measure` |
| `realistic_cafe_1927` | `waiter_serve`, `waiter_write_order`, `barista_pour` |
| `realistic_study_room` | `study_write`, `study_phone_distract`, `type_laptop`, `read_book` |
| `realistic_workshop` | `operate_gears` |
| `realistic_kitchen`, `realistic_custom_stage` | `custom_ik` veya işe uygun hazır hareket |

`char_deniz.params` altında `outfit` veya `actorPreset` için casual, artisan, waiter, student, chef, office, lab seç. Her oyuncunun `appearance` alanında shirtColor, pantsColor, apronColor, hairColor, skinTone, glasses ve heightScale değiştirilebilir. Hazır eylemler araçlarını otomatik takar. Eksik aleti `sculta-build` ile üret. El başına `catalogId` veya `customGlbUrl` kullan. Konum ve offset metre, rotation derece cinsindendir. El hedefleri karakterin ayaklarına göre tanımlanır. +Z ileri, +Y yukarıdır. Anahtar zamanları 0–1 aralığındadır. frequency saniyedeki döngü sayısıdır. Verilmezse hareket çekim boyunca bir kez oynar.

```json
{
  "role":"story", "duration":4, "environment":"realistic_custom_stage",
  "stage":{"wall":"brick_wall","floor":"concrete","table":"steel","workSurface":1,"windowLight":2,"props":[]},
  "objects":[{"catalogId":"char_deniz","params":{
    "outfit":"lab","action":"custom_ik",
    "attachProps":{"rightHand":{"catalogId":"tool_pen","offset":[0,0,0.01]}},
    "actionTarget":{"frequency":1,"torsoLean":0.1,"lookTarget":[0,1,0.4],
      "rightHandTrack":[{"t":0,"pos":[-0.1,1.08,0.37]},{"t":0.5,"pos":[0,1.08,0.37]},{"t":1,"pos":[-0.1,1.08,0.37]}],
      "leftHandTrack":[{"t":0,"pos":[0.15,1.03,0.44]}]}}
  }]
}
```

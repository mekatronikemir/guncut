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

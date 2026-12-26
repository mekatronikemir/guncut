# Gerçekçi 3D ile üretim

Gündüz için kullandığın senaryo, çekim planı, sahne kodu, ses ve render sırasını izle. Yeni bir proje için aşağıdaki komutlardan birini kullan.

```sh
npm run new-short -- deniz-ofis 45 --style realistic_3d
npm run from-spec -- --spec proje.json --slug deniz-json
```

## Sahne ve karakter

Hem `CinemaDirector` hem `createCinemaEnvironment` için `style: 'realistic_3d'` gönder. Karakteri `createCatalogObject` ile `char_deniz` olarak oluştur, kökünü sahneye ekle ve her karede `updateManagedObjectAnimation(karakter, t, ortam.environmentId)` çağır. `director.prepare()` model ve dokuların yüklenmesini bekler. Yeni sahnelerde karakteri yeniden oluştur. Pozlar bağımsızdır.

Üç Gündüz ofisinde, podcast stüdyosunda ve kafede Deniz oturur. Konumu `[0,0,-1.19]` olarak ayarla. Diğer ortamlarda ayakta anlatım için `[0,0,0]` ile başla. Yakın çekimde göz yüksekliği otururken yaklaşık 1,34 m, ayaktayken 1,72 m olur. `speaking` zamana bağlı çene hareketini denetler. Fonem analizi yapılmaz.

`gesture` için `explain`, `open_hands`, `point_screen`, `wave`, `chin_think`, `panic_head`, `desk_lean`, `thumbs_up`, `hold_pen` ve `hold_phone` kullanabilirsin. Bakışı `lookYaw` ve `lookPitch` ile radyan cinsinden ayarla. Mimikler için örneğin `default`, `happy`, `sad`, `thinking` ve `surprised` seç. Gündüz’e özgü çizgi simgeler Deniz’de gösterilmez.

## JSON örneği

```json
{
  "name": "deniz-json",
  "style": "realistic_3d",
  "scenes": [{
    "environment": "gunduz_daylight_creator",
    "duration": 4,
    "objects": [{
      "id": "sunucu",
      "catalogId": "char_deniz",
      "params": { "speaking": true, "gesture": "explain", "expression": "happy" }
    }]
  }]
}
```

Bu tarzda mevcut JSON dosyalarındaki `char_gunduz` girdileri de Deniz olarak oynatılır. Kaynak dosya değişmez. Diğer karakter seçimleri ve sahneye özel `cinema` ayarları korunur.

## Yeni mekân

Senaryodaki mekân için uygun ortamı temel al. Duvar, mobilya ve nesneleri sahne kodunda ölçülü yerleştir. Malzemeleri `createPbrMaterial` ile hazırla. Kadraj ve ışığı senaryoya göre düzenle. Örnek atölye, hangara çalışma tezgâhı, aletler ve yerel ışık ekler. Yeni bir motor veya metinden otomatik sahne üreten hizmet gerekmez.

```sh
npm run new-short -- deniz-atolye 4 --style realistic_3d
npm run render -- --project projects/deniz-atolye --check --snapshot 0.8,3.0
```

Mevcut projede `new-short` motoru ve dosyaları günceller. Elle yazılan `scene.js` korunur. Tarz değiştirirken bu dosyadaki tarz ve karakteri de güncelle.

## Yayınlarda kaynak gösterimi

Deniz’in yüz geometrisi ve dokusu Lee Perry-Smith’in [Infinite, 3D Head Scan](https://github.com/mrdoob/three.js/tree/r187/examples/models/gltf/LeePerrySmith) çalışmasından uyarlanmıştır. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) kapsamında yüz oranları, saç, renklendirme ve mimikler değiştirilmiştir. Bu bilgiyi ve bağlantıları Deniz’in yer aldığı video açıklamalarına ekle.

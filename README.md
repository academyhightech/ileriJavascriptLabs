# İleri JavaScript · Uygulamalar

Prof. Dr. Ismail KIRBAS · [academy/hightech](http://www.academyhightech.com) · info@academyhightech.com

Bu depoda kitabın 14 bölümünün deneyleri ve örnek çözümleri bulunur. Komutları depo kökünde Node.js 24.12 veya daha yeni bir 24.x sürümüyle çalıştırın.

```sh
npm --prefix ornekler ci
node ornekler/B04.akis.mjs
node --test "ornekler/B*.test.mjs" "ornekler/cozumler/B*.lab.mjs"
npm --prefix ornekler run types
```

[Akış deneyinde](ornekler/B04.akis.mjs) C salonuna ulaşınca dört bayt alınmış, üç kayıt üretilmiş ve temizlik bir kez yapılmış olmalı. [Yedi test](ornekler/B04.akis.test.mjs) erken çıkışı, kaynak hatasını ve yazma sırasını denetler.

[Pano ve posta](ornekler/B06.bekle.mjs) için `node --test ornekler/B06.bekle.test.mjs` komutunu çalıştırın. Üçüncü test zaman aşımından sonra teslimi gösterir.

[Parçalı CSV](ornekler/B07.csv.mjs) için `node --test ornekler/B07.csv.test.mjs` çalıştırın. Chrome ve bağımlılıklar kurulduktan sonra `node --test ornekler/B07.aktar.browser.mjs` ile kopyalamayı ve aktarımı karşılaştırın.

| Bölüm | Başlangıç dosyası |
|---|---|
| 01 | [B01.mjs](ornekler/B01.mjs) |
| 02 | [B02.mjs](ornekler/B02.mjs) |
| 03 | [B03.mjs](ornekler/B03.mjs) |
| 04 | [B04.mjs](ornekler/B04.mjs) |
| 05 | [Gözlemci](ornekler/B05.mjs) · [Doluluk panosu](ornekler/B05.pano.mjs) · [Dokuz test](ornekler/B05.pano.test.mjs) · [Anons sırası](ornekler/B05.sira.mjs) |
| 06 | [B06.mjs](ornekler/B06.mjs) |
| 07 | [B07.mjs](ornekler/B07.mjs) |
| 08 | [B08.mjs](ornekler/B08.mjs) |
| 09 | [B09.mjs](ornekler/B09.mjs) |
| 10 | [B10.ts](ornekler/B10.ts) |
| 11 | [B11.ts](ornekler/B11.ts) |

[Komut sırası](ornekler/B08.sira.mjs) için `node ornekler/B08.sira.mjs`, [yedi test](ornekler/B08.desen.test.mjs) için `node --test ornekler/B08.desen.test.mjs` çalıştırın. B08.a.mjs ve B08.b.mjs kasıtlı olarak ReferenceError üretir.

[İzleme hizmetini](ornekler/B09.iz.mjs) `node ornekler/B09.iz.mjs` ile açın. 8091 numaralı bağlantı noktasında `/report?n=7` kasıtlı olarak 500 verir. Ctrl+C ile kapatın. [Altı testi](ornekler/B09.iz.test.mjs) `node --test ornekler/B09.iz.test.mjs` ile çalıştırın. [Ölçüm](ornekler/B09.olcum.mjs) için `node ornekler/B09.olcum.mjs` kullanın. [Örnek CSV](ornekler/B09.olcum.csv) bu makinenin beş turunu gösterir.

Önce kendi çözümünüzü deneyin. [Örnek çözümleri](ornekler/cozumler) ayrı bir klasörde bulabilirsiniz. B10.hata.ts dosyaları, tür hatalarını göstermek için hazırlanmıştır.

Google Chrome kuruluysa aşağıdaki komut tarayıcı testlerini çalıştırır.

```sh
node --test "ornekler/*.browser.mjs" "ornekler/cozumler/*.browser.mjs"
```

[Sonuç türünü](ornekler/B10.sonuc.ts) ve [eksik dalı](ornekler/B10.eksik.ts) inceleyin. `node --test ornekler/B10.sonuc.test.mjs` sekiz test çalıştırır. Üç kasıtlı hata dosyasında derleyicinin çıkış kodu ve tanı iletisi denetlenir.

Arayüzleri karşılaştırmak için `npm --prefix ornekler start` komutunu çalıştırın ve [yerel uygulamayı](http://127.0.0.1:8111/) açın. Sunucuyu Ctrl+C ile durdurun.

[Yanıt yarışı](ornekler/B11.yaris.tsx) aynı sayfanın altındadır. `node --test ornekler/B11.yaris.browser.mjs` ile [ters sırada dönen yanıtları](ornekler/B11.yaris.browser.mjs), ikinci gönderimi, klavyeyi ve yeniden açılan paneli sınayın.

[Beş salon deneyini](ornekler/B12.mjs) `node ornekler/B12.mjs` ile çalıştırın. İptal ve tekrar için `node --test ornekler/B12.test.mjs ornekler/cozumler/B12.lab.mjs` komutunu kullanın.

[Dinleyici deneyi](ornekler/B13.mjs) için `node ornekler/B13.mjs` komutunu çalıştırın. İki paneli ve ortak kaydı `node --test ornekler/B13.test.mjs ornekler/cozumler/B13.lab.mjs` ile sınayın.

## Son dört koltuk

[Gişe](ornekler/B14.mjs) için `node ornekler/B14.mjs` komutunu çalıştırıp http://127.0.0.1:8114/ adresini açın. Kullanıcı dizininizdeki `ileri-js-B14.sqlite` doluluğu saklar. Yeni deney için kullanılmamış bir dosya adı verin. Örneğin `node ornekler/B14.mjs ikinci.sqlite` komutunu kullanın. Ctrl+C ile durdurun.

`node --test ornekler/B14.test.mjs ornekler/cozumler/B14.lab.mjs` ile çifte satış ve atölye deneylerini sınayın. Kurulumdan sonra Google Chrome ile `node --test ornekler/B14.browser.mjs` komutunu çalıştırın.

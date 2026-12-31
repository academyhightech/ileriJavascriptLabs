# İleri JavaScript · Uygulamalar

Prof. Dr. Ismail KIRBAS · [academy/hightech](http://www.academyhightech.com) · info@academyhightech.com

Bu depoda kitabın ilk 11 bölümünün deneyleri ve örnek çözümleri bulunur. Komutları depo kökünde Node.js 24.12 veya daha yeni bir 24.x sürümüyle çalıştırın.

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

Önce kendi çözümünüzü deneyin. [Örnek çözümleri](ornekler/cozumler) ayrı bir klasörde bulabilirsiniz. B10.hata.ts dosyaları, tür hatalarını göstermek için hazırlanmıştır.

Google Chrome kuruluysa aşağıdaki komut tarayıcı testlerini çalıştırır.

```sh
node --test "ornekler/*.browser.mjs" "ornekler/cozumler/*.browser.mjs"
```

Arayüzleri karşılaştırmak için `npm --prefix ornekler start` komutunu çalıştırın ve [yerel uygulamayı](http://127.0.0.1:8111/) açın. Sunucuyu Ctrl+C ile durdurun.

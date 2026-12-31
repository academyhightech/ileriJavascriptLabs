# İleri JavaScript · Uygulamalar

**v0.5.0 geliştirme çalışması** · [Beş uygulama ve yedi seçmeli laboratuvar](ornekler/SECMELI.md) · Kurulumdan sonra `node --test ornekler/U.test.mjs` ile 26 ek uygulama testini çalıştırın.

**v0.4.0 temel örnekleri** · [Hazırlık testi](ornekler/B01.hazirlik.test.mjs) · [Akış hatası ve iptal](ornekler/B04.pipeline.test.mjs) · [Erken ret](ornekler/B06.erken.test.mjs)

Prof. Dr. Ismail KIRBAS · [academy/hightech](http://www.academyhightech.com) · info@academyhightech.com

Bu depoda kitabın 14 bölümünün deneyleri ve örnek çözümleri bulunur. Komutları depo kökünde Node.js 24.12 veya daha yeni bir 24.x sürümüyle çalıştırın.

```sh
npm --prefix ornekler ci
node ornekler/B04.akis.mjs
node --test ornekler/U.test.mjs
node --test "ornekler/B*.test.mjs" "ornekler/cozumler/B*.lab.mjs"
npm --prefix ornekler run types
```

[Akış deneyinde](ornekler/B04.akis.mjs) C salonuna ulaşınca dört bayt alınmış, üç kayıt üretilmiş ve temizlik bir kez yapılmış olmalı. [Yedi test](ornekler/B04.akis.test.mjs) erken çıkışı, kaynak hatasını ve yazma sırasını denetler.

[Pano ve posta](ornekler/B06.bekle.mjs) için `node --test ornekler/B06.bekle.test.mjs` komutunu çalıştırın. Üçüncü test zaman aşımından sonra teslimi gösterir.

[Parçalı CSV](ornekler/B07.csv.mjs) için `node --test ornekler/B07.csv.test.mjs` çalıştırın. Chrome ve bağımlılıklar kurulduktan sonra `node --test ornekler/B07.aktar.browser.mjs` ile kopyalamayı ve aktarımı karşılaştırın.

| Bölüm | Başlangıç dosyası |
|---|---|
| 01 | [B01.mjs](ornekler/B01.mjs) |
| 02 | [B02.mjs](ornekler/B02.mjs) · [Kapanım ve paylaşılan bağlar](ornekler/B02.bag.test.mjs) |
| 03 | [B03.mjs](ornekler/B03.mjs) · [Prototip zinciri ve çağrı biçimleri](ornekler/B03.cagri.test.mjs) |
| 04 | [B04.mjs](ornekler/B04.mjs) |
| 05 | [Gözlemci](ornekler/B05.mjs) · [Doluluk panosu](ornekler/B05.pano.mjs) · [On test](ornekler/B05.pano.test.mjs) · [Anons sırası](ornekler/B05.sira.mjs) |
| 06 | [B06.mjs](ornekler/B06.mjs) · [Bekleme süreleri](ornekler/B06.olcum.mjs) · [Hata zinciri](ornekler/B06.zincir.mjs) · [Sıra ve hata testleri](ornekler/B06.zincir.test.mjs) |
| 07 | [B07.mjs](ornekler/B07.mjs) |
| 08 | [B08.mjs](ornekler/B08.mjs) |
| 09 | [B09.mjs](ornekler/B09.mjs) |
| 10 | [B10.ts](ornekler/B10.ts) |
| 11 | [B11.ts](ornekler/B11.ts) |
| 12 | [B12.mjs](ornekler/B12.mjs) |
| 13 | [B13.mjs](ornekler/B13.mjs) |
| 14 | [B14.mjs](ornekler/B14.mjs) |

[Komut sırası](ornekler/B08.sira.mjs) için `node ornekler/B08.sira.mjs`, [yedi test](ornekler/B08.desen.test.mjs) için `node --test ornekler/B08.desen.test.mjs` çalıştırın. B08.a.mjs ve B08.b.mjs kasıtlı olarak ReferenceError üretir.

[İzleme hizmetini](ornekler/B09.iz.mjs) `node ornekler/B09.iz.mjs` ile açın. 8091 numaralı bağlantı noktasında `/report?n=7` kasıtlı olarak 500 verir. Ctrl+C ile kapatın. [Altı testi](ornekler/B09.iz.test.mjs) `node --test ornekler/B09.iz.test.mjs` ile çalıştırın. [Ölçüm](ornekler/B09.olcum.mjs) için `node ornekler/B09.olcum.mjs` kullanın. [Örnek CSV](ornekler/B09.olcum.csv) bu makinenin beş turunu gösterir.

[Hazır işçiye veri gönderme](ornekler/B09.aktar.mjs) deneyini `node ornekler/B09.aktar.mjs` ile çalıştırın. [Örnek ölçümler](ornekler/B09.aktar.json) kurulum süresini ve 40 gidiş dönüşü ayrı gösterir. Sonuç ve tampon durumunu `node --test ornekler/B09.aktar.test.mjs` ile sınayın.

Önce kendi çözümünüzü deneyin. [Örnek çözümleri](ornekler/cozumler) ayrı bir klasörde bulabilirsiniz. B10.hata.ts dosyaları, tür hatalarını göstermek için hazırlanmıştır.

Google Chrome kuruluysa aşağıdaki komut tarayıcı testlerini çalıştırır.

```sh
node --test "ornekler/*.browser.mjs" "ornekler/cozumler/*.browser.mjs"
```

[Sonuç türünü](ornekler/B10.sonuc.ts) ve [eksik dalı](ornekler/B10.eksik.ts) inceleyin. `node --test ornekler/B10.sonuc.test.mjs` sekiz test çalıştırır. Üç kasıtlı hata dosyasında derleyicinin çıkış kodu ve tanı iletisi denetlenir.

[Aşamalı geçiş](ornekler/B10.gecis.mjs) için `npm --prefix ornekler run types:js` komutunu önce tek başına, sonra sonuna ` -- --checkJs` ekleyerek çalıştırın. İkinci koşuda [kasıtlı hatada](ornekler/B10.gecis.hata.mjs) TS2322 beklenir. Üç testi `node --test ornekler/B10.gecis.test.mjs` ile çalıştırın.

Arayüzleri karşılaştırmak için `npm --prefix ornekler start` komutunu çalıştırın ve [yerel uygulamayı](http://127.0.0.1:8111/) açın. Sunucuyu Ctrl+C ile durdurun.

[Panel deneyi](ornekler/B11.panel.browser.mjs) için `node --test ornekler/B11.panel.browser.mjs` çalıştırın. Bir panel beklerken diğer ikisini kullanın ve aynı görevdeki iki gönderimin kaç istek başlattığını karşılaştırın.

[Yanıt yarışı](ornekler/B11.yaris.tsx) aynı sayfanın altındadır. `node --test ornekler/B11.yaris.browser.mjs` ile [ters sırada dönen yanıtları](ornekler/B11.yaris.browser.mjs), ikinci gönderimi, klavyeyi ve yeniden açılan paneli sınayın.

[Beş salon deneyini](ornekler/B12.mjs) `node ornekler/B12.mjs` ile çalıştırın. İptal ve tekrar için `node --test ornekler/B12.test.mjs ornekler/cozumler/B12.lab.mjs` komutunu kullanın.

[DevTools deneyi](ornekler/B13.teshis.mjs) için `node ornekler/B13.teshis.mjs sizinti` ve `node ornekler/B13.teshis.mjs temiz` komutlarını ayrı ayrı çalıştırın. Yazdırılan dosyaları Chrome DevTools → Memory → Load profile ile açın. Summary görünümünde `SalonKaydi` örneklerini sayın. Görüntüler hassas veri içerebilir. Yerel tutun ve inceleme bitince silin. [Otomatik denetim](ornekler/B13.teshis.test.mjs) için `node --test ornekler/B13.teshis.test.mjs` çalıştırın.

[Dinleyici deneyi](ornekler/B13.mjs) için `node ornekler/B13.mjs` komutunu çalıştırın. İki paneli ve ortak kaydı `node --test ornekler/B13.test.mjs ornekler/cozumler/B13.lab.mjs` ile sınayın.

## Son dört koltuk

[Gişe](ornekler/B14.mjs) için `node ornekler/B14.mjs` komutunu çalıştırıp http://127.0.0.1:8114/ adresini açın. Kullanıcı dizininizdeki `ileri-js-B14.sqlite` doluluğu saklar. Yeni deney için kullanılmamış bir dosya adı verin. Örneğin `node ornekler/B14.mjs ikinci.sqlite` komutunu kullanın. Ctrl+C ile durdurun.

[İşlem yalıtımı deneyinde](ornekler/B14.yalitim.mjs) DELETE ve WAL modlarını karşılaştırmak için `node ornekler/B14.yalitim.mjs`, sonuçları sınamak için `node --test ornekler/B14.yalitim.test.mjs` komutunu çalıştırın.

`node --test ornekler/B14.test.mjs ornekler/cozumler/B14.lab.mjs` ile çifte satış ve atölye deneylerini sınayın. Kurulumdan sonra Google Chrome ile `node --test ornekler/B14.browser.mjs` komutunu çalıştırın.

## Ek A · Gişe ekranını paketleme

[Gişe ekranı](ornekler/araclar/main.js) ayrı bir npm projesidir. Kitabın diğer deneylerinde bu kurulum gerekmez.

```sh
npm --prefix ornekler/araclar ci
npm --prefix ornekler/araclar run dev
```

Yerel adreste kalan koltuk sayısını kontrol edin. 24 koltuktan 20’si doluysa 4 görmelisiniz. Ctrl+C ile durdurun.

```sh
npm --prefix ornekler/araclar run lint
npm --prefix ornekler/araclar run format
npm --prefix ornekler/araclar run build
npm --prefix ornekler/araclar run preview
```

Biçim denetimi dosyaları değiştirmez. Önizleme son derlemeyi sunar. Kaynağı değiştirdiğinizde önizlemeyi durdurup son iki komutu tekrarlayın.

## Ek B · İki gişeden kabul deneyi

`node --test ornekler/EkB.kabul.mjs` komutunu depo kökünde çalıştırın. [Kabul testi](ornekler/EkB.kabul.mjs) geçici bir SQLite dosyası ve iki ayrı [gişe süreci](ornekler/EkB.gise.mjs) açar. Bir 201 ve bir 409 beklenir. Yeni süreç A’da 24 kişi okur. Elle sunucu açmanız gerekmez. B salonunu önerme özelliği öğrenciye bırakılmıştır.

## Ek C · Aynı hesap üç ortamda

Depo kökünde `node ornekler/EkC.ortam.mjs` ve `node ornekler/EkC.koltuk.ts` komutlarını çalıştırın. [Ortam deneyi](ornekler/EkC.ortam.mjs) kalan yer sayısını, [TypeScript örneği](ornekler/EkC.koltuk.ts) aynı hesabın sonucunu gösterir.

`npm --prefix ornekler ci` kurulumundan sonra Chrome ile `node --test ornekler/EkC.kabul.mjs` komutunu çalıştırın. [İki test](ornekler/EkC.kabul.mjs) Node.js, sayfa ve işçi sonuçlarını karşılaştırır, ardından aynı dosyayı iki bildirim kümesiyle denetler. ES2022 bildirimleriyle TS2550 beklenir. ES2024 bildirimleriyle tanı beklenmez.

## Ek D · Gişeler neyi paylaşıyor?

[Kapanım ve yüzeysel kopya](ornekler/EkD.terimler.mjs) deneylerini Node.js 24 ile çalıştırın.

```sh
node --test ornekler/EkD.terimler.mjs
```

## Ek E · Gişede hata ayıklama ve arama süresi

[Salon testlerinde](ornekler/EkE.tani.mjs) ilk komut bilerek başarısız olur. İkinci komutta üç test de geçer. [Ölçüm deneyi](ornekler/EkE.olcum.mjs) iki aramanın sonuçlarını karşılaştırır ve yirmi turun sürelerini verir.

```sh
node ornekler/EkE.tani.mjs hata
node --test ornekler/EkE.tani.mjs
node ornekler/EkE.olcum.mjs
```

## Ek F · Haftalık testler

Node.js 24.12 veya daha yeni bir 24.x sürümüyle örneklerin bağımlılıklarını kurun. [Haftalık test aracı](ornekler/EkF.hafta.mjs) için son sayıyı 1 ile 14 arasında seçin. 7 ve 11 için Chrome gerekir.

```sh
npm --prefix ornekler ci
node ornekler/EkF.hafta.mjs 1
```

# Beş uygulama, yedi seçmeli laboratuvar

Node.js 24.12 veya daha yeni bir 24.x sürümü kullanın. Komutları `ornekler` klasörünün bir üstünde çalıştırın. İlk komut kilit dosyasındaki sürümleri kurar. İkincisi beş uygulamanın 26 kabul testini çalıştırır.

```sh
npm --prefix ornekler ci --ignore-scripts --no-audit --no-fund
node --test ornekler/U.test.mjs
```

Önce [testlerdeki](U.test.mjs) girdileri okuyup sonucu tahmin edin. Her uygulamanın aşağıdaki tek değişkenli deneyini ayrı bir kopyada yapın. Sonra ilk duruma dönüp testleri yeniden çalıştırın.

## 1. Sepet ve stok · B03, B14

[Depoda](U1.sepet.mjs) iki kitap ve üç kalem var. A sepetine bir kalem, iki ayrı adımda birer kitap ekleyin. B bir kitap satın alınca A’nın ödemesi reddedilir. Kaç kalem kaldı? Üç. İlk döngü her satırı denetler, ikinci döngü stoktan düşer. İki işlemi tek döngüye indirin. İlk testte kalem sayısı ikiye düşer. Hata, reddedilen bir siparişin stokta iz bırakmasıdır.

Başlangıç stoku sıfır olabilir. Sepete eklenen adet ise pozitif olmalıdır. Bu örnekte doğrulama ile yazma arasında bekleme yoktur. İki sunucu aynı veritabanını kullanıyorsa B14’teki işlem sınırını ve koşullu güncellemeyi uygulayın.

## 2. Üniversite ders kaydı · B05, B11

[Dersin](U2.kayit.mjs) bir kişilik kontenjanı ve 30 kredi ön koşulu var. İlk öğrenci iki kez başvurduğunda ikinci yanıt neden “dolu” değil? Öğrenci kümesi önce denetlenir. İki kontrolün sırasını değiştirip sonucu karşılaştırın. İlk öğrenci dersi bırakıp ikincisi kaydolduğunda boş yer geçmişi `[0, 1, 0]` olur. Reddedilen istekler paneli yenilemez. Kural senkron çalışmalı ve kabul için tam olarak `true` döndürmelidir. Promise döndüren kurallar kayıt açmaz.

## 3. Canlı kontenjan bildirimi · B06, B09

[Yerel sunucu](U3.bildirim.mjs) her testte işletim sisteminden boş bir bağlantı noktası alır. İstemci bağlantıyı açar, `abone` gönderir ve `hazır` yanıtını bekler. Bundan sonra `publish(0)` çağrısı ile gelen `{"free":0}` salonun dolduğunu gösterir. Sıfırı yanlışlıkla boş değer sayan bir koşul eklerseniz test zaman aşımına uğrar.

Bu geçici kanal geçmiş mesajları saklamaz. Bağlantı koptuğunda güncel durumu yeniden sorgulayın. Örnek yalnızca yerel deneye yöneliktir. Dış erişime açmadan önce kimlik, yetki, Origin, TLS ve yavaş istemcilerin kuyruk sınırlarını ele alın.

## 4. API yanıtlarını önbelleğe alma · B02, B06, B12

[Okuyucuya](U4.api.mjs) bir istek işlevi, milisaniye cinsinden ömür ve saat verin. İki çağrı aynı anda gelirse devam eden işi paylaşır. Her çağıran JSON verisinin kendi kopyasını alır. Süre başarılı okumadan sonra başlar. Ömür 10 ms ise 9. milisaniyede ilk, 10. milisaniyede ikinci yanıt gelir. Karşılaştırmayı `<=` yaparak sınır testinin nasıl bozulduğunu gözleyin.

503 yanıtı saklanmaz ve gövdesi iptal edilir. Beşinci parametre istek süresini milisaniye cinsinden sınırlar. Varsayılan 10 saniyedir. İstek işlevi, fetch gibi ikinci parametredeki signal değerini kullanırsa zaman aşımı ağ aktarımını da durdurur. Tamamlanan yanıtlar ekleme sırasıyla çıkarılır. Bekleyen farklı adresler bu sınıra dahil değildir. Bu örneği yalnızca önbellek kullanımına izin verilen GET verileri için kullanın. Her kullanıcı için ayrı örnek oluşturun. HTTP önbellek yönergelerini otomatik işlemez.

## 5. Büyük satış dosyası · B04, B07

[Özetleyici](U5.veri.mjs) başlıksız UTF-8 dosyada her satırı ürün ve kuruş olarak okur. Aşağıdaki iki satırı `satis.txt` adıyla kaydedin.

```text
çay;15
su;2
```

`node ornekler/U5.veri.mjs satis.txt` komutuyla iki kayıt ve 17 kuruş bekleyin. İkinci tutarı negatif yapınca hata ikinci satırı gösterir. [Satır okuyucu](B07.csv.mjs) tırnaklı alanları desteklemez. Sondaki tek satır sonu geçerlidir. Ek boş satır hatadır. Bellek ihtiyacını parça boyutu ve en uzun satır belirler. Güvenilmeyen kaynaklarda satır uzunluğunu ayrıca sınırlayın. Testte 100 bin satırın toplamı 10 000 000 000 100 000 kuruştur. Bu büyüklükte bir kuruş farkı koruyabilmek için BigInt kullanılır.

## Yedi laboratuvar

1. **Girdi doğrulama ve güvenlik.** U1’de sayısal metni, kesri ve katalog dışı anahtarı deneyin. U2’de öğrenci numarası metindir. Baştaki sıfırı korumak için altı rakam şartını tür kontrolüyle birlikte sınayın. Miktar doğrulaması ile öğrenci kimliğini doğrulama farklı sorumluluklardır.
2. **Streams ve backpressure.** `node ornekler/B04.akis.mjs` ile olayları izleyin. [Yazıcıda](B04.akis.mjs) eşiği 1’den 16’ya çıkarın. İlk durumda B, drain olayından sonra yazılır. İkinci durumda iki kısa parça da hemen kuyruğa girer. false dönen yazmayı tekrarlarsanız aynı kayıt iki kez gider.
3. **WebSocket.** U3’ün ikinci testinde `yaz` komutuyla kapanış kodu 1008’i gözleyin. Yeni bir testte iki istemciyi ayrı ayrı hazır duruma getirin. Tek yayının ikisine de ulaştığını doğrulayın.
4. **Proxy ve Reflect.** [Panelde](B05.pano.mjs) Reflect.set sonucunu ve eski değeri izleyin. Aynı değeri yeniden yazmak başarılı olsa bile bildirim oluşmaz. Salt okunur özellik deneyinde başarısız yazmanın ekrana ulaşmadığını kontrol edin.
5. **Generator ve Async Iterator.** [B04’teki sonsuz numara üreticisini](B04.akis.mjs) üçüncü adımda durdurun. U5’te hatalı satırdan sonra üreticinin finally bloğunu gözleyin. Parça sayısıyla işlenen kayıt sayısının neden farklı olduğunu açıklayın.
6. **Tasarım kalıpları.** U2’de Strateji için kredi kuralını `n => n >= 45` ile değiştirin. Gözlemci olarak panel boş yerleri kaydeder. Ön koşulu geçemeyen öğrenci için geçmiş boş kalmalıdır. Kuralı değiştirmek panel kodunu etkilemez.
7. **CI/CD ve otomatik testler.** Aşağıdaki iki komutu sırayla çalıştırın. Depodaki `.github/workflows/secmeli.yml` her gönderimde ve çekme isteğinde aynı kontrolleri yapar. Bu hızlı kontroller 45 testi kapsar. Labs deposunda elle başlatılan çalışmada ayrıca `python -X utf8 logs/production/secmeli.py --labs .` ile ZIP üretilir ve temiz kurulumda 348 test çalışır. Bu adım Python 3.11 veya üstü ve Chrome gerektirir. Başarılı çalışmanın ZIP dosyası, SHA-256 özeti ve test kaydı yedi gün saklanır. U4’teki sınır hatasını yerel kopyada deneyin. Başarısız test teslim adımını engeller. Kitap yayımlanmaz.

```sh
npm --prefix ornekler run types
node --test ornekler/U.test.mjs ornekler/B04.akis.test.mjs ornekler/B04.pipeline.test.mjs ornekler/B05.pano.test.mjs
```

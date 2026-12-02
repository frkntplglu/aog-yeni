# Ali Osman Gürsoy — Clean Eat Stay Fit

Next.js 16 uygulaması; MySQL 8.4 üzerinde ürünler, siparişler ve yönetici hesapları.
Blog, dönüşümler, hakkımda ve iletişim içerikleri `src/data/` altındaki JSON dosyalarında kalır.
Program teslimi mobil uygulamada yapılır; müşteri üyeliği yoktur.

## Yerel geliştirme

Node.js 22+ ve Docker Compose gerekir. Henüz yoksa `.env.example` dosyasını `.env` olarak kopyalayın.
Mevcut `.env` dosyasını değiştirmeden eksik `MYSQL_*` ve `SITE_URL` alanlarını ekleyin.

```bash
npm install
docker compose up -d mysql
npm run db:migrate
npx create-admin 'admin@example.com:Guclu-Bir-Sifre-123!'
npm run dev
```

MySQL hazır olmadan migration çalıştırılırsa `docker compose ps` ile sağlık durumunu kontrol edip tekrar deneyin.
Yerel MySQL bağlantısı `127.0.0.1:3307`; uygulama `http://localhost:3000` adresindedir.
Compose MySQL verisini `mysql_data` volume'ünde saklar. `docker compose down` veriyi korur; `down -v` siler.

- `/admin/giris`: Yönetici girişi, e-posta ve şifre.
- `/admin`: Sipariş listesi, müşteri/fatura bilgileri, filtre ve CSV dışa aktarma.
- `/admin/urunler`: Ürün ekleme/düzenleme, fiyat, özellikler, görsel yükleme, sürükle-bırak sıralama ve yayın durumu.
- `/siparis-takip`: Üyelik gerektirmeyen, yalnızca takip koduyla sipariş sorgulama.

## Yönetici oluşturma

Komutu proje kökünde çalıştırın; `npx create-admin` bu projeye ait yerel komuttur.

```bash
npx create-admin 'email@example.com:en-az-12-karakterlik-sifre'
```

İlk `:` karakterinden sonrası şifredir; şifre `:` içerebilir. Shell karakterleri için argümanı tek tırnakla sarın.
Şifre scrypt ile hash'lenerek saklanır. Mevcut e-posta için komut hata verir, hesabı değiştirmez.
Argüman terminal geçmişinde kalabileceğinden komutu güvenilir bir terminalde çalıştırın.

Oturumlar 12 saat geçerlidir. Çıkışta veritabanından iptal edilir; hesap silinince veya şifre hash'i değişince eski oturumlar da geçersizleşir.

## Tüm uygulamayı Docker'da çalıştırma

`.env` dosyasını hazırladıktan sonra:

```bash
docker compose --profile app up -d --build
docker compose exec app node scripts/create-admin.mjs 'admin@example.com:Guclu-Bir-Sifre-123!'
```

Uygulama açılışta migration'ları uygular. Veritabanı uygulama containerından `mysql:3306` ile kullanılır.
Yerel `npm run dev` aynı portta çalışıyorsa kapatın veya `.env` içinde `APP_PORT=3001` ve `SITE_URL=http://localhost:3001` ayarlayın.
İmajın build aşamasında veritabanı veya PayTR bilgisi gerekmez; `.env` dosyaları imaja kopyalanmaz.

## Ürün verileri

`002_products.sql` migration'ı ilk kez uygulandığında `src/data/products.json` kayıtları MySQL'e aktarılır.
Sonraki açılışlarda mevcut ürünler veya panelden yapılan değişiklikler üzerine yazılmaz.
Bu dosya artık yalnızca ilk kurulum verisidir; çalışma sırasında katalog ve fiyatlar MySQL'den okunur.

Ürün görselleri panelden JPG, PNG, WebP veya AVIF olarak yüklenir; 1800 piksel sınırına ölçeklenip WebP biçiminde saklanır.
Docker Compose yüklemeleri `product_images` volume'ünde tutar. Başka bir sunucuda `PRODUCT_UPLOAD_DIR` ile kalıcı klasör belirtin ve bu klasörü yedekleyin.
Ürün sırası panelde sürükleyerek ya da klavyede ↑ ↓ tuşlarıyla değiştirilebilir. Ürünü pasife almak satıştan kaldırır; eski siparişleri değiştirmez. Ürün bağlantısı oluşturulduktan sonra sabittir.
Siparişler ürün adı, süre ve fiyatı satın alma anındaki haliyle saklar. Fiyatlar veritabanında tam sayı kuruştur.

## PayTR

`.env` içinde mağaza bilgilerini ve `SITE_URL` değerini ayarlayın. Önce `PAYTR_TEST_MODE=1` ile test edin.
PayTR mağaza panelindeki Bildirim URL alanı:

```text
https://alanadiniz.com/api/paytr/bildirim
```

Ödeme öncesinde sipariş kaydedilir. Müşterinin gönderdiği fiyat kullanılmaz; güncel MySQL kataloğuyla kontrol edilir.
Başarı/başarısızlık yönlendirmeleri siparişi onaylamaz. Yalnızca HMAC doğrulanmış PayTR bildirimi durumu değiştirir.
Bildirim önce MySQL'e işlenir, ardından `OK` döner. Veritabanı hatası, bilinmeyen sipariş veya tutar/mod uyuşmazlığında `OK` dönülmez.
Tekrar gelen bildirimler ve eşzamanlı istekler siparişi yeniden işlemez. Taksit farkı nedeniyle daha yüksek tahsilat tutarı ayrı saklanır.

Takip kodu kriptografik rastgelelik içerir ve ödeme ekranında gösterilir. Sonuç sayfasına URL fragment'iyle aktarılır;
sorgu adresi, sunucu erişim logu veya referrer içine yazılmaz. Otomatik e-posta gönderimi bu kapsamda yoktur.
Müşteri sorgusu yalnızca paket, tutar ve ödeme durumunu döndürür; kişisel ve fatura bilgileri dönmez.

## Canlı ortam

Shared hostingin Node.js çalıştırması gerekir. Sadece PHP destekleyen pakette bu Next.js backend'i çalışmaz.
MySQL için hostingin verdiği `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` değerlerini kullanın.
Sağlayıcı TLS destekliyorsa `MYSQL_SSL=true` kullanın; sertifika doğrulaması açıktır.
Canlıda `SITE_URL=https://...` ayarlayın; yönetici cookie'si HTTPS üzerinde `Secure` olarak oluşturulur.
Compose'taki varsayılan geliştirme parolalarını canlıda değiştirin.

Compose portları yalnızca localhost'a açılır. Canlıda HTTPS reverse proxy kullanın ve proxy'nin `X-Forwarded-For` başlığını
istemciden geldiği gibi geçirmeyip gerçek istemci adresiyle değiştirdiğinden emin olun. Giriş, ödeme ve takip sorguları MySQL tabanlı hız sınırına sahiptir.
Admin sayfaları ve API'leri yönetici oturumunu ayrı ayrı kontrol eder; kişisel veriler ortak önbelleğe alınmaz.

Yedek almak için:

```bash
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -u"$MYSQL_USER" --single-transaction --no-tablespaces "$MYSQL_DATABASE"' > aog-backup.sql
```

## Kontroller

```bash
npm test
npm run lint
npm run build
docker compose --profile test up -d mysql-test
npm run test:integration
docker compose --profile test stop mysql-test
```

Entegrasyon testleri yalnızca adı `_test` ile biten ayrı bir veritabanını kullanır; varsayılan adres `127.0.0.1:3308`.
`TEST_MYSQL_HOST`, `TEST_MYSQL_PORT`, `TEST_MYSQL_DATABASE`, `TEST_MYSQL_USER`, `TEST_MYSQL_PASSWORD` ile değiştirilebilir.
HTTP oturum testleri için önce üretim build'i gerekir; test sunucusu `3187` portunu kullanır.
Gerçek PayTR'a bağlanılmaz veya tahsilat yapılmaz; token servisi testte taklit edilir, imzalı callback ve gerçek MySQL işlemleri doğrulanır.

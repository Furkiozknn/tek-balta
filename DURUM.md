# Tek Balta: durum

v0.1.0 yayında (2026-12-18). v0.1.1 (2026-12-19): Kolay zayıfladı (korkuluk, dalgın bot), Normal yumuşadı. v0.2.0 (2026-12-19): üç silah. v0.3.0 (2026-12-22): ipli silah fırlatma ve müzik.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Giriş sayfası. Bağımlılık yok, doğrudan tarayıcıda açılır. |
| `mantik.js` | Saf mantık modülü (`BD`): düello, sis, tur ve maç akışı, bot. Tohumlu ve belirlenimci. |
| `oyun.js` | Görünüm (320×180 dünya, 4 kat büyütme), WebAudio, klavye ve kol girdisi, menü, kayıt. |
| `tests/test.js` | `node tests/test.js`: 20 mantık testi. |
| `tools/silah.js` | Silah eşleşme tablosu: `node tools/silah.js [maç] [zorluk]`. |
| `tools/profiller.js` | İnsan profilleri ile botlara karşı maç. |
| `tools/botmac.js` | Bot ile bot maçları. |
| `tools/girdi.js` | Gerçek tarayıcıda tuş testi (19). |
| `tools/fps.js` | Kare süresi ölçümü. |
| `tools/cek.sh`, `tools/sahneler.sh` | Ekran görüntüleri (sunucu 8768). |
| `tools/kilitli.sh` | Ortak kilitle çalıştırma. |
| `tools/yayin_gorsel.py` | Yayın görselleri. |
| `yayin-gorsel/` | kapak 630×500, ikon 512, afis 1280×640, ekran-1..4. |

## Oyun

- **Fırlatma (v0.3.0):** 1P Q/G, 2P K/Sağ Shift, kolda B. Durum `firlat`, uçan silah `f.axe`, işleyen `tickAxes`. Iskada silah iple dönene kadar el boş; ileri adım altından geçer; iki silah havada çarpışır.
  - 60 bot maçı: 98 atış, 18 fırlatmayla ölüm, 78 eğilme. Normal'de mızrak baltaya karşı biraz güçlü (önce 48–102, sonra 59–91).
- **Müzik:** `muzik/sis.ogg` (CC0, `muzik/KAYNAK.txt`). Menüden kapatılır. Kulakla denenmedi.
- **Silahlar (v0.2.0):** menüde "Silahın" ve "Rakip / 2P silahı" seçilir; rakip için varsayılan Rastgele. Kolay rakip hep balta kullanır, çünkü Kolay ayarı baltayla ölçüldü.

  | Silah | Menzil | Kaldırış | Toparlanma | Ayrıca |
  |---|---|---|---|---|
  | Balta | 88 | 0,26 sn | 0,46 sn | dengeli |
  | Mızrak | 106 | 0,36 sn | 0,66 sn | dibi kör: 56'dan yakına işlemez; yavaş yürür |
  | Kılıç | 74 | 0,26 sn | 0,32 sn | çevik: hızlı yürür, uzun ileri adım |

  - Hiçbir silahın kaldırışı 0,26 sn'nin altında değil; insan tepkisiyle geri adım hep yetişebilsin.
  - Bot iki silahın menzilini ayrı hesaplar: kendi saldırısı için kendi menzilini, kaçış için rakibinkini. Mızrakla rakip dibine girerse önce açılır.
  - Ölüm satırı silaha göre: "mızrak kaldırırken vuruldu", "(kılıcın içine yürüdü)".
- **Modlar:** tek oyuncu, iki kişi, seri (her 2 galibiyette rakip güçlenir), izle. Zorluk Kolay (köprüden düşmezsin) / Normal / Zor. Ses aç/kapa. Nasıl oynanır ekranı.
- **Tuşlar:**
  - 1P: A/D yürü, W ileri adım, S geri adım, F ya da Boşluk vur.
  - 2P: ←/→ yürü, ↑ ileri adım, ↓ geri adım, Enter ya da L vur.
  - Tek kişide oklar ve Enter da 1P'yi sürer.
  - Esc ya da P duraklatır.
- **Kol:** çubuk ya da yön tuşları yürür; A vur, X/LB geri adım, Y/RB ileri adım.
- **Geliştirici parametreleri:**

  | Parametre | Ne yapar |
  |---|---|
  | `?mod=tek\|iki\|seri\|izle` | Doğrudan o modu açar |
  | `?silah=0-2`, `?silah2=0-2` | 1P ve rakip silahı (balta, mızrak, kılıç) |
  | `?demo=1` | Bot ile bot |
  | `?tohum=N` | Rastgelelik tohumu |
  | `?ileri=sn` | Oyunu o kadar ileri sarar |
  | `?bekle=kaldir\|olum\|pencere` | O ana kadar ilerleyip dondurur |
  | `?sahne=yardim\|son` | Yardım ya da maç sonu ekranı |
  | `?temiz=1` | Arayüzsüz görüntü |
  | `?olc=1` | Ölçüm sonucunu başlığa yazar |
  | `?fps=1` | FPS göstergesi |

## Ölçümler

| Ölçüm | Sonuç |
|---|---|
| Mantık testleri | 17/0 |
| Tarayıcı tuş testleri | 19/0 (v0.2.0 ile yeniden) |
| Kare işi (Intel UHD) | 0,96–2,4 ms, p99 ≤ 7,6 ms, 60 FPS |


## Test edilmeyen

- Elle ve gözle oynama.
- Ses (dinlenmedi).
- Oyun kolu.

## Önerilen yayın

itch.io HTML5 (zip içinde `index.html`, `mantik.js`, `oyun.js`), 1280×720.

Yayından önce:
- Steam ve itch.io'da "Tek Balta" adı için kesin arama yapılmalı;
- elle bir deneme oyunu oynanmalı.

## Yedek

`..\_yedek\balta-duellosu_*_ilk-surum.zip`

## Dokunmatik (v0.4.0, 22.12.2026)
- `dokunmatik.js` dokunuşu klavye olayına çevirir; düğmeler oyun.js sonundaki `duzen` ile seçilir.
- 844x390 ve dik ekran benzetiminde denendi; gerçek telefonda denenmedi.

## Dil, ses, paylaşma (v0.5.0, 22.12.2026)
- `ortak.js` + `ceviri.js`. Kodda Türkçe metin anahtardır; yeni metin ekleyince `ceviri` tablosuna İngilizcesi de eklenir (`#` sayı, `{}` herhangi metin, sıra aynı kalmalı).
- Çevrilmemiş metinler: konsolda `Ortak.eksik`.

## v0.6.0 (22.12.2026)
- Ikinci arena Donmuş Göl: buzda kayılır, tur uzadıkça buz kırılır. Ayrıca telefonda dokunmatik anlatım ve yerleşim, İngilizce arayüzde kalan Türkçeler, ses düzeyi dengesi.
- Dokunmatikte ayrı metin: çeviri tablosunda `DOKUNMA`. Paylaşma düğmesi tıklanarak denendi.

## v0.6.1 (23.12.2026)
- Dokunmatik menü iki sütun ve büyük; duraklatma panelinde Devam ve Menü düğmeleri; dik tutunca uyarı oyunu durdurur, girmeyi engellemez. Android geri tuşu oyunu duraklatır, sayfadan çıkarmaz; duraklatınca dil ve ses düğmeleri skoru örtmez, menüde sürüm yazar.

## v0.7.0 (23.12.2026)
- Rüzgâr ve tahtaya saplanan balta için ses kaydı. Menüdeki sürüm yazısına dokununca hazır varlıkların kaynakları açılır.

## v0.7.1 (23.12.2026)
- İzleme kipinden ekrana dokunarak menüye dönülür.

## Ara sahneler
- `sahne.js` ortak katman (değiştirilmez); kareler `oyun.js` içinde "ara sahneler" bölümünde, ayrı bir `B.Game` nesnesinde oynar, bitince `app` geri konur. Kamera `sahneCiz`: 320×180 dünyanın üstüne ve altına uzayan 680 satırlık tuvalden keser, uzak katmanlar yavaş kayar; dik telefonda da ekranı doldurur.
- Giriş ilk başlatmada bir kez, menüde "Hikâye" ile yeniden. Biri dört baltaya ilk ulaştığında (tur arasında), ilk galibiyet, Zor'a karşı ilk galibiyet ve ilk yenilgi birer kez. İki kişi, izle ve geliştirici parametrelerinde orta ve son sahne yok.
- Deneme kancası: `__sahne.giris()`, `.orta()`, `.son(kazanan, zor)`. "Görüldü" kaydı: `localStorage` `fo_sahne_tekbalta_*`.

## v0.8.0 (23.12.2026)
- Kısa ara sahneler: uçurumdaki köprü ve Boynuz, son balta öncesi, şafakta geçiş ve uçuruma düşen atkı. Dokunuş ya da tuş hemen geçer; girişi menüdeki Hikâye düğmesi yeniden oynatır.

## v0.9.0 (23.12.2026)
- Gerçek kayıt sesler: savurma, isabet, silahların çarpışması, köprüde tahta ve gölde kar adımı, çatlayan buz, ara ara gıcırdayan köprü.

## Market
- Kurallar ve ekran `market.js` (yedi web oyununda aynı dosya, asıl testi `yaris/test/market.test.mjs`). Ürünler ve cüzdan oyunun kendi kodunda, `market` başlığı altında.
- Kademe: üründe `kd` (yoksa standart, `n` nadir, `a` altın, `e` efsane). Efsanenin fiyatı `[{}]`, koşulu `kosul()`.
- `save.demir`, `save.un` (toplam, seviye buradan), `save.run`, `save.zorGal`, `save.market`. Eski kayıt ilk açılışta oynanan düellolara göre demir ve rün alır.
- Donanım `B.Game` seçeneği `ek` ile gider, silah nesnesi kopyalanır; ortak `WEAPONS` tablosu değişmez. `donanim(mode)` tek ve seri dışında `null` döner.
- Bot-bot ölçümü (Zor, 60 düello): donanımsız 0,43, tam donanım 0,73 galibiyet.
- Paletler `paletKur` ile yerinde değişir ve arka planlar yeniden çizilir.
- Gerçek tablette denenmedi, sesler kulakla dinlenmedi.

## v0.10.0 (23.12.2026)
- Oyun içi market: demir ve rünle silah ustalığı, düello çantası, atkılar, başlıklar ve gece renkleri; seviye, stok ve başarı kilitleriyle. İki kişilik düelloda donanım kapalı.

## v0.11.0 (23.12.2026)
- Market ürünleri standart, nadir, altın ve efsane diye ayrıldı; her kademenin kendi rozeti ve çerçevesi var. Seri tacı ve Kan ayı artık parayla değil, galibiyetle açılır.

## v0.12.0 (23.12.2026)
- Telefon ve tablet için yeni düzen: oyun bütün ekranı kaplar, dik de yan da oynanır; Vur, Fırlat, Geri adım ve İleri adım düğmeleri büyüdü, devam edince üçten geri sayar. Müzik dosyası küçüldü, Nasıl oynanır sayfası eklendi, İngilizcede kalan yazılar çevrildi.

## v0.12.1 (23.12.2026)
- Dokunmatik düğmelerde uzun yazılar iki satıra bölünür, kenara taşmaz.

## Android paketi (23.12.2026)
- Paket adı `io.github.furkiozknn.tekbalta`, v0.14.0, sürüm kodu 1. Kaynak bu deponun dışında, `D:\Claude Code\android` klasöründe; oyun dosyaları buradan kopyalanır. Kancalar: `Ortak.geri()`, `Ortak.oyunda`, `window.GIZLILIK`, `__durum()`, `__ses()`, `__kutular()`.
- v0.14.0 paketi (24.12.2026): 0.13.1 üstüne yalnız market resimleri. Paketin içi depodaki dosyalarla aynı; yalnız kaynaklar listesine paketteki iki kütüphanenin lisans satırı eklenir. İzin yok, imza anahtarı aynı; APK 2,2 MB, AAB 2,7 MB. Bilgisayarda 0.13.1 paketinden güncelleme denendi: alınan ürünler duruyor, bütün resimler geliyor. Tablette 0.13.1 üstüne kuruldu: açılıyor, kayıt duruyor, market resimleri geliyor; bu paketle tur oynanmadı.
- Google Play'e yüklenecekler tek klasörde: `D:\Claude Code\android\tek-balta\yukleme` (AAB, ikon, kapak, ekran görüntüleri, mağaza metni, form cevapları, gizlilik metni). `python -X utf8 yukleme.py tek-balta` klasörü yeniden kurar ve Google'ın koşullarına göre denetler. Hedef yaş 13 ve üstü; gizlilik metni de öyle der, aynı metin oyunun içinde var, biri değişirse öteki de değişmeli. Gizlilik sayfası yayında (24.12.2026): `furkiozknn.github.io/tek-balta/gizlilik.html`; aynı metin Android paketinin içinde de var, biri değişirse öteki de değişmeli.
- Tablet (Galaxy Tab A7, Android 12) denemesi v0.12.0 ile 37/37, v0.13.1 ile 38/38; imzalı paket aynı tablette kuruldu, hatasız açıldı. 20 dakikada 60 kare, 25 derece, bellek 106 MB, dışarı giden istek yok (v0.12.0).
- Boyut (v0.13.1): APK 2,0 MB, AAB 2,5 MB, kurulu 2,0 MB. Web paketi 2,2 MB'den 1,1 MB'ye indi (`muzik` yeniden sıkıştırıldı).
- Hedef yaş 13: tek vuruşta ölümlü düello olduğu için çocuk kümesine alınmadı. İki oyunculu klavye modu dokunmatikte gizli.
- Elde denenemeyen: gelen arama, dar ve çentikli gerçek telefon, kulaklık çıkınca ses.

## v0.12.2 (23.12.2026)
- Telefon yandan dike dönünce ekran küçük kalmaz; oyun uzun süre arkada bekleyip dönünce gökyüzü ve sahne silinmez; en büyük yazı boyunda market başlığındaki sayı kapatma düğmesinin altında kalmaz.

## v0.13.0 (23.12.2026)
- Ana menüde en üstte tek büyük Oyna düğmesi var, menüde sağ ve sol ok da çalışır. Yeni oyuncu Kolay rakiple başlar, yenilen de en az 5 demir alır, Uzun sapın ilk kademesi baştan açık. Markette ürün alınca düğme yerinden oynamaz.

## v0.13.1 (23.12.2026)
- Duraklatınca ipucu yazısı kutunun arkasında görünmez; dar telefonda markette kademe açıklaması kesilmez, başlık ayar düğmesine değmez.

## v0.14.0 (24.12.2026)
- Marketteki her ürünün artık resmi var. Silah ustalığının, düello çantasının, atkıların, başlıkların ve gece renklerinin ne yaptığı okumadan anlaşılır; kilit, kademe ve stok resmin üstünde görünür.
- GitHub ve itch.io'da yayında (24.12.2026), Google Play'e yüklenmedi. Resimler `market/`; üreten: `D:\Claude Code\yayin\araclar\market-gorsel.mjs`. Ürün, fiyat ve kural aynı.

## v0.14.1 (25.12.2026)
- Ses kapalıyken çalınmayan efektler artık bellekte birikmez, uzun oyunda yavaşlama olmaz. Telefonda düğmeler yenilenirken basılı tuttuğun düğme bırakılmış sayılmaz.

## İlk dakika (25.12.2026, v0.14.2 ile yayında)
- Tek kişi ve Seri'de turlar arası kısaldı: kazanılan tur çabuk geçer, sonraki turun sayımı 0,55 sn, Vur ya da adım tuşu beklemeyi atlar. İki kişi kipinde süreler aynı.
- Vurulunca ne yapılacağını söyleyen tek cümle (`DERS`), ilk iki düelloda "YAKLAŞ" / "VUR!" mesafe ipucu (`ipucu`).
- Kolay rakip arka arkaya boşa sallayana bazen uyanır (`UYAN`, `bosSay`): menzil dışında bekler, iniş bitince girer. Yürüyüp durmadan vuran baltayla %85-90 yerine %65-70 kazanır; acemi profili %50'de kaldı. Normal ve Zor aynı.

## v0.14.2 (25.12.2026)
- Tek kişide turlar arası bekleme kısaldı, bir tuşa basınca hemen geçilir. Vurulunca ne yapman gerektiği tek cümleyle yazar. İlk iki düelloda uzaktayken YAKLAŞ, menzildeyken VUR! görünür. Kolay rakip arka arkaya boşa sallayana bazen uyanır. İki kişilik oyun aynı.

## Sonraki güncelleme (liste, 24.12.2026)

23.12.2026 karakter testi ve telefon boyu denemesinden kalanlar. Hiçbiri oyunu bozmuyor; işe başlarken önce hâlâ geçerli mi bak.

- Aynı zorlukta arka arkaya galibiyette demir azalsın.
- Uzun sap açıklamasına sayı (menzil +%5) yazılsın, etkisi büyüsün.
- Sırayla yenilen adlı rakipler ve son patron; sonuçta "sıradaki ürüne x demir"; Seri kipine ustalıksız rekor satırı.

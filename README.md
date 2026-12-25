# Tek Balta

*English:* free browser game, [play it here](https://furkiozknn.github.io/tek-balta/). The menu has a Türkçe/English button.

Sisli bir köprüde 1'e 1 balta düellosu: tek vuruş öldürür. Savuşturma yok; yalnız mesafe, zamanlama ve geri adım var.
Tek kişi botlara karşı ya da iki kişi aynı klavyede.

A one-hit axe duel on a foggy bridge for the browser. No parry: only spacing, timing and the back step.
Solo against bots or two players on one keyboard. HTML5 Canvas, no dependencies.

**Oyna / Play:** https://furkiozknn.github.io/tek-balta/ · [itch.io](https://furkiozknn.itch.io/tek-balta)

![Tek Balta](yayin-gorsel/afis.png)

## Nasıl oynanır

- Balta kalkınca kırmızı yanıp söner; vuruş menzildeki rakibi tek seferde öldürür. Beş kez vuran maçı kazanır.
- **Geri adım** ağır başlar ama ardından kısa bir pencere açar: o pencerede vurursan balta hızlı kalkar ve öne atılırsın (karşı atak).
- Iskalayan açık kalır. Sürekli vurmak işe yaramaz; rakibin kaldırışını oku.
- Tur 20 saniyeyi geçerse sis köprüyü iki yandan daraltır; kenardan düşen turu kaybeder.
- **İpli fırlatma:** silahını iple fırlatırsın. Tutarsa öldürür; ıskalarsan silah dönene kadar elin boştur. İleri adım, fırlatılan silahın altından geçer. İki silah havada çarpışırsa ikisi de düşer.
- **Üç silah:** Balta dengelidir. Mızrak uzun menzillidir ama yavaş kalkar ve dibi kördür (çok yakına işlemez). Kılıç kısa menzillidir, çabuk toparlanır. Menüde "Silahın" ve "Rakip / 2P silahı" satırlarından seçilir; rakip için varsayılan Rastgele.

## Modlar

- **Tek oyuncu:** bota karşı; Kolay, Normal, Zor. Kolay'da rakip dalgındır ve sen köprüden düşmezsin (korkuluk)
- **İki kişi:** aynı klavyede
- **Seri:** her iki galibiyette rakip güçlenir; en iyi seri kaydedilir
- **İzle:** bot bota karşı

## Market

Menüdeki Market satırından, B tuşundan ya da düello sonundan açılır. Gerçek parayla satış yoktur.
Ürünler standart, nadir, altın ve efsane diye ayrılır; efsane parayla alınmaz, yalnız oyundaki bir başarıyla açılır.

- **Demir**: aldığın her can 3 demir, karşı atak ve fırlatmayla alınan can 2 fazlasını verir. Bota karşı galibiyet 8, 14 ya da 22 demir ekler; yenilen de en az 5 demir alır.
- **Rün**: Normal ve Zor galibiyetten, 5-0 biten düellodan ve serideki her üçüncü galibiyetten gelir.
- **Savaşçı ünü**: kazanılan toplam demirle yükselir; ürünlerin çoğu belli bir ünde açılır.
- Silah ustalığı (Uzun sap, Denge taşı, Çevik ayak; üçer kademe), düello çantası (Can halatı, Buz çivisi, Nazarlık; düello başına birer tane, stok sınırlı), atkılar, başlıklar ve gece renkleri.
- Seri tacı üst üste 5 galibiyet, Kan ayı Zor rakibi yenmiş olmayı ister.
- Ustalık ve çanta yalnız bota karşı çalışır; iki kişilik düelloda herkes eşittir.

## Kontroller

| Eylem | 1. oyuncu | 2. oyuncu |
|---|---|---|
| Yürü | A / D | ← / → |
| İleri adım | W | ↑ |
| Geri adım | S | ↓ |
| Vur | F ya da Boşluk | Enter ya da L |
| Fırlat | Q ya da G | K ya da Sağ Shift |

Telefon ve tablette solda çubuk, sağda Vur, Fırlat, Geri adım ve İleri adım düğmeleri vardır; ekran dik de yan da tutulabilir. İki kişilik oyun klavye ister, dokunmatikte menüde görünmez.

Tek oyuncuda oklar ve Enter da 1. oyuncuyu sürer. Esc ya da P duraklatır. Oyun kolu da desteklenir (gerçek kolla denenmedi).

## Yerelde çalıştırma

```
python -m http.server 8768 --bind 127.0.0.1
```

Sonra tarayıcıda `http://127.0.0.1:8768/` adresini aç. Testler: `node tests/test.js`

## Yapı

- `mantik.js`: saf oyun mantığı (düello, sis, tur ve maç akışı, bot); tohumlu ve belirlenimci
- `oyun.js`: görünüm, ses (WebAudio), girdi, menü, kayıt
- `tests/`, `tools/`: mantık testleri, tarayıcıda tuş testi, oyuncu profilleri, ölçüm araçları
- `DURUM.md`: durum

## Bilinen eksikler

Prototip. Kolay ile Normal arasında hâlâ belirgin fark var: sürekli vurmak Kolay'da kazandırır, Normal'de kazandırmaz (bot benzetimi; gerçek oyuncuyla denenmedi).
Gerçek oyuncuyla, oyun koluyla denenmedi. Ekran tuşları Android tablette denendi, dar telefonda yalnız benzetimle.

## Sürüm

- `v0.1.0`: ilk sürüm. Tek oyuncu (üç zorluk), iki kişi, seri ve izle modları.
- `v0.1.1`: zorluk dengesi. Kolay bot zayıfladı ve Kolay'da köprüden düşülmüyor; Normal yumuşadı.
- `v0.2.0`: üç silah (balta, mızrak, kılıç); rakibin silahı seçilebilir ya da rastgele gelir.
- `v0.3.0`: ipli silah fırlatma (botlar da atar, eğilir ve boş eli cezalandırır); müzik ve menüde müzik ayarı.
- `v0.4.0`: telefon ve tablette ekran tuşları (yön çubuğu, düğmeler, duraklatma).
- `v0.5.0`: İngilizce arayüz (menüdeki düğme), genel ses seviyesi ve oyun sonunda skor paylaşma.
- `v0.5.1`: itch.io tam ekran düğmesi sağ alttaki ses ve paylaş düğmelerini örtmüyor.
- `v0.6.0`: ikinci arena Donmuş Göl: buzda kayılır, tur uzadıkça buz kırılır. Ayrıca telefonda dokunmatik anlatım ve yerleşim, İngilizce arayüzde kalan Türkçeler, ses düzeyi dengesi.
- `v0.6.1`: dokunmatik menü iki sütun ve büyük; duraklatma panelinde Devam ve Menü düğmeleri; dik tutunca uyarı oyunu durdurur, girmeyi engellemez. Android geri tuşu oyunu duraklatır, sayfadan çıkarmaz; duraklatınca dil ve ses düğmeleri skoru örtmez, menüde sürüm yazar.
- `v0.7.0`: rüzgâr ve tahtaya saplanan balta için ses kaydı. Menüdeki sürüm yazısına dokununca hazır varlıkların kaynakları açılır.
- `v0.7.1`: izleme kipinden ekrana dokunarak menüye dönülür.
- `v0.8.0`: kısa ara sahneler: uçurumdaki köprü ve Boynuz, son balta öncesi, şafakta geçiş ve uçuruma düşen atkı. Dokunuş ya da tuş hemen geçer; girişi menüdeki Hikâye düğmesi yeniden oynatır.
- `v0.9.0`: gerçek kayıt sesler: savurma, isabet, silahların çarpışması, köprüde tahta ve gölde kar adımı, çatlayan buz, ara ara gıcırdayan köprü.
- `v0.10.0`: oyun içi market: demir ve rünle silah ustalığı, düello çantası, atkılar, başlıklar ve gece renkleri; seviye, stok ve başarı kilitleriyle. İki kişilik düelloda donanım kapalı.
- `v0.11.0`: market ürünleri standart, nadir, altın ve efsane diye ayrıldı; her kademenin kendi rozeti ve çerçevesi var. Seri tacı ve Kan ayı artık parayla değil, galibiyetle açılır.
- `v0.12.0`: telefon ve tablet için yeni düzen: oyun bütün ekranı kaplar, dik de yan da oynanır; Vur, Fırlat, Geri adım ve İleri adım düğmeleri büyüdü, devam edince üçten geri sayar. Müzik dosyası küçüldü, Nasıl oynanır sayfası eklendi, İngilizcede kalan yazılar çevrildi.
- `v0.12.1`: dokunmatik düğmelerde uzun yazılar iki satıra bölünür, kenara taşmaz.
- `v0.12.2`: telefon yandan dike dönünce ekran küçük kalmaz; oyun uzun süre arkada bekleyip dönünce gökyüzü ve sahne silinmez; en büyük yazı boyunda market başlığındaki sayı kapatma düğmesinin altında kalmaz.
- `v0.13.0`: ana menüde en üstte tek büyük Oyna düğmesi var, menüde sağ ve sol ok da çalışır. Yeni oyuncu Kolay rakiple başlar, yenilen de en az 5 demir alır, Uzun sapın ilk kademesi baştan açık. Markette ürün alınca düğme yerinden oynamaz.
- `v0.13.1`: duraklatınca ipucu yazısı kutunun arkasında görünmez; dar telefonda markette kademe açıklaması kesilmez, başlık ayar düğmesine değmez.
- `v0.14.0`: marketteki her ürünün artık resmi var. Silah ustalığının, düello çantasının, atkıların, başlıkların ve gece renklerinin ne yaptığı okumadan anlaşılır; kilit, kademe ve stok resmin üstünde görünür.
- `v0.14.1`: ses kapalıyken çalınmayan efektler artık bellekte birikmez, uzun oyunda yavaşlama olmaz. Telefonda düğmeler yenilenirken basılı tuttuğun düğme bırakılmış sayılmaz.
- `v0.14.2`: tek kişide turlar arası bekleme kısaldı, bir tuşa basınca hemen geçilir. Vurulunca ne yapman gerektiği tek cümleyle yazar. İlk iki düelloda uzaktayken YAKLAŞ, menzildeyken VUR! görünür. Kolay rakip arka arkaya boşa sallayana bazen uyanır. İki kişilik oyun aynı.

## Lisans

Kod MIT. Bkz. [LICENSE](LICENSE).

Müzik: "Sketchbook 2024-03-20_01", Abstraction (Tallbeard Studios), [FREE Music Loop Bundle](https://tallbeard.itch.io/music-loop-bundle), CC0. Ayrıntı: `muzik/KAYNAK.txt`.

Savurma, isabet ve çarpma sesleri: The Soundrack, [Swords & Blades Sound Pack](https://thesoundrack.itch.io/swords-blades-sound-pack), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), kesilerek kullanıldı. Adımlar: NOX SOUND, [Essentials Series](https://nox-sound-design.itch.io/essentials-series-sfx-nox-sound); buz: ecfike; köprü gıcırtısı: sit_walk, CC0.

Rüzgâr ve tahta sesi: Polar_34, [Ambient Sound Effects](https://polar-34.itch.io/ambient-sfx) ve [Material Sound Effects](https://polar-34.itch.io/material-sound-effects), CC0. Ayrıntı: `ses/KAYNAK.txt`.

# Tek Balta: durum

v0.1.0 yayında (2026-12-18). v0.1.1 (2026-12-19): Kolay zayıfladı (korkuluk, dalgın bot), Normal yumuşadı. v0.2.0 hazır (2026-12-19): üç silah. Yayını ana oturum yapar.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Giriş sayfası. Bağımlılık yok, doğrudan tarayıcıda açılır. |
| `mantik.js` | Saf mantık modülü (`BD`): düello, sis, tur ve maç akışı, bot. Tohumlu ve belirlenimci. |
| `oyun.js` | Görünüm (320×180 dünya, 4 kat büyütme), WebAudio, klavye ve kol girdisi, menü, kayıt. |
| `tests/test.js` | `node tests/test.js`: 17 mantık testi. |
| `tools/silah.js` | Silah eşleşme tablosu: `node tools/silah.js [maç] [zorluk]`. |
| `tools/profiller.js` | İnsan profilleri ile botlara karşı maç. |
| `tools/botmac.js` | Bot ile bot maçları. |
| `tools/girdi.js` | Gerçek tarayıcıda tuş testi (19). |
| `tools/fps.js` | Kare süresi ölçümü. |
| `tools/cek.sh`, `tools/sahneler.sh` | Ekran görüntüleri (sunucu 8768). |
| `tools/kilitli.sh` | Ortak kilitle çalıştırma. |
| `tools/yayin_gorsel.py` | Yayın görselleri. |
| `yayin-gorsel/` | kapak 630×500, ikon 512, afis 1280×640, ekran-1..4. |
| `REKABET.md`, `DEGERLENDIRME.md` | Araştırma, ölçüm ve değerlendirme. |

## Oyun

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

Profil ve bot sonuçları `DEGERLENDIRME.md` içinde.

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

`D:\Claude Code\oyunlar\_yedek\balta-duellosu_*_ilk-surum.zip`

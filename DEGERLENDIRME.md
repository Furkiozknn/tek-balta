# Tek Balta: değerlendirme (2026-12-18)

## 10 ölçüt

| # | Ölçüt | Durum |
|---|---|---|
| 1 | Özgün kural | Savuşturma yok. Geri adım ağır başlar; ardından 0,35 sn pencere açılır, pencerede vuruş hızlı kalkar ve 72 birim öne atılır. Ayrıca sis köprüyü daraltır. |
| 2 | Oynanabilirlik | Mantık 15/0, tarayıcıda gerçek tuşla 19/0. Gerçek elle oynanmadı (aşağıda). |
| 3 | Tek oyuncu | 3 zorluk ve seri modu (her 2 galibiyette rakip güçlenir). |
| 4 | Aynı ekranda iki kişi | Var: 1P A/D/W/S/F, 2P oklar ve Enter, kol desteği. |
| 5 | Görsel | 1-bit dither, tek vurgu rengi, ay, köprü ve sis. |
| 6 | Ses | WebAudio: rüzgâr, kaldırış, vuruş, ıskalama, ölüm, gong. |
| 7 | Okunurluk | Kaldırışta kırmızı yanıp sönme; daralan pencere çubuğu; ölüm nedeni yazısı. |
| 8 | Performans | Intel UHD'de kare işi 1,0–2,4 ms (aşağıda). |
| 9 | Tempo | Tur birkaç saniye, maç 20–110 sn. 2 dakikadan uzun aynı an yok. |
| 10 | Kayıt | localStorage: zorluk, ses, en iyi seri, galibiyet. |

## Profiller (`tools/profiller.js`, 20 maç, 1P betik, rakip bot) — v0.1.1

| Profil | Kolay | Normal | Zor |
|---|---|---|---|
| acemi (rastgele tuş) | 7 | 0 | 0 |
| vurucu (sürekli vurur) | 20 | 0 | 0 |
| karşıcı (her kaldırışa 0,22 sn'de geri adım, sonra vur) | 20 | 0 | 0 |
| bekleyen (yerinde bekler, menzile girene vurur) | 16 | 10 | 0 |
| kaçak (sürekli geri adım) | 0 | 0 | 0 |
| usta (Zor bot zekâsı, 0,2 sn tepki) | 20 | 17 | 8 |

v0.1.0'da acemi Kolay'da 0, vurucu 0, bekleyen Normal'de 0 idi.

- Kolay yeni başlayana göre: rastgele basan maçların %35'ini, sürekli vuran hepsini alıyor.
- Normal'de sürekli vurmak yetmiyor; sabırlı oyun yarı yarıya kazanıyor.
- Zor için okuma gerekiyor: son anda geri adım yetişmez.

Bot ile bot (`tools/botmac.js`, 40 maç):

| Eşleşme | Sonuç |
|---|---|
| Normal - Kolay | 39-1 |
| Zor - Normal | 36-4 |
| Zor - Kolay | 40-0 |

Karşı atak eşit zorlukta öldürmelerin yaklaşık %45'i.

### v0.1.1 denge değişikliği

| Değişiklik | Neden |
|---|---|
| Kolay'da korkuluk: oyuncu köprüden düşmez (menüde yazar) | Rastgele profilin kayıplarının çoğu düşmeydi: 20 maçta 61 düşme. |
| Kolay "dalgın": zamanın %55'inde tehlikeyi görmez, menzile yürür, gelişigüzel vurur | Yeni başlayana vuracak fırsat kalsın. |
| Normal %30 dalgın; ama kaldırış ve toparlanmayı yine görür. Tepki 0,29 sn, ceza payı %60 | Kolay–Normal arası yumuşasın, sürekli vurmak yine cezalandırılsın. |

## Sorunlar ve yapılanlar

| Sorun | Yapılan |
|---|---|
| İlk bot pasifti, turlar sisle bitiyordu | Bot öne çıkar ve alan vuruşu yapar oldu; düşmeler neredeyse sıfıra indi. |
| Karşı atak yetişmiyordu (geri adımdan sonra mesafe büyük) | Hızlı vuruşa öne hamle eklendi (44, sonra 72). |
| Geri adım anında tepkiyle her şeyi kurtarıyordu | Geri adım yavaş başlıyor (smoothstep). Geç tepki derin vuruştan kurtarmıyor (test var). |
| Zor bot, adımla vuruşa giderken öldürülüyordu (Zor'a karşı spam 8/20) | Ceza adımı rakibin baltası indikten sonra atılıyor; bot rakibin alan vuruşu eğilimini öğreniyor. Spam 0/20. |
| Botlar geri adımı hiç kullanmıyordu, ana kural görünmüyordu | Önceden okuyan geri adım ve "karşı" planı eklendi. Karşı atak payı yaklaşık %0'dan %45'e çıktı. |
| Kolay fazla güçlüydü | Kolay ceza fırsatlarının %70'ini kaçırıyor, yem olmayı umursamıyor, okuması seyrek. |
| Sis karesi 13 ms sürüyordu (getImageData) | Sis kendi tuvalinde ve okumasız çiziliyor. Kare işi 0,96 ms. |
| Enter ile başlarken ya da duraklatmadan dönerken boşa vuruş oluyordu | Yeni oyunda basılı tuşlar sıfırlanıyor; arayüzün kullandığı tuş vuruş sayılmıyor. Testi var. |
| Yardım satırları taşıyordu | Metin kısaltıldı. |

## Performans (`tools/fps.js`, başlıksız Chrome, Intel UHD, ANGLE D3D11)

| Sahne | Ortalama ms | p99 ms | FPS |
|---|---|---|---|
| izle | 1,06 | 4,5 | 60 |
| menü | 1,28 | 4,6 | 60 |
| iki kişi, sis açık | 0,96 | 3,5 | 60 |
| iki kişi, sis açık, 1920×1080 | 1,15 | 5,1 | 60 |

## Çözülmemiş

- Tepkisel geri adım (karşıcı profili) Normal ve Zor'da işe yaramıyor; tasarım gereği önceden okumak gerekiyor. Gerçek insanın bunu öğrenip öğrenmediği denenmedi.
- Maçlar kısa (bot-bot medyan ~30 sn). Tür için normal sayılır, ama tek oyunculu içerik azdır: seri modu tek ilerleme.
- v0.2.0'da üç silah eklendi (REKABET.md'deki "fiyata göre az içerik" şikâyeti; Nidhogg 2 de silahlarla genişledi). Silah dengesi bot-bot ölçüldü, insan eliyle denenmedi.
  - 120 maç, taraflar yarı yarıya, ilk silahın kazanma sayısı:

    | Eşleşme | Normal | Zor |
    |---|---|---|
    | Balta-Mızrak | 57 | 53 |
    | Balta-Kılıç | 57 | 85 |
    | Mızrak-Kılıç | 65 | 60 |

  - En uç eşleşme: Zor'da Balta, Kılıç'a karşı yaklaşık %63–71 önde (tohuma göre değişiyor). Kılıç'ı küçük adımlarla güçlendirmek tutarlı sonuç vermedi; bot dinamiği gürültülü.
  - Denenip bırakılan Kama (menzil 58–64, kaldırış 0,18–0,24): Zor bot 0,21 sn tepkiyle kaldırışa yetişemiyordu. Mızrağa karşı da 30 maçın 0–3'ünü ya da 27–30'unu kazanıyordu; arası ayarla bulunamadı.
  - Profiller (balta-balta) v0.1.1 ile aynı. Tek fark: usta Normal'de 17 → 18, Zor'da 8 → 9 maç kazandı (20 maçta).

## Yapılmayan testler

- Gerçek elle, gözle oynama ve iki kişilik deneme: oturumda insan oyuncu yok.
- Ses yalnız kodla üretildi; dinlenerek denenmedi. Başlıksız tarayıcı sessiz çalışıyor.
- Oyun kolu testi: kol yok.

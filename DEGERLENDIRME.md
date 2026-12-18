# Tek Balta: değerlendirme (2026-12-18)

## 10 ölçüt

| # | Ölçüt | Durum |
|---|---|---|
| 1 | Özgün kural | Savuşturma yok. Geri adım ağır başlar; ardından 0,35 sn pencere açılır, pencerede vuruş hızlı kalkar ve 72 birim öne atılır. Ayrıca sis köprüyü daraltır. |
| 2 | Oynanabilirlik | Mantık 14/0, tarayıcıda gerçek tuşla 18/0. Gerçek elle oynanmadı (aşağıda). |
| 3 | Tek oyuncu | 3 zorluk ve seri modu (her 2 galibiyette rakip güçlenir). |
| 4 | Aynı ekranda iki kişi | Var: 1P A/D/W/S/F, 2P oklar ve Enter, kol desteği. |
| 5 | Görsel | 1-bit dither, tek vurgu rengi, ay, köprü ve sis. |
| 6 | Ses | WebAudio: rüzgâr, kaldırış, vuruş, ıskalama, ölüm, gong. |
| 7 | Okunurluk | Kaldırışta kırmızı yanıp sönme; daralan pencere çubuğu; ölüm nedeni yazısı. |
| 8 | Performans | Intel UHD'de kare işi 1,0–2,4 ms (aşağıda). |
| 9 | Tempo | Tur birkaç saniye, maç 20–110 sn. 2 dakikadan uzun aynı an yok. |
| 10 | Kayıt | localStorage: zorluk, ses, en iyi seri, galibiyet. |

## Profiller (`tools/profiller.js`, 20 maç, 1P betik, rakip bot)

| Profil | Kolay | Normal | Zor |
|---|---|---|---|
| acemi (rastgele tuş) | 0 | 0 | 0 |
| vurucu (sürekli vurur) | 0 | 0 | 0 |
| karşıcı (her kaldırışa 0,22 sn'de geri adım, sonra vur) | 18 | 0 | 0 |
| bekleyen (yerinde bekler, menzile girene vurur) | 14 | 0 | 0 |
| kaçak (sürekli geri adım) | 0 | 0 | 0 |
| usta (Zor bot zekâsı, 0,2 sn tepki) | 20 | 13 | 7 |

- Sürekli vurmak hiçbir zorlukta işe yaramıyor.
- Kolay bot yöntemli oyuna yeniliyor.
- Normal ve Zor için okuma gerekiyor: son anda geri adım yetişmez.

Bot ile bot (`tools/botmac.js`, 40 maç):

| Eşleşme | Sonuç | Karşı atak payı |
|---|---|---|
| Zor - Kolay | 40-0 | — |
| Normal - Kolay | 40-0 | — |
| Zor - Normal | 21-19 | — |
| Eşit zorluk | — | öldürmelerin %40–50'si |
| Kolay - Kolay | — | %14 |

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

- Kolay ile Normal arasındaki fark büyük. Betikli profiller Normal'i hiç yenemiyor; yalnız "usta" yeniyor. Gerçek insanın okuma öğrenip öğrenmediği denenmedi.
- Zor ile Normal bot-bot maçında 21-19 bitti. Zor'un üstünlüğü insanlara karşı görülüyor (usta Normal'i 13, Zor'u 7 maçta yeniyor), botlar arasında belirgin değil.
- Maçlar kısa (bot-bot medyan ~30 sn). Tür için normal sayılır, ama tek oyunculu içerik azdır: seri modu tek ilerleme.

## Yapılmayan testler

- Gerçek elle, gözle oynama ve iki kişilik deneme: oturumda insan oyuncu yok.
- Ses yalnız kodla üretildi; dinlenerek denenmedi. Başlıksız tarayıcı sessiz çalışıyor.
- Oyun kolu testi: kol yok.

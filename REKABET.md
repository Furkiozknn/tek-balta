# Tek Balta (çalışma adı: Balta Düellosu): rekabet incelemesi

Tarih 2026-12-18. Araştırma salt okunur yapıldı: hesap, giriş ve indirme yok.

## Referans

- Çıkış noktası: Threads'te balta savuşturma ve geri adım üzerine bir paylaşım.
- Tanım: aynı ekranda 1'e 1 zamanlama düellosu, tek vuruş öldürür.
- Bizim kuralımız:
  - savuşturma yok, yalnız mesafe ve geri adım var;
  - geri adımdan sonraki kısa pencere karşı atak fırsatıdır.

## Rakipler

Steam fiyatı taban fiyattır. "?" işaretli değerler sayfada tutarsız çıktı.

| Oyun | Çekirdek | Tek vuruş | Yerel 2K | Bot | Fiyat | Steam olumlu / yorum |
|---|---|---|---|---|---|---|
| Nidhogg | eskrim mesafesi, kılıç yüksekliği, sahneyi geçme | evet | evet | evet | ~$5? | %91 / 4.161 |
| Nidhogg 2 | aynısı, yeni silahlar | evet | evet | evet | $7.99 | %81 / 1.038 |
| Samurai GUNN | platform arenası, 2-4 kişi | evet | evet | zayıf | ~$3–5? | %94 / 355? |
| Divekick | iki tuş, ilk vuruş turu alır | evet | evet | yok | $4.99 | %90 / 1.136 |
| Die by the Blade | duruş ve savuşturma, can çubuğu yok | evet | evet | evet | $10.49 | %57 / 127 |
| Sclash | 3 tuş, dayanıklılık, tek vuruş | evet | evet | evet | $4.99 | %81 / 465 |
| Hellish Quart | gerçekçi kılıç, hasar sistemi | hayır | evet | evet | tutarsız | %87 / 4.723 |
| First Cut: Samurai Duel | tek vuruş samuray düellosu | evet | ? | evet | okunmadı | %87 / 1.239 |
| FOOTSIES (HiFight) | mesafe, boşa vuruşu cezalandırma | kısmen | ? | evet | ücretsiz PC | — |
| Duelity, Samurai Duel, Footsies (itch) | basit tarayıcı düelloları | çeşitli | evet | çoğunda yok | ücretsiz | puan yok |

## Yorumlar

Örneklem küçük: her oyunda ilk 10 olumlu ve ilk 10 olumsuz yorum okundu.

- **Övülen:**
  - öğrenmesi kolay, ustalaşması zor;
  - kanepede arkadaşla oynamak;
  - kısa ve gerilimli turlar.
- **Şikâyet:**
  - fiyata göre az içerik;
  - ölü ya da bozuk çevrimiçi mod;
  - bot. Bot girdiyi okuyor, anında tepki veriyor ya da her şeyi savuşturuyor. First Cut'ın olumsuz yorumlarının 6/10'u bu.
- **Haksız ölüm:**
  - First Cut'ta 5/10 yorum, Die by the Blade'de 3/10 yorum bundan yakınıyor.
  - Sorun tek vuruşun kendisi değil. Oyuncu ölümün geldiğini göremiyor: animasyon ne olacağını anlatmıyor.

## Çıkan dersler ve kararlar

| Ders | Tek Balta'da |
|---|---|
| Ölüm görünmeli | 0,26 sn kaldırış; balta başı kırmızı yanıp söner; çarpışma "vuruş" karesinde |
| Pencere görünür olmalı | geri adımdan sonra ayak altında daralan kırmızı çubuk, ses ve "KARŞI ATAK" yazısı |
| Bot girdiyi okumasın | tepki 0,34 / 0,27 / 0,21 sn (insan aralığı). Zorluk karar kalitesinden gelir: öğrenme, yem olmama, ceza fırsatını kullanma |
| "Neden öldüm?" | her ölümde tek satır: "RAKİP yürürken vuruldu (baltanın içine yürüdü)", "ıskalamanın bedeli", "karşı atak!" |
| Az içerik şikâyeti | tek oyuncu, iki kişi, seri (rakip güçlenir), izle, 3 zorluk, maç sonu istatistiği; v0.2.0'da üç silah (balta, mızrak, kılıç) |
| Çevrimiçi risk | çevrimiçi yok; yerel iki kişi çekirdek |

## Ad

**Tek Balta.** Tek web aramasında aynı adlı oyun çıkmadı. Bu kapsamlı bir doğrulama değildir. Yayından önce Steam'de ve itch.io'da kesin arama gerekir.

Diğer adaylar:
- "Balta Düellosu" ve "Balta Vakti": çakışma bulunmadı.
- "Axe Duel": Golden Axe: The Duel (1995) ile karışabilir.

## Görsel yön (4b/6b)

Tek cümle: **ay ışığında, uçurum üstünde ip köprüde iki siluet. 1-bit dither, tek kırmızı vurgu.**

- Dünya 320×180 çözünürlükte çizilir ve 4 kat büyütülür (yumuşatma kapalı). Yazılar ise yüksek çözünürlükte.
- Palet tek yerde (`oyun.js` içinde `PAL`):

  | Ad | Renk | Kullanım |
  |---|---|---|
  | gece | #0d1424 | zemin |
  | orta | #3a4a6b | dither ara tonu |
  | kemik | #e8e1cf | figürler, yazı |
  | kan | #e4572e | yalnız tehlike ve vurgu: kaldırış, pencere, atkı, kan |

- Kontrast: kemik / gece ≈ 14:1.
- Ayırt edicilik: 1P rüzgârda uçuşan kırmızı atkılı, 2P boynuzlu miğferli. Renk görmeyen oyuncu da ayırabilir.

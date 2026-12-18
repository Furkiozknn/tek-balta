#!/bin/bash
# Tüm ekranları çeker (kilitli.sh ile çağır). Sunucu 8768'de açık olmalı. İsteğe bağlı: yalnız verilen adlar.
cd "$(dirname "$0")/.." || exit 1
c() { case " $SADECE " in *" $1 "*|"  ") bash tools/cek.sh "ekran/ham-$1.png" "$2" 1280 720 "$3";; esac; }
SADECE="$*"
c menu "" 4000
c oyun "demo=1&tohum=3&ileri=1&bekle=pencere" 600
c kaldir "demo=1&tohum=5&ileri=2&bekle=kaldir" 600
c sis "mod=iki&tohum=2&ileri=27" 600
c yardim "sahne=yardim" 1500
c son "mod=tek&tohum=4&sahne=son" 1500
c olum "demo=1&tohum=7&ileri=3&bekle=olum" 600
c kapak "demo=1&tohum=5&ileri=2&bekle=kaldir&temiz=1" 600

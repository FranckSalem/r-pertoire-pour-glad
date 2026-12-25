mkdir -p resultats; exec > resultats/journal.txt 2>&1; set -x
P=cd.salem.glad
shot(){ adb exec-out screencap -p > resultats/$1.png; }
notes(){ echo "== $1 $(adb shell date)"; adb shell dumpsys notification --noredact | grep -E "NotificationRecord.*$P|android.title=|android.text=|mSound=" | grep -A4 $P; }
adb root; sleep 4; adb wait-for-device
adb shell settings put global auto_time 0; adb shell setprop persist.sys.timezone Africa/Kinshasa
adb shell date 122722002026.00; adb shell am broadcast -a android.intent.action.TIME_SET >/dev/null
adb install build/Glad-Rappels.apk; adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 12; shot 1-ouverture
adb shell pm grant $P android.permission.POST_NOTIFICATIONS; adb shell input keyevent HOME; sleep 2; adb shell am start -n $P/.MainActivity; sleep 5; shot 2-accueil
adb shell run-as $P ls files || adb shell ls -l /data/data/$P/files
adb shell dumpsys alarm | grep -A8 "$P" | head -40
adb shell input keyevent HOME; sleep 2; adb shell am kill $P; sleep 1; echo "processus: $(adb shell pidof $P)"
adb shell date 122722292026.50; sleep 25; notes "22:30 attendu"
adb shell cmd statusbar expand-notifications; sleep 3; shot 3-notification
adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml resultats/u.xml
XY=$(python3 - <<'PY'
import re
t=open('resultats/u.xml').read()
m=re.search(r'text="Liste envoyée"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',t)
print((int(m[1])+int(m[3]))//2,(int(m[2])+int(m[4]))//2) if m else print('')
PY
); echo "bouton: $XY"; [ -n "$XY" ] && adb shell input tap $XY; sleep 4; notes "après Liste envoyée : rien"
adb shell cat /data/data/$P/files/etat.json | grep -o '"lists":{[^}]*}'
adb shell date 122723142026.50; sleep 20; notes "23:15 : silence attendu"
adb shell dumpsys alarm | grep -A8 "RTC_WAKEUP.*$P" | head -20
adb reboot; sleep 20; adb wait-for-device; until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 3; done; sleep 25; adb root; sleep 4; adb wait-for-device
adb shell settings put global auto_time 0; adb shell date; echo "== alarmes après redémarrage"; adb shell dumpsys alarm | grep -A8 "RTC_WAKEUP.*$P" | head -20
adb shell date 122806592026.50; sleep 25; notes "lundi 7:00 : message attendu"
adb shell am start -n $P/.MainActivity; sleep 8; shot 4-lundi
adb logcat -d | grep -E "AndroidRuntime|Glad|chromium.*(Error|Uncaught)" | tail -40
true

set -e
ST=$1; VER=$2; cd /home/claude/v21
sed -i -E "s/__BUILD=\"[0-9]+\"/__BUILD=\"$ST\"/" head.html; sed -i -E "s/sw\.js\?v=[0-9]+/sw.js?v=$ST/" tail.html; sed -i -E "s/const APP_VER='v[0-9.]+'/const APP_VER='$VER'/" base.js
python3 build.py; sed -i -E "s/const V='pm-[0-9]+'/const V='pm-$ST'/" /home/claude/ping-master/sw.js; cd /home/claude/i18n; node mk.js; grep -o "const V='[^']*'" /home/claude/ping-master/sw.js

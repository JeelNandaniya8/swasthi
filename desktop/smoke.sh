#!/usr/bin/env bash
# Installs the file a person would download, opens it, and looks that it stays open.
set -euo pipefail
mkdir -p seen
case "$1" in
  *windows*)
    ./ready/*-setup.exe //S
    exe="$LOCALAPPDATA/Swasthi/swasthi.exe"; ls -l "$LOCALAPPDATA/Swasthi"
    "$exe" > seen/said.txt 2>&1 & sleep 40
    powershell -Command "Add-Type -AssemblyName System.Windows.Forms,System.Drawing; \$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; \$i=New-Object Drawing.Bitmap \$b.Width,\$b.Height; [Drawing.Graphics]::FromImage(\$i).CopyFromScreen(0,0,0,0,\$i.Size); \$i.Save('seen/open.png')" || true
    tasklist | grep -i swasthi.exe ;;
  *apple*)
    hdiutil attach -quiet -mountpoint /tmp/swasthi ready/*.dmg
    cp -R /tmp/swasthi/Swasthi.app /tmp/Swasthi.app
    codesign --verify --deep --strict --verbose=2 /tmp/Swasthi.app
    lipo -archs /tmp/Swasthi.app/Contents/MacOS/swasthi
    /tmp/Swasthi.app/Contents/MacOS/swasthi > seen/said.txt 2>&1 & sleep 40
    screencapture -x seen/open.png || true
    pgrep -fl Swasthi.app ;;
  *)
    sudo apt-get install -y -qq ./ready/*.deb > /dev/null
    grep -q 'x-scheme-handler/swasthi' /usr/share/applications/Swasthi.desktop
    dbus-run-session -- xvfb-run -a -s '-screen 0 1280x900x24' bash -c 'swasthi > seen/said.txt 2>&1 & sleep 40; import -window root seen/open.png || true; pgrep -x swasthi' ;;
esac
cat seen/said.txt
if grep -i panicked seen/said.txt; then exit 1; fi
echo "PASS: Swasthi opens and stays open"

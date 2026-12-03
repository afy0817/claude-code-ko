#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LABEL="io.github.afy0817.claude-code-ko"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
CLI="$REPO_ROOT/core/cli.js"
NODE_BIN="$(command -v node)"
LOG_DIR="$HOME/.claude-code-ko/logs"

action="${1:-install}"

if [ "$action" = "uninstall" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "LaunchAgent 제거 완료: $PLIST"
  exit 0
fi

mkdir -p "$HOME/Library/LaunchAgents" "$LOG_DIR"

WATCH_XML=""
for d in "$HOME/.antigravity-ide/extensions" "$HOME/.vscode/extensions" "$HOME/.vscode-insiders/extensions" "$HOME/.cursor/extensions"; do
  if [ -d "$d" ]; then
    WATCH_XML="$WATCH_XML    <string>$d</string>
"
  fi
done

if [ -z "$WATCH_XML" ]; then
  echo "감시할 확장 폴더를 찾지 못했습니다." >&2
  exit 1
fi

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$NODE_BIN</string>
    <string>$CLI</string>
    <string>apply</string>
  </array>
  <key>WatchPaths</key>
  <array>
$WATCH_XML  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>5</integer>
  <key>StandardOutPath</key>
  <string>$LOG_DIR/launchagent.out.log</string>
  <key>StandardErrorPath</key>
  <string>$LOG_DIR/launchagent.err.log</string>
</dict>
</plist>
EOF

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "LaunchAgent 등록 완료: $PLIST"
launchctl print "gui/$(id -u)/$LABEL" | head -n 20

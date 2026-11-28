#!/bin/bash
# LOCKqz blocking engine (Linux). Run as root (the lockqzd systemd service calls it).
#   sudo bash lockqz.sh lock|unlock|status
# Same layers as the Mac engine, with Linux tools:
#   * /etc/hosts blackhole of every AI host (lockqz-core.sh, shared with the Mac)
#   * nftables (iptables fallback): DNS-over-TLS, known DoH resolver addresses, local-model ports,
#     VPN protocols, QUIC to the AI hosts' addresses (warm connections)
#   * browser policies (browser-policy.py): Chrome/Chromium/Edge/Brave/Vivaldi/Opera + Firefox family
#   * AI / local-model / VPN / VM / remote-desktop / overlay / messaging apps closed
#   * connections already open to AI hosts cut (ss -K) once the address list exists (warm_ips,
#     resolved in the background past /etc/hosts)
# Output contract (read by lockqzd.py): exit 0 = every layer applied; `status` prints "LOCKqz: LOCKED"
# only while the hosts block is really in place. Honour LOCKQZ_DRYRUN=1 to preview.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOSTS="${HOSTS:-/etc/hosts}"
STATE="${STATE:-/var/lib/lockqz}"
BLOCKLIST="${BLOCKLIST:-$HERE/blocklist.txt}"
POLICY="${POLICY:-$HERE/browser-policy.py}"
DRYRUN="${LOCKQZ_DRYRUN:-0}"
NFT_TABLE="lockqz"
BACKUP="$STATE/hosts.backup"
STATUS="$STATE/status.json"
WARM_IPS="${WARM_IPS:-$STATE/warm_ips}"
WARM_MAX_AGE=43200
source "$HERE/lockqz-core.sh"
# Exam rules (27 Nov 2026): what the professor lets students use in this exam. The helper writes rules.json (root-only)
# from the server's answer; rules.py (shared with the Mac) turns it into this exam's lists in $STATE. No rules: LOCKqz
# locks exactly as without them.
RULES="${LOCKQZ_RULES:-$STATE/rules.json}"
EXAM_APPS=""
exam_rules() {   # exam_rules [build]
  local base="$BLOCKLIST"
  if [ -f "$RULES" ] && [ -f "$HERE/rules.py" ]; then
    if [ "${1:-}" = build ]; then
      /usr/bin/env python3 "$HERE/rules.py" build "$RULES" "$base" "$STATE" linux >/dev/null 2>&1 || exam_clear
    fi
    if [ -s "$STATE/exam.json" ] && [ -s "$STATE/exam-blocklist.txt" ]; then
      BLOCKLIST="$STATE/exam-blocklist.txt"; EXAM_APPS="$STATE/exam-apps.txt"; export LOCKQZ_EXAM="$STATE/exam.json"
    fi
  elif [ "${1:-}" = build ]; then exam_clear
  fi
  export LOCKQZ_BLOCKLIST="$BLOCKLIST"
}
exam_clear() { rm -f "$STATE/exam.json" "$STATE/exam-blocklist.txt" "$STATE/exam-apps.txt" 2>/dev/null || true; }

say() { echo "LOCKqz: $*"; }
need_root() { [ "$DRYRUN" = "1" ] && return; [ "$(id -u)" -eq 0 ] || { echo "LOCKqz: must run as root (or LOCKQZ_DRYRUN=1 to preview)." >&2; exit 1; }; }
is_locked() { hosts_is_locked "$HOSTS"; }

# --- process lists (exact process names; pkill -x) ---
AI_APPS=(chatgpt ChatGPT claude Claude claude-desktop copilot perplexity ollama "LM Studio" lm-studio lmstudio gpt4all msty jan Jan
         anythingllm AnythingLLM chatbox Chatbox cherry-studio "Cherry Studio" open-webui pinokio witsy reor
         deepseek poe mistral grok kimi qwen codex doubao quillbot cursor-ai-chat highlight fellou browseros
         open-whispr OpenWhispr lobehub-desktop LobeHub
         notion Notion notion-app canva slack Slack evernote
         whatsapp WhatsApp whatsapp-desktop telegram-desktop Telegram telegram discord Discord messenger Messenger)
# Browsers no LOCKqz policy reaches (Opera; the distinctive names of the agent's OTHER_BROWSERS): the agent closes them
# too, the engine closes them itself in every lock pass, so a stopped agent opens nothing.
NO_POLICY_BROWSERS=(opera opera-beta opera-developer thorium thorium-browser ungoogled-chromium qutebrowser epiphany epiphany-browser
                    falkon konqueror midori palemoon basilisk seamonkey icecat slimjet yandex-browser yandex_browser naver-whale
                    maxthon sidekick wavebox iridium cent-browser otter-browser luakit nyxt)
LOCAL_MODEL_PROCS=(ollama llama-server llama-cli llama-run llamafile koboldcpp localai local-ai lm-studio-server jan-server gpt4all
                   vllm lms ollama_llama_server llama-mtmd-cli cortex cortex-server open-webui lmdeploy sglang lemonade-server text-generation-launcher foundry Inference.Service.Agent)
LOCAL_MODEL_CMD_RES=('/bin/mlx_lm[._][a-z_]+( |$)' ' -m mlx_lm([. ]|$)' '/bin/vllm( |$)' ' -m vllm[. ]' ' -m llama_cpp\.server( |$)'
                     '/bin/open-webui( |$)' ' -m open_webui( |$)' ' -m sglang\.launch_server' '/bin/text-generation-launcher( |$)' 'ollama serve')
VPN_APPS=(openvpn openvpn-gui nordvpn nordvpnd expressvpn expressvpnd surfshark protonvpn protonvpn-app protonvpn-cli mullvad mullvad-daemon mullvad-gui
          windscribe windscribe-cli tunnelbear hotspotshield cyberghost tailscale tailscaled zerotier-one warp-svc warp-cli psiphon hiddify
          v2ray xray clash clash-verge Clash.Meta sing-box shadowsocks ss-local tor Tor "Tor Browser" wg wg-quick
          cloudflared ngrok frpc chisel zrok sshuttle mihomo hysteria naive gost brook sslocal obfs4proxy lyrebird snowflake-client lantern)
VM_APPS=(VirtualBox VirtualBoxVM VBoxHeadless vboxmanage qemu-system-x86_64 qemu-system-aarch64 qemu-kvm virt-manager gnome-boxes vmware vmware-vmx vmplayer dockerd containerd "Docker Desktop" limactl
         multipassd podman "Rancher Desktop" waydroid anbox genymotion)
REMOTE_APPS=(teamviewer TeamViewer teamviewerd anydesk AnyDesk rustdesk RustDesk x11vnc vncserver Xvnc tigervncserver vino-server gnome-remote-desktop-daemon
             remoting_host chrome-remote-desktop parsec parsecd moonlight splashtop nomachine nxserver nxnode zohoassist scrcpy
             remmina gnome-connections krdc vinagre xfreerdp wlfreerdp sdl-freerdp rdesktop vncviewer xtigervncviewer remote-viewer virt-viewer
             ssh mosh-client autossh termius)   # ssh / mosh / Termius = a shell on another computer
OVERLAY_APPS=(cluely Cluely interview-coder InterviewCoder lockedin-ai FinalRound ohmni sensei ultracode pieces verve-ai parakeet-ai beyz-ai \
             subcue subcueai ctrlpotato clapassist offerin lastround linkjob craqly sigmeet aissence camcue ghostpilot ghostpilot-ai GhostPilot glimp ghostdesk wittro klewai ghostinterview ofradr pluely Pluely natively opencluely OpenCluely cheating-daddy xexamai mindwhisper hackysack juxano Juxano offerbull coadeo extrabrain cuebird techscreen shadecoder intrvw invisibleai phantomdesk interviewbee ghostcoder)

_kill_list() {   # _kill_list label name...
  local label="$1"; shift
  local kind n   # only the ones running now (running_named: one look at the process table per list)
  running_named -s "$@" | while IFS=$'\t' read -r kind n; do
    if [ "$DRYRUN" = "1" ]; then echo "    [dry-run] would close $label: $n"; continue; fi
    pkill -x -- "$n" 2>/dev/null || true
  done
}
_kill_cmd_res() {
  local r
  for r in "$@"; do
    if [ "$DRYRUN" = "1" ]; then pgrep -f -- "$r" >/dev/null 2>&1 && echo "    [dry-run] would close local-model tool: $r"; continue; fi
    pkill -f -- "$r" 2>/dev/null || true
  done
}
SYSTEM_SERVICES=(tailscaled zerotier-one warp-svc docker containerd gnome-remote-desktop x11vnc vncserver tor openvpn wg-quick@wg0 nordvpnd expressvpn mullvad-daemon protonvpn-daemon)
STOPPED="$STATE/services.stopped"   # the services this quiz stopped: started again at unlock, so the computer is as the student left it
stop_services() {   # once per lock: systemd would restart a killed service every 5 s
  [ "${LOCKQZ_NO_KILL:-0}" = 1 ] && return 0
  local u
  for u in "${SYSTEM_SERVICES[@]}"; do
    systemctl is-active --quiet "$u" 2>/dev/null || continue
    grep -qxF "$u" "$STOPPED" 2>/dev/null || echo "$u" >> "$STOPPED"
    systemctl stop --no-block "$u" 2>/dev/null
  done
  return 0
}
start_services() {   # at unlock: only names from the list above, only the ones that were running before the quiz
  [ -f "$STOPPED" ] || return 0
  local u
  while read -r u; do
    case " ${SYSTEM_SERVICES[*]} " in *" $u "*) systemctl start --no-block "$u" 2>/dev/null || true ;; esac
  done < "$STOPPED"
  rm -f "$STOPPED"
  return 0
}
# A local model under any program name: a model file named on its command line (llama.cpp -m x.gguf, a renamed
# llamafile, MLX / transformers weights), or a big program (over 1 GB in memory) with one mapped. [.] keeps this
# pattern from matching the grep that uses it.
MODEL_FILE_RE='[.](gguf|ggml|safetensors|llamafile)([^A-Za-z0-9]|$)|/[.]ollama/models/|/[.]lmstudio/models/|/[.]cache/lm-studio/|/huggingface/hub/model[s]--'
models_by_file() {
  local pid hit
  hit="$( { ps -eww -o pid=,args= 2>/dev/null | grep -E -- "$MODEL_FILE_RE" | awk '{print $1}'
            ps -e -o pid=,rss= 2>/dev/null | awk '$2 > 1048576 {print $1}' | while read -r pid; do
              grep -qE -- "$MODEL_FILE_RE" "${LOCKQZ_PROC:-/proc}/$pid/maps" 2>/dev/null && echo "$pid"
            done; } | sort -u)"
  for pid in $hit; do
    case "$pid" in ''|*[!0-9]*) continue ;; esac
    [ "$pid" = "$$" ] && continue
    if [ "$DRYRUN" = "1" ]; then echo "    [dry-run] would close (local model by its files): $pid"; continue; fi
    kill -9 "$pid" 2>/dev/null || true
  done
}
# Exam rules: the programs the blocked rows close; AI-list programs an allowed row keeps open (a chat app the
# professor allows); programs the professor typed (only a signed-in person's own, never the system's).
exam_apps() {   # -> EX_CLOSE / EX_KEEP / EX_TYPED
  EX_CLOSE=(); EX_KEEP="|"; EX_TYPED=()
  [ -n "$EXAM_APPS" ] && [ -f "$EXAM_APPS" ] || return 0
  local t a
  while IFS=$'\t' read -r t a; do
    [ -n "$a" ] || continue
    case "$t" in close) EX_CLOSE+=("$a") ;; keep) EX_KEEP="$EX_KEEP$(printf '%s' "$a" | tr '[:upper:]' '[:lower:]')|" ;; typed) EX_TYPED+=("$a") ;; esac
  done < "$EXAM_APPS"
}
kept() {   # the names not kept open by an allowed row (no case)
  [ "$EX_KEEP" = "|" ] && { printf '%s\n' "$@"; return 0; }
  local n l; for n in "$@"; do l="$(printf '%s' "$n" | tr '[:upper:]' '[:lower:]')"; case "$EX_KEEP" in *"|$l|"*) ;; *) printf '%s\n' "$n" ;; esac; done; }
close_typed() {
  local a="$1" pid u
  case "$a" in */*|.*) return 0 ;; esac
  for pid in $(pgrep -x -- "$a" 2>/dev/null); do
    u="$(ps -o uid= -p "$pid" 2>/dev/null | tr -d ' ')"
    case "$u" in ''|*[!0-9]*) continue ;; esac
    [ "$u" -ge 1000 ] || continue
    if [ "$DRYRUN" = "1" ]; then echo "    [dry-run] would close (professor's list): $a"; continue; fi
    kill "$pid" 2>/dev/null || true
  done
}
close_apps() {
  [ "${LOCKQZ_NO_KILL:-0}" = 1 ] && return 0   # tests on a shared machine: never signal real processes
  models_by_file
  exam_apps
  local ai=() n
  while IFS= read -r n; do [ -n "$n" ] && ai+=("$n"); done < <(kept "${AI_APPS[@]}")
  _kill_list "AI app" ${ai[@]+"${ai[@]}"} ${EX_CLOSE[@]+"${EX_CLOSE[@]}"}
  for n in ${EX_TYPED[@]+"${EX_TYPED[@]}"}; do close_typed "$n"; done
  _kill_list "local-model" "${LOCAL_MODEL_PROCS[@]}"; _kill_cmd_res "${LOCAL_MODEL_CMD_RES[@]}"
  _kill_list "VPN" "${VPN_APPS[@]}"; _kill_list "VM" "${VM_APPS[@]}"
  _kill_list "remote-desktop" "${REMOTE_APPS[@]}"; _kill_list "overlay" "${OVERLAY_APPS[@]}"
  _kill_list "browser without AI policy" "${NO_POLICY_BROWSERS[@]}"
  # WireGuard / OpenVPN interfaces brought up by a tool that is now gone: take them down too.
  if [ "$DRYRUN" != "1" ] && command -v ip >/dev/null 2>&1; then
    local i
    for i in $(ip -o link show 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^(wg|tun|tap|proton|nordlynx|tailscale|warp|ts)[0-9]*$' || true); do
      ip link set "$i" down 2>/dev/null || true
    done
  fi
}

# --- firewall (nftables, iptables fallback) ---
DOH_V4=(1.1.1.1 1.0.0.1 8.8.8.8 8.8.4.4 9.9.9.9 9.9.9.10 9.9.9.11 149.112.112.112 149.112.112.10 149.112.112.11 162.159.61.3 162.159.61.4 172.64.41.3 172.64.41.4 146.112.41.2
        94.140.14.0/23 194.242.2.2 194.242.2.3 194.242.2.4 76.76.2.0/24 76.76.10.0/24 149.112.121.10 149.112.122.10 185.71.138.138 223.5.5.5 223.6.6.6 1.12.12.12 120.53.53.53
        45.90.28.0/22 185.228.168.0/23 208.67.222.222 208.67.220.220 208.67.222.123 208.67.220.123 185.222.222.222 45.11.45.11 101.101.101.101 101.102.103.104
        193.110.81.0 185.253.5.0 77.88.8.8 77.88.8.1 156.154.70.1 156.154.71.1 64.6.64.6 64.6.65.6 76.223.122.150 76.223.118.150)   # Cloudflare, Google, Quad9, OpenDNS, AdGuard, Mullvad, Control D, CIRA, Wikimedia, AliDNS, DNSPod, NextDNS, CleanBrowsing, dns.sb, Quad101, dns0, Yandex, Neustar/Verisign, Alekberg
DOH_V6=(2606:4700:4700::1111 2606:4700:4700::1001 2001:4860:4860::8888 2001:4860:4860::8844 2620:fe::fe 2620:fe::9 2620:fe::10 2620:fe::11 2620:fe::fe:10 2620:fe::fe:11 2803:f800:53::3 2803:f800:53::4
        2a06:98c1:52::3 2a06:98c1:52::4 2620:119:fc::2 2620:119:35::35 2620:119:53::53 2a10:50c0::/29 2a07:e340::2 2a07:e340::3 2606:1a40::11 2620:10a:80bb::10 2620:10a:80bc::10
        2001:67c:930::1 2400:3200::1 2400:3200:baba::1 2a07:a8c0::/32 2a07:a8c1::/32 2a0d:2a00:1::/48 2a0d:2a00:2::/48 2a09::/128 2a11::/128 2a0f:fc80::/128 2a0f:fc81::/128 2001:678:8::/128 2a04:e4c0:10::2 2a04:e4c0:11::2)
MODEL_PORTS="11434, 1234, 4891, 1337, 7860"
LOCAL_MODEL_PORTS="8080, 5000, 8000"
VPN_UDP="51820, 1194, 500, 4500"
_join() { local IFS=,; echo "$*"; }
resolved_stub() { grep -qE '^nameserver 127\.0\.0\.5[34]' /etc/resolv.conf 2>/dev/null && id -u systemd-resolve >/dev/null 2>&1; }
nft_ruleset() {
  local dns53=""
  # With systemd-resolved, only the stub (which honours /etc/hosts) may speak DNS: a program that asks another
  # server directly (dig @1.1.1.1, curl --doh-url to an unlisted resolver, --host-resolver-rules, a container) gets nothing.
  local ruid
  if resolved_stub; then ruid="$(id -u systemd-resolve 2>/dev/null)"; dns53="    meta skuid != { 0, $ruid } udp dport 53 drop
    meta skuid != { 0, $ruid } tcp dport 53 drop"; fi   # root = LOCKqz's own warm-list resolver (a student with sudo is admin: accepted)
  cat <<EOF
table inet $NFT_TABLE {
  set lq_warm4 { type ipv4_addr; }
  set lq_warm6 { type ipv6_addr; }
  set lq_api4 { type ipv4_addr; }
  set lq_api6 { type ipv6_addr; }
  chain output {
    type filter hook output priority 0; policy accept;
    tcp dport 853 drop
    udp dport 853 drop
$dns53
    ip daddr { $(_join "${DOH_V4[@]}") } tcp dport 443 drop
    ip daddr { $(_join "${DOH_V4[@]}") } udp dport 443 drop
    ip6 daddr { $(_join "${DOH_V6[@]}") } tcp dport 443 drop
    ip6 daddr { $(_join "${DOH_V6[@]}") } udp dport 443 drop
    tcp dport { $MODEL_PORTS } drop
    ip daddr { 127.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16 } tcp dport { $LOCAL_MODEL_PORTS } drop
    ip6 daddr { ::1, fc00::/7, fe80::/10 } tcp dport { $LOCAL_MODEL_PORTS } drop
    udp dport { $VPN_UDP } drop
    tcp dport 1194 drop
    tcp dport 22 drop
    ip daddr @lq_warm4 udp dport 443 drop
    ip6 daddr @lq_warm6 udp dport 443 drop
    ip daddr @lq_api4 tcp dport 443 drop
    ip6 daddr @lq_api6 tcp dport 443 drop
    ip daddr @lq_api4 udp dport 443 drop
    ip6 daddr @lq_api6 udp dport 443 drop
  }
}
EOF
}
fw_on() {
  if command -v nft >/dev/null 2>&1; then
    nft delete table inet "$NFT_TABLE" 2>/dev/null || true
    if nft_ruleset | nft -f - 2>/dev/null; then return 0; fi
    say "nftables refused the ruleset - trying iptables"
  fi
  if command -v iptables >/dev/null 2>&1; then
    iptables -N LOCKQZ 2>/dev/null || iptables -F LOCKQZ
    iptables -C OUTPUT -j LOCKQZ 2>/dev/null || iptables -I OUTPUT -j LOCKQZ
    iptables -A LOCKQZ -p tcp --dport 853 -j DROP; iptables -A LOCKQZ -p udp --dport 853 -j DROP
    local a
    for a in "${DOH_V4[@]}"; do iptables -A LOCKQZ -d "$a" -p tcp --dport 443 -j DROP; iptables -A LOCKQZ -d "$a" -p udp --dport 443 -j DROP; done
    iptables -A LOCKQZ -p tcp -m multiport --dports "${MODEL_PORTS// /}" -j DROP
    for a in 127.0.0.0/8 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 169.254.0.0/16; do iptables -A LOCKQZ -d "$a" -p tcp -m multiport --dports "${LOCAL_MODEL_PORTS// /}" -j DROP; done
    iptables -A LOCKQZ -p udp -m multiport --dports "${VPN_UDP// /}" -j DROP; iptables -A LOCKQZ -p tcp --dport 1194 -j DROP; iptables -A LOCKQZ -p tcp --dport 22 -j DROP
    if command -v ip6tables >/dev/null 2>&1; then
      ip6tables -N LOCKQZ 2>/dev/null || ip6tables -F LOCKQZ
      ip6tables -C OUTPUT -j LOCKQZ 2>/dev/null || ip6tables -I OUTPUT -j LOCKQZ
      ip6tables -A LOCKQZ -p tcp --dport 853 -j DROP; ip6tables -A LOCKQZ -p udp --dport 853 -j DROP
      for a in "${DOH_V6[@]}"; do ip6tables -A LOCKQZ -d "$a" -p tcp --dport 443 -j DROP; ip6tables -A LOCKQZ -d "$a" -p udp --dport 443 -j DROP; done
      ip6tables -A LOCKQZ -p tcp -m multiport --dports "${MODEL_PORTS// /}" -j DROP
      for a in ::1/128 fc00::/7 fe80::/10; do ip6tables -A LOCKQZ -d "$a" -p tcp -m multiport --dports "${LOCAL_MODEL_PORTS// /}" -j DROP; done
      ip6tables -A LOCKQZ -p udp -m multiport --dports "${VPN_UDP// /}" -j DROP; ip6tables -A LOCKQZ -p tcp --dport 1194 -j DROP; ip6tables -A LOCKQZ -p tcp --dport 22 -j DROP
    fi
    return 0
  fi
  return 1
}
fw_off() {
  if command -v nft >/dev/null 2>&1; then nft delete table inet "$NFT_TABLE" 2>/dev/null || true; fi
  if command -v iptables >/dev/null 2>&1; then
    iptables -D OUTPUT -j LOCKQZ 2>/dev/null || true; iptables -F LOCKQZ 2>/dev/null || true; iptables -X LOCKQZ 2>/dev/null || true
    ip6tables -D OUTPUT -j LOCKQZ 2>/dev/null || true; ip6tables -F LOCKQZ 2>/dev/null || true; ip6tables -X LOCKQZ 2>/dev/null || true
  fi
  if command -v nft >/dev/null 2>&1; then nft list table inet "$NFT_TABLE" >/dev/null 2>&1 && return 1; fi
  return 0
}

# --- warm connections (28 Oct 2026): connections already open to AI hosts are cut at lock ---
# The address list is resolved in the background by browser-policy.py's resolver helper (raw DNS to the
# upstream servers, past /etc/hosts and the systemd-resolved stub), at most every 12 h.
_age() { local m; m=$(stat -c %Y "$1" 2>/dev/null); case "$m" in ''|*[!0-9]*) m=0;; esac; echo $(( $(date +%s) - m )); }
warm_apply() {
  if [ -s "$WARM_IPS" ]; then
    if command -v nft >/dev/null 2>&1; then
      local v4 v6
      v4=$(grep -E '^([0-9]{1,3}\.){3}[0-9]{1,3}$' "$WARM_IPS" | paste -sd, -); v6=$(grep ':' "$WARM_IPS" | paste -sd, -)
      [ -n "$v4" ] && nft add element inet "$NFT_TABLE" lq_warm4 "{ $v4 }" 2>/dev/null
      [ -n "$v6" ] && nft add element inet "$NFT_TABLE" lq_warm6 "{ $v6 }" 2>/dev/null
      if [ -s "$WARM_IPS.api" ]; then   # API-only AI endpoints: dropped outright (see browser-policy.py resolve)
        v4=$(grep -E '^([0-9]{1,3}\.){3}[0-9]{1,3}$' "$WARM_IPS.api" | paste -sd, -); v6=$(grep ':' "$WARM_IPS.api" | paste -sd, -)
        [ -n "$v4" ] && nft add element inet "$NFT_TABLE" lq_api4 "{ $v4 }" 2>/dev/null
        [ -n "$v6" ] && nft add element inet "$NFT_TABLE" lq_api6 "{ $v6 }" 2>/dev/null
      fi
    fi
    if [ ! -f "$STATE/warm.killed" ] || [ "$WARM_IPS" -nt "$STATE/warm.killed" ]; then
      if command -v ss >/dev/null 2>&1; then
        # One look at the open connections: only the listed addresses that have one are cut (the list holds a
        # thousand addresses and more; an ss call for each took the first lock many seconds).
        local hit
        hit="$(ss -Htn 2>/dev/null | awk 'NR == FNR { if ($1 != "") w[$1] = 1; next }
          { t = $NF; sub(/:[0-9*]+$/, "", t); gsub(/[][]/, "", t); sub(/%.*$/, "", t); if (t in w) h[t] = 1 }
          END { for (k in h) print k }' "$WARM_IPS" - 2>/dev/null || true)"
        if [ -n "$hit" ]; then
          { printf '%s\n' "$hit" | grep -v ':' || true; } | xargs -P 8 -I{} ss -K dst {} >/dev/null 2>&1 || true
          { printf '%s\n' "$hit" | grep ':' || true; } | xargs -P 8 -I{} ss -K dst '[{}]' >/dev/null 2>&1 || true
        fi
      fi
      touch "$STATE/warm.killed"
    fi
  fi
  if [ ! -s "$WARM_IPS" ] || [ "$(_age "$WARM_IPS")" -gt "$WARM_MAX_AGE" ]; then
    if [ ! -f "$WARM_IPS.refreshing" ] || [ "$(_age "$WARM_IPS.refreshing")" -gt 600 ]; then
      touch "$WARM_IPS.refreshing"
      # Its own session (setsid): it outlives this lock pass and the helper's subprocess timeout.
      setsid bash -c 'python3 "$1" resolve "$2" "$3"; rm -f "$3.refreshing"' _ "$POLICY" "$BLOCKLIST" "$WARM_IPS" >/dev/null 2>&1 < /dev/null &
    fi
  fi
  return 0
}
warm_clear() { rm -f "$STATE/warm.killed" 2>/dev/null; }

policy() { [ -f "$POLICY" ] || return 0; /usr/bin/env python3 "$POLICY" "$1" 2>/dev/null; }
flush_dns() {
  resolvectl flush-caches 2>/dev/null || systemd-resolve --flush-caches 2>/dev/null || true
  command -v nscd >/dev/null 2>&1 && nscd -i hosts 2>/dev/null || true
}
write_status() { mkdir -p "$STATE"; printf '{"state":"%s","at":"%s","host":"%s"}\n' "$1" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$(hostname)" > "$STATUS"; }

# --- whole AI / tunnel domains (every name under them), for every program - the Mac's /etc/resolver layer ---
# /etc/hosts cannot name "anything.workers.dev". With systemd-resolved (Ubuntu, Fedora, Debian desktop, Arch
# with resolved) these domains are routed to a link of LOCKqz's own whose DNS server answers nothing, so no name
# under them resolves during a quiz, in any program. The link is removed at unlock. Same list as the Mac.
WILD_DOMAINS=(openai.azure.com cognitiveservices.azure.com services.ai.azure.com inference.ai.azure.com ai.azure.com \
              workers.dev hf.space modal.run vercel.app fly.dev replit.dev replit.app repl.co \
              ngrok.io ngrok-free.app ngrok.app ngrok.dev ngrok-free.dev trycloudflare.com loca.lt serveo.net \
              localhost.run pinggy.link pinggy.io zrok.io learnwise.ai forethought.ai \
              translate.goog github.dev gitpod.io csb.app mybinder.org devtunnels.ms gradio.live val.run streamlit.app dash.ai)
WILD_IF="${LOCKQZ_WILD_IF:-lockqz0}"
# The same domains on every Linux, with or without systemd-resolved: a DNS question (port 53, any server, the
# local one included) that asks for a name under one of them is refused by the firewall, so it fails at once.
WILD_CHAIN=LOCKQZW
wild_hex() {   # workers.dev -> |07|workers|03|dev|00|  (the name as it travels in a DNS question)
  local out="" l IFS=.
  for l in $1; do out+="$(printf '|%02x|%s' "${#l}" "$l")"; done
  printf '%s|00|' "$out"
}
wild_fw_on() {
  command -v iptables >/dev/null 2>&1 || return 0
  local t d h
  for t in iptables ip6tables; do
    command -v "$t" >/dev/null 2>&1 || continue
    if "$t" -C OUTPUT -j "$WILD_CHAIN" 2>/dev/null && [ "$("$t" -S "$WILD_CHAIN" 2>/dev/null | grep -c -- '-A ')" -ge $(( ${#WILD_DOMAINS[@]} * 2 )) ]; then continue; fi
    "$t" -N "$WILD_CHAIN" 2>/dev/null || "$t" -F "$WILD_CHAIN" 2>/dev/null || continue
    for d in "${WILD_DOMAINS[@]}"; do
      h=$(wild_hex "$d")
      "$t" -A "$WILD_CHAIN" -p udp --dport 53 -m string --algo bm --icase --hex-string "$h" -j REJECT 2>/dev/null
      "$t" -A "$WILD_CHAIN" -p tcp --dport 53 -m string --algo bm --icase --hex-string "$h" -j REJECT 2>/dev/null
    done
    "$t" -C OUTPUT -j "$WILD_CHAIN" 2>/dev/null || "$t" -I OUTPUT -j "$WILD_CHAIN" 2>/dev/null
  done
  return 0
}
wild_fw_off() {
  command -v iptables >/dev/null 2>&1 || return 0
  local t rc=0
  for t in iptables ip6tables; do
    command -v "$t" >/dev/null 2>&1 || continue
    "$t" -D OUTPUT -j "$WILD_CHAIN" 2>/dev/null; "$t" -F "$WILD_CHAIN" 2>/dev/null; "$t" -X "$WILD_CHAIN" 2>/dev/null
    "$t" -S "$WILD_CHAIN" >/dev/null 2>&1 && rc=1
  done
  return $rc
}
wild_on() {
  wild_fw_on
  command -v resolvectl >/dev/null 2>&1 && command -v ip >/dev/null 2>&1 || return 0
  systemctl is-active --quiet systemd-resolved 2>/dev/null || return 0
  if ip link show "$WILD_IF" >/dev/null 2>&1 && resolvectl domain "$WILD_IF" 2>/dev/null | grep -q '~workers\.dev'; then return 0; fi
  ip link show "$WILD_IF" >/dev/null 2>&1 || ip link add "$WILD_IF" type dummy 2>/dev/null || return 1
  ip addr replace 192.0.2.254/32 dev "$WILD_IF" 2>/dev/null   # an address of the documentation range: resolved only uses a link that has one
  ip link set "$WILD_IF" up 2>/dev/null
  resolvectl dns "$WILD_IF" 192.0.2.254 2>/dev/null || return 1   # nothing listens there: every query for these domains fails
  resolvectl domain "$WILD_IF" "${WILD_DOMAINS[@]/#/\~}" 2>/dev/null || return 1
  resolvectl default-route "$WILD_IF" false 2>/dev/null
  resolvectl llmnr "$WILD_IF" false 2>/dev/null; resolvectl mdns "$WILD_IF" false 2>/dev/null
  resolvectl flush-caches 2>/dev/null
  return 0
}
wild_off() {
  wild_fw_off || return 1
  command -v ip >/dev/null 2>&1 || return 0
  ip link show "$WILD_IF" >/dev/null 2>&1 || return 0
  ip link del "$WILD_IF" 2>/dev/null
  command -v resolvectl >/dev/null 2>&1 && resolvectl flush-caches 2>/dev/null
  ip link show "$WILD_IF" >/dev/null 2>&1 && return 1
  return 0
}

do_lock() {
  need_root
  if [ "$DRYRUN" = "1" ]; then
    [ -s "$STATE/exam.json" ] && exam_rules
    say "[dry-run] would blackhole $(domains_from "$BLOCKLIST" | wc -l | tr -d ' ') domains, load nftables, flush DNS, write browser policies, close AI apps."
    close_apps; return 0
  fi
  local already=0 rc=0 changed=0; is_locked && already=1
  mkdir -p "$STATE"; [ -f "$BACKUP" ] || cp "$HOSTS" "$BACKUP" 2>/dev/null || true
  exam_rules build   # this exam's lists (the professor's rules), before every layer below reads them
  chattr -i "$HOSTS" 2>/dev/null || true
  [ "$already" = 1 ] && ! hosts_block_intact "$HOSTS" "$BLOCKLIST" && changed=1   # the exam's rules arrived or changed
  hosts_add_block "$HOSTS" "$BLOCKLIST" || rc=1
  is_locked || rc=1
  fw_on || rc=1
  policy lock || rc=1
  wild_on || true
  [ "$already" = 0 ] && { flush_dns; stop_services; }
  [ "$changed" = 1 ] && flush_dns
  close_apps
  warm_apply
  write_status locked
  [ "$already" = 1 ] || say "LOCKED. AI domains blackholed; firewall up; browser AI off; AI, VPN, VM, remote-desktop, overlay and messaging apps closed."
  return $rc
}
do_unlock() {
  need_root
  if [ "$DRYRUN" = "1" ]; then say "[dry-run] would remove the hosts block, the firewall table and the browser policies."; return 0; fi
  local rc=0
  chattr -i "$HOSTS" 2>/dev/null || true
  hosts_remove_block "$HOSTS" || rc=1
  is_locked && rc=1
  fw_off || rc=1
  policy unlock || rc=1
  wild_off || rc=1
  warm_clear
  flush_dns
  [ "$rc" = 0 ] && start_services
  [ "$rc" = 0 ] && exam_clear   # the exam's lists end with it
  write_status unlocked
  [ "$rc" = 0 ] && say "UNLOCKED." || say "UNLOCK INCOMPLETE (a layer is still in place; will retry)."
  return $rc
}
do_status() {
  # LOCKED only while the hosts block is complete (same rule as the Mac): an edited block is put back by the next lock pass.
  exam_rules   # this exam's list, as the last lock pass built it
  if hosts_block_intact "$HOSTS" "$BLOCKLIST"; then say "LOCKED"; else say "unlocked"; fi
  [ -f "$STATUS" ] && cat "$STATUS"
  return 0
}

case "${1:-}" in
  lock) do_lock ;;
  unlock) do_unlock ;;
  status) do_status ;;
  *) echo "usage: lockqz.sh lock|unlock|status"; exit 2 ;;
esac

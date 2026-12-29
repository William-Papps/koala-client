#!/bin/sh
# Tells status.koalaclient.net how full this machine's disks are and, on the backup machine, how the
# last backup went. For each machine by its own timer, every 15 minutes. Needs only openssl and curl.
#   report.sh NAME [folder with backup-good and problem-*]
set -eu
umask 077
name="$1"; state="${2:-}"
key="${KOALA_REPORT_KEY:-/etc/koala-report.key}"
to="${KOALA_REPORT_TO:-https://status.koalaclient.net/report}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
disks="$(df -P -x tmpfs -x devtmpfs -x efivarfs -x overlay 2>/dev/null | awk 'match($0, /[0-9]+% +\//) {used=substr($0, RSTART) + 0; at=substr($0, RSTART); sub(/^[0-9]+% +/, "", at); if (at !~ /^\/boot/) {printf "%s{\"name\":\"%s\",\"used\":%s}", sep, at, used; sep=","}}')"
# A Proxmox host: the pool that the virtual machines' disks are in. Full, it stops all of them.
if command -v lvs >/dev/null 2>&1; then
  pools="$(lvs --noheadings --separator '|' -o lv_name,data_percent,metadata_percent -S 'lv_attr=~^t' 2>/dev/null | tr -d ' ' | awk -F'|' '$2 != "" {printf ",{\"name\":\"pool %s\",\"used\":%s},{\"name\":\"pool %s index\",\"used\":%s}", $1, $2, $1, $3}')"
  disks="$disks$pools"
fi
backup=""
if [ -n "$state" ]; then
  good="$(cat "$state/backup-good" 2>/dev/null || echo 0)"
  problem="$(cat "$state"/problem-* 2>/dev/null | tr -cd 'A-Za-z0-9 .,:;/()-' | cut -c1-180 || true)"
  backup=",\"backup\":{\"good\":$good,\"problem\":\"$problem\"}"
fi
printf '{"host":"%s","at":%s000,"disks":[%s]%s}' "$name" "$(date +%s)" "$disks" "$backup" > "$work/body"
openssl pkeyutl -sign -rawin -inkey "$key" -in "$work/body" -out "$work/signature"
curl -fsS -m 20 --retry 2 -o /dev/null -X POST -H "X-Koala-Signature: $(openssl base64 -A -in "$work/signature")" --data-binary "@$work/body" "$to"

#!/bin/sh
# Runs on the VM: install <archive> | rollback | status | admin <command> | economy <command> | copy <file> | restore <file>
set -eu
BASE=/srv/koala-api
current() { basename "$(readlink "$BASE/app" 2>/dev/null || true)"; }
names() { find "$BASE/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort; }
healthy() {
  i=0
  while [ "$i" -lt 20 ]; do
    curl -fsS -m 2 http://127.0.0.1:8788/healthz >/dev/null 2>&1 && return 0
    i=$((i + 1)); sleep 1
  done
  return 1
}
switch_to() {
  ln -sfn "$BASE/releases/$1" "$BASE/app"
  sudo install -m 0644 "$BASE/app/api/deploy/koala-api.service" "$BASE/app/api/deploy/koala-tunnel.service" /etc/systemd/system/
  sudo systemctl daemon-reload
  sudo systemctl enable koala-api >/dev/null 2>&1
  sudo systemctl restart koala-api
  if systemctl is-enabled -q koala-tunnel 2>/dev/null; then sudo systemctl restart koala-tunnel; fi
  healthy && echo "Running: $1"
}
# As the service's own user, so its files stay its own. The first word is the program: admin.ts or koala-admin.ts.
run_as() {
  program="$1"; shift
  sudo systemd-run -q --pipe --wait --collect -p DynamicUser=yes -p User=koala-api -p StateDirectory=koala-api -p StateDirectoryMode=0700 -p UMask=0077 \
    -p EnvironmentFile=-/etc/koala-api.env -E KOALA_API_DATA=/var/lib/koala-api /usr/bin/node "$BASE/app/api/$program" "$@"
}
admin() { run_as admin.ts "$@"; }
case "${1:-}" in
  install)
    name="$(basename "$2" .tar.gz)"
    before="$(current)"
    mkdir -p "$BASE/releases/$name"
    tar -xzf "$2" -C "$BASE/releases/$name"
    rm -f "$2"
    chmod -R a+rX "$BASE/releases/$name"
    if ! switch_to "$name"; then
      sudo journalctl -u koala-api -n 20 --no-pager
      [ -z "$before" ] || { echo "It does not answer. Going back to $before."; switch_to "$before"; }
      exit 1
    fi
    names | head -n -5 | while read -r old; do [ "$old" = "$name" ] || rm -rf "${BASE:?}/releases/$old"; done
    ;;
  rollback)
    target="$(names | awk -v cur="$(current)" '$0 < cur' | tail -n 1)"
    [ -n "$target" ] || { echo "There is no earlier release." >&2; exit 1; }
    switch_to "$target"
    ;;
  status)
    echo "Release: $(current)"
    systemctl is-active koala-api koala-tunnel || true
    free -m | sed -n 1,2p; df -h / | tail -1
    sudo journalctl -u koala-api -u koala-tunnel -n 15 --no-pager
    ;;
  admin)
    shift
    admin "$@"
    ;;
  economy)
    # Leaves, gifts, rewards and the store. It needs KOALA_ADMINS in /etc/koala-api.env.
    shift
    run_as koala-admin.ts "$@"
    ;;
  copy)
    # A checked copy of who owns what, for deploy.ps1 to fetch.
    (umask 077; admin send > "$2")
    ;;
  restore)
    # Reads it first: a bad file never stops the service. Then the service is only away for the exchange.
    /usr/bin/node "$BASE/app/api/admin.ts" check "$2"
    sudo systemctl stop koala-api
    failed=0
    admin restore - < "$2" || failed=1
    sudo systemctl start koala-api
    rm -f "$2"
    healthy && [ "$failed" -eq 0 ] || { echo "It was not restored." >&2; exit 1; }
    ;;
  *) echo "install <archive> | rollback | status | admin <command> | economy <command> | copy <file> | restore <file>" >&2; exit 1 ;;
esac

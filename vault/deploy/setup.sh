#!/bin/sh
# Prepares the backup machine: a Debian 13 VM on another server than the service's. Run as koala, from
# the unpacked project (api/, vault/), after api/deploy/setup-vm.sh's steps for updates and SSH keys.
#   sh setup.sh keys                 makes this machine's keys and prints what the other side needs
#   sh setup.sh start ADDRESS        after the other side allowed it: firewall, timers, first copy
set -eu
say() { printf '\n== %s\n' "$*"; }
here="$(cd "$(dirname "$0")/../.." && pwd)"
etc=/etc/koala-vault
case "${1:-}" in
  keys)
    sudo install -d -m 0700 "$etc"
    sudo test -s "$etc/fetch" || sudo ssh-keygen -q -t ed25519 -N '' -C koala-vault -f "$etc/fetch"
    sudo test -s "$etc/vault.key" || sudo openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -days 36500 -subj /CN=koala-vault -keyout "$etc/vault.key" -out "$etc/vault.crt" 2>/dev/null
    sudo test -s /etc/koala-report.key || sudo openssl genpkey -algorithm ed25519 -out /etc/koala-report.key
    sudo chmod 0600 "$etc/fetch" "$etc/vault.key" /etc/koala-report.key
    say "For allow-backup.sh, as the fetch key"; sudo cat "$etc/fetch.pub"
    say "vault.crt"; sudo cat "$etc/vault.crt"
    say "For status/reports.js, as koala-vault's public"; sudo openssl pkey -in /etc/koala-report.key -pubout -outform DER | tail -c 32 | openssl base64 -A; echo
    ;;
  start)
    from="$2"
    sudo test -s "$etc/known_hosts" || {
      # Compare it with what `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` says on that machine.
      ssh-keyscan -t ed25519 "$from" 2>/dev/null | sudo tee "$etc/known_hosts" >/dev/null
      sudo ssh-keygen -lf "$etc/known_hosts"
      echo "Is that the service's machine? Then run this again."; exit 0
    }
    sudo install -d -m 0755 /srv/koala-vault
    sudo cp -r "$here/api" "$here/vault" /srv/koala-vault/
    sudo chown -R root:root /srv/koala-vault
    say "Firewall: to the service's machine by SSH, and to nothing else at home"
    # First in the list: before the rules that shut the home network.
    sudo ufw insert 1 allow out to "$from" port 22 proto tcp >/dev/null
    say "Timers"
    printf 'VAULT_FROM=koala-backup@%s\nVAULT_FOLDER=/var/lib/koala-vault\nVAULT_GB=20\nVAULT_FREE_GB=5\n' "$from" | sudo tee "$etc/settings" >/dev/null
    unit() {
      printf '[Unit]\nDescription=Koala backup: %s\nWants=network-online.target\nAfter=network-online.target\n\n[Service]\nType=oneshot\nEnvironmentFile=/etc/koala-vault/settings\nExecStart=%s\nStateDirectory=koala-vault\nStateDirectoryMode=0700\nUMask=0077\nTimeoutStartSec=2h\nNice=10\nMemoryMax=700M\nProtectSystem=strict\nProtectHome=yes\nPrivateTmp=yes\nPrivateDevices=yes\nNoNewPrivileges=yes\nCapabilityBoundingSet=CAP_LINUX_IMMUTABLE CAP_DAC_OVERRIDE\n%s\n' "$1" "$2" "$4" | sudo tee "/etc/systemd/system/koala-vault-$1.service" >/dev/null
      printf '[Unit]\nDescription=Koala backup: %s, by itself\n\n[Timer]\nOnCalendar=%s\nPersistent=true\nRandomizedDelaySec=5min\n\n[Install]\nWantedBy=timers.target\n' "$1" "$3" | sudo tee "/etc/systemd/system/koala-vault-$1.timer" >/dev/null
    }
    node="/usr/bin/node /srv/koala-vault/vault/vault.ts"
    unit fetch "$node fetch" '*-*-* 03:20:00' ''
    unit verify "$node verify" 'Sun *-*-* 05:20:00' 'PrivateNetwork=yes'
    unit rehearse "$node rehearse" 'Sun *-*-* 06:20:00' 'PrivateNetwork=yes'
    unit report "/bin/sh /srv/koala-vault/vault/report.sh koala-vault /var/lib/koala-vault" '*:0/15' ''
    sudo systemctl daemon-reload
    say "The first copy, and a rehearsal with it"
    sudo systemctl start koala-vault-fetch koala-vault-rehearse || { sudo journalctl -u koala-vault-fetch -u koala-vault-rehearse -n 20 --no-pager; exit 1; }
    for t in fetch verify rehearse report; do sudo systemctl enable --now "koala-vault-$t.timer" >/dev/null 2>&1; done
    sudo journalctl -u koala-vault-fetch -u koala-vault-rehearse -n 6 --no-pager -o cat
    ;;
  *) echo "keys | start ADDRESS" >&2; exit 1 ;;
esac

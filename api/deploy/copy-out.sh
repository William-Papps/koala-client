#!/bin/sh
# Installed on the service's machine as /usr/local/sbin/koala-copy-out, owned by root. The only thing
# the backup machine's key may run here: prints one fresh copy, sealed for the certificates in
# /etc/koala-backup (the backup machine's, and the owner's own recovery key). It takes no arguments and
# reads nothing from who calls it. What is sealed can't be opened on this machine again.
set -eu
umask 077
for cert in /etc/koala-backup/*.crt; do [ -s "$cert" ] || { echo "no certificate to seal it for" >&2; exit 1; }; done
work="$(mktemp -d /var/tmp/koala-copy.XXXXXX)"
trap 'rm -rf "$work"' EXIT
sh /srv/koala-api/app/api/deploy/release.sh copy "$work/copy.db"
openssl cms -encrypt -binary -stream -aes-256-gcm -outform DER -in "$work/copy.db" -out "$work/sealed" /etc/koala-backup/*.crt
cat "$work/sealed"

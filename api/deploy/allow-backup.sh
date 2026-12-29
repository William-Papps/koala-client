#!/bin/sh
# On the service's machine, as koala: lets the backup machine fetch sealed copies, and nothing else.
#   sh allow-backup.sh "<the backup machine's fetch key>" "<its address>" vault.crt owner.crt
# Take it away again: sudo userdel -r koala-backup
set -eu
key="$1"; from="$2"; shift 2
echo "$key" | grep -Eq '^ssh-ed25519 [A-Za-z0-9+/=]+' || { echo "that is not an SSH public key" >&2; exit 1; }
echo "$from" | grep -Eq '^[0-9]+(\.[0-9]+){3}$' || { echo "that is not an address" >&2; exit 1; }
[ "$#" -eq 2 ] || { echo "both certificates are needed: without the owner's, a lost backup machine loses every copy" >&2; exit 1; }
for cert in "$@"; do openssl x509 -in "$cert" -noout; done
sudo install -d -m 0755 /etc/koala-backup
for cert in "$@"; do sudo install -m 0644 "$cert" /etc/koala-backup/; done
sudo install -m 0755 "$(dirname "$0")/copy-out.sh" /usr/local/sbin/koala-copy-out
id koala-backup >/dev/null 2>&1 || sudo useradd --system --create-home --shell /bin/sh koala-backup
echo 'koala-backup ALL=(root) NOPASSWD: /usr/local/sbin/koala-copy-out ""' | sudo tee /etc/sudoers.d/koala-backup >/dev/null
sudo chmod 0440 /etc/sudoers.d/koala-backup
sudo visudo -cq
# Root owns the file: whoever got in as this user can't give themselves more.
sudo install -d -m 0755 -o root -g root /home/koala-backup/.ssh
echo "restrict,from=\"$from\",command=\"sudo -n /usr/local/sbin/koala-copy-out\" $key" | sudo tee /home/koala-backup/.ssh/authorized_keys >/dev/null
sudo chmod 0644 /home/koala-backup/.ssh/authorized_keys
sudo sed -i 's/^AllowUsers .*/AllowUsers koala koala-backup/' /etc/ssh/sshd_config.d/00-koala.conf
sudo sshd -t
sudo systemctl reload ssh
echo "Ready. The backup machine can fetch now."

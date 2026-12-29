#!/bin/sh
# Prepares the player service's VM (Debian 13). Run as "koala". Safe to run again.
# Node.js and cloudflared come from their makers' own package sources and, like Debian itself,
# update themselves. The firewall lets in SSH from the home network and nothing else, and lets
# nothing out to the home network except questions to its name server.

set -eu
say() { printf '\n== %s\n' "$*"; }
[ "$(id -u)" -ne 0 ] || { echo "Run this as koala, not as root." >&2; exit 1; }

say "Waiting for the first start to finish"
sudo cloud-init status --wait >/dev/null 2>&1 || true
printf 'DPkg::Lock::Timeout "300";\n' | sudo tee /etc/apt/apt.conf.d/90koala-lock-wait >/dev/null

say "No IPv6, so there is one firewall to get right"
printf 'net.ipv6.conf.all.disable_ipv6=1\nnet.ipv6.conf.default.disable_ipv6=1\n' | sudo tee /etc/sysctl.d/90-koala.conf >/dev/null
sudo sysctl -q --system

say "Programs"
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ca-certificates curl gnupg ufw unattended-upgrades needrestart qemu-guest-agent >/dev/null
sudo install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | sudo gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /etc/apt/keyrings/cloudflare-main.gpg >/dev/null
sudo chmod 0644 /etc/apt/keyrings/*.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list >/dev/null
echo "deb [signed-by=/etc/apt/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main" | sudo tee /etc/apt/sources.list.d/cloudflared.list >/dev/null
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nodejs cloudflared >/dev/null
sudo systemctl enable --now qemu-guest-agent >/dev/null 2>&1 || true
echo "   Node.js $(node --version), $(cloudflared --version)"

say "Updates by themselves, with a restart at 04:30 when one is needed"
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' | sudo tee /etc/apt/apt.conf.d/20auto-upgrades >/dev/null
printf 'Unattended-Upgrade::Origins-Pattern { "site=deb.nodesource.com"; "site=pkg.cloudflare.com"; };\nUnattended-Upgrade::Automatic-Reboot "true";\nUnattended-Upgrade::Automatic-Reboot-Time "04:30";\n' | sudo tee /etc/apt/apt.conf.d/52koala >/dev/null
sudo install -d /etc/needrestart/conf.d
echo "\$nrconf{restart} = 'a';" | sudo tee /etc/needrestart/conf.d/koala.conf >/dev/null

say "Firewall"
LAN="$(ip -4 route show scope link | awk '$1 ~ /\// {print $1; exit}')"
GATEWAY="$(ip -4 route show default | awk '{print $3; exit}')"
[ -n "$LAN" ] && [ -n "$GATEWAY" ] || { echo "Could not read the network. The firewall was not changed." >&2; exit 1; }
sudo sed -i 's/^IPV6=.*/IPV6=no/' /etc/default/ufw
sudo ufw --force reset >/dev/null
sudo ufw default deny incoming >/dev/null
sudo ufw default allow outgoing >/dev/null
sudo ufw allow from "$LAN" to any port 22 proto tcp >/dev/null
# Answers of an SSH session that was open before the firewall was: it does not know that one yet.
sudo ufw allow out proto tcp from any port 22 to "$LAN" >/dev/null
sudo ufw allow out to "$GATEWAY" port 53 >/dev/null
sudo ufw allow out to "$GATEWAY" port 67 proto udp >/dev/null
for range in 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 169.254.0.0/16 100.64.0.0/10; do sudo ufw deny out to "$range" >/dev/null; done
sudo ufw --force enable >/dev/null
sudo ufw status | sed 's/^/   /'

say "SSH: keys only, no root"
[ -s "$HOME/.ssh/authorized_keys" ] || { echo "No SSH key is installed; sign-in was left as it is." >&2; exit 1; }
printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\nAllowUsers koala\nMaxAuthTries 3\nX11Forwarding no\n' | sudo tee /etc/ssh/sshd_config.d/00-koala.conf >/dev/null
sudo sshd -t
sudo systemctl reload ssh

say "Folders and accounts"
sudo install -d -o koala -g koala -m 0755 /srv/koala-api /srv/koala-api/releases
id koala-tunnel >/dev/null 2>&1 || sudo useradd --system --no-create-home --shell /usr/sbin/nologin koala-tunnel
sudo install -d -o root -g koala-tunnel -m 0750 /etc/koala-tunnel
sudo install -d /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=200M\n' | sudo tee /etc/systemd/journald.conf.d/size.conf >/dev/null
sudo systemctl restart systemd-journald
say "Ready"

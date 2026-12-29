#!/bin/sh
# Connects this VM to Cloudflare as api.koalaclient.net. Run as "koala", once.
# It prints a cloudflare.com address: the owner opens it, picks koalaclient.net and allows it.
# That permission can change the whole domain, so it is deleted as soon as the tunnel is made.
# What stays can run this one tunnel and nothing else.

set -eu
NAME=koala-api
HOST=api.koalaclient.net
CERT="$HOME/.cloudflared/cert.pem"
umask 077
trap 'rm -f "$CERT"' EXIT

if sudo test -s /etc/koala-tunnel/config.yml; then echo "This VM already has its tunnel."; exit 0; fi
[ -s "$CERT" ] || cloudflared tunnel login
cloudflared tunnel create --credentials-file "$HOME/tunnel.json" "$NAME" >/dev/null
ID="$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1])).TunnelID' "$HOME/tunnel.json")"
cloudflared tunnel route dns "$ID" "$HOST"
sudo install -o root -g koala-tunnel -m 0640 "$HOME/tunnel.json" /etc/koala-tunnel/tunnel.json
rm -f "$HOME/tunnel.json"
sudo tee /etc/koala-tunnel/config.yml >/dev/null <<END
tunnel: $ID
credentials-file: /etc/koala-tunnel/tunnel.json
ingress:
  - hostname: $HOST
    path: ^/(v1/.*|healthz)$
    service: http://127.0.0.1:8788
  - service: http_status:404
END
sudo chown root:koala-tunnel /etc/koala-tunnel/config.yml
sudo chmod 0640 /etc/koala-tunnel/config.yml
sudo systemctl enable --now koala-tunnel
echo "Connected: https://$HOST"

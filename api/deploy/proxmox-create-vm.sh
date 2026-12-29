#!/bin/sh
# Creates the player service's VM on a Proxmox host, from Debian's official cloud image.
# Run in the Proxmox host's shell, as root:
#
#     sh proxmox-create-vm.sh "<SSH public key>" [vm id] [storage]
#
# The VM: 1 core, 1 GB memory, 10 GB disk, Debian 13, starts with the host. Its one account,
# "koala", signs in with the given key only. No other VM and no host setting is changed.

set -eu

PUBKEY="${1:?give the SSH public key, in quotes}"
VMID="${2:-$(pvesh get /cluster/nextid)}"
STORAGE="${3:-$(pvesm status --content images --enabled 1 | awk 'NR > 1 && $3 == "active" {print $6, $1}' | sort -rn | awk 'NR == 1 {print $2}')}"

# Another VM of ours is made the same way: NAME=koala-vault DISK=40G ABOUT="..." sh proxmox-create-vm.sh ...
NAME="${NAME:-koala-api}"
DISK="${DISK:-10G}"
ABOUT="${ABOUT:-Koala Client player service (api.koalaclient.net) behind Cloudflare Tunnel. Managed from api/deploy in the project.}"
BRIDGE="${BRIDGE:-vmbr0}"
IMAGE_NAME=debian-13-generic-amd64.qcow2
IMAGE_DIR=/var/lib/vz/template/cache
IMAGE="$IMAGE_DIR/$IMAGE_NAME"
SOURCE=https://cloud.debian.org/images/cloud/trixie/latest

echo "$PUBKEY" | grep -Eq '^ssh-ed25519 [A-Za-z0-9+/=]+' || { echo "That is not an SSH public key" >&2; exit 1; }
if qm status "$VMID" >/dev/null 2>&1; then echo "VM id $VMID is already in use. Nothing was created." >&2; exit 1; fi
if qm list | awk '{print $2}' | grep -qx "$NAME"; then echo "A VM called $NAME already exists. Nothing was created." >&2; exit 1; fi

echo "== Debian 13, checked against Debian's published checksum"
mkdir -p "$IMAGE_DIR"
expected="$(wget -qO- "$SOURCE/SHA512SUMS" | awk -v name="$IMAGE_NAME" '$2 == name {print $1}')"
[ -n "$expected" ] || { echo "Could not read Debian's checksums. Nothing was created." >&2; exit 1; }
matches() { [ -s "$1" ] && [ "$(sha512sum "$1" | awk '{print $1}')" = "$expected" ]; }
if ! matches "$IMAGE"; then
  # An older copy, made for another VM, is left as it is.
  IMAGE="$IMAGE_DIR/koala-api-$IMAGE_NAME"
  matches "$IMAGE" || wget -q --show-progress -O "$IMAGE" "$SOURCE/$IMAGE_NAME"
  matches "$IMAGE" || { rm -f "$IMAGE"; echo "The download does not match its checksum. Run this again." >&2; exit 1; }
fi

echo "== Creating VM $VMID ($NAME) on $STORAGE"
KEYFILE="$(mktemp)"
trap 'rm -f "$KEYFILE"' EXIT
echo "$PUBKEY" >"$KEYFILE"
qm create "$VMID" --name "$NAME" --ostype l26 --cpu host --cores 1 --memory 1024 --balloon 0 \
  --net0 "virtio,bridge=$BRIDGE" --scsihw virtio-scsi-single --serial0 socket --vga serial0 \
  --agent enabled=1 --onboot 1 \
  --description "$ABOUT"
qm set "$VMID" --scsi0 "$STORAGE:0,import-from=$IMAGE,discard=on,ssd=1,iothread=1" >/dev/null
qm set "$VMID" --ide2 "$STORAGE:cloudinit" --boot order=scsi0 >/dev/null
qm resize "$VMID" scsi0 "$DISK" >/dev/null
qm set "$VMID" --ciuser koala --sshkeys "$KEYFILE" --ipconfig0 ip=dhcp >/dev/null
qm start "$VMID"

mac="$(qm config "$VMID" | sed -n 's/^net0:.*virtio=\([0-9A-Fa-f:]*\).*/\1/p' | tr 'A-F' 'a-f')"
prefix="$(ip -4 -o addr show dev "$BRIDGE" | awk '{print $4}' | head -n 1 | cut -d. -f1-3)"
echo "== Waiting for it to appear on the network (a minute or two)"
address=""
tries=0
while [ "$tries" -lt 24 ] && [ -z "$address" ]; do
  sleep 5
  tries=$((tries + 1))
  i=1
  while [ "$i" -lt 255 ]; do ping -c 1 -W 1 "$prefix.$i" >/dev/null 2>&1 & i=$((i + 1)); done
  wait
  address="$(ip -4 neigh show dev "$BRIDGE" | awk -v mac="$mac" 'tolower($3) == mac {print $1}' | head -n 1)"
done
echo
echo "DONE. VM $VMID ($NAME). Address: ${address:-not seen yet; network card $mac}"

# Backups, on another machine

Who owns what is worth more than the machine it is on. Each night a second machine, in another
physical server, fetches a sealed copy.

**State: written and tested on a PC with real encryption. Not set up on any server.**

| | |
| --- | --- |
| When | each night at 03:20 (UTC); missed ones are made up for |
| Kept | the last 7 days, 4 weeks and 3 months that have a copy (`retain.ts`) |
| Sealed | on the service's machine, before it leaves: AES-256-GCM, for two certificates (OpenSSL CMS) |
| Moved | by SSH, with a key that can do one thing: print a sealed copy |
| Checked | each copy is opened and read when it comes. Weekly, all are compared with what came, and the newest is restored into an empty folder without a network, opened as the service opens it, and written to |
| Room | 20 GB for all copies, 5 GB always left free. Too little room: no new copy, a warning, nothing deleted. Above the limit the oldest go first, never the last three days |
| Told | to status.koalaclient.net, signed. A failure, a copy older than 26 hours, silence for an hour, and a disk at 70, 80 and 90% each become a message in Discord |

## Who can do what

- **Somebody who takes over the service's machine** finds no key, address or right for the backup machine. They
  can read the live data, and can hand out bad copies from then on. A copy with much less in it than the one
  before is kept, but while nobody accepted it no older copy goes.
- **Somebody who takes over the backup machine** can read and delete the copies there, and can't change the service.
- **A slip of the hand:** the files can't be changed or deleted (`chattr +i`) until that is taken off on purpose.
- **Not covered:** fire, theft or a power surge that takes both servers. For that, now and then put one sealed copy on
  a USB stick or in cloud storage: it is no use to anybody without a key.

## The recovery key

Every copy is also sealed for a key of the owner's. **Without it, losing both machines loses everything.** Make it on
the owner's PC, give only `owner.crt` to the servers, and keep `owner.key` off all computers: two USB sticks in
two places. OpenSSL asks for a password for it.

```
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -days 36500 -subj /CN=koala-owner -keyout owner.key -out owner.crt
```

## When something is lost

**Somebody deleted or broke data (the machine is fine).** The service keeps its last 7 days itself:
`sh release.sh admin check` says which is newest; `deploy.ps1 -Restore FILE` puts one back.

**The service's machine is lost.** About an hour of work; at most the last day's changes are gone.
1. Make a new VM (`api/deploy/proxmox-create-vm.sh`), on the other server if need be, and prepare it (`setup-vm.sh`).
2. Install the service (`deploy.ps1`) and connect the tunnel again (`connect-tunnel.sh`).
3. On the backup machine open the newest copy: `openssl cms -decrypt -binary -inform DER -in COPY.cms -recip /etc/koala-vault/vault.crt -inkey /etc/koala-vault/vault.key -out koala.db`.
4. From the PC: `deploy.ps1 -Restore koala.db`. It is read from end to end before anything is replaced.
5. `allow-backup.sh` once more, and compare the new machine's SSH fingerprint in `known_hosts`.
6. Orders since the copy: the payment provider has them all. Send its messages again; the same order twice changes nothing.

**The backup machine is lost.** Nothing players see. Make it anew; new keys, `allow-backup.sh` with the new ones.

**Both are lost.** The same as the first, with a copy from a stick and step 3 with `owner.crt` and `owner.key`.

**Somebody was inside the service's machine.** Don't restore the newest copy blindly: take the machine off the
network, look when it began, take the last copy from before, and make new keys for the tunnel and this backup.

## Setting it up

`deploy/setup.sh keys` on the new machine; `api/deploy/allow-backup.sh` on the service's; the public report key into
`status/reports.js`; `deploy/setup.sh start ADDRESS`. Tests: `node --test vault/vault.test.ts`.

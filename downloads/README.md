# downloads.koalaclient.net

The installer and the launcher's updates. A small Worker at Cloudflare (`koala-client-downloads`).

| Address | What | Kept by browsers |
| --- | --- | --- |
| `/Koala-Client-Setup-<version>.exe` | the installer | for good: a file never changes under its name |
| `/latest` | forwards to the newest installer | no |
| `/updates/latest.json`, `/updates/latest.json.sig` | the signed list that launchers ask for | asked again each time |
| `/updates/objects/<SHA-256>` | the files and patches it names | for good |

The big files are assets of the GitHub release and pass through the Worker, so players only ever see this address. Moving them to Cloudflare R2 later
changes `index.js` and nothing else: no launcher has GitHub's address in it.

Whoever controls this server or GitHub can't give players a program: launchers take only what the list names by its SHA-256, and the list only with the
signature of a key that is in neither place.

## A release

The game's `docs/updates.md` and `docs/installer.md` make the setup and the updates folder. Then, here:

1. `node downloads/make.mjs <version> <setup.exe> <updates folder>` writes `release.json` and the list, and fills `upload/` (not in git).
2. On GitHub: Releases, Draft a new release, tag `v<version>`, drop everything from `upload/` into it, mark it as a **pre-release** while it is a beta, publish.
3. `node downloads/check.mjs`, then a pull request into `main`. The push puts it online and then downloads every file once to compare it.

From step 3 on, launchers offer the update and the website's download page shows the new version. Up to then nobody sees anything.

Files that can only be uploaded in small pieces: name them `<file>.part-01`, `<file>.part-02` and so on, and run the workflow **Join release parts** with the tag.
It joins them, refuses anything that isn't in `release.json` with the same SHA-256, and deletes the pieces.

## Taking a release back

Launchers never go back to a lower build number, so that nobody can hand out an old release. To stop one at once, delete `files/updates/latest.json.sig`
and push: launchers then find no update and go on with what they have. To really go back, publish the good files under the next number (`docs/updates.md`,
"Going back"). The installer: put the earlier name into `setup`, `version`, `tag` and `date` of `release.json`.

## Cost

Free. Cloudflare's free plan gives 100,000 requests a day to all Workers together; over that, downloads stop until midnight UTC and nothing is charged. GitHub doesn't
charge for release files.

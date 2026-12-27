# Runbook: secrets store (OpenBao)

The vault runs on the host in a container, listening only on the loopback interface. `nj-bao <args>` runs the client inside the container. Tokens go through the environment (`BAO_TOKEN`), never through arguments.

## Open the vault (after every reboot)

The vault starts sealed. From an admin machine:

```
ssh -t <admin-user>@<host> sudo nj-unseal
```

Paste a key share when asked (nothing is echoed). It stops by itself once the threshold (3 of 5) is reached. Check with `sudo nj-bao status`.

## Administrator token

Steps that change the vault need a token of the named administrator: `nj-bao login -method=userpass username=<admin>` asks for the password (hidden) and prints a token. The vault container has a read-only file system, so the login also reports `Error storing token ... read-only file system`; that is harmless, the token is only shown, not stored. Load it with `read -rs BAO_TOKEN; export BAO_TOKEN`, then clear the screen. When done, revoke it (`nj-bao token revoke -self`) and unset the variable. A token from before a snapshot restore (such as the root token of the throwaway initialisation) answers `permission denied`.

## First setup (once)

1. `nj-bao operator init -key-shares=5 -key-threshold=3`: store each share in a different place. No place may hold three of them.
2. Open the vault with three shares.
3. `nj-openbao-configure`: KV engine, policies, login methods and one AppRole per environment.
4. Create a named administrator with the `nj-admin` policy, check that it can log in and write, then revoke the root token (`nj-bao token revoke -self`).
5. `nj-openbao-import <dev|prd>`: copies the current secrets with the same values and compares hashes.

Steps 3 to 5 need a token. Open a root shell (`sudo -i`), then `read -rs BAO_TOKEN; export BAO_TOKEN` so the token is neither in the history nor in the process list (`sudo` drops variables set on its command line), and leave the shell when done.

The audit log is declared in the server configuration (this version does not enable it through the API) and is rotated daily.

## Rules

- Never print a value. Scripts compare hashes.
- The database password does not change when importing: the database was created with it.
- Losing the key shares means losing the vault data. Keep a Raft snapshot in the backup and the shares offline.

## Where the secrets come from

The vault is the only source. `nj-secrets@<env>` logs in with the AppRole of the environment (`nj-openbao-approle <env>` prepares its login once) and puts the four application secrets in a tmpfs. If the vault is sealed the environment stays down until it is opened: there is no local copy to fall back to.

The local encrypted copies of those four secrets (`postgres_password`, `database_url`, `jwt_access_secret`, `resend_api_key`) were retired after the vault snapshot was proven to rebuild the vault. Ansible moves them to the retired folder (`app_retired_creds_dir`) instead of deleting them; delete that folder when you are sure you will not go back. The vault login files of each environment (`openbao_role_id` and `openbao_secret_id.cred`) stay where they are: they are how the environment opens the vault.

### First install on a host with no vault data

A vault restored from a snapshot already holds the secrets. For a brand-new vault with no snapshot, seed it once: run `nj-secrets-init <env>` (creates local copies), then `nj-openbao-import <env>` (copies them into the vault and compares hashes), then run the `app` role again so the copies are moved aside.

### Going back to the local copies (emergency only)

Copy the four files from the retired folder back to `creds/<env>/`, put the four `LoadCredentialEncrypted=` lines back in `nj-secrets@.service` and restore the `from_creds` branch of `nj-materialize` from Git history. Prefer opening the vault.

## Credentials of the scheduled routine

The weekly security and dependency routine (`docs/SECURITY-AUTOMATION.md`) acts on the code host through a GitHub App restricted to this repository. Its credentials live in the vault and nowhere else, under `kv/nextjourney/routine/`, and the routine reads them at run time through the `nj-routine` role, whose policy allows reading `kv/nextjourney/routine/*` and nothing more.

| Path                                            | Field                       | Content                                                          |
| ----------------------------------------------- | --------------------------- | ---------------------------------------------------------------- |
| `kv/nextjourney/routine/github_app_private_key` | `value`                     | Private key of the App (PEM)                                     |
| `kv/nextjourney/routine/github_app_ids`         | `app_id`, `installation_id` | Identifiers of the App and of its installation (not secret)      |
| `kv/nextjourney/routine/github_token`           | `value`                     | Legacy personal token; remove it once the App works (see below)  |
| `kv/nextjourney/routine/discord_webhook`        | `value`                     | Alert channel webhook URL (a secret: anyone holding it can post) |

1. Apply the configuration: `BAO_TOKEN=... nj-openbao-configure` (policy and role) and `BAO_TOKEN=... nj-openbao-approle routine` (login of the host).
2. Store the key with the full API path, because the shortcut `kv put` asks for a path the administrator policy does not allow. Read the PEM from standard input, never from a file on the server: `jq -Rs '{data:{value:.}}' | nj-bao write kv/data/nextjourney/routine/github_app_private_key -`, paste the key and end with Ctrl-D.
3. Store the identifiers: `printf '{"data":{"app_id":"<id>","installation_id":"<id>"}}' | nj-bao write kv/data/nextjourney/routine/github_app_ids -`.
4. Check without printing the key: `nj-bao read -format=json kv/data/nextjourney/routine/github_app_private_key | jq -r .data.data.value | head -n 1` must show only the first line of the PEM header.
5. The routine signs a short-lived JWT with the key (in memory), exchanges it for an installation token that expires in one hour, and uses that token for its reads and writes. Nothing is written to disk.
6. Rotating the key: generate a new one in the App settings, write a new version of the vault entry, run the routine once in dry run, then delete the old key in the App settings.
7. Removing the legacy token: after one successful dry-run round with the App, delete `kv/nextjourney/routine/github_token` (the `nj-routine` policy has no write access, so this is an administrator step) and revoke the personal token on the code host.

## Credentials of the Dev and QA agents

The agent that fixes and merges (Dev) and the agent that validates (QA) act on the code host as two separate GitHub Apps restricted to this repository, so a validation is never made by the identity that wrote the change. Each App has its own private key. The key signs a short-lived JWT in memory, which is exchanged for an installation token that expires in one hour. Nothing is written to disk. Each entry is readable only by its own role (`nj-agent-dev` or `nj-agent-qa`); the routine role cannot read them.

| Path                                               | Field                       | Content                                 |
| -------------------------------------------------- | --------------------------- | --------------------------------------- |
| `kv/nextjourney/agents/dev/github_app_private_key` | `value`                     | Private key of the Dev App (PEM)        |
| `kv/nextjourney/agents/dev/github_app_ids`         | `app_id`, `installation_id` | Identifiers of the Dev App (not secret) |
| `kv/nextjourney/agents/qa/github_app_private_key`  | `value`                     | Private key of the QA App (PEM)         |
| `kv/nextjourney/agents/qa/github_app_ids`          | `app_id`, `installation_id` | Identifiers of the QA App (not secret)  |

1. Apply the configuration (`BAO_TOKEN=... nj-openbao-configure`), then prepare the host login of each role (`BAO_TOKEN=... nj-openbao-approle agent-dev`, same for `agent-qa`).
2. Store each key as the routine key is stored: read the PEM from standard input, never from a file on the server, and write it with the full API path, for example `jq -Rs '{data:{value:.}}' | nj-bao write kv/data/nextjourney/agents/dev/github_app_private_key -`. Copy the text on the admin machine and paste it into the root shell; end with Ctrl-D.
3. Store the identifiers: `printf '{"data":{"app_id":"<id>","installation_id":"<id>"}}' | nj-bao write kv/data/nextjourney/agents/dev/github_app_ids -`.
4. Check without printing the key: compare the public fingerprint of the stored key with the one the code host shows for the App. `nj-bao read -format=json kv/data/nextjourney/agents/dev/github_app_private_key | jq -r .data.data.value | openssl rsa -pubout -outform DER 2>/dev/null | openssl dgst -sha256 -binary | openssl base64` must equal the fingerprint after `SHA256:`. The digest of an empty input (`47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=`) means the stored value is not a valid key.
5. Check the isolation with the login each agent really uses (AppRole), as root on the host and without the administrator token. Each agent must read its own identifiers and nothing else, and write nothing:

   ```bash
   unset BAO_TOKEN; B=/usr/local/sbin/nj-bao
   for r in dev qa; do
     d=/etc/nextjourney/creds/agent-$r
     sid=$(systemd-creds decrypt --name=openbao_secret_id $d/openbao_secret_id.cred - </dev/null 2>/dev/null)
     T=$(printf '{"role_id":"%s","secret_id":"%s"}' "$(cat $d/openbao_role_id)" "$sid" | $B write -field=token auth/approle/login - 2>/dev/null); unset sid
     for p in agents/dev agents/qa routine; do
       printf '%s reads %s: ' $r $p
       BAO_TOKEN=$T $B read -format=json kv/data/nextjourney/$p/github_app_ids </dev/null 2>/dev/null | jq -e '.data.data|length>0' >/dev/null && echo yes || echo no
     done
     BAO_TOKEN=$T $B token revoke -self </dev/null >/dev/null 2>&1; unset T
   done
   ```

   Expected: `dev` reads only `agents/dev`, `qa` reads only `agents/qa`, and neither reads `routine`. Two traps make a correct setup look denied: `nj-bao` runs `docker exec -i`, so without `</dev/null` it consumes the rest of a script read from standard input; and on a `kv/data/...` path the values sit under `.data.data`, so `-field=app_id` reports the field as missing. The administrator policy cannot create tokens with other policies, so test through the AppRole login, not with `token create`.

6. Rotating a key: generate a new key in the App settings, write a new version of the vault entry, confirm the fingerprint, then delete the old key in the App settings.
7. The QA App only publishes a status check on the validated commit; the protection of the main branch can require that check so a merge happens only after validation of the exact commit.

## Store review account (optional secrets)

`review_account_email` and `review_account_code` are optional: if the vault has no value they become empty files and the API treats the review account as not configured. Set both together (the API refuses to start with only one). They go in the vault, never in Git. The 6-digit code is for the store reviewers. Keep both entries after the app is approved: the stores review updates too and need the account again. Change the code if it is exposed, and remove both entries (then restart the environment) only if the account is retired.

```
printf %s '<email>' | BAO_TOKEN=<admin token> nj-bao kv put kv/nextjourney/prd/review_account_email value=-
printf %s '<6 digits>' | BAO_TOKEN=<admin token> nj-bao kv put kv/nextjourney/prd/review_account_code value=-
sudo systemctl restart nj-secrets@prd nj@prd
```

## Alerts

`nj-vault-watch.timer` runs every 30 seconds and posts to the alerts channel through a webhook that is stored encrypted on the host (it must work while the vault is sealed, so it does not live in the vault):

- vault sealed: a critical alert at once, repeated every 15 minutes while it stays sealed. An alert that could not be delivered is not counted as sent and is tried again on the next run;
- vault opened: a notice, and the environments that were waiting are started, retrying every 30 seconds until they are up (a warning is sent at most every 15 minutes while one does not come up);
- after a reboot (`nj-boot-check.service`): one report with the state of the vault, both environments, nginx, certificates and disk.

Set or replace the webhook with `printf '%s' "<url>" | sudo nj-notify --set-webhook`. Measured on the real host: the sealed alert arrived 19 s after sealing and the reopened notice 29 s after opening, with both APIs answering throughout.

## Loopback certificate

The listener uses a self-signed certificate valid for three years (`openbao_tls_days`). To renew it, delete `/etc/openbao/tls/openbao.crt` and `openbao.key` and run the `openbao` role again; the vault restarts sealed, so open it afterwards.

## Web interface

The vault serves its web interface on the loopback listener only (`openbao_ui`). It is not reachable from outside: SSH port forwarding is disabled on the host by design, so a plain tunnel is refused. To use it, allow a single local forward to the vault port for the administration account (`AllowTcpForwarding local` with `PermitOpen 127.0.0.1:8200` in a `Match User` block of the `ssh` role, applied with the access guard), then:

```
ssh -N -L 8200:127.0.0.1:8200 <admin-user>@<host>
# open https://127.0.0.1:8200/ui/ (the certificate is self-signed) and sign in with the administrator user
```

Until then, administration is done with `nj-bao` over SSH. Turn the interface off with `openbao_ui: false`.

## Measured times (real host)

| Event                                                                                                   | Time                               |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Switching one environment to the vault (`systemctl restart nj-secrets@<env>`, which restarts its stack) | 15 to 17 s of downtime             |
| Reboot with the vault sealed: SSH back / critical alert delivered                                       | 26 s / 19 s after boot             |
| Vault opened with three shares until `dev` and `prd` answer again                                       | 68 s (the watcher runs every 30 s) |
| Reboot command until both environments are back, including opening the vault                            | about 2 min                        |
| Rotating a secret (write in the vault, restart the environment)                                         | 16 s                               |

The environments stay down after a reboot until the vault is opened. That is the intended state.

## Rotating a secret

```
printf %s '<new value>' | BAO_TOKEN=<admin token> nj-bao kv put kv/nextjourney/<env>/<name> value=-
sudo systemctl restart nj-secrets@<env>
```

Send the value with `printf %s`, never with `echo` or a here-document: a trailing newline becomes part of the secret (and of a password). Rotating the JWT secret invalidates access tokens at once; sessions renew through the refresh token. The previous version stays in the vault history (`kv rollback`).

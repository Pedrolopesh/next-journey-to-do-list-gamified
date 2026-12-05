# Infrastructure

How the Next Journey API runs on a VPS: server configuration, containers, TLS, DNS and deploy scripts. The real environment (IPs, inventory, keys, OpenTofu state) never enters the repository.

## Overview

```
internet --443--> nginx (TLS, rate limiting)
                   ├ api-dev --> 127.0.0.1:<dev port>  (Docker Compose: API + Postgres)
                   └ api     --> 127.0.0.1:<prd port>  (Docker Compose: API + Postgres)
```

- Dev and production are separate stacks on the same host, each with its own database, secrets and JWT.
- The API runs as non-root, with a read-only filesystem and no capabilities. The database sits on a network with no outbound internet access.
- Secrets are encrypted on disk (`systemd-creds`) and reach the API as variables only inside the process.
- The firewall (ufw) opens only SSH, HTTP and HTTPS, and the `DOCKER-USER` rule keeps ports published by Docker from bypassing it.

## Tooling notes

- Ansible configures the server (agentless, idempotent); OpenTofu only manages resources that have a stable API, such as DNS.
- The pipeline publishes signed images to GHCR and the host verifies the signature before releasing (ADR-0014); `scripts/deploy.sh` builds on the host as a fallback.

## Layout

| Folder      | Contents                                                                            |
| ----------- | ----------------------------------------------------------------------------------- |
| `ansible/`  | Server configuration: access, base, SSH, firewall, Tailscale, application and nginx |
| `compose/`  | One environment's stack (Postgres, API and the migrations job)                      |
| `docker/`   | The API Dockerfile and the entrypoint that reads the secrets                        |
| `tofu/`     | DNS records with OpenTofu                                                           |
| `scripts/`  | `deploy.sh`, the manual fallback publish                                            |
| `tests/`    | bats tests for the scripts that gate releases                                       |
| `runbooks/` | VPS access, API publishing, the delivery pipeline and the database backup           |
| `adr/`      | Architecture decisions for the infrastructure                                       |

## Usage

Prerequisites: Ansible, OpenTofu, a domain and an Ubuntu 24.04 VPS with SSH access, Docker Engine with Compose v2 and Tailscale (manual install and login). The playbook installs nginx and certbot.

```bash
cd ansible
cp inventory/example.yml inventory/hosts.yml                    # fill in the VPS IP
mkdir -p inventory/group_vars/all && cp inventory/group_vars/all.example.yml inventory/group_vars/all/local.yml
ansible-galaxy collection install -r requirements.yml -p collections
ansible-playbook site.yml --check --diff                        # secure host baseline
ansible-playbook app.yml                                        # Docker, secrets, nginx and TLS
```

After that, `scripts/deploy.sh` publishes the API and the Playwright tests in `apps/smoke` validate the environment. `app.yml` also fails if anything listens on a public port other than the allowed ones. Details are in `runbooks/`.

### Audio files

An environment with `audio_host` (optional, needs a DNS record first) serves static files over HTTPS from `/srv/nj-audio/<env>`, with no directory listing and limits per client: only `manifest.json` (cached for 5 minutes) and tracks named after their content (cached for good). The files are never kept in the repository.

Tracks are named `<slug>-<first 12 characters of the sha256>.m4a` and the manifest lists the address, size and sha256 of each one. To publish, copy the `.m4a` files first, check their sha256 against the manifest and copy `manifest.json` last. Undo by restoring the previous manifest, or remove `audio_host`, apply the playbook again and drop the DNS record. The backup job does not cover these files: keep the originals somewhere else.

Before changing SSH, the firewall or the Tailscale ACL, read `runbooks/access.md`. The infrastructure decisions are ADR-0010 to ADR-0014 in `docs/adr/`.

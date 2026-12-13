# The scheduled security routine reads only its own credentials (GitHub App key and ids, legacy token). Nothing else.
path "kv/data/nextjourney/routine/*" {
  capabilities = ["read"]
}

path "kv/metadata/nextjourney/routine/*" {
  capabilities = ["read", "list"]
}

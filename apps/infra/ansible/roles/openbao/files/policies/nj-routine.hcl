# The scheduled security routine reads only its own token for the code host. Nothing else.
path "kv/data/nextjourney/routine/*" {
  capabilities = ["read"]
}

path "kv/metadata/nextjourney/routine/*" {
  capabilities = ["read", "list"]
}

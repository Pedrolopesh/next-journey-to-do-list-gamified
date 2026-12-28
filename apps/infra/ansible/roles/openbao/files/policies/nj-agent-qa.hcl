# The qa agent reads only its own code host credential. It cannot read the other agent.
path "kv/data/nextjourney/agents/qa/*" {
  capabilities = ["read"]
}

path "kv/metadata/nextjourney/agents/qa/*" {
  capabilities = ["read", "list"]
}

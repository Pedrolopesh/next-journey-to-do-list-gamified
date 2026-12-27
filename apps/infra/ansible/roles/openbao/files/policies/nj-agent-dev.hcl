# The dev agent reads only its own code host credential. It cannot read the routine or the other agent.
path "kv/data/nextjourney/agents/dev/*" {
  capabilities = ["read"]
}

path "kv/metadata/nextjourney/agents/dev/*" {
  capabilities = ["read", "list"]
}

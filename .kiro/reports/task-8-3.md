# Task 8.3: netlify.toml files

`bun --version` printed: 1.4.5

## apps/visits/netlify.toml
```toml
[build]
command = "bun run --filter visits build"
publish = "apps/visits/build"

[build.environment]
BUN_VERSION = "1.4.5"
```

## apps/tally/netlify.toml
```toml
[build]
command = "bun run --filter tally build"
publish = "apps/tally/build"

[build.environment]
BUN_VERSION = "1.4.5"
```

## Parse check
Command: Bun.TOML.parse on each file.
```
visits OK {"build":{"command":"bun run --filter visits build","publish":"apps/visits/build","environment":{"BUN_VERSION":"1.4.5"}}}
tally OK {"build":{"command":"bun run --filter tally build","publish":"apps/tally/build","environment":{"BUN_VERSION":"1.4.5"}}}
```

No deploy run, no Netlify login, base directory unset.

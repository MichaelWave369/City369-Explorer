# City369 Explorer v0.1.0 — fictional civic atlas

An original, offline demonstration with 11 invented civic locations and 16
abstract, undirected connections. The MIT notice only covers this newly authored
candidate. No private historical code, data, assets, geography or documentation
was incorporated. Local candidate held for separate owner release decision.

## Run and explore

Open index.html as a local file in a modern browser. No server, dependencies,
account, internet access or location permission needed. Use the keyboard-accessible
selectors and checkboxes to select fictional start, destination, mode and closures.
Every accepted change recomputes the route; the map and equivalent ordered text
list show the result and abstract total. Use the standalone location explorer
and full graph text list to read invented descriptions and connections.

Walk permits all open edges; roll permits only those with the fictional
roll-eligibility flag. Neither mode asserts actual travel suitability, safety,
accessibility, distance, time, directions or real-world advice. Map coordinates
are diagram positions only, not geography. Edge costs are positive integer
tokens. Shortest path chooses minimum total cost, ties broken by lexicographically
smallest sequence of location IDs; same location is zero, disconnected is
explicitly UNREACHABLE with no cost or route. Closure IDs are canonical sorted
unique values. The graph is immutable and deliberately tiny, not a general
routing or accessibility engine.

Preview a successful current calculation, then prepare its canonical receipt
and manually download or copy it. Changing a routing input revokes the previous
preview and receipt, including changes during async hashing. Paste exact receipt
JSON to verify independently without changing the current route. Web Crypto must
be available in local-file context; otherwise hashing refuses. Receipt uses
canonical sorted-key JSON and SHA-256, rejects extra keys, duplicates, invalid
schema/hash/route and noncanonical input (no appended whitespace/BOM/newline).
It recomputes the shortest route from the embedded query. A valid consistently
resealed fictional receipt can verify; this is not a signature, identity,
authorization, real-world accuracy, actual access, or release decision.

No real personal data, actual location, network calls, servers, external maps,
assets, devices, storage, credentials, or persistent permissions. Browser download
is manual and files persist independently; reloading loses temporary app state.
This is not real travel advice or a production navigation system.

## Tests

Run node --test test.cjs using Node 22+; no dependency installation needed.
Tests use invented data only and include core route recomputation, exact receipt
replay, and isolated synthetic DOM execution of the actual entrypoint scripts.
Actual browser local-file rendering and interaction require separate review.

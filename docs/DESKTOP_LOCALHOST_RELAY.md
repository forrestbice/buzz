# Desktop localhost-relay compile flag

Presence-only env at **build** time: `BUZZ_BUILD_LOCALHOST_RELAY=1`.

## What it does

1. Bakes `BUZZ_DESKTOP_BUILD_LOCALHOST_RELAY=1` into the desktop binary.
2. If `BUZZ_RELAY_URL` / `BUZZ_RELAY_HTTP` are unset, bakes
   `ws://localhost:3000` and `http://localhost:3000`.
3. Frontend auto-connects to that loopback URL on first run (normal signed
   builds reject localhost for auto-connect).
4. On startup, probes `127.0.0.1:3000` and may spawn a `buzz-relay` sidecar
   (`BUZZ_LOCALHOST_RELAY_BIN`, workspace `target/`,
   `desktop/src-tauri/binaries/`, app directory, or `PATH`).

## Try it (dev)

```bash
. ./bin/activate-hermit
just desktop-localhost-relay
```

This starts Docker services + a local relay (if needed), copies sidecars
including `buzz-relay`, and launches Tauri with
`tauri.localhost-relay.conf.json` merged so `buzz-relay` is an `externalBin`.

## Package a localhost-relay binary

```bash
. ./bin/activate-hermit
just desktop-localhost-relay-build
```

`scripts/bundle-sidecars.sh` includes `buzz-relay` when
`BUZZ_BUILD_LOCALHOST_RELAY` is set. Postgres/Redis must still be available
for a spawned relay (`just _ensure-services`).

## Tests

- Frontend: `communityStorage.test.mjs` (`shouldAutoConnectLocalhostRelay`)
- Rust unit: `local_relay::tests::*` via `just desktop-tauri-test`
- Rust compiled-flag: `just desktop-tauri-test-compiled-flags`
  (includes `local_relay::tests::compiled_flag_matches_expected`)

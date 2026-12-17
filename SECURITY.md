# Security Policy

## Scope

Flipper One Demo is a **static, simulation-only front end**. It renders
deterministic mock data in a browser canvas. It does not:

- scan networks, ports, Wi-Fi or Bluetooth;
- capture, inject or decrypt packets;
- transmit on any radio or SDR frequency;
- open USB, serial, HID, camera or microphone devices;
- execute shell commands or load remote scripts;
- send telemetry, analytics or any user data to a server.

The project is **not** a security product and must not be used to test systems
you do not own or have permission to test. Any resemblance to real scan
results, hostnames, MAC addresses, BSSIDs, signals or device telemetry is
fictional.

## Supported versions

Only the latest commit on the default branch is supported.

## Reporting a vulnerability

Please report issues that affect the **web application itself** — for example
script injection through repository content, dependency vulnerabilities that
affect the built bundle, or accidental network/device access — privately via
GitHub's **Security → Report a vulnerability** feature for this repository.

Include:

- a description of the issue and the affected page or file;
- reproduction steps or a proof of concept;
- the browser and version you used;
- whether the issue could expose a visitor to third-party code.

Do **not** open a public issue for an unpatched vulnerability. No bug bounty
is offered; acknowledgement is best effort. Reports about third-party
trademarks or branding should follow the route in [docs/LEGAL.md](docs/LEGAL.md)
instead.

## Dependency hygiene

- Dependencies are pinned in `package-lock.json`; install with `npm ci`.
- CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run typecheck` and
  `npm run build` on every push and pull request.
- The production bundle contains only React, ReactDOM and local assets. There
  are no remote fonts, CDNs or tracking scripts.

## Hardening ideas for forks

- Serve with a strict Content-Security-Policy such as
  `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'none'; media-src 'none'`.
- Keep the site static; do not add a backend for “real” scanning.
- Never add WebUSB, WebSerial, WebBluetooth, WebRTC or geolocation APIs to the demo.

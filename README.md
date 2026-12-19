# BBX — bug bounty recon workspace

A local-first, single-page workspace for authorized bug bounty reconnaissance. Add program scopes and move through a four-column pipeline: target/file tree → **subfinder** → **dnsx** → **httpx**.

## Run

Requires Node.js 18+. No npm dependencies are needed.

```sh
npm start
# open http://localhost:3000
```

Set `PORT` to change the listening port. The server binds to `0.0.0.0` for local/container previews. Targets and completed stage outputs are stored in `data/` as JSON (ignored by git).

## Recon tools

Install the ProjectDiscovery tools and ensure they are on `PATH` to run real scans:

- [subfinder](https://github.com/projectdiscovery/subfinder) — passive subdomain enumeration
- [dnsx](https://github.com/projectdiscovery/dnsx) — DNS resolution
- [httpx](https://github.com/projectdiscovery/httpx) — HTTP probing, status, title and technology detection

The UI reports tool availability. If a tool is missing, the server reports that clearly; it does not silently substitute fake scan results. Pipeline stages accept input only from the preceding stage. Each tool is invoked without a shell, with the scope or prior-stage output passed as arguments/stdin.

> Only scan domains and programs where you have explicit authorization. Follow program rules, rate limits, and applicable law.

## API

- `GET /api/health` — tool availability
- `GET /api/targets`, `POST /api/targets` — list/add a scope (`{"domain":"example.com"}`)
- `DELETE /api/targets/:id` — remove a scope and its stage files
- `GET /api/targets/:id/stage?name=subfinder|dnsx|httpx` — retrieve stage output
- `POST /api/targets/:id/run` — start a stage (`{"stage":"subfinder"}`)
- `GET /api/jobs` — job status

## Test

```sh
npm test
```

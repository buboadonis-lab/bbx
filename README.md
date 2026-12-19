# BBX — GitHub bug bounty recon workspace

A small static dashboard hosted with **GitHub Pages**. Recon tools run as **GitHub Actions**, not on a local server: manually start the Recon pipeline workflow to run subfinder → dnsx → httpx. The final workflow artifact contains the three result files.

## Target folder layout

Each program target is organized as shown:

```text
targets/
└── target-name/
    └── domain.tld/
        ├── scope-one/
        └── scope-two/
```

The example folders are placeholders. Replace them with program and domain names, and update `public/targets.json` to list the target and its scopes. Keep names as simple folder-safe strings. Commit scope notes or other files in each folder as needed.

## Use the dashboard

1. In the GitHub repository, go to **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
2. Push or merge to `main`. The **Publish BBX site** workflow deploys the contents of `public/` to GitHub Pages.
3. Open the published site and select a scope. Its workflow link opens the repository's Actions workflow page.
4. Select **Run workflow**, enter the authorized domain and the matching target/scope folder names, then check the authorization confirmation.
5. When complete, download the `recon-<target>-<scope>` artifact from that run. It contains `subdomains.txt`, `resolved.txt`, and `services.txt` under `target/domain/scope/`.

The link opens GitHub Actions; GitHub requires the user to submit the `workflow_dispatch` form there. The static Pages site intentionally does not store or request GitHub credentials.

## Workflows

- `.github/workflows/recon.yml` — manually dispatched, gated on an authorization confirmation, validates inputs, installs ProjectDiscovery subfinder/dnsx/httpx, passes outputs between sequential jobs, and publishes results as run artifacts.
- `.github/workflows/pages.yml` — deploys the static `public/` site to GitHub Pages.
- `.github/workflows/checks.yml` — runs the repository structure and workflow smoke checks.

## Local checks

Node.js 18+ is only needed to run the project checks; the dashboard itself is static HTML, CSS, and JavaScript.

```sh
npm test
```

Only run scans against assets you are explicitly authorized to test. Respect the program scope, rules, and rate limits.

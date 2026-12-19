# BBX — first-stage recon workspace

BBX is a static GitHub Pages interface with subdomain enumeration executed by GitHub Actions. This iteration intentionally covers only target setup and the **subfinder** stage.

## Define your targets in the dashboard

The target and domain-scope lists start empty. Use **Add target** to create a program/target name and its first domain scope (such as `example.com`). Use **＋ domain** to add more domains to an existing target. These definitions are saved in browser `localStorage` on that device; the static site does not request GitHub credentials or write target configuration to the repository.

Select a domain in the first column to show the available enumeration tool in the second column. At this stage that tool is `subfinder`. Its workflow link opens GitHub Actions; enter the displayed domain and target slug, check the authorization confirmation, and select **Run workflow**. When the workflow completes, its output is committed under `public/results/<target-slug>/<domain>/subdomains.txt`, included in a run artifact, and published to the dashboard by GitHub Pages. Use **Refresh output** once the Pages deploy finishes to show the results in the final column.

## Publish on GitHub

1. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
2. Push/merge the site to `main`; `.github/workflows/pages.yml` deploys the `public/` directory.
3. The dashboard URL is shown under **Settings → Pages** (typically `https://<owner>.github.io/<repository>/`).

The workflow needs the repository's default `GITHUB_TOKEN` to have write access to contents so it can publish scan output. Check **Settings → Actions → General → Workflow permissions** and enable read/write permissions if repository policy does not already allow this. The enumeration itself will not run unless the workflow authorization confirmation is checked.

## Checks

```sh
npm test
```

Only enumerate domains that are explicitly in scope and authorized for testing. Follow each program's rules and rate limits.

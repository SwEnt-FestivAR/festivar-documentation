# FestivAR notes site

Publishes the FestivAR Obsidian vault
([`festivar-obsidian/`](https://github.com/SwEnt-FestivAR/FestivAR/tree/main/festivar-obsidian))
as a website, with [Quartz](https://quartz.jzhao.xyz/) and GitHub Pages:
**https://swent-festivar.github.io/code-explanation/**

The site has working `[[wikilinks]]`, backlinks, a graph view, full-text search,
light and dark mode, and a homepage with one card per feature area.

This repository holds no notes. Every build clones the vault fresh from FestivAR.

## How it updates

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) rebuilds and deploys the site:

- every hour, to pick up new notes;
- on every push to `main` of this repository;
- by hand: **Actions → Deploy site → Run workflow**;
- on a `repository_dispatch` event of type `vault-updated` (see below).

A note pushed to FestivAR is online within about an hour, or right away with a manual run.

### Optional: instant updates from FestivAR

To rebuild as soon as the vault changes, FestivAR can send the event itself. Create a
fine-grained token with **Contents: read and write** on this repository only (that is the
permission `repository_dispatch` needs), store it in FestivAR as the secret
`NOTES_SITE_TOKEN`, and add this workflow to FestivAR:

```yaml
name: Notify notes site
on:
  push:
    branches: [main]
    paths: ["festivar-obsidian/**"]
permissions: {}
jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - run: >
          curl -fsS -X POST
          -H "Authorization: Bearer $TOKEN"
          -H "Accept: application/vnd.github+json"
          https://api.github.com/repos/SwEnt-FestivAR/code-explanation/dispatches
          -d '{"event_type":"vault-updated"}'
        env:
          TOKEN: ${{ secrets.NOTES_SITE_TOKEN }}
```

## Repository layout

| Path | What it is |
| --- | --- |
| `site.env` | Pinned inputs: Quartz commit, vault repository, branch and folder |
| `quartz.config.yaml` | Site configuration, as changes over Quartz's defaults |
| `quartz/static/` | `logo.svg` (site title) and `icon.png` (favicon) |
| `quartz/styles/custom.scss` | Entry of the site styles; one partial per concern in `site/` |
| `scripts/build.sh` | Builds the site; runs the steps below in order |
| `scripts/steps/` | `fetch-quartz.sh`, `fetch-vault.sh`, `apply-overlay.sh` |
| `scripts/lib/common.sh` | Shared shell helpers, loads `site.env` |
| `scripts/content/prepare.mjs` | Fixes the notes and generates the homepage |
| `scripts/content/lib/` | One module per job: frontmatter repair, sanitizing, vault index, slugs, cards, homepage |
| `scripts/content/test/` | Tests of those modules (`node:test`, no dependencies) |

### What the build does

1. **Quartz**: checks out Quartz at the commit pinned in `site.env` and installs it with
   `npm ci` (exact versions from Quartz's lockfile).
2. **Vault**: clones FestivAR's `main` branch, only the vault folder, with its history
   (Quartz dates each note from git).
3. **Content**, in the throwaway clone:
   - merges duplicated frontmatter keys, which Obsidian accepts but Quartz rejects;
   - neutralizes active HTML in notes (see Security);
   - turns `Home.md` into the homepage `index.md`: every list of `- [[Note]]: summary`
     lines becomes a grid of cards, and areas `Home.md` does not link are added under
     "More areas".
4. **Overlay**: copies `quartz.config.yaml`, `quartz/static/` and `quartz/styles/` over Quartz.
5. **Build**: `quartz build` into `.build/public`, which the workflow deploys.

## Working locally

Needs Node.js 22.22 or later, git and bash (Git Bash on Windows).

```sh
npm test          # tests of the content scripts
npm run build     # builds into .build/public
npm run serve     # builds, serves on http://localhost:8080 and rebuilds on change
```

Everything fetched or generated goes to `.build/`, which git ignores.

## Security

- **Pinned inputs**: Quartz is pinned to a commit, not a tag. Its dependencies come from its
  lockfile (`npm ci`). Every GitHub Action is pinned to a commit SHA. No extra Quartz
  plugin is installed, only the defaults that ship with Quartz.
- **Least privilege**: the workflow has no permissions by default. The build job can only
  read this repository, and only the deploy job can publish to Pages. No secret is used.
- **Raw HTML**: Quartz renders HTML written in notes as is. The content step escapes
  `<script>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `<form>` and similar tags,
  removes `on*=` event handlers and blocks `javascript:` URLs, outside code. Every change
  is reported as a warning on the workflow run.
- **Privacy**: no analytics. Fonts are served by the site itself, and no CDN stylesheet is
  loaded, so visitors' browsers only contact the site.
- **Upgrading Quartz**: change `QUARTZ_REF` in `site.env` to the commit of a new release,
  then build and check locally. Quartz's slug rules are mirrored in
  `scripts/content/lib/slug.mjs`; check they did not change.

## Changing the site

- Colors and fonts: `theme` in `quartz.config.yaml` (`secondary` is the violet accent).
- Logo: replace `quartz/static/logo.svg`, then regenerate `icon.png` from it.
- Homepage text: edit `Home.md` in the vault. Card styles: `quartz/styles/site/_cards.scss`.
- Plugins and layout: see Quartz's [configuration](https://quartz.jzhao.xyz/configuration) docs.

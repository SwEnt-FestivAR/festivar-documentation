<!-- Co-authored-by: Claude Sonnet 5.5 <noreply@anthropic.com> -->
# FestivAR documentation

[![FestivAR documentation: open the site](assets/banner.svg)](https://swent-festivar.github.io/festivar-documentation/)

A website that explains how the FestivAR app is built, made with
[Quartz](https://quartz.jzhao.xyz/) and published on GitHub Pages:
**https://swent-festivar.github.io/festivar-documentation/**

It has three parts, reached from cards on the landing page and from the tabs of the top bar:

- **How it works** (`/guides/`): hand-written guides on the main ideas of the app (roles,
  voice notes, navigation, the data model, ...), with diagrams of what contains what and
  how things move. Each ends with **In the code**: the classes and calls to use when working
  on it. They live in this repository, in [`content/guides/`](content/guides/), and only
  change when someone edits them.
- **Feature notes** (`/notes/`): the FestivAR Obsidian vault
  ([`festivar-obsidian/`](https://github.com/SwEnt-FestivAR/FestivAR/tree/main/festivar-obsidian)),
  one note per screen, model and component. This repository holds none of them: every build
  clones the vault fresh from FestivAR, read-only.
- **Dependencies** (`/dependencies`): every library and build tool of the app, by category,
  with what it is used for ([`content/dependencies.md`](content/dependencies.md), written by
  hand from FestivAR's Gradle files).

The site has working `[[wikilinks]]`, backlinks, a graph view, full-text search, and a
top bar with the site name, the tabs, search and a light/dark switch that changes theme in
a circle growing from the button. Its colors are those of the FestivAR app.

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
          https://api.github.com/repos/SwEnt-FestivAR/festivar-documentation/dispatches
          -d '{"event_type":"vault-updated"}'
        env:
          TOKEN: ${{ secrets.NOTES_SITE_TOKEN }}
```

## Repository layout

| Path | What it is |
| --- | --- |
| `site.env` | Pinned inputs: Quartz commit, vault repository, branch and folder |
| `quartz.config.yaml` | Site configuration, as changes over Quartz's defaults |
| `content/index.md` | The landing page |
| `content/guides/` | The "How it works" guides and their index |
| `content/dependencies.md` | The dependencies page |
| `assets/banner.svg` | The banner at the top of this README |
| `assets/organization-banner.svg` | The banner linking to the organization page, at the end of this README |
| `quartz/static/` | `logo.svg` (site title) and `icon.png` (favicon) |
| `quartz/styles/custom.scss` | Entry of the site styles; one partial per concern in `site/` (colors, header, logo, explorer, cards, diagrams, landing) |
| `plugins/theme-transition/` | Local Quartz plugin: the circular light/dark transition |
| `plugins/site-nav/` | Local Quartz plugin: the tabs of the top bar |
| `scripts/build.mjs` | Builds the site; runs the steps below in order |
| `scripts/build/` | One module per step (`fetch-quartz`, `fetch-vault`, `apply-overlay`, `install-plugins`), plus `env.mjs` (reads `site.env`) and `run.mjs` (runs commands) |
| `scripts/content/prepare.mjs` | Assembles the content folder; runs `scripts/content/steps/` in order |
| `scripts/content/steps/` | One file per step: assemble, dates, fix notes, notes home, site pages |
| `scripts/content/lib/` | One module per job: frontmatter, sanitizing, site index, slugs, cards, git dates, `diagrams/` |
| `scripts/content/test/` | Tests of those modules (`node:test`, no dependencies) |

### What the build does

1. **Quartz**: checks out Quartz at the commit pinned in `site.env` and installs it with
   `npm ci` (exact versions from Quartz's lockfile).
2. **Vault**: clones FestivAR's `main` branch, only the vault folder, with its history.
   Nothing is ever written back to FestivAR.
3. **Content**, assembled in `.build/content`:
   - copies `content/` to the root and the vault to `notes/`;
   - writes each page's `created` and `modified` dates from `git log` of the repository
     it comes from;
   - in the notes: merges duplicated frontmatter keys (Obsidian accepts them, Quartz does
     not), neutralizes active HTML (see Security), and drops a first heading that repeats
     the title;
   - turns the vault's `Home.md` into `notes/index.md`: every list of
     `- [[Note]]: summary` lines becomes a grid of cards, and areas `Home.md` does not link
     are added under "More areas";
   - in the site's own pages: draws the diagrams, and turns link lists into cards on pages
     that ask for it (see below).
4. **Overlay**: copies `quartz.config.yaml`, `quartz/static/` and `quartz/styles/` over Quartz.
5. **Plugins**: links `plugins/` into Quartz (a junction on Windows, which needs no
   special rights) and installs them.
6. **Build**: `quartz build` into `.build/public`, which the workflow deploys.

The whole build is Node.js: no shell script, so it runs the same on Windows, macOS and
Linux.

## Working locally

Needs Node.js 22.22 or later and git.

```sh
npm test          # tests of the content scripts
npm run build     # builds into .build/public
npm run serve     # builds, serves on http://localhost:8080 and rebuilds on change
```

Everything fetched or generated goes to `.build/`, which git ignores.

## Security

- **Pinned inputs**: Quartz is pinned to a commit, not a tag. Its dependencies come from its
  lockfile (`npm ci`). Every GitHub Action is pinned to a commit SHA. The only plugin
  besides Quartz's defaults is `plugins/theme-transition`, which lives in this repository.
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

## Writing a guide

Add a Markdown file to `content/guides/` and link it from `content/guides/index.md`.
Link vault notes by name, as in Obsidian: `[[Voice notes and audio]]`. A page name must not
be the name of a vault note; the build stops if it is.

**Cards.** On a page with `cards: true` in its frontmatter (`cards: hub` for the large
landing cards), each list of `- [[Page]]: summary` lines becomes a grid of cards. A card
shows the page's title and summary (its `description`, else its first paragraph); the
text after the colon replaces the summary, and `[[Page|Label]]` the title. A card for a
folder counts its pages; `noun: guide` in the folder's index names what is counted.

**Diagrams** are drawn at build time into plain HTML, with no script and no external
service. A `nest` block shows what contains what, one item per line, children indented:

````text
```nest
Event {Firestore: events} :: one per festival
  Task
    Voice note :: at most one per task
  Chat
```
````

`{...}` is a small badge and `:: ...` a note under the label. A `flow` block shows steps,
one chain per line; `-[label]->` labels an arrow:

````text
```flow
Idle -> Recording -[release]-> Sending :: nothing is uploaded before
```
````

## Changing the site

- Colors and fonts: `theme` in `quartz.config.yaml` (`secondary` is the violet accent).
- Logo: replace `quartz/static/logo.svg`, then regenerate `icon.png` from it.
- Landing page: `content/index.md`. Notes home text: `Home.md` in the vault.
- Styles: `quartz/styles/site/`, one partial per part of the page.
- Plugins and layout: see Quartz's [configuration](https://quartz.jzhao.xyz/configuration) docs.

---

<p align="center">
  <a href="https://github.com/SwEnt-FestivAR" title="All the repositories of FestivAR">
    <img src="assets/organization-banner.svg" alt="All the repositories of FestivAR: open the organization page" width="100%"/>
  </a>
</p>

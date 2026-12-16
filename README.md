# Flag Parade

An interactive Dynatrace Feature Management workshop. **Merge a PR to ship a
name card. Edit a Dynatrace flag to change it live.** The wall ships with three
working participant modules: Alex, Jordan, and Sam.

## Try it without Dynatrace

Use Node.js 24 LTS:

```sh
npm ci
npm run dev
```

Open [localhost:5173/?demo](http://localhost:5173/?demo). The wall starts empty.
Check **Show name** for Alex, Jordan, or Sam to reveal a card, then try its color,
animation duration, and badge. Demo mode uses an in-memory OpenFeature provider;
the settings belong to the current tab and reset on reload. The same `?demo`
URL option works on the deployed site.

The normal URL never falls back to demo data. With no Web SDK key it shows
only the stage, and with a key it evaluates real Dynatrace flags.

## Set up the live workshop

1. Create a dedicated Feature Management project and workshop release stage
   in Dynatrace. In **Release Stages & Keys**, copy the **Web SDK key** for that
   stage. It's a [public client identifier][keys], not a secret. Never use a
   Server SDK key or API token here.
2. Create one feature per participant in the workshop project. Give each
   person edit access to their own feature. Create these keys for `alex`,
   `jordan`, and `sam` (or the aliases you assign):

   | Key | Dynatrace type | Values |
   | --- | --- | --- |
   | `<alias>-visible` | Boolean | `false` hides; `true` reveals |
   | `<alias>-color` | Number | `0` mint, `1` sky, `2` orchid, `3` gold, `4` coral |
   | `<alias>-animation-seconds` | Number | `0` off; `0.5` to `10` seconds per cycle |
   | `<alias>-badge` | String | `""` for none, or up to 40 displayed characters |

   Assign the desired feature variant as the workshop stage's default, or
   target the shared projector using `targetingKey = flag-parade-wall`. The
   four values are part of a feature variant; for a quick demo, create
   **Classic**, **Spotlight**, and **Hidden** variants. Personal overrides
   aren't how the shared wall is targeted.
3. To run the real provider locally, copy `.env.example` to `.env.local`,
   fill in `DT_WEB_SDK_KEY`, restart Vite, and open the URL **without** `?demo`.
   Do not put participant emails or other personal data in flags or targeting.

## Deploy the wall

1. In GitHub **Settings → Pages → Build and deployment**, select **GitHub
   Actions**. Check [Pages availability and visibility][pages] for your repo
   and plan. Treat the deployed wall and its flag values as public unless
   access control has been verified; use display names or workshop aliases.
2. To enable the live provider, add a repository Actions **variable** named
   `DT_WEB_SDK_KEY` under **Settings → Secrets and variables → Actions →
   Variables**. Set it to the workshop Web SDK key. Deploy without it if you
   only want the demo. After updating the variable, run **Flag Parade** on
   `main` or merge a new change; the variable is read at build time.
3. Require a PR, facilitator approval, and the `build` status check on `main`
   where repo rules allow. Review that participant PRs change only their
   assigned module. PRs run checks and build without the workshop key; only a
   successful build from `main` deploys. Open the deployment URL in the
   projector browser. The open tab checks for a new build every 15 seconds.

## Run the PR exercise

Use Alex, Jordan, and Sam to rehearse live flag changes, then turn their
visibility off before the workshop so the wall starts blank. Assign each
attendee a fresh alias for the merge-driven reveal.

1. Create a branch. Copy `participants/alex.js` into `participants/<alias>.js`
   and change the name and all four flag keys to match your assignment. The
   function receives the shared OpenFeature client, and the wall picks up the
   new file automatically. Don't initialize another provider or edit a shared
   registry.
2. Run `npm test`, push your branch, and open a PR. For a merge-driven reveal,
   turn on `<alias>-visible` for the **new** alias before merging. It remains
   off-screen until the module ships and successfully evaluates that flag.
3. Once your card appears, change a style flag in Dynatrace. The wall subscribes
   to configuration changes and polls every five seconds as a fallback; no
   new deployment is needed. Then toggle visibility off and back on and show
   the evaluation activity in Dynatrace.

Keep developer tools handy for rehearsal. A missing key, failed reveal
evaluation, or unavailable provider at startup leaves the card hidden and
logs a diagnostic. Rehearse deployment pickup, isolation, and flag propagation
on the actual projector network before the workshop.

[keys]: https://docs.dynatrace.com/latest/operate/feature-management/concepts/sdk-keys
[pages]: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

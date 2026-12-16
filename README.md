# Flag Parade

An interactive Dynatrace Feature Management workshop. **Merge a PR to ship a
name card. Edit a Dynatrace flag to change it live.** The wall ships with
[Kodai's working widget](participants/kodai.js) and an
[unwired starter](participants/example.js) for each attendee to copy.

## Try it without Dynatrace

Use Node.js 24 LTS:

```sh
npm ci
npm run dev
```

Open [localhost:5173/?demo](http://localhost:5173/?demo). The wall starts empty.
Check **Show name** for Kodai, then try a color, animation duration, and badge.
The name bounces and glows while the card stays still; the effect is disabled
when reduced motion is enabled. Demo mode gives each completed widget its
own in-memory OpenFeature provider. Demo settings belong to the current tab
and reset on reload. The same `?demo` URL option works on the deployed site.

The normal URL never falls back to demo data. With no Web SDK key it shows
only the stage, and with a key it evaluates real Dynatrace flags.

## Set up the live workshop

1. Create a dedicated Feature Management project and workshop release stage
   in Dynatrace. In **Release Stages & Keys**, copy the **Web SDK key** for that
   stage. It's a [public client identifier][keys], not a secret. Never use a
   Server SDK key or API token here.
2. Create one feature per participant in the workshop project. Give each
   person edit access to their own feature. Create these keys for `kodai`
   and each attendee's assigned alias:

   | Key | Dynatrace type | Values |
   | --- | --- | --- |
   | `<alias>-visible` | Boolean | `false` hides; `true` reveals |
   | `<alias>-color` | Number | `0` mint, `1` sky, `2` orchid, `3` gold, `4` coral |
   | `<alias>-animation-seconds` | Number | `0` off; `0.5` to `10` seconds per name bounce-and-glow cycle |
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

Use `kodai.js` to rehearse live flag changes, then set `kodai-visible` to
`false` before the workshop so the wall starts blank.

1. Create a branch. Copy `participants/example.js` to
   `participants/<alias>.js` and set your display name. The original
   `example.js` is never loaded. Copying it without adding instrumentation
   won't reveal your name.
2. Add the OpenFeature and Dynatrace imports from `kodai.js`. In `setup`,
   construct the Dynatrace Web provider from `webSdkKey` (use `demoProvider`
   when supplied). Register it with `OpenFeature.setProviderAndWait` and get
   a client with `OpenFeature.getClient`, both scoped to the supplied `id`.
   Return that client and an `evaluate` function with your four typed flag
   reads. Replace every `kodai-` flag prefix with your alias. The wall discovers
   your file automatically; you don't need to edit shared code or paste any keys.
3. Run `npm test`, push your branch, and open a PR. For a merge-driven reveal,
   turn on `<alias>-visible` before merging. Your name remains off-screen until
   the module ships and successfully evaluates that flag.
4. Once your card appears, change a style flag in Dynatrace. The wall subscribes
   to configuration changes and polls every five seconds as a fallback; no
   new deployment is needed. Then toggle visibility off and back on and show
   the evaluation activity in Dynatrace.

Keep developer tools handy for rehearsal. A missing key, failed reveal
evaluation, or unavailable provider at startup leaves the card hidden and
logs a diagnostic. Rehearse deployment pickup, isolation, and flag propagation
on the actual projector network before the workshop.
Each widget makes its own provider requests; this makes provider setup part
of the exercise. For a larger cohort, rehearse with the expected widget
count and keep the projector as the primary live wall.

[keys]: https://docs.dynatrace.com/latest/operate/feature-management/concepts/sdk-keys
[pages]: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

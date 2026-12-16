# Flag Parade

An interactive Dynatrace Feature Management workshop. **Merge a PR to ship a
name card. Edit a Dynatrace flag to change it live.** The wall ships with
[Kodai's working widget](participants/kodai.js) and an
[unwired starter](participants/example.js) for each attendee to copy.

## Try it without Dynatrace

Use Node.js 24 LTS:

```sh
npm ci
npm run demo
```

Open [localhost:5173](http://localhost:5173). The wall starts empty. Check
**Show name** for Kodai, then try a color, animation duration, and badge. The
name bounces and glows while the card stays still; the effect is disabled when
reduced motion is enabled. Demo settings belong to the current tab and reset
on reload.

`npm run demo` runs the participant files unchanged, swapping the Dynatrace
provider for a local stand-in. Only connected widgets get demo controls, so it
also shows whether a copied starter is wired up. `npm run dev` and the deployed
site never use demo data. With no Web SDK key they show only the stage.

## Set up the live workshop

1. Create a dedicated Feature Management project and workshop release stage
   in Dynatrace. In **Release Stages & Keys**, copy the **Web SDK key** for that
   stage. It's a [public client identifier][keys], not a secret. Never use a
   Server SDK key or API token here.
2. Create **one feature per participant** (for example, feature name `Kodai`,
   key `kodai`, type **Configuration**), and give each person edit access to
   their own feature. Set the initial flag key to `<prefix>-visible`, type
   Boolean, then add the other three flags to the **same feature**. That's
   four flags per participant, not four features:

   | Flag key | Type | Values |
   | --- | --- | --- |
   | `<prefix>-visible` | Boolean | `false` hides; `true` reveals |
   | `<prefix>-color` | Number | `0` mint, `1` sky, `2` orchid, `3` gold, `4` coral |
   | `<prefix>-animation-seconds` | Number | `0` off; `0.5` to `10` seconds per name bounce-and-glow cycle |
   | `<prefix>-badge` | String | `""` for none, or up to 40 displayed characters |

   Values come from the feature's **variants**: each variant sets all four
   flags at once. Create a few, such as **Classic**, **Spotlight**, and
   **Hidden**, and serve one as the workshop stage's default. Participants
   switch variants or edit a variant's values to change their card.
   `flag-parade-wall` isn't a feature; it's the `targetingKey` the projector
   sends, which you can use in targeting rules.
3. To run the real provider locally, copy `.env.example` to `.env.local`,
   fill in `DT_WEB_SDK_KEY`, and run `npm run dev`.
   Do not put participant emails or other personal data in flags or targeting.
   If your environment isn't standard Dynatrace SaaS (for example a
   `sprint.apps.dynatracelabs.com` tenant), also set `DT_FM_API_ORIGIN` and
   `DT_FM_METRICS_ORIGIN`; see `.env.example`. Without them, the provider calls
   the production endpoints, which answer `Configuration not found` for keys they
   don't know.

## Deploy the wall

1. In GitHub **Settings → Pages → Build and deployment**, select **GitHub
   Actions**. Check [Pages availability and visibility][pages] for your repo
   and plan. Treat the deployed wall and its flag values as public unless
   access control has been verified; use display names or workshop prefixes.
2. To enable the live provider, add a repository Actions **variable** named
   `DT_WEB_SDK_KEY` under **Settings → Secrets and variables → Actions →
   Variables**. Set it to the workshop Web SDK key. Deploy without it if you
   only want the demo. For a non-SaaS environment, also add `DT_FM_API_ORIGIN`
   and `DT_FM_METRICS_ORIGIN` variables. After updating a variable, run **Flag Parade** on
   `main` or merge a new change; variables are read at build time.
3. Require a PR, facilitator approval, and the `build` status check on `main`
   where repo rules allow. Review that participant PRs change only their
   assigned module. PRs run checks and build without the workshop key; only a
   successful build from `main` deploys. Open the deployment URL in the
   projector browser. The open tab checks for a new build every 15 seconds.

## Run the PR exercise

Use `kodai.js` to rehearse live flag changes, then set `kodai-visible` to
`false` before the workshop so the wall starts blank.

1. Create a branch and copy `participants/example.js` to
   `participants/<prefix>.js`. The original `example.js` is never loaded.
2. Follow the four numbered comments in the file: paste the Dynatrace import
   line, set your name and flag prefix, and paste the line that connects to
   Dynatrace. That's two added lines and two edited values; the flag reads are
   already written. Compare with `kodai.js` if you get stuck. The wall finds
   your file automatically, and the SDK key is supplied for you.
3. Run `npm test` (or `npm run demo` to try it), push your branch, and open a
   PR. For a merge-driven reveal, turn on `<prefix>-visible` before merging. Your name remains off-screen until
   the module ships and successfully evaluates that flag.
4. Once your card appears, change a style flag in Dynatrace. The wall polls
   every five seconds, so no new deployment is needed. Then toggle visibility off and back on and show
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

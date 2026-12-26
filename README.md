# EyeSeeICE

A portfolio demo of a community sighting tool where a moderator reviews every report before it goes
public. **All sightings are fictional.**

![Four phone screens: welcome, the report form in Spanish, the activity feed and the moderator page](docs/screenshots.png)

It started as a hackathon prototype in February 2025: four static pages with a report form that did
nothing. This version was rebuilt with a working backend.

## What it does

- **Report** a sighting with an optional photo and map pin
- **Review** reports as a signed-in moderator, who approves, rejects or takes them down
- **See** approved reports in a feed and on a map until they expire after six hours
- **Find** the Immigrant Legal Resource Center's red cards
- **Switch** between English and Spanish

## Design decisions

- **Nothing is public automatically.** One false report could cause panic or lure people somewhere.
- **The database enforces the rules**, not the website. Row-level security decides who sees what.
- **Collect as little as possible.** No accounts or phone numbers for visitors. Photos lose their
  metadata, pins are rounded to about 100 meters, and reports are deleted after they expire.
- **Few third parties.** Fonts are hosted here. The only outside service visitors contact is
  OpenStreetMap, on the Activity page or when they open a map elsewhere, and the page says so.

Built with React, TypeScript, Vite, Leaflet and Supabase. Tested with Vitest, Playwright and axe.

## Limits

This is a demo, not a service to rely on. A real launch would need committed moderators, two-factor
sign-in for them, a CAPTCHA, a privacy policy and legal advice. The Spanish text is a draft that a
fluent speaker has not reviewed yet.

## Run it

Requires Node 20.19+ or 22.12+.

```bash
npm install
npm start
```

## Test it

```bash
npx playwright install chromium
npm test
```

`npm test` runs linting, unit tests, database tests and browser tests against the production build.
The database tests run the real migrations in an in-process Postgres, so they need no account or Docker.

To test the functions against a real local Supabase (needs Docker):

```bash
npx supabase@3 start
```

```bash
npm run test:stack
```

## Database

The schema and access rules are in `supabase/migrations`.

| | Approved, current reports | Other reports | Change status | Add reports |
| --- | --- | --- | --- | --- |
| Visitors | Read | No | No | No |
| Signed-in non-moderators | Read | No | No | No |
| Moderators | Read | Read | Yes | No |
| Server | Read | Read | No | Yes |

Photos are visible to exactly the people who can see their report. Reports stop being public six
hours after submission, and a scheduled job then deletes them with their photos.

## Submitting a report

`supabase/functions/submit-report` receives reports from the website. It:

- checks the text against the same limits as the form
- rounds the map pin, if there is one, to about 100 meters
- rebuilds the photo from only its image data, which drops GPS and other metadata
- allows 5 reports an hour per sender and 100 an hour in total
- saves the report as pending

Senders are counted with a keyed hash of their IP address. It is kept separately from the report and
deleted after about an hour. The hosting provider may keep its own logs of addresses.

These limits slow down casual spam, not a determined attacker. Add a CAPTCHA before a real launch.

## Moderating

Moderators sign in at `/moderate` to approve, reject or take down reports. The page isn't linked from
the site, but hiding it is not what protects it: the database rules above are. Closing the tab signs
the moderator out.

Approved reports appear on the Activity page until they expire or are taken down. A visitor who
already has a photo's link can open it for up to ten more minutes.

## Map

The map uses Leaflet with images from OpenStreetMap, which sees the IP address of anyone who
views it. It is open from the start on the Activity page. On the report form and moderator page it
loads only when someone opens it. Pins are optional and rounded to about
100 meters before they leave the browser. OpenStreetMap's free image server is meant for light use,
so a busy site needs a paid provider.

## Set up Supabase

Create a [Supabase](https://supabase.com) project, then run:

```bash
npx supabase@3 login
```

```bash
npx supabase@3 link
```

```bash
npx supabase@3 db push
```

```bash
npx supabase@3 functions deploy
```

Schedule the cleanup in the SQL editor, using your own project's address:

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('purge-reports', '*/15 * * * *', $$
  select net.http_post('https://YOUR-PROJECT.supabase.co/functions/v1/purge-reports');
$$);
```

To connect the website, copy `.env.example` to `.env.local` and fill in the project URL and
publishable key. Both are public. The secret key never belongs in this repository.

`supabase/config.jsonc` does not change a hosted project on its own, so also turn off new sign-ups in
the project's authentication settings. To add a moderator, create their user in the dashboard, then
run this in the SQL editor:

```sql
insert into public.moderators (user_id)
select id from auth.users where email = 'moderator@example.com';
```

## Deploy

`.github/workflows/ci.yml` tests every push, then publishes `main` to GitHub Pages. One-time setup:
in the repository's **Settings > Pages**, set **Source** to **GitHub Actions**. The older "Deploy from
a branch" setting publishes the unbuilt source, which shows a blank page.

The site is published without a server unless you add `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` under **Settings > Secrets and variables > Actions > Variables**.

## Add a language

Copy `src/i18n/es.ts`, translate it and add it to `LANGUAGES` in `src/i18n/language.ts`. The build
fails if any text is missing.

## Original hackathon links

Live DEMO Presentation Link: https://www.canva.com/design/DAGf4_oeJKw/6o2ObrG8kWZ23g05W83uUw/edit   
Sandbox IDE Link: https://codesandbox.io/p/sandbox/dreamy-scooby-cv6tj4   
FIGMA link: https: https://www.figma.com/design/kBJoObRmfgnKZwGe3QKy2K/Untitled?node-id=0-1&t=9RBYEtecoexv71zs-1  
  
# Credits & Kudos:  
Full-Stack Manager: Catalina Huynh  
Back-End Architech: Mabelle Lambert  
UI Designer & Front-End: Sid Murad  
Executive Project Director: Jeffrey Wang  
  
Last Updated: February 23rd, 2025 @11:49am  

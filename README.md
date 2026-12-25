# EyeSeeICE

A portfolio demo of a community sighting tool where every report is reviewed before it goes public.
**All sightings are fictional.** Without a server configured,
reports stay in the browser's memory and disappear on refresh.

Built with React, TypeScript and Vite. Started as a hackathon project in February 2025.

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

The map uses Leaflet with images from OpenStreetMap, which sees the IP address of anyone who opens
it. It therefore loads only when someone chooses to open it. Pins are optional and rounded to about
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

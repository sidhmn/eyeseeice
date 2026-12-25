# EyeSeeICE

A portfolio demo of a community sighting tool where every report is reviewed before it goes public.
**All sightings are fictional.** The database is defined but not connected yet: reports
stay in the browser's memory and disappear on refresh.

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

## Database

The schema and access rules are in `supabase/migrations`.

| | Approved, current reports | Other reports | Change status | Add reports |
| --- | --- | --- | --- | --- |
| Visitors | Read | No | No | No |
| Signed-in non-moderators | Read | No | No | No |
| Moderators | Read | Read | Yes | No |
| Server | Read | Read | Yes | Yes |

Reports stop being public six hours after submission. Expired rows are hidden but not deleted yet.

To set up a [Supabase](https://supabase.com) project:

```bash
npx supabase@3 login
```

```bash
npx supabase@3 link
```

```bash
npx supabase@3 db push
```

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

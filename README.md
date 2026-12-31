# Clothing research dashboard

A private research page with a login. This repository holds only the code. All figures and words live in Supabase and are sent only after sign-in.

| Part | Where |
|---|---|
| Dashboard | GitHub Pages address of this repository |
| Edit page | the same address, plus `admin/` |
| Database and logins | Supabase project `india-clothing-dashboard`, ref `ouqwcbddvwbudxrqwfeb` |

## Set-up, once
1. Supabase > Authentication > Users > Add user, twice: your own admin login and one shared viewer login. Tick "Auto Confirm User".
2. Supabase > SQL Editor, with the right emails:
   `insert into public.admins (user_id) select id from auth.users where email = 'ADMIN EMAIL';`
   `insert into public.viewers (user_id) select id from auth.users where email = 'VIEWER EMAIL';`
3. Supabase > Authentication > Sign In / Providers: turn off "Allow new users to sign up".
4. Supabase > Authentication > URL Configuration: set Site URL to the dashboard address, and add the address plus `admin/` to Redirect URLs.
5. Open `admin/`, sign in, and choose `starting-data.json`. Never put that file in this repository.

## Everyday use
- **Change figures or words:** open `admin/`, edit, Preview, Save. Open pages update by themselves. "Earlier copies" undoes a change.
- **Change the shared password:** Supabase > Authentication > Users. People already signed in stay signed in until you also remove their sessions there.
- **Give the figures to an AI tool:** press "Download all figures" at the bottom of the dashboard.
- **Backup:** press "Download a backup" on the edit page.

## Change the design or add features
Push to `main`. GitHub runs the checks and publishes. Database changes go in a new file in `supabase/migrations`.

    npm install
    npm run dev
    npm test
    npm run test:db     # needs a local Postgres

## Safety
- The database decides who sees what. An account that is on neither list sees nothing.
- The key in `.env` is the publishable key, meant for browsers. Never add a secret or `service_role` key.
- `npm test` fails if research words or figures get into the page code.
- A free Supabase project pauses after a week without use. The publish job visits it twice a week. GitHub stops timed jobs after 60 days without a change in the repository. To wake the database, open it in Supabase and press Restore.

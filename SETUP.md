# SAHAKARYA: setup guide

Everything here is free. It takes about 15 minutes.

## 1. Create the database (Supabase)

1. Go to https://supabase.com and sign up (or use "Continue with GitHub").
2. Click **New project**.
   - Name: `sahakarya`
   - Database password: choose one and keep it safe (you will not need it day to day)
   - Region: **South Asia (Mumbai)**
3. Wait about 2 minutes for the project to start.
4. Left menu → **SQL Editor** → **New query**. Open `supabase/schema.sql` from this folder, copy all of it, paste, and click **Run**. You should see "Success. No rows returned".
5. Left menu → **Authentication** → **Sign In / Providers** → **Email**: turn **OFF** "Confirm email" and save.
   (Free Supabase only sends a few emails per hour, so confirmation emails would block students from signing up.)
6. Left menu → **Project Settings** → **API**. Copy:
   - **Project URL**
   - **anon / public** key (the long key labelled `anon` `public`; this one is safe to put in the app)

   ⚠️ Never share the `service_role` key with anyone.

## 2. Connect the app

Create a file named `.env` in this folder (next to `package.json`):

```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Run it on your computer:

```
npm install
npm run dev
```

Open http://localhost:5173

## 3. Make yourself admin

1. In the app, register with your own email.
2. In Supabase → SQL Editor, run (with your email):

```sql
update public.profiles set role = 'admin', verified = true
where user_id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
```

3. Refresh the app. You will now see **Admin** in the menu.
4. To make a student a volunteer: Admin → Members → change their role to **Volunteer**.

## 4. Put it online (Netlify)

```
npm run build
npx netlify-cli deploy --prod --dir=dist
```

On the first run it asks you to log in and create a site. Name it e.g. `sahakarya-pcmm`, and the app will be at `https://sahakarya-pcmm.netlify.app`.

Alternative with no command line: go to https://app.netlify.com/drop and drag the `dist` folder onto the page.

## Roles

| Role | Can do |
|---|---|
| Member | List items/skills/products, request, accept/complete own exchanges, log seva hours |
| Volunteer | Everything above + verify members, add assisted members (no phone), act on behalf of members, record hand-overs at the Corner, log waste-to-wealth material |
| Admin | Everything above + change roles, approve seva hours |

## Pages

- `/`: public landing page with live impact numbers
- `/impact`: public impact ledger (share this link with the jury)
- `/admin` → Export: CSV downloads of every table for the proof-of-concept report

## Sample / demo data

Any row can be marked `is_sample = true` in Supabase. Sample rows show a purple **Sample** badge and are **excluded** from the impact numbers by default. Use real records as evidence; samples are only for showing how screens look.

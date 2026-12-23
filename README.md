# Sahakarya

A free, bilingual (Bengali and English) community exchange for a college and its neighbourhood. Members give, lend, swap or sell useful items, offer skills, and turn waste material into products. *Sahakarya* means "working together".

**Live site:** https://sahakarya-pcmm.netlify.app

It is anchored at Prasanta Chandra Mahalanobis Mahavidyalaya in Bonhooghly, West Bengal, and runs in any phone browser with nothing to install.

## Features

- **Listings:** share items, skills and handmade products, with photos.
- **Needs:** post what you are looking for and see matching listings.
- **Exchanges:** request a listing and track it to completion. Phone numbers are not shown on listings.
- **Remake:** track waste material that members collect and turn into products.
- **Seva:** log volunteer hours for an admin to approve.
- **Impact page:** public totals calculated from completed exchanges, with no personal data.
- **Admin tools:** verify members and register people who don't have a smartphone.

## Tech stack

| Area | Technology |
| --- | --- |
| Front end | React, TypeScript, Vite, Tailwind CSS |
| Database and login | Supabase (Postgres) with row level security |
| Hosting | Netlify |

## Run it locally

You need Node.js and a free Supabase project.

1. Run `supabase/schema.sql` in the Supabase SQL editor.
2. Copy `.env.example` to `.env` and add your project URL and anon key.
3. Start the app:

```bash
npm install
npm run dev
```

Open http://localhost:5173. [SETUP.md](SETUP.md) has the full guide, including making yourself an admin and deploying.

To try the app with made-up members and listings, run `supabase/sample-data.sql`. `supabase/sample-data-remove.sql` takes them out again.

## Project layout

| Path | Contents |
| --- | --- |
| `src/pages/` | One file per screen |
| `src/components/` | Shared interface parts |
| `src/lib/` | Login, translation, types and the Supabase client |
| `supabase/` | Database schema, access rules and sample data |
| `public/` | Icon, printable poster and registration QR code |

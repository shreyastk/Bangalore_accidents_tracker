# Bangalore Accidents Tracker

[**Open the app**](https://accidents.blr-roads.workers.dev/) · [Explore the map](https://accidents.blr-roads.workers.dev/dashboard.html) · [View trends](https://accidents.blr-roads.workers.dev/trends.html)

Explore reported road accidents across Bangalore. Filter the map by date, area or severity, then compare the busiest locations with the citywide trends.

## Where the numbers come from

The public Cloudflare homepage and map use the [published accident dataset](Frontend/accident_data.json). The homepage counts active records with map coordinates and ranks the five areas with the most recorded incidents. These counts reflect the published snapshot and do not measure risk per journey.

With the Express API configured, the homepage reads totals from `/api/meta` and ranks areas using `/api/accidents`. If the API is unavailable, it falls back to the published dataset.

## Project guide

- [Frontend](Frontend/) contains the map, charts and reporting pages.
- [Server](server/) provides the Express API and [news review tools](server/agent/README.md).
- [Database](Database/) contains the PostgreSQL and Supabase schema and migrations.

To run the frontend tests with Node.js and npm, use the following commands from the repository root.

```sh
npm --prefix Frontend ci
npm run test:frontend
```

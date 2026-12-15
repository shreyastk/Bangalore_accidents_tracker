# Bangalore Accidents Tracker

[**Open the app**](https://accidents.blr-roads.workers.dev/) · [Explore the map](https://accidents.blr-roads.workers.dev/dashboard.html) · [View trends](https://accidents.blr-roads.workers.dev/trends.html)

Explore reported road accidents across Bangalore. Filter the map by date, area or severity, then compare the busiest locations with the citywide trends.

## Where the numbers come from

The [homepage](https://accidents.blr-roads.workers.dev/) and map read active, geolocated reports from Supabase on each visit. The map loads the full GeoJSON collection. The homepage combines area totals across zones to rank the five areas with the most incidents. Both use database functions that avoid the row limit on individual table queries.

The severity chart includes reports without dates. The monthly chart includes only dated reports. Counts measure reported incidents, not risk per journey.

Where an Express API is configured, the app tries it first. If the live sources are unavailable, the pages label the [saved dataset](Frontend/accident_data.json) as a fallback.

## Project guide

- [Frontend](Frontend/) contains the map, charts and reporting pages.
- [Server](server/) provides the Express API and [news review tools](server/agent/README.md).
- [Database](Database/) contains the PostgreSQL and Supabase schema and migrations.

To run the frontend tests with Node.js and npm, use the following commands from the repository root.

```sh
npm --prefix Frontend ci
npm run test:frontend
```

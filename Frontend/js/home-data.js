import { readPublicData } from './public-data.js';

export function summarize(rows) {
  return summarizeAreas(rows.map(row => ({
    area: row.area, total: 1,
    fatal: Number(row.severity === 'fatal'), serious: Number(row.severity === 'serious'),
  })));
}

// Supabase groups by area and zone. Combine zones before ranking each area.
function summarizeAreas(rows) {
  const areas = new Map();
  const counts = { total: 0, fatal: 0, serious: 0 };
  for (const row of rows) {
    const area = row.area?.trim();
    if (area && !areas.has(area)) areas.set(area, { area, total: 0, fatal: 0, serious: 0 });
    for (const key of ['total', 'fatal', 'serious']) {
      const value = Number(row[key]);
      counts[key] += value;
      if (area) areas.get(area)[key] += value;
    }
  }
  return {
    counts,
    areaCount: areas.size,
    hotspots: [...areas.values()].sort((a, b) => b.total - a.total).slice(0, 5),
  };
}

async function getJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

export async function loadOverview(apiBase, config = globalThis.window?.BAT_CONFIG) {
  if (apiBase) {
    try {
      const api = apiBase.replace(/\/$/, '');
      const [meta, collection] = await Promise.all([
        getJson(api + '/api/meta'), getJson(api + '/api/accidents'),
      ]);
      const summary = summarize(collection.features.map(f => f.properties));
      if (summary.counts.total > meta.counts?.total) return { ...summary, snapshot: false };
      if (!meta.counts || !Array.isArray(meta.areas)) throw new Error('Missing incident totals');
      return { counts: meta.counts, areaCount: meta.areas.length, hotspots: summary.hotspots, snapshot: false };
    } catch (error) {
      console.warn('Overview API unavailable', error);
    }
  }

  if (config?.supabaseUrl) {
    try {
      const groups = await readPublicData('get_stats_by_area', config);
      return { ...summarizeAreas(groups), snapshot: false };
    } catch (error) {
      console.warn('Public statistics unavailable', error);
    }
  }

  const rows = await getJson('accident_data.json');
  const active = rows.filter(r => r?.status === 'active' && r.hasCoords &&
    r.lat != null && r.lng != null && ['fatal', 'serious', 'minor'].includes(r.severity));
  return { ...summarize(active), snapshot: true };
}

export function summarize(rows) {
  const areas = new Map();
  let fatal = 0, serious = 0;
  for (const row of rows) {
    if (row.severity === 'fatal') fatal++;
    if (row.severity === 'serious') serious++;
    const area = row.area?.trim();
    if (!area) continue;
    if (!areas.has(area)) areas.set(area, { area, total: 0, fatal: 0, serious: 0 });
    const entry = areas.get(area);
    entry.total++;
    if (row.severity === 'fatal' || row.severity === 'serious') entry[row.severity]++;
  }
  return {
    counts: { total: rows.length, fatal, serious },
    areaCount: areas.size,
    hotspots: [...areas.values()].sort((a, b) => b.total - a.total).slice(0, 5),
  };
}

async function getJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

export async function loadOverview(apiBase) {
  if (apiBase) {
    try {
      const api = apiBase.replace(/\/$/, '');
      const [meta, collection] = await Promise.all([
        getJson(api + '/api/meta'), getJson(api + '/api/accidents'),
      ]);
      const { hotspots } = summarize(collection.features.map(f => f.properties));
      if (!meta.counts || !Array.isArray(meta.areas)) throw new Error('Missing incident totals');
      return { counts: meta.counts, areaCount: meta.areas.length, hotspots, snapshot: false };
    } catch (error) {
      console.warn('Using the published accident dataset', error);
    }
  }

  // Static hosts have no Express API. Match the dashboard's public map records.
  const rows = await getJson('accident_data.json');
  const active = rows.filter(r => r?.status === 'active' && r.hasCoords &&
    r.lat != null && r.lng != null && ['fatal', 'serious', 'minor'].includes(r.severity));
  return { ...summarize(active), snapshot: true };
}

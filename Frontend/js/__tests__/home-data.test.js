import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadOverview, summarize } from '../home-data.js';

const incident = { status: 'active', area: 'Hebbal', lat: 13, lng: 77, hasCoords: true, severity: 'serious' };
const json = data => ({ ok: true, json: async () => data });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('homepage accident overview', () => {
  it('on Cloudflare sums all public groups across zones, even above 1,000 reports', async () => {
    const fetch = vi.fn().mockResolvedValue(json([
      { area: 'Hebbal', zone: 'North', total: 700, fatal: 100, serious: 40 },
      { area: 'Hebbal', zone: 'Other', total: 300, fatal: 30, serious: 50 },
      { area: 'HSR', zone: 'South', total: 188, fatal: 20, serious: 10 },
    ]));
    vi.stubGlobal('fetch', fetch);
    const overview = await loadOverview('', { supabaseUrl: 'https://db.example', supabaseAnonKey: 'public' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith('https://db.example/rest/v1/rpc/get_stats_by_area',
      expect.objectContaining({ headers: { apikey: 'public' }, cache: 'no-store' }));
    expect(overview).toMatchObject({
      snapshot: false, counts: { total: 1188, serious: 100, fatal: 150 }, areaCount: 2,
      hotspots: [{ area: 'Hebbal', total: 1000, serious: 90, fatal: 130 }, { area: 'HSR', total: 188 }],
    });
  });

  it('falls back to a labelled snapshot when the public database is offline', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce(json([incident])));
    const overview = await loadOverview('', { supabaseUrl: 'https://db.example', supabaseAnonKey: 'public' });
    expect(overview).toMatchObject({ snapshot: true, counts: { total: 1 } });
  });

  it('without a database counts only active mapped incidents in the snapshot', async () => {
    const fetch = vi.fn().mockResolvedValue(json([
      incident, { ...incident, severity: 'fatal' }, { ...incident, area: 'HSR', severity: 'minor' },
      { ...incident, status: 'pending' }, { ...incident, hasCoords: false }, { ...incident, lat: null },
    ]));
    vi.stubGlobal('fetch', fetch);
    const overview = await loadOverview('');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith('accident_data.json', { cache: 'no-store' });
    expect(overview).toMatchObject({
      snapshot: true, counts: { total: 3, serious: 1, fatal: 1 }, areaCount: 2,
      hotspots: [{ area: 'Hebbal', total: 2, serious: 1, fatal: 1 }, { area: 'HSR', total: 1 }],
    });
  });

  it('keeps API totals and ranks GeoJSON when a backend is configured', async () => {
    const counts = { total: 8, serious: 1, fatal: 0 };
    const fetch = vi.fn().mockResolvedValueOnce(json({ areas: ['Hebbal', 'HSR'], counts }))
      .mockResolvedValueOnce(json({ features: [{ properties: incident }] }));
    vi.stubGlobal('fetch', fetch);
    const overview = await loadOverview('https://api.example/');
    expect(fetch.mock.calls.map(args => args[0])).toEqual(['https://api.example/api/meta', 'https://api.example/api/accidents']);
    expect(overview).toMatchObject({ snapshot: false, counts, areaCount: 2, hotspots: [{ area: 'Hebbal' }] });
  });

  it('uses the snapshot if the API fails and surfaces a missing dataset', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async url => url === 'accident_data.json' ? json([incident]) : { ok: false, status: 503 }));
    expect(await loadOverview('https://api.example')).toMatchObject({ snapshot: true, counts: { total: 1 } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    await expect(loadOverview('')).rejects.toThrow('HTTP 404');
  });

  it('counts every named area but displays only the top five', () => {
    const rows = ['', 'A', 'B', 'C', 'D', 'E', 'F', 'F'].map(area => ({ ...incident, area }));
    const { areaCount, hotspots } = summarize(rows);
    expect(areaCount).toBe(6);
    expect(hotspots).toHaveLength(5);
    expect(hotspots[0]).toMatchObject({ area: 'F', total: 2 });
  });
});

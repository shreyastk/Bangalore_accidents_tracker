// These read-only Supabase functions each return a single JSON value, so the
// table API's row limit cannot truncate the map or the statistics.
export async function readPublicData(name, config = window.BAT_CONFIG) {
  const { supabaseUrl, supabaseAnonKey } = config || {};
  if (!supabaseUrl || !supabaseAnonKey) throw new Error('Public database not configured');
  const response = await fetch(supabaseUrl + '/rest/v1/rpc/' + name, {
    headers: { apikey: supabaseAnonKey },
    cache: 'no-store',
    signal: AbortSignal.timeout?.(15000),
  });
  if (!response.ok) throw new Error(name + ' HTTP ' + response.status);
  return response.json();
}

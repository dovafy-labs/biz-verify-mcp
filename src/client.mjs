const DEFAULT_BASE_URL = 'https://verify.dovafy.com';
const DEFAULT_RAPIDAPI_HOST = 'bizverify-eu-vat-gleif-lei-ofac-kyb.p.rapidapi.com';
const VALID_SANCTIONS_TYPES = new Set(['entity', 'individual', 'vessel', 'aircraft', 'all']);

export function validateToolArguments(toolName, args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return { ok: false, details: ['Tool arguments must be a JSON object.'] };
  }
  const details = [];
  const str = (v) => (typeof v === 'string' ? v.trim() : '');

  if (toolName === 'bizverify_sample') {
    return { ok: true, details: [] };
  }
  if (toolName === 'bizverify_vat_validate') {
    const v = str(args.vatNumber);
    if (v.length < 4 || v.length > 40) details.push("Parameter 'vatNumber' must be 4-40 characters.");
    if (args.requesterVatNumber !== undefined && args.requesterVatNumber !== '') {
      const rv = str(args.requesterVatNumber);
      if (rv.length < 4 || rv.length > 40) details.push("Optional 'requesterVatNumber' must be 4-40 characters.");
    }
  } else if (toolName === 'bizverify_iban_validate') {
    const v = str(args.iban);
    if (v.length < 15 || v.length > 50) details.push("Parameter 'iban' must be 15-50 characters.");
  } else if (toolName === 'bizverify_entity_lookup') {
    const q = str(args.query);
    const lei = str(args.lei);
    if (!q && !lei) details.push("Provide 'query' or 'lei'.");
    if (q && (q.length < 2 || q.length > 200)) details.push("Parameter 'query' must be 2-200 characters.");
    if (lei && !/^[A-Za-z0-9\s-]{20,24}$/.test(lei)) details.push("Parameter 'lei' must be 20 alphanumeric characters.");
    if (args.country !== undefined && args.country !== '' && !/^[A-Za-z]{2}$/.test(str(args.country))) {
      details.push("Optional 'country' must be a 2-letter ISO code.");
    }
    if (args.limit !== undefined && (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 10)) {
      details.push("Optional 'limit' must be an integer between 1 and 10.");
    }
  } else if (toolName === 'bizverify_sanctions_screen') {
    const n = str(args.name);
    if (n.length < 2 || n.length > 200) details.push("Parameter 'name' must be 2-200 characters.");
    if (args.type !== undefined && !VALID_SANCTIONS_TYPES.has(str(args.type))) {
      details.push("Optional 'type' must be entity, individual, vessel, aircraft, or all.");
    }
    if (args.country !== undefined && str(args.country).length > 64) {
      details.push("Optional 'country' must be at most 64 characters.");
    }
    if (args.threshold !== undefined && (typeof args.threshold !== 'number' || !Number.isFinite(args.threshold) || args.threshold < 50 || args.threshold > 99)) {
      details.push("Optional 'threshold' must be between 50 and 99.");
    }
    if (args.limit !== undefined && (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 25)) {
      details.push("Optional 'limit' must be an integer between 1 and 25.");
    }
  } else if (toolName === 'bizverify_kyb_verify') {
    const cn = str(args.companyName);
    if (cn.length < 2 || cn.length > 200) details.push("Parameter 'companyName' must be 2-200 characters.");
    if (args.vatNumber !== undefined && str(args.vatNumber).length > 40) details.push("Optional 'vatNumber' must be <= 40 characters.");
    if (args.requesterVatNumber !== undefined && args.requesterVatNumber !== '' && (str(args.requesterVatNumber).length < 4 || str(args.requesterVatNumber).length > 40)) {
      details.push("Optional 'requesterVatNumber' must be 4-40 characters.");
    }
    if (args.lei !== undefined && args.lei !== '' && !/^[A-Za-z0-9\s-]{20,24}$/.test(str(args.lei))) {
      details.push("Optional 'lei' must be 20 alphanumeric characters.");
    }
    if (args.iban !== undefined && str(args.iban).length > 50) details.push("Optional 'iban' must be <= 50 characters.");
    if (args.domain !== undefined && str(args.domain).length > 253) details.push("Optional 'domain' must be <= 253 characters.");
    if (args.country !== undefined && args.country !== '' && !/^[A-Za-z]{2}$/.test(str(args.country))) {
      details.push("Optional 'country' must be a 2-letter ISO code.");
    }
  } else {
    details.push(`Unknown tool '${toolName}'.`);
  }
  return details.length === 0 ? { ok: true, details: [] } : { ok: false, details };
}

export async function callBizVerifyApi(toolName, args = {}) {
  const rapidKey = (process.env.BIZVERIFY_RAPIDAPI_KEY || process.env.RAPIDAPI_KEY || '').trim();
  const rapidHost = (process.env.BIZVERIFY_RAPIDAPI_HOST || (rapidKey ? DEFAULT_RAPIDAPI_HOST : '')).trim();
  const explicitBase = (process.env.BIZVERIFY_BASE_URL || '').trim().replace(/\/+$/, '');

  const useRapid = Boolean(
    rapidKey && rapidHost && toolName !== 'bizverify_sample' && (!explicitBase || explicitBase === DEFAULT_BASE_URL),
  );
  const baseUrl = (useRapid ? `https://${rapidHost}` : explicitBase || DEFAULT_BASE_URL).replace(/\/+$/, '');

  const headers = {
    accept: 'application/json',
    'user-agent': 'biz-verify-mcp/1.0.0',
  };
  if (useRapid) {
    headers['X-RapidAPI-Key'] = rapidKey;
    headers['X-RapidAPI-Host'] = rapidHost;
  }

  try {
    let url;
    let method = 'GET';
    let body;

    if (toolName === 'bizverify_sample') {
      url = new URL(`${baseUrl}/v1/sample`);
    } else if (toolName === 'bizverify_vat_validate') {
      url = new URL(`${baseUrl}/v1/vat/validate`);
      url.searchParams.set('vatNumber', String(args.vatNumber).trim());
      if (args.requesterVatNumber) url.searchParams.set('requesterVatNumber', String(args.requesterVatNumber).trim());
    } else if (toolName === 'bizverify_iban_validate') {
      url = new URL(`${baseUrl}/v1/iban/validate`);
      url.searchParams.set('iban', String(args.iban).trim());
    } else if (toolName === 'bizverify_entity_lookup') {
      url = new URL(`${baseUrl}/v1/entity/lookup`);
      if (args.query) url.searchParams.set('query', String(args.query).trim());
      if (args.lei) url.searchParams.set('lei', String(args.lei).trim());
      if (args.country) url.searchParams.set('country', String(args.country).trim());
      if (args.includeSecProfile === true) url.searchParams.set('includeSecProfile', 'true');
      if (args.limit !== undefined) url.searchParams.set('limit', String(args.limit));
    } else if (toolName === 'bizverify_sanctions_screen') {
      url = new URL(`${baseUrl}/v1/sanctions/screen`);
      url.searchParams.set('name', String(args.name).trim());
      if (args.type) url.searchParams.set('type', String(args.type).trim());
      if (args.country) url.searchParams.set('country', String(args.country).trim());
      if (args.threshold !== undefined) url.searchParams.set('threshold', String(args.threshold));
      if (args.limit !== undefined) url.searchParams.set('limit', String(args.limit));
    } else {
      method = 'POST';
      url = new URL(`${baseUrl}/v1/kyb/verify`);
      headers['content-type'] = 'application/json';
      const picked = { companyName: String(args.companyName ?? '').trim() };
      for (const key of ['vatNumber', 'requesterVatNumber', 'lei', 'domain', 'iban', 'country']) {
        if (typeof args[key] === 'string' && args[key].trim()) {
          picked[key] = args[key].trim();
        }
      }
      body = JSON.stringify(picked);
    }

    const res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(25_000) });
    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, error: parsed };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    return { ok: false, error: 'NETWORK_ERROR', message: err instanceof Error ? err.message : 'Request failed.' };
  }
}

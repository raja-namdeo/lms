// Zero-dependency Turso (libSQL) HTTP Pipeline Client for Node 22+
// Uses native fetch against /v2/pipeline — zero extra npm packages needed!
// Docs: https://docs.turso.tech/sdk/http/reference

function normalizeHttpUrl(raw) {
  if (!raw) return '';
  return raw.trim().replace(/^libsql:\/\//i, 'https://').replace(/\/+$/, '');
}

export function isTursoConfigured() {
  return Boolean(process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN);
}

export async function tursoPipeline(statements) {
  const baseUrl = normalizeHttpUrl(process.env.TURSO_DATABASE_URL);
  const token = process.env.TURSO_AUTH_TOKEN;
  if (!baseUrl || !token) {
    throw new Error('Turso is not configured. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env');
  }

  const requests = statements.map(st => {
    const sql = typeof st === 'string' ? st : st.sql;
    const args = typeof st === 'string' ? [] : (st.args || []);
    return {
      type: 'execute',
      stmt: {
        sql,
        args: args.map(encodeArg)
      }
    };
  });
  requests.push({ type: 'close' });

  const res = await fetch(`${baseUrl}/v2/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ requests })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Turso HTTP ${res.status}: ${data.message || JSON.stringify(data)}`);
  }

  return (data.results || [])
    .filter(r => r.type === 'ok' && r.response?.type === 'execute')
    .map(r => formatResult(r.response.result));
}

function encodeArg(v) {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return { type: 'integer', value: String(v) };
    return { type: 'float', value: v };
  }
  if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
  return { type: 'text', value: String(v) };
}

function formatResult(result) {
  const cols = (result?.cols || []).map(c => c.name);
  const rows = (result?.rows || []).map(row => {
    const obj = {};
    row.forEach((cell, i) => {
      if (cell.type === 'null') obj[cols[i]] = null;
      else if (cell.type === 'integer') obj[cols[i]] = Number(cell.value);
      else if (cell.type === 'float') obj[cols[i]] = Number(cell.value);
      else obj[cols[i]] = cell.value;
    });
    return obj;
  });
  return { cols, rows, affectedRowCount: result?.affected_row_count || 0 };
}

export async function tursoExec(sql, args = []) {
  const [res] = await tursoPipeline([{ sql, args }]);
  return res || { cols: [], rows: [], affectedRowCount: 0 };
}

export async function tursoPing() {
  const res = await tursoExec('SELECT 1 as ok');
  return res.rows?.[0]?.ok === 1;
}

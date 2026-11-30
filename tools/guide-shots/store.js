// The Node side of fbmock-shared.js: one Firestore-like store for every page that is given its binding.
//   const store = require('./store')(); await context.exposeBinding('__fsOp', store.binding);
module.exports = function () {
  const docs = new Map(); // path -> data
  const now = () => Date.now();
  const resolve = (v, old) => { // sentinels: {__ts:0} server time, {__inc:n}, {__del:1}
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (v.__ts === 0 && Object.keys(v).length === 1) return { __ts: now() };
      if (typeof v.__inc === 'number') return (typeof old === 'number' ? old : 0) + v.__inc;
      const o = {}; for (const k in v) { const r = resolve(v[k], old && old[k]); if (!(r && r.__del)) o[k] = r; } return o;
    }
    if (Array.isArray(v)) return v.map((x) => resolve(x));
    return v;
  };
  const deepMerge = (a, b) => { const o = Object.assign({}, a); for (const k in b) { if (b[k] && b[k].__del) { delete o[k]; continue; }
    o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && !('__ts' in b[k]) && o[k] && typeof o[k] === 'object') ? deepMerge(o[k], b[k]) : resolve(b[k], o[k]); } return o; };
  const getPath = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const cmp = (a, op, b) => { const v = (x) => (x && x.__ts) ? x.__ts : x;
    a = v(a); b = v(b);
    switch (op) { case '==': return a === b; case '!=': return a !== b; case '<': return a < b; case '<=': return a <= b; case '>': return a > b; case '>=': return a >= b; case 'in': return Array.isArray(b) && b.includes(a); default: return false; } };
  const ops = {
    get: ({ path }) => docs.has(path) ? docs.get(path) : null,
    set: ({ path, data, merge }) => { docs.set(path, merge && docs.has(path) ? deepMerge(docs.get(path), data) : resolve(data)); return true; },
    update: ({ path, data }) => { if (!docs.has(path)) return { error: 'NOT_FOUND' };
      const cur = JSON.parse(JSON.stringify(docs.get(path)));
      for (const k in data) { const parts = k.split('.'); let o = cur; for (let i = 0; i < parts.length - 1; i++) { if (!o[parts[i]] || typeof o[parts[i]] !== 'object') o[parts[i]] = {}; o = o[parts[i]]; }
        const last = parts[parts.length - 1]; const r = resolve(data[k], o[last]); if (r && r.__del) delete o[last]; else o[last] = r; }
      docs.set(path, cur); return true; },
    delete: ({ path }) => { docs.delete(path); return true; },
    query: ({ path, conds, order, limit }) => {
      let rows = [...docs.entries()].filter(([p]) => p.startsWith(path + '/') && !p.slice(path.length + 1).includes('/')).map(([p, d]) => ({ id: p.slice(path.length + 1), data: d }));
      rows = rows.filter((r) => conds.every(([f, op, v]) => cmp(getPath(r.data, f), op, v)));
      if (order) rows.sort((x, y) => { const a = getPath(x.data, order[0]), b = getPath(y.data, order[0]); const av = a && a.__ts || a, bv = b && b.__ts || b; return (av > bv ? 1 : av < bv ? -1 : 0) * (order[1] === 'desc' ? -1 : 1); });
      return limit ? rows.slice(0, limit) : rows; }
  };
  return { docs, binding: (_src, op, json) => { const r = ops[op](JSON.parse(json)); return r == null ? null : JSON.stringify(r); } };
};

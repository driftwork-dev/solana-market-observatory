let latestTrending = [];
let latestNew = [];

const fmtUsd = (v) => {
  const n = Number(v || 0);
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(4)}`;
};

async function checkMintAuthBatch(mints) {
  const unique = [...new Set(mints.filter(Boolean))].slice(0, 8);
  const map = {};
  for (const url of ['https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com']) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [unique, { encoding: 'jsonParsed' }] })
      });
      if (r.ok) {
        const j = await r.json();
        const vals = j?.result?.value || [];
        unique.forEach((m, i) => {
          const info = vals[i]?.data?.parsed?.info;
          if (info) map[m] = Boolean(info.mintAuthority);
        });
        break;
      }
    } catch {}
  }
  return map;
}

async function loadObservatory() {
  const [trRes, nwRes] = await Promise.all([
    fetch('https://api.geckoterminal.com/api/v2/networks/solana/trending_pools?include=base_token&page=1').then(r => r.json()),
    fetch('https://api.geckoterminal.com/api/v2/networks/solana/new_pools?page=1').then(r => r.json())
  ]);

  latestTrending = (trRes?.data || []).slice(0, 15).map(p => {
    const a = p.attributes || {};
    const mint = (p.relationships?.base_token?.data?.id || '').replace('solana_', '');
    const dex = p.relationships?.dex?.data?.id || 'other';
    const tvl = Number(a.reserve_in_usd || 0);
    const vol = Number(a.volume_usd?.h24 || 0);
    return {
      address: a.address, name: a.name, mint, dex,
      price: Number(a.base_token_price_usd || 0),
      ch24: Number(a.price_change_percentage?.h24 || 0),
      tvl, vol, turnover: tvl > 0 ? vol / tvl : 0
    };
  });

  latestNew = (nwRes?.data || []).slice(0, 10).map(p => {
    const a = p.attributes || {};
    const tx = a.transactions?.h24 || {};
    return {
      address: a.address, name: a.name, dex: p.relationships?.dex?.data?.id || 'other',
      tvl: Number(a.reserve_in_usd || 0), vol: Number(a.volume_usd?.h24 || 0),
      txns: Number(tx.buys || 0) + Number(tx.sells || 0)
    };
  });

  const totalVol = latestTrending.reduce((s, p) => s + p.vol, 0);
  const totalTvl = latestTrending.reduce((s, p) => s + p.tvl, 0);
  const dexVols = {};
  latestTrending.forEach(p => { dexVols[p.dex] = (dexVols[p.dex] || 0) + p.vol; });
  const dexSorted = Object.entries(dexVols).sort((a, b) => b[1] - a[1]);

  document.getElementById('kVol').textContent = fmtUsd(totalVol);
  document.getElementById('kTvl').textContent = fmtUsd(totalTvl);
  document.getElementById('kTurn').textContent = totalTvl > 0 ? `${(totalVol / totalTvl).toFixed(2)}x` : '—';
  document.getElementById('kTopDex').textContent = dexSorted[0] ? `${dexSorted[0][0]} (${((dexSorted[0][1] / (totalVol || 1)) * 100).toFixed(0)}%)` : '—';

  document.getElementById('dexBars').innerHTML = dexSorted.slice(0, 6).map(([dex, v]) => {
    const pct = totalVol > 0 ? (v / totalVol) * 100 : 0;
    return `<div class="bar-row">
      <div style="display:flex;justify-content:space-between;font-size:12px"><b>${dex}</b><span class="muted">${fmtUsd(v)} (${pct.toFixed(1)}%)</span></div>
      <div class="bar-bg"><div class="bar-fill" style="width:${pct.toFixed(1)}%"></div></div>
    </div>`;
  }).join('');

  const effSorted = latestTrending.slice().filter(p => p.tvl >= 5000).sort((a, b) => b.turnover - a.turnover).slice(0, 7);
  document.getElementById('effBody').innerHTML = effSorted.map(p => `<tr>
    <td><b>${p.name}</b></td><td class="muted">${p.dex}</td><td>${fmtUsd(p.tvl)}</td><td>${fmtUsd(p.vol)}</td><td style="color:#22c55e;font-weight:700">${p.turnover.toFixed(2)}x</td>
  </tr>`).join('');

  const mintAuthMap = await checkMintAuthBatch(latestTrending.slice(0, 8).map(p => p.mint));
  document.getElementById('trendBody').innerHTML = latestTrending.slice(0, 8).map(p => {
    const col = p.ch24 >= 0 ? '#22c55e' : '#ef4444';
    const ma = mintAuthMap[p.mint];
    const maLbl = ma === undefined ? '—' : (ma ? '🚨 Active' : '✅ Disabled');
    return `<tr><td><b>${p.name}</b></td><td>${fmtUsd(p.price)}</td><td style="color:${col}">${p.ch24 >= 0 ? '+' : ''}${p.ch24.toFixed(1)}%</td><td>${fmtUsd(p.vol)}</td><td>${maLbl}</td></tr>`;
  }).join('');

  document.getElementById('newBody').innerHTML = latestNew.slice(0, 8).map(p => `<tr>
    <td><b>${p.name}</b></td><td class="muted">${p.dex}</td><td>${fmtUsd(p.tvl)}</td><td>${fmtUsd(p.vol)}</td><td>${p.txns}</td>
  </tr>`).join('');
}

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

document.getElementById('exportJsonBtn').addEventListener('click', () => {
  download('solana-observatory.json', JSON.stringify({ generatedAt: new Date().toISOString(), trending: latestTrending, newPools: latestNew }, null, 2), 'application/json');
});
document.getElementById('exportCsvBtn').addEventListener('click', () => {
  const rows = [['pool', 'dex', 'mint', 'price_usd', 'change_24h_pct', 'tvl_usd', 'vol_24h_usd', 'turnover']].concat(
    latestTrending.map(p => [p.name, p.dex, p.mint, p.price, p.ch24, p.tvl, p.vol, p.turnover.toFixed(4)])
  );
  download('solana-observatory.csv', rows.map(r => r.join(',')).join('\n'), 'text/csv');
});
document.getElementById('refreshBtn').addEventListener('click', loadObservatory);

loadObservatory();

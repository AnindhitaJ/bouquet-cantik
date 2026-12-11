const CALC_DRAFT_KEY = "bc_calc_draft";
const CALC_HISTORY_KEY = "bc_calc_history";
const CALC_CHART_COLORS = ["#e0246f", "#f2a65a", "#7d8ce0", "#6fb1c9", "#5c9e7b", "#c98bd6", "#e0c15c"];

const CALC_BONEKA_OPTIONS = [
  { v: 5000, l: "Kecil · 8 cm — Rp5.000" },
  { v: 18000, l: "Sedang · 12 cm — Rp18.000" },
  { v: 30000, l: "Besar · 20 cm — Rp30.000" }
];

const CALC_MONEY_OPTIONS = [
  [0, "Tidak pakai"], [25000, "5 lembar — Rp25.000"], [35000, "6–10 lembar — Rp35.000"],
  [45000, "11–15 lembar — Rp45.000"], [55000, "16–20 lembar — Rp55.000"],
  [65000, "21–25 lembar — Rp65.000"], [75000, "26–30 lembar — Rp75.000"],
  [85000, "31–35 lembar — Rp85.000"], [95000, "36–40 lembar — Rp95.000"],
  [105000, "41–45 lembar — Rp105.000"], [115000, "46–50 lembar — Rp115.000"],
  [125000, "51–55 lembar — Rp125.000"], [135000, "56–60 lembar — Rp135.000"],
  [145000, "61–65 lembar — Rp145.000"], [155000, "66–70 lembar — Rp155.000"],
  [165000, "71–75 lembar — Rp165.000"], [175000, "76–80 lembar — Rp175.000"],
  [185000, "81–85 lembar — Rp185.000"], [195000, "86–90 lembar — Rp195.000"],
  [205000, "91–95 lembar — Rp205.000"], [215000, "96–100 lembar — Rp215.000"]
];

let calcSaveTimer = null;
let calcUndoTimer = null;
let lastCalcResult = null;

function calcStorageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function calcStorageSet(key, val) {
  try { localStorage.setItem(key, val); return true; } catch { return false; }
}
function calcStorageRemove(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

function calcRoundUp(val, step) {
  return step ? Math.ceil(val / step) * step : val;
}

function calcSetMoney(id, val) {
  const el = $(id);
  if (!el) return;
  el.value = val ? fmtN(val) : "";
}

function calcFlowerOpts(sel) {
  let out = "";
  for (let p = 1000; p <= 10000; p += 1000) {
    out += `<option value="${p}"${p === sel ? " selected" : ""}>Rp${p.toLocaleString("id-ID")} / tangkai</option>`;
  }
  return out;
}

function calcBonekaOpts(sel) {
  return CALC_BONEKA_OPTIONS.map((o) =>
    `<option value="${o.v}"${o.v === sel ? " selected" : ""}>${o.l}</option>`
  ).join("");
}

function calcUndoToast(msg, onUndo) {
  let el = $("calcToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "calcToast";
    el.className = "calc-toast";
    document.body.appendChild(el);
  }
  clearTimeout(calcUndoTimer);
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" id="calcUndoBtn">Undo</button>`;
  el.classList.add("on");
  $("calcUndoBtn").onclick = () => { onUndo(); el.classList.remove("on"); };
  calcUndoTimer = setTimeout(() => el.classList.remove("on"), 4500);
}

function calcScheduleSave() {
  clearTimeout(calcSaveTimer);
  calcSaveTimer = setTimeout(() => {
    if ($("calcWrap")) calcStorageSet(CALC_DRAFT_KEY, JSON.stringify(calcCollectState()));
  }, 350);
}

/* ---------- repeatable rows ---------- */

function calcAddFlower(price = 1000, qty = 1) {
  const list = $("cFlowerRows");
  if (!list) return;
  const row = document.createElement("div");
  row.className = "calc-row";
  row.innerHTML = `
    <select class="c-flower-price">${calcFlowerOpts(price)}</select>
    <input type="number" class="calc-qty c-flower-qty" min="1" value="${qty}" inputmode="numeric" data-min="1">
    <button type="button" class="calc-rm" aria-label="Hapus bunga">✕</button>
  `;
  list.appendChild(row);
  calcScheduleSave();
}

function calcAddBoneka(type = 5000, qty = 1) {
  const list = $("cBonekaRows");
  if (!list) return;
  const hint = $("cBonekaEmpty");
  if (hint) hint.remove();
  const row = document.createElement("div");
  row.className = "calc-row";
  row.innerHTML = `
    <select class="c-boneka-type">${calcBonekaOpts(type)}</select>
    <input type="number" class="calc-qty c-boneka-qty" min="1" value="${qty}" inputmode="numeric" data-min="1">
    <button type="button" class="calc-rm" aria-label="Hapus boneka">✕</button>
  `;
  list.appendChild(row);
  calcScheduleSave();
}

function calcClearBoneka() {
  const list = $("cBonekaRows");
  if (list) list.innerHTML = `<p class="calc-empty" id="cBonekaEmpty">Belum ada boneka ditambahkan</p>`;
}

function calcAddExtra(name = "", price = "", qty = 1) {
  const list = $("cExtraRows");
  if (!list) return;
  const hint = $("cExtraEmpty");
  if (hint) hint.remove();
  const row = document.createElement("div");
  row.className = "calc-row calc-row-extra";
  row.innerHTML = `
    <input type="text" class="c-extra-name" placeholder="cth: Vas bunga" value="${esc(name)}">
    <input type="text" class="calc-money c-extra-price" placeholder="Harga" value="${price ? fmtN(price) : ""}" inputmode="numeric">
    <input type="number" class="calc-qty c-extra-qty" min="1" value="${qty}" inputmode="numeric" data-min="1">
    <button type="button" class="calc-rm" aria-label="Hapus item">✕</button>
  `;
  list.appendChild(row);
  calcScheduleSave();
}

function calcClearExtra() {
  const list = $("cExtraRows");
  if (list) list.innerHTML = `<p class="calc-empty" id="cExtraEmpty">Belum ada item tambahan</p>`;
}

/* ---------- state snapshot ---------- */

function calcCollectState() {
  return {
    flowers: [...document.querySelectorAll("#cFlowerRows .calc-row")].map((r) => ({
      price: Number(r.querySelector(".c-flower-price").value) || 1000,
      qty: Number(r.querySelector(".c-flower-qty").value) || 1
    })),
    boneka: [...document.querySelectorAll("#cBonekaRows .calc-row")].map((r) => ({
      type: Number(r.querySelector(".c-boneka-type").value) || 5000,
      qty: Number(r.querySelector(".c-boneka-qty").value) || 1
    })),
    extra: [...document.querySelectorAll("#cExtraRows .calc-row-extra")].map((r) => ({
      name: r.querySelector(".c-extra-name").value,
      price: numVal(r.querySelector(".c-extra-price").value),
      qty: Number(r.querySelector(".c-extra-qty").value) || 1
    })),
    packaging: {
      cell: numVal($("cCell")?.value),
      ribbon: numVal($("cRibbon")?.value),
      leaf: numVal($("cLeaf")?.value),
      bag: numVal($("cBag")?.value)
    },
    snack: {
      name: $("cSnackName")?.value || "",
      qty: Number($("cSnackQty")?.value) || 0,
      price: numVal($("cSnackPrice")?.value)
    },
    money: Number($("cMoney")?.value) || 0,
    cost: {
      electric: numVal($("cElectric")?.value),
      worker: numVal($("cWorker")?.value)
    },
    profit: Number($("cProfit")?.value) || 0,
    roundStep: Number($("cRound")?.value) || 0,
    orderQty: Number($("cOrderQty")?.value) || 1
  };
}

function calcApplyState(s) {
  if (!s) return;
  const fList = $("cFlowerRows");
  if (fList) {
    fList.innerHTML = "";
    (s.flowers?.length ? s.flowers : [{ price: 1000, qty: 1 }]).forEach((f) => calcAddFlower(f.price, f.qty));
  }
  calcClearBoneka();
  (s.boneka || []).forEach((b) => calcAddBoneka(b.type, b.qty));

  calcClearExtra();
  (s.extra || []).forEach((x) => calcAddExtra(x.name, x.price, x.qty));

  const p = s.packaging || {};
  calcSetMoney("cCell", p.cell ?? 3000);
  calcSetMoney("cRibbon", p.ribbon ?? 2000);
  calcSetMoney("cLeaf", p.leaf ?? 1000);
  calcSetMoney("cBag", p.bag ?? 10000);

  const sn = s.snack || {};
  if ($("cSnackName")) $("cSnackName").value = sn.name || "";
  if ($("cSnackQty")) $("cSnackQty").value = sn.qty ?? 0;
  calcSetMoney("cSnackPrice", sn.price ?? 0);

  if ($("cMoney")) $("cMoney").value = s.money ?? 0;

  const c = s.cost || {};
  calcSetMoney("cElectric", c.electric ?? 5000);
  calcSetMoney("cWorker", c.worker ?? 25000);

  if ($("cProfit")) $("cProfit").value = s.profit ?? 30;
  if ($("cRound")) $("cRound").value = s.roundStep ?? 0;
  if ($("cOrderQty")) $("cOrderQty").value = s.orderQty ?? 1;
}

function calcDefaults() {
  return {
    flowers: [{ price: 1000, qty: 1 }],
    boneka: [],
    extra: [],
    packaging: { cell: 3000, ribbon: 2000, leaf: 1000, bag: 10000 },
    snack: { name: "", qty: 0, price: 0 },
    money: 0,
    cost: { electric: 5000, worker: 25000 },
    profit: 30,
    roundStep: 0,
    orderQty: 1
  };
}

/* ---------- calculation ---------- */

function calcCalculate() {
  let bunga = 0;
  document.querySelectorAll("#cFlowerRows .calc-row").forEach((r) => {
    bunga += (Number(r.querySelector(".c-flower-price").value) || 0) * (Number(r.querySelector(".c-flower-qty").value) || 0);
  });

  let boneka = 0;
  document.querySelectorAll("#cBonekaRows .calc-row").forEach((r) => {
    boneka += (Number(r.querySelector(".c-boneka-type").value) || 0) * (Number(r.querySelector(".c-boneka-qty").value) || 0);
  });

  let extraTotal = 0;
  const extraItems = [];
  document.querySelectorAll("#cExtraRows .calc-row-extra").forEach((r) => {
    const name = r.querySelector(".c-extra-name").value.trim() || "Item tambahan";
    const lineTotal = numVal(r.querySelector(".c-extra-price").value) * (Number(r.querySelector(".c-extra-qty").value) || 0);
    extraTotal += lineTotal;
    if (lineTotal > 0) extraItems.push([`✨ ${name}`, lineTotal]);
  });

  const packaging = numVal($("cCell").value) + numVal($("cRibbon").value) + numVal($("cLeaf").value) + numVal($("cBag").value);
  const snack = (Number($("cSnackQty").value) || 0) * numVal($("cSnackPrice").value);
  const moneySlot = Number($("cMoney").value) || 0;
  const cost = numVal($("cElectric").value) + numVal($("cWorker").value);

  const modal = bunga + boneka + extraTotal + packaging + snack + moneySlot + cost;
  const profitPct = Number($("cProfit").value) || 0;
  const rawJual = modal + (modal * profitPct / 100);
  const roundStep = Number($("cRound").value) || 0;
  const jual = calcRoundUp(rawJual, roundStep);
  const profitAmount = jual - modal;

  const orderQty = Math.max(1, Number($("cOrderQty").value) || 1);
  const modalTotal = modal * orderQty;
  const jualTotal = jual * orderQty;

  const breakdown = [
    ["💐 Bunga", bunga],
    ["🧸 Boneka", boneka],
    ...extraItems,
    ["🎀 Packaging", packaging],
    ["🍫 Snack", snack],
    ["💵 Slot Uang", moneySlot],
    ["⚙️ Biaya", cost]
  ].filter((r) => r[1] > 0);

  const chartCats = [
    ["Bunga", bunga, CALC_CHART_COLORS[0]],
    ["Boneka", boneka, CALC_CHART_COLORS[1]],
    ["Tambahan", extraTotal, CALC_CHART_COLORS[2]],
    ["Packaging", packaging, CALC_CHART_COLORS[3]],
    ["Snack", snack, CALC_CHART_COLORS[4]],
    ["Slot Uang", moneySlot, CALC_CHART_COLORS[5]],
    ["Biaya", cost, CALC_CHART_COLORS[6]]
  ].filter((c) => c[1] > 0);

  const chartHTML = (modal > 0 && chartCats.length) ? `
    <div class="calc-chart">
      <div class="calc-chart-bar">
        ${chartCats.map((c) => `<div class="calc-chart-seg" style="width:${(c[1] / modal * 100).toFixed(2)}%;background:${c[2]}"></div>`).join("")}
      </div>
      <div class="calc-legend">
        ${chartCats.map((c) => `<span class="calc-legend-item"><span class="calc-dot" style="background:${c[2]}"></span>${c[0]} ${(c[1] / modal * 100).toFixed(0)}%</span>`).join("")}
      </div>
    </div>` : "";

  lastCalcResult = { breakdown, modal, jual, modalTotal, jualTotal, orderQty, profitPct, roundStep };

  const resEl = $("calcResult");
  resEl.innerHTML = `
    <div class="calc-res-in">
      <h3>Ringkasan Perhitungan ${orderQty > 1 ? `<span class="calc-unit-tag">per buket</span>` : ""}</h3>
      <div class="calc-breakdown">
        ${breakdown.map((r) => `<div class="calc-brow"><span>${esc(r[0])}</span><span>${rp(Math.round(r[1]))}</span></div>`).join("") || '<div class="calc-brow"><span>Belum ada item</span><span>Rp0</span></div>'}
      </div>
      ${chartHTML}
      <div class="calc-totals">
        <div class="calc-totbox">
          <div class="lbl">Total Modal</div>
          <b>${rp(Math.round(modal))}</b>
        </div>
        <div class="calc-totbox jual">
          <div class="lbl">Harga Jual</div>
          <b>${rp(Math.round(jual))}</b>
        </div>
      </div>
      <div class="calc-profit-tag">+ Profit ${profitPct}% = ${rp(Math.round(profitAmount))}</div>
      ${roundStep > 0 ? `<div class="calc-round-note">Dibulatkan ke atas kelipatan ${rp(roundStep)}</div>` : ""}
      ${orderQty > 1 ? `
        <div class="calc-order-total">
          <div class="calc-order-head">📦 Total ${orderQty} Buket</div>
          <div class="calc-totals">
            <div class="calc-totbox"><div class="lbl">Total Modal</div><b>${rp(Math.round(modalTotal))}</b></div>
            <div class="calc-totbox jual"><div class="lbl">Total Harga Jual</div><b>${rp(Math.round(jualTotal))}</b></div>
          </div>
        </div>` : ""}
      <div class="calc-actions">
        <button type="button" class="btn alt sm calc-wa" onclick="calcShareWA()">📲 WhatsApp</button>
        <button type="button" class="btn alt sm" onclick="calcSaveHistory()">💾 Simpan</button>
      </div>
    </div>
  `;
  resEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function calcShareWA() {
  if (!lastCalcResult) return;
  const c = lastCalcResult;
  const lines = ["🌷 Ringkasan Buket - Bouquet Cantik", ""];
  c.breakdown.forEach((r) => lines.push(`${r[0]}: ${rp(Math.round(r[1]))}`));
  lines.push("", `Total Modal: ${rp(Math.round(c.modal))}`, `Harga Jual: ${rp(Math.round(c.jual))}`);
  if (c.orderQty > 1) {
    lines.push("", `Total ${c.orderQty} Buket`, `Total Modal: ${rp(Math.round(c.modalTotal))}`, `Total Harga Jual: ${rp(Math.round(c.jualTotal))}`);
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank");
}

/* ---------- history ---------- */

function calcReadHistory() {
  try { return JSON.parse(calcStorageGet(CALC_HISTORY_KEY) || "[]"); } catch { return []; }
}

function calcWriteHistory(list) {
  calcStorageSet(CALC_HISTORY_KEY, JSON.stringify(list));
}

function calcPromptName(suggested) {
  return new Promise((res) => {
    const bg = document.createElement("div");
    bg.className = "dlg-bg";
    bg.setAttribute("role", "dialog");
    bg.setAttribute("aria-modal", "true");
    bg.innerHTML = `<div class="dlg"><p style="margin-bottom:10px"><b>Simpan Perhitungan</b></p><label for="calcSaveName" style="margin-top:0">Nama pesanan / buket</label><input id="calcSaveName" value="${esc(suggested)}"><div class="dlg-a" style="margin-top:16px"><button type="button" class="btn alt sm" id="csc">Batal</button><button type="button" class="btn sm" id="cso">Simpan</button></div></div>`;
    const done = (v) => { bg.remove(); removeEventListener("keydown", kd); res(v); };
    const kd = (e) => {
      if (e.key === "Escape") done(null);
      if (e.key === "Enter") done(bg.querySelector("#calcSaveName").value);
    };
    bg.onclick = (e) => { if (e.target === bg) done(null); };
    bg.querySelector("#csc").onclick = () => done(null);
    bg.querySelector("#cso").onclick = () => done(bg.querySelector("#calcSaveName").value);
    addEventListener("keydown", kd);
    document.body.appendChild(bg);
    const inp = bg.querySelector("#calcSaveName");
    inp.focus();
    inp.select();
  });
}

async function calcSaveHistory() {
  if (!lastCalcResult) return;
  const suggested = "Pesanan " + new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  const name = await calcPromptName(suggested);
  if (!name || !name.trim()) return;
  const c = lastCalcResult;
  const entry = {
    id: Date.now(),
    name: name.trim(),
    savedAt: new Date().toISOString(),
    state: calcCollectState(),
    modal: c.modal,
    jual: c.jual,
    orderQty: c.orderQty,
    modalTotal: c.modalTotal,
    jualTotal: c.jualTotal
  };
  const list = calcReadHistory();
  list.unshift(entry);
  calcWriteHistory(list);
  toast(`Tersimpan sebagai "${entry.name}"`);
}

function calcOpenHistory() {
  const bg = document.createElement("div");
  bg.className = "dlg-bg";
  bg.id = "calcHistDlg";
  bg.setAttribute("role", "dialog");
  bg.setAttribute("aria-modal", "true");
  const render = () => {
    const list = calcReadHistory();
    bg.innerHTML = `<div class="dlg calc-hist-dlg">
      <div class="oh" style="margin-bottom:12px"><b style="font-size:16px">🕒 Riwayat Perhitungan</b><button type="button" class="btn alt sm" id="calcHistClose">✕</button></div>
      <div class="calc-hist-list">${list.length ? list.map((h) => {
        const dt = new Date(h.savedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        return `<div class="calc-hist-card">
          <div style="min-width:0"><div class="calc-hist-name">${esc(h.name)}</div><div class="mut" style="font-size:12px">${dt} · ${rp(Math.round(h.jual))}${h.orderQty > 1 ? ` × ${h.orderQty}` : ""}</div></div>
          <div class="pa"><button type="button" class="btn sm" data-load="${h.id}">Buka</button><button type="button" class="btn alt sm" data-del="${h.id}">Hapus</button></div>
        </div>`;
      }).join("") : '<p class="mut" style="margin:8px 0;text-align:center">Belum ada riwayat tersimpan.</p>'}</div>
    </div>`;
    bg.querySelector("#calcHistClose").onclick = close;
  };
  const close = () => { bg.remove(); removeEventListener("keydown", kd); };
  const kd = (e) => { if (e.key === "Escape") close(); };
  bg.onclick = async (e) => {
    if (e.target === bg) return close();
    const loadId = e.target.closest("[data-load]")?.dataset.load;
    const delId = e.target.closest("[data-del]")?.dataset.del;
    if (loadId) {
      const entry = calcReadHistory().find((h) => h.id === Number(loadId));
      if (entry) {
        calcApplyState(entry.state);
        calcScheduleSave();
        close();
        calcCalculate();
        toast(`Dimuat: "${entry.name}"`);
      }
    } else if (delId) {
      if (!await ask("Hapus riwayat ini?")) return;
      calcWriteHistory(calcReadHistory().filter((h) => h.id !== Number(delId)));
      render();
    }
  };
  addEventListener("keydown", kd);
  render();
  document.body.appendChild(bg);
}

async function calcReset() {
  if (!await ask("Reset semua input kalkulator ke pengaturan awal?", "Ya, reset")) return;
  calcStorageRemove(CALC_DRAFT_KEY);
  calcApplyState(calcDefaults());
  lastCalcResult = null;
  if ($("calcResult")) $("calcResult").innerHTML = `<p class="mut" style="margin:0;font-size:13px;text-align:center">Isi komponen buket lalu klik <b>Hitung Harga Jual</b> untuk melihat rincian modal &amp; harga jual.</p>`;
  toast("Kalkulator direset ke awal.");
}

/* ---------- main tab renderer ---------- */

function kalkulator() {
  lastCalcResult = null;
  $("app").innerHTML = `
    <div class="sum" style="margin-bottom:14px;flex-wrap:wrap">
      <div><h1 style="margin:0">Kalkulator Buket</h1><p class="mut" style="margin:2px 0 0;font-size:13px">Hitung modal &amp; harga jual buket atau hampers</p></div>
      <div class="pa">
        <button type="button" class="btn alt sm" onclick="calcOpenHistory()">🕒 Riwayat</button>
        <button type="button" class="btn alt sm" onclick="calcReset()">↺ Reset</button>
      </div>
    </div>
    <div class="calc-grid" id="calcWrap">
      <div class="calc-form">
        <div class="box calc-sec">
          <h2>💐 Bunga</h2>
          <p class="calc-sub">Pilih harga per tangkai, lalu jumlahnya. Bisa gabung beberapa jenis harga.</p>
          <div class="calc-rows" id="cFlowerRows"></div>
          <button type="button" class="calc-add" id="cAddFlower">＋ Tambah Bunga</button>
        </div>

        <div class="box calc-sec">
          <h2>🧸 Boneka</h2>
          <p class="calc-sub">Opsional. Bisa pakai lebih dari satu ukuran &amp; jumlah.</p>
          <div class="calc-rows" id="cBonekaRows"><p class="calc-empty" id="cBonekaEmpty">Belum ada boneka ditambahkan</p></div>
          <button type="button" class="calc-add" id="cAddBoneka">＋ Tambah Boneka</button>
        </div>

        <div class="box calc-sec">
          <h2>✨ Tambahan Lain</h2>
          <p class="calc-sub">Opsional. Untuk vas, kartu ucapan, atau item bebas — isi nama &amp; harga sendiri.</p>
          <div class="calc-rows" id="cExtraRows"><p class="calc-empty" id="cExtraEmpty">Belum ada item tambahan</p></div>
          <button type="button" class="calc-add" id="cAddExtra">＋ Tambah Item</button>
        </div>

        <div class="box calc-sec">
          <h2>🎀 Packaging</h2>
          <p class="calc-sub">Total biaya untuk masing-masing bahan kemasan.</p>
          <div class="two">
            <div><label for="cCell" style="margin-top:0">🧻 Cellophane</label><div class="rpwrap"><span>Rp</span><input id="cCell" class="calc-money" type="text" inputmode="numeric" value="3.000"></div></div>
            <div><label for="cRibbon" style="margin-top:0">🎗️ Pita</label><div class="rpwrap"><span>Rp</span><input id="cRibbon" class="calc-money" type="text" inputmode="numeric" value="2.000"></div></div>
          </div>
          <div class="two" style="margin-top:10px">
            <div><label for="cLeaf" style="margin-top:0">🍃 Daun</label><div class="rpwrap"><span>Rp</span><input id="cLeaf" class="calc-money" type="text" inputmode="numeric" value="1.000"></div></div>
            <div><label for="cBag" style="margin-top:0">🛍️ Paper Bag</label><div class="rpwrap"><span>Rp</span><input id="cBag" class="calc-money" type="text" inputmode="numeric" value="10.000"></div></div>
          </div>
        </div>

        <div class="box calc-sec">
          <h2>🍫 Snack</h2>
          <p class="calc-sub">Opsional, kosongkan kalau tidak pakai.</p>
          <label for="cSnackName" style="margin-top:0">Nama Snack</label>
          <input id="cSnackName" placeholder="cth: Silverqueen">
          <div class="two" style="margin-top:10px">
            <div><label for="cSnackQty" style="margin-top:0">Jumlah</label><input id="cSnackQty" class="calc-qty" type="number" value="0" inputmode="numeric" data-min="0"></div>
            <div><label for="cSnackPrice" style="margin-top:0">Harga Satuan</label><div class="rpwrap"><span>Rp</span><input id="cSnackPrice" class="calc-money" type="text" inputmode="numeric" value="0"></div></div>
          </div>
        </div>

        <div class="box calc-sec">
          <h2>💵 Slot Uang</h2>
          <p class="calc-sub">Opsional, untuk buket yang berisi uang.</p>
          <select id="cMoney">${CALC_MONEY_OPTIONS.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select>
        </div>

        <div class="box calc-sec">
          <h2>⚙️ Biaya Operasional</h2>
          <div class="two">
            <div><label for="cElectric" style="margin-top:0">⚡ Listrik</label><div class="rpwrap"><span>Rp</span><input id="cElectric" class="calc-money" type="text" inputmode="numeric" value="5.000"></div></div>
            <div><label for="cWorker" style="margin-top:0">🧑‍🔧 Tenaga</label><div class="rpwrap"><span>Rp</span><input id="cWorker" class="calc-money" type="text" inputmode="numeric" value="25.000"></div></div>
          </div>
        </div>

        <div class="box calc-sec">
          <h2>📈 Profit &amp; Pesanan</h2>
          <div class="two">
            <div><label for="cProfit" style="margin-top:0">Persentase Profit (%)</label><input id="cProfit" class="calc-num" type="number" value="30" inputmode="numeric" data-min="0"></div>
            <div><label for="cOrderQty" style="margin-top:0">Jumlah Buket</label><input id="cOrderQty" class="calc-num" type="number" value="1" inputmode="numeric" data-min="1"></div>
          </div>
          <label for="cRound">Pembulatan Harga Jual</label>
          <select id="cRound">
            <option value="0">Tidak dibulatkan</option>
            <option value="500">Ke atas, kelipatan Rp500</option>
            <option value="1000">Ke atas, kelipatan Rp1.000</option>
          </select>
        </div>
      </div>

      <div class="calc-side">
        <div class="box calc-sticky">
          <button type="button" class="btn blk" style="margin-top:0" onclick="calcCalculate()">Hitung Harga Jual</button>
          <div id="calcResult" style="margin-top:16px">
            <p class="mut" style="margin:0;font-size:13px;text-align:center">Isi komponen buket lalu klik <b>Hitung Harga Jual</b> untuk melihat rincian modal &amp; harga jual.</p>
          </div>
        </div>
      </div>
    </div>
  `;

  calcAddFlower(1000, 1);

  const rawDraft = calcStorageGet(CALC_DRAFT_KEY);
  if (rawDraft) {
    try { calcApplyState(JSON.parse(rawDraft)); } catch { /* ignore */ }
  }

  $("cAddFlower").onclick = () => calcAddFlower();
  $("cAddBoneka").onclick = () => calcAddBoneka();
  $("cAddExtra").onclick = () => calcAddExtra();

  $("cFlowerRows").onclick = (e) => {
    if (!e.target.classList.contains("calc-rm")) return;
    const rows = document.querySelectorAll("#cFlowerRows .calc-row");
    if (rows.length <= 1) return toast("Minimal 1 baris bunga.");
    const row = e.target.closest(".calc-row");
    const price = Number(row.querySelector(".c-flower-price").value) || 1000;
    const qty = Number(row.querySelector(".c-flower-qty").value) || 1;
    row.remove();
    calcScheduleSave();
    calcUndoToast("Bunga dihapus", () => calcAddFlower(price, qty));
  };

  $("cBonekaRows").onclick = (e) => {
    if (!e.target.classList.contains("calc-rm")) return;
    const row = e.target.closest(".calc-row");
    const type = Number(row.querySelector(".c-boneka-type").value) || 5000;
    const qty = Number(row.querySelector(".c-boneka-qty").value) || 1;
    row.remove();
    if (!document.querySelector("#cBonekaRows .calc-row")) calcClearBoneka();
    calcScheduleSave();
    calcUndoToast("Boneka dihapus", () => calcAddBoneka(type, qty));
  };

  $("cExtraRows").onclick = (e) => {
    if (!e.target.classList.contains("calc-rm")) return;
    const row = e.target.closest(".calc-row-extra");
    const name = row.querySelector(".c-extra-name").value;
    const price = numVal(row.querySelector(".c-extra-price").value);
    const qty = Number(row.querySelector(".c-extra-qty").value) || 1;
    row.remove();
    if (!document.querySelector("#cExtraRows .calc-row-extra")) calcClearExtra();
    calcScheduleSave();
    calcUndoToast("Item dihapus", () => calcAddExtra(name, price, qty));
  };

  const wrap = $("calcWrap");
  wrap.addEventListener("input", (e) => {
    if (e.target.classList.contains("calc-money")) rpIn(e.target);
    if (e.target.classList.contains("calc-qty") || e.target.classList.contains("calc-num")) {
      const digits = e.target.value.replace(/[^\d]/g, "");
      if (digits !== e.target.value) e.target.value = digits;
    }
    calcScheduleSave();
  });
  wrap.addEventListener("change", calcScheduleSave);
  wrap.addEventListener("focusout", (e) => {
    if (e.target.classList.contains("calc-qty") || e.target.classList.contains("calc-num")) {
      const min = Number(e.target.dataset.min ?? 0);
      let val = parseInt(e.target.value, 10);
      if (isNaN(val) || val < min) val = min;
      e.target.value = val;
      calcScheduleSave();
    }
  });
}

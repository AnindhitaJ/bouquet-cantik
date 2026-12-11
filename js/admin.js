const ST = ["Menunggu pembayaran", "Diproses", "Dikirim", "Selesai", "Batal"]; let f = { active: true };
const fmtN = (n) => (n || n === 0) && n !== "" ? (+n).toLocaleString("id-ID") : "";
const numVal = (s) => +(String(s ?? "").replace(/\D/g, "")) || 0;
const rpIn = (el) => { const n = el.value.replace(/\D/g, ""); el.value = n ? (+n).toLocaleString("id-ID") : ""; };
async function init() {
  const { data } = await db.auth.getSession(); const ok = !!data.session; $("nav").hidden = !ok;
  document.body.classList.toggle("loggedout", !ok);
  if (!ok) { $("app").innerHTML = `<div class="login"><div class="box"><div class="brand2">BOUQUET CANTIK<small>Admin</small></div><p class="mut" style="font-size:13px;margin:0 0 14px">Masuk untuk mengelola produk &amp; pesanan.</p><label for="em" style="margin-top:0">Email</label><input id="em" type="email" autocomplete="username"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')login()"><div class="err" id="err"></div><button class="btn blk" onclick="login()">Masuk</button></div></div>`; return; }
  tab("produk");
}
async function login() { const { error } = await db.auth.signInWithPassword({ email: $("em").value, password: $("pw").value }); error ? $("err").textContent = "Email atau password salah." : init(); }
const tab = (t) => { document.querySelectorAll("#nav a[data-t]").forEach((a) => a.classList.toggle("on", a.dataset.t == t)); return ({ produk, banner, pesanan, laporan, kalkulator, addon, promo, pengaturan })[t](); };
let prodList = [], fOpen = false;
async function produk() {
  const { data: l } = await db.from("products").select().order("created_at", { ascending: false });
  prodList = l || [];
  if (!fOpen) {
    $("app").innerHTML = `<div class="sum" style="margin-bottom:14px"><h1 style="margin:0">Produk (${prodList.length})</h1><button class="btn" style="margin:0" onclick="f={active:true};fOpen=true;produk()">+ Tambah produk</button></div>
    ${prodList.length ? `<div class="box tbox"><table class="tbl"><thead><tr><th>Produk</th><th>Kategori</th><th>Harga</th><th>Status</th><th style="text-align:right">Aksi</th></tr></thead><tbody>${prodList.map((p) => `<tr><td><div class="pcell">${imgs(p)[0] ? `<img class="th3" src="${esc(imgs(p)[0])}" alt="">` : '<div class="th3">💐</div>'}<b>${esc(p.name)}</b></div></td><td>${esc(p.category || "—")}</td><td><span class="price">${rp(p.price)}</span>${p.compare_price > p.price ? ` <s class="was">${rp(p.compare_price)}</s>` : ""}</td><td><span class="st ${p.active ? "st3" : "st4"}">${p.active ? "Tampil" : "Disembunyikan"}</span></td><td><div class="pa" style="justify-content:flex-end"><button class="btn alt sm" onclick="edit('${p.id}')">Ubah</button><button class="btn alt sm" onclick="delP('${p.id}')">Hapus</button></div></td></tr>`).join("")}</tbody></table></div>` : '<div class="box"><p class="mut" style="margin:0">Belum ada produk. Klik <b>+ Tambah produk</b> untuk menambahkan buket pertama.</p></div>'}`;
    return;
  }
  const { data: ad } = await db.from("addons").select().order("name");
  const cats = [...new Set(prodList.map((p) => p.category).filter(Boolean))];
  if (f.id && !f.aids) f.aids = ((await db.from("product_addons").select("addon_id").eq("product_id", f.id)).data || []).map((x) => x.addon_id);
  const ph = imgs(f);
  $("app").innerHTML = `<a class="back" href="#" onclick="fOpen=false;f={active:true};produk();return false">‹ Kembali ke daftar produk</a><h1>${f.id ? "Ubah Produk" : "Tambah Produk"}</h1><div class="box"><div class="pform"><div class="col">
    <label for="pn">Nama buket</label><input id="pn" placeholder="Mis. Golden Sun Bouquet" value="${esc(f.name)}">
    <div class="two"><div><label for="pc">Kategori</label><input id="pc" list="catl" placeholder="Mis. Wisuda, Romantis" value="${esc(f.category)}"><datalist id="catl">${cats.map((c) => `<option value="${esc(c)}">`).join("")}</datalist></div><div><label for="pp">Harga jual</label><div class="rpwrap"><span>Rp</span><input id="pp" type="text" inputmode="numeric" placeholder="150.000" value="${f.price ? fmtN(f.price) : ""}" oninput="rpIn(this)"></div></div></div>
    <label for="pcmp">Harga coret / sebelum diskon (opsional)</label><div class="rpwrap"><span>Rp</span><input id="pcmp" type="text" inputmode="numeric" placeholder="Kosongkan jika tidak diskon" value="${f.compare_price ? fmtN(f.compare_price) : ""}" oninput="rpIn(this)"></div>
    <label for="pd">Deskripsi</label><textarea id="pd" rows="4" placeholder="Ceritakan jenis bunga, ukuran, atau nuansa warna...">${esc(f.description)}</textarea>
  </div><div class="col">
    <label>Foto produk (${ph.length}/6)</label>
    <div class="drop" ondragover="event.preventDefault();this.classList.add('drag')" ondragleave="this.classList.remove('drag')" ondrop="event.preventDefault();this.classList.remove('drag');upload(event.dataTransfer.files)">
      <input id="pf" type="file" accept="image/*" multiple onchange="upload(this.files)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
      <b>Pilih atau tarik foto ke sini</b><span>Maksimal 6 foto · foto pertama jadi foto utama</span>
    </div>
    ${ph.length ? `<div class="thumbs">${ph.map((u, i) => `<div class="thcard"><img src="${esc(u)}" alt="">${i === 0 ? '<span class="tag">Utama</span>' : ""}<div class="tact">${i ? `<button type="button" onclick="fotoUtama(${i})">Utama</button>` : ""}<button type="button" onclick="fotoHapus(${i})">Hapus</button></div></div>`).join("")}</div>` : ""}
    ${(ad || []).length ? `<label>Add-on yang tersedia</label><div class="adgrid">${ad.map((a) => `<label class="adpill"><input type="checkbox" class="pad" value="${a.id}" ${(f.aids || []).includes(a.id) ? "checked" : ""}> ${esc(a.name)} (+${rp(a.price)})</label>`).join("")}</div>` : ""}
    <label class="tgl"><span>Tampil di toko</span><input id="pa" type="checkbox" ${f.active ? "checked" : ""}></label>
  </div></div>
  <p class="mut" id="msg" style="margin:10px 0 0"></p>
  <div class="factions"><button class="btn" id="spb" onclick="saveP()">${f.id ? "Simpan perubahan" : "Tambah produk"}</button><button type="button" class="btn alt" onclick="fOpen=false;f={active:true};produk()">Batal</button></div></div>`;
}
function edit(id) { const p = prodList.find((x) => x.id == id); if (!p) return; f = { ...p }; fOpen = true; produk(); scrollTo(0, 0); }
function keep() { f = { ...f, name: $("pn").value, category: $("pc").value, price: numVal($("pp").value), compare_price: numVal($("pcmp").value) || null, description: $("pd").value, active: $("pa").checked, aids: [...document.querySelectorAll(".pad:checked")].map((x) => x.value) }; }
async function delP(id) { if (await ask("Hapus produk ini permanen?")) { await db.from("products").delete().eq("id", id); toast("Produk dihapus."); produk(); } }
async function toWebp(file, max = 1000) {
  const bm = await createImageBitmap(file), r = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
  c.width = bm.width * r; c.height = bm.height * r; c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, "image/webp", 0.82));
}
const imgs = (p) => p.images?.length ? p.images : (p.image_url ? [p.image_url] : []);
function fotoUtama(i) { keep(); const a = imgs(f); f.images = [a[i], ...a.filter((_, j) => j != i)]; produk(); }
function fotoHapus(i) { keep(); f.images = imgs(f).filter((_, j) => j != i); produk(); }
async function upload(files) {
  if (!files.length) return; keep(); const out = imgs(f).slice(); let err = "";
  try {
    const { data } = await db.auth.getSession();
    for (const file of [...files].slice(0, Math.max(0, 6 - out.length))) {
      $("msg").textContent = "Mengunggah foto " + (out.length + 1) + "…";
      const r = await fetch(CFG.UPLOAD_URL, { method: "PUT", headers: { "Content-Type": "image/webp", Authorization: "Bearer " + data.session.access_token }, body: await toWebp(file) });
      if (!r.ok) throw new Error("HTTP " + r.status + " " + (await r.text()));
      out.push((await r.json()).url);
    }
  } catch (e) { err = "Upload gagal: " + (e.message && e.message != "Failed to fetch" ? e.message : "diblokir browser (CORS) atau Worker tidak terjangkau"); }
  f.images = out; await produk(); if (err) $("msg").textContent = err;
}
async function saveP() {
  keep(); if (!f.name || !f.price) return $("msg").textContent = "Nama dan harga wajib diisi.";
  $("spb").disabled = true;
  const row = { name: f.name, category: f.category, price: f.price, description: f.description, image_url: imgs(f)[0] || null, images: imgs(f), compare_price: f.compare_price > f.price ? f.compare_price : null, active: f.active };
  const { data: sv, error } = f.id ? await db.from("products").update(row).eq("id", f.id).select().single() : await db.from("products").insert(row).select().single();
  if (error) { $("spb").disabled = false; return $("msg").textContent = "Gagal menyimpan."; }
  await db.from("product_addons").delete().eq("product_id", sv.id);
  if ((f.aids || []).length) await db.from("product_addons").insert(f.aids.map((a) => ({ product_id: sv.id, addon_id: a })));
  f = { active: true }; fOpen = false; toast("Produk tersimpan."); produk();
}
let ordAll = [], sf = "Semua", oq = ""; const STC = { "Menunggu pembayaran": 0, Diproses: 1, Dikirim: 2, Selesai: 3, Batal: 4 };
const setSf = (v) => { sf = v; drawOrd(); };
const waOrd = (x) => {
  const ph = String(x.phone).replace(/^0/, "62");
  const m = x.status == "Diproses" ? `Halo kak ${x.name}, pesanan ${x.no} sedang kami proses untuk pengiriman ${x.deliver_on} (${x.deliver_slot}) ke ${x.area}.`
    : x.status == "Dikirim" ? `Halo kak ${x.name}, pesanan ${x.no} sedang dalam perjalanan menuju alamat kakak. Mohon ditunggu ya!`
    : x.status == "Selesai" ? `Halo kak ${x.name}, pesanan ${x.no} sudah selesai. Terima kasih sudah memesan di Bouquet Cantik by Vita!`
    : x.status == "Batal" ? `Halo kak ${x.name}, pesanan ${x.no} berstatus dibatalkan. Hubungi kami jika ada yang ingin ditanyakan.`
    : `Halo kak ${x.name}, terima kasih sudah memesan di Bouquet Cantik by Vita (${x.no}, total ${rp(x.total)}). Silakan kirim bukti transfer jika sudah melakukan pembayaran ya kak.`;
  return `https://wa.me/${ph}?text=${encodeURIComponent(m)}`;
};
async function pesanan() {
  const { data: o } = await db.from("orders").select("*, order_items(*)").is("deleted_at", null).order("created_at", { ascending: false });
  ordAll = o || [];
  $("app").innerHTML = `<h1>Pesanan</h1><input type="search" id="os" placeholder="Cari no. pesanan, nama, atau HP…" value="${esc(oq)}" oninput="oq=this.value;drawOrd()" style="margin-bottom:12px"><div class="chips" id="oc"></div><div id="ol"></div>`;
  drawOrd();
}
function drawOrd() {
  if (!$("ol")) return;
  const all = ordAll, s = oq.trim().toLowerCase();
  const l = all.filter((x) => (sf == "Semua" || x.status == sf) && (!s || (x.no + " " + x.name + " " + x.phone).toLowerCase().includes(s)));
  const n = (st) => st == "Semua" ? all.length : all.filter((x) => x.status == st).length;
  const tm = (d) => new Date(d).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  $("oc").innerHTML = ["Semua", ...ST].map((st) => `<button class="chip${st == sf ? " on" : ""}" onclick="setSf('${st}')">${st}<i>${n(st)}</i></button>`).join("");
  $("ol").innerHTML = l.map((x) => `<div class="box ord"><div class="oh"><div><b>${esc(x.no)}</b> <span class="mut">${tm(x.created_at)}</span></div><span class="st st${STC[x.status] ?? 0}">${esc(x.status)}</span></div>
  <div class="og"><div><span class="lb">Pemesan</span>${esc(x.name)}<br><span class="mut">${esc(x.phone)}</span></div><div><span class="lb">Kirim</span>${esc(x.deliver_on)} · ${esc(x.deliver_slot)}<br><span class="mut">${esc(x.area)}</span></div><div><span class="lb">Alamat</span>${esc(x.address)}</div></div>
  <div class="oi">${(x.order_items || []).map((i) => `<div>${i.qty}× ${esc(i.product_name)}${i.addons?.length ? " + " + esc(i.addons.join(", ")) : ""}</div>`).join("")}</div>${x.card_message ? `<div class="ocard"><b>Kartu ucapan</b><br>${esc(x.card_message).replace(/\n/g, "<br>")}</div>` : ""}
  <div class="of"><b class="price">${rp(x.total)}</b>${x.payment_method ? `<span class="st st4">${esc(x.payment_method)}</span>` : ""}${x.promo_code ? `<span class="mut">Promo ${esc(x.promo_code)}: −${rp(x.discount)}</span>` : ""}<span class="sp"></span><select onchange="setSt('${x.id}',this.value)">${ST.map((st) => `<option ${st == x.status ? "selected" : ""}>${st}</option>`).join("")}</select><a class="btn alt sm" target="_blank" rel="noopener" href="${waOrd(x)}">WhatsApp</a><button class="btn alt sm" onclick="delO('${x.id}')">Hapus</button></div></div>`).join("") || '<p class="mut">Tidak ada pesanan.</p>';
}
async function delO(id) {
  const x = ordAll.find((o) => o.id == id); if (!x) return;
  if (!await ask(`Hapus pesanan ${x.no} a.n. ${x.name} (${rp(x.total)})?\n\nPesanan disembunyikan dari daftar admin dan laporan, namun pembelinya masih bisa melihat keterangan bahwa pesanan telah dihapus.`)) return;
  const y = scrollY, { data, error } = await db.from("orders").update({ deleted_at: new Date().toISOString() }).eq("id", id).select();
  if (error || !data?.length) return toast("Gagal menghapus pesanan.");
  toast(`Pesanan ${x.no} dihapus.`); await pesanan(); scrollTo(0, y);
}
async function setSt(id, s) { const y = scrollY; await db.from("orders").update({ status: s }).eq("id", id); await pesanan(); scrollTo(0, y); }

const tog = async (t, id, v, fn) => { await db.from(t).update({ active: v }).eq("id", id); fn(); };
const rm = async (t, id, fn) => { if (await ask("Hapus item ini?")) { await db.from(t).delete().eq("id", id); toast("Dihapus."); fn(); } };
let adList = [], adEdit = null;
async function addon() {
  const { data: l } = await db.from("addons").select().order("name"); adList = l || [];
  $("app").innerHTML = `<h1>Add-on</h1><div class="box"><div class="two"><div><label for="an" style="margin-top:0">Nama</label><input id="an" placeholder="Cokelat" value="${esc(adEdit?.name || "")}"></div><div><label for="ap" style="margin-top:0">Harga</label><div class="rpwrap"><span>Rp</span><input id="ap" type="text" inputmode="numeric" placeholder="25.000" value="${adEdit ? fmtN(adEdit.price) : ""}" oninput="rpIn(this)"></div></div></div><div class="factions"><button class="btn" onclick="saveA()">${adEdit ? "Simpan perubahan" : "Tambah add-on"}</button>${adEdit ? `<button type="button" class="btn alt" onclick="adEdit=null;addon()">Batal</button>` : ""}</div><p class="mut" style="margin:10px 0 0;font-size:13px">Atur add-on mana yang tersedia di tiap produk lewat menu Produk.</p></div>
    <div class="sech2"><span>Daftar Add-on (${adList.length})</span></div>
    ${adList.length ? `<div class="box alist">${adList.map((a) => `<div class="arow${a.active ? "" : " off"}"><span class="aname">${esc(a.name)} ${a.active ? "" : '<span class="st st4">Nonaktif</span>'}<br><span class="price" style="font-size:13px">${rp(a.price)}</span></span><div class="pa"><button class="btn alt sm" onclick="editA('${a.id}')">Ubah</button><button class="btn alt sm" onclick="tog('addons','${a.id}',${!a.active},addon)">${a.active ? "Nonaktifkan" : "Aktifkan"}</button><button class="btn alt sm" onclick="rm('addons','${a.id}',addon)">Hapus</button></div></div>`).join("")}</div>` : '<p class="mut">Belum ada add-on.</p>'}`;
}
function editA(id) { adEdit = adList.find((x) => x.id == id) || null; addon(); scrollTo(0, 0); }
async function saveA() {
  const name = $("an").value.trim(), price = numVal($("ap").value); if (!name || !price) return toast("Nama dan harga wajib diisi.");
  if (adEdit) { await db.from("addons").update({ name, price }).eq("id", adEdit.id); adEdit = null; }
  else await db.from("addons").insert({ name, price });
  toast("Add-on tersimpan."); addon();
}
let prList = [], prEdit = null;
async function promo() {
  const { data: l } = await db.from("promos").select().order("code"); prList = l || [];
  $("app").innerHTML = `<h1>Promo</h1><div class="box"><label for="kc" style="margin-top:0">Kode</label><input id="kc" placeholder="HEMAT10" value="${esc(prEdit?.code || "")}"><div class="two"><div><label for="kk">Jenis</label><select id="kk"><option value="percent"${prEdit?.kind == "percent" ? " selected" : ""}>Persen (%)</option><option value="amount"${prEdit?.kind == "amount" ? " selected" : ""}>Nominal (Rp)</option></select></div><div><label for="kv">Nilai</label><input id="kv" type="number" value="${prEdit?.value || ""}"></div></div>
  <div class="two"><div><label for="km">Min. belanja</label><div class="rpwrap"><span>Rp</span><input id="km" type="text" inputmode="numeric" value="${prEdit ? fmtN(prEdit.min_order) : "0"}" oninput="rpIn(this)"></div></div><div><label for="kq">Kuota (kosong = bebas)</label><input id="kq" type="number" value="${prEdit?.quota ?? ""}"></div></div>
  <div class="two"><div><label for="ks">Mulai</label><input id="ks" type="date" value="${esc(prEdit?.starts_on || "")}"></div><div><label for="ke">Berakhir</label><input id="ke" type="date" value="${esc(prEdit?.ends_on || "")}"></div></div><p class="mut" id="pm"></p><div class="factions"><button class="btn" onclick="saveK()">${prEdit ? "Simpan perubahan" : "Tambah promo"}</button>${prEdit ? `<button type="button" class="btn alt" onclick="prEdit=null;promo()">Batal</button>` : ""}</div></div>
    <div class="sech2"><span>Daftar Promo (${prList.length})</span></div>
    ${prList.length ? `<div class="box alist">${prList.map((k) => `<div class="arow${k.active ? "" : " off"}"><span class="aname">${esc(k.code)} ${k.active ? "" : '<span class="st st4">Nonaktif</span>'}<br><span class="mut" style="font-weight:400;font-size:13px">${k.kind == "percent" ? k.value + "%" : rp(k.value)} · min ${rp(k.min_order)} · dipakai ${k.used}${k.quota != null ? "/" + k.quota : ""}${k.ends_on ? " · s.d. " + esc(k.ends_on) : ""}</span></span><div class="pa"><button class="btn alt sm" onclick="editK('${k.id}')">Ubah</button><button class="btn alt sm" onclick="tog('promos','${k.id}',${!k.active},promo)">${k.active ? "Nonaktifkan" : "Aktifkan"}</button><button class="btn alt sm" onclick="rm('promos','${k.id}',promo)">Hapus</button></div></div>`).join("")}</div>` : '<p class="mut">Belum ada promo.</p>'}`;
}
function editK(id) { prEdit = prList.find((x) => x.id == id) || null; promo(); scrollTo(0, 0); }
async function saveK() {
  const v = (i) => $(i).value.trim(); if (!v("kc") || !+v("kv")) return $("pm").textContent = "Kode dan nilai wajib diisi.";
  const row = { code: v("kc").toUpperCase(), kind: v("kk"), value: +v("kv"), min_order: numVal(v("km")), quota: v("kq") ? +v("kq") : null, starts_on: v("ks") || null, ends_on: v("ke") || null };
  const { error } = prEdit ? await db.from("promos").update(row).eq("id", prEdit.id) : await db.from("promos").insert(row);
  if (error) return $("pm").textContent = "Gagal (kode mungkin sudah ada).";
  prEdit = null; toast("Promo tersimpan."); promo();
}
let setQris = null;
async function qrisUp(file) {
  if (!file) return;
  toast("Mengunggah QRIS…");
  try {
    const { data } = await db.auth.getSession();
    const r = await fetch(CFG.UPLOAD_URL, { method: "PUT", headers: { "Content-Type": "image/webp", Authorization: "Bearer " + data.session.access_token }, body: await toWebp(file, 1000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    setQris = (await r.json()).url;
    await db.from("settings").update({ qris_url: setQris }).eq("id", 1);
    toast("QRIS tersimpan."); pengaturan();
  } catch { toast("Gagal mengunggah QRIS."); }
}
async function qrisDel() { setQris = null; await db.from("settings").update({ qris_url: null }).eq("id", 1); toast("QRIS dihapus."); pengaturan(); }
async function pengaturan() {
  const [{ data: s }, { data: a }] = await Promise.all([db.from("settings").select().single(), db.from("areas").select().order("name")]);
  setQris = s.qris_url || null;
  $("app").innerHTML = `<h1>Pengaturan</h1><div class="box"><div class="two"><div><label for="sn" style="margin-top:0">Nama toko</label><input id="sn" value="${esc(s.store_name)}"></div><div><label for="sw" style="margin-top:0">Nomor WhatsApp (62812…)</label><input id="sw" value="${esc(s.whatsapp)}"></div></div>
    <label for="sb">Info rekening</label><textarea id="sb" rows="2">${esc(s.bank_info)}</textarea>
    <label>QRIS Statis (opsional)</label>
    ${setQris ? `<div style="display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-top:6px"><img class="qris" src="${esc(setQris)}" alt="QRIS" style="margin:0;max-width:160px"><div class="pa"><button type="button" class="btn alt sm" onclick="qrisDel()">Hapus QRIS</button></div></div>` : `<div class="drop" ondragover="event.preventDefault();this.classList.add('drag')" ondragleave="this.classList.remove('drag')" ondrop="event.preventDefault();this.classList.remove('drag');qrisUp(event.dataTransfer.files[0])"><input type="file" accept="image/*" onchange="qrisUp(this.files[0])"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><b>Upload gambar QRIS</b><span>Jika diisi, pembeli bisa memilih bayar via QRIS saat checkout</span></div>`}
    <div class="factions"><button class="btn" onclick="saveS()">Simpan</button><span class="mut" id="sm"></span></div></div>
    <div class="sech2"><span>Area &amp; Ongkir (${(a || []).length})</span><span class="mut" id="am" style="font-size:13px;font-weight:500"></span></div>
    <div class="box alist">${(a || []).map((r) => `<div class="arow${r.active ? "" : " off"}"><span class="aname">${esc(r.name)}${r.active ? "" : ' <span class="st st4">Nonaktif</span>'}</span><div class="rpwrap"><span>Rp</span><input type="text" inputmode="numeric" value="${fmtN(r.fee)}" oninput="rpIn(this)" onchange="saveFee(this)" data-n="${esc(r.name)}"></div><button class="btn alt sm" onclick="togArea(this.dataset.n,${!r.active})" data-n="${esc(r.name)}">${r.active ? "Nonaktifkan" : "Aktifkan"}</button></div>`).join("")}</div>
    <div class="box"><div class="two"><div><label for="nan" style="margin-top:0">Area baru</label><input id="nan" placeholder="Mis. Bekasi"></div><div><label for="naf" style="margin-top:0">Ongkir</label><div class="rpwrap"><span>Rp</span><input id="naf" type="text" inputmode="numeric" placeholder="20.000" oninput="rpIn(this)"></div></div></div><div class="factions"><button class="btn" onclick="addArea()">Tambah area</button></div></div>`;
}
async function saveFee(el) { const { error } = await db.from("areas").update({ fee: numVal(el.value) }).eq("name", el.dataset.n); toast(error ? "Gagal menyimpan ongkir." : `Ongkir ${el.dataset.n} tersimpan.`); }
async function saveS() { const { error } = await db.from("settings").update({ store_name: $("sn").value, whatsapp: $("sw").value.replace(/\D/g, ""), bank_info: $("sb").value, qris_url: setQris }).eq("id", 1); toast(error ? "Gagal menyimpan." : "Pengaturan tersimpan."); }
async function togArea(n, v) { await db.from("areas").update({ active: v }).eq("name", n); pengaturan(); }
async function addArea() { if (!$("nan").value.trim()) return; await db.from("areas").insert({ name: $("nan").value.trim(), fee: numVal($("naf").value) }); pengaturan(); }
let rg = 7, allO = [];
const wibDate = (d) => new Date(new Date(d).getTime() + 7 * 36e5).toISOString().slice(0, 10);
async function laporan() {
  const { data: o } = await db.from("orders").select("*, order_items(*)").is("deleted_at", null).order("created_at", { ascending: false }); allO = o || [];
  const from = rg ? Date.now() - rg * 864e5 : 0, l = allO.filter((x) => ["Diproses", "Dikirim", "Selesai"].includes(x.status) && new Date(x.created_at) >= from), tot = l.reduce((s, x) => s + x.total, 0), by = {}, top = {};
  l.forEach((x) => { const d = wibDate(x.created_at); by[d] = (by[d] || 0) + x.total; (x.order_items || []).forEach((i) => { top[i.product_name] ||= { q: 0, r: 0 }; top[i.product_name].q += i.qty; top[i.product_name].r += i.unit_price * i.qty; }); });
  const days = [...Array(7)].map((_, i) => new Date(Date.now() + 7 * 36e5 - (6 - i) * 864e5).toISOString().slice(0, 10)), mx = Math.max(1, ...days.map((d) => by[d] || 0)), tp = Object.keys(top).sort((a, b) => top[b].q - top[a].q).slice(0, 5);
  $("app").innerHTML = `<div class="sum" style="margin-bottom:14px"><h1 style="margin:0">Laporan</h1><select style="width:auto" onchange="rg=+this.value;laporan()"><option value="7" ${rg == 7 ? "selected" : ""}>7 hari</option><option value="30" ${rg == 30 ? "selected" : ""}>30 hari</option><option value="0" ${!rg ? "selected" : ""}>Semua</option></select></div>
  <div class="kpis"><div class="box kpi"><span class="mut" style="font-size:13px">Total Omzet</span><b>${rp(tot)}</b></div><div class="box kpi"><span class="mut" style="font-size:13px">Total Pesanan</span><b>${l.length}</b></div></div>
  <div class="box"><b>Omzet 7 hari terakhir</b><div class="chart">${days.map((d) => `<div class="cbar" title="${d}: ${rp(by[d] || 0)}"><div style="height:${Math.round((by[d] || 0) / mx * 105)}px"></div><span>${d.slice(8)}</span></div>`).join("")}</div></div>
  <div class="sech2"><span>Buket Terlaris</span></div>
  <div class="box alist">${tp.map((n, i) => `<div class="arow"><span class="aname">${i + 1}. ${esc(n)}</span><span class="mut" style="font-size:13px">${top[n].q} pcs</span><b class="price">${rp(top[n].r)}</b></div>`).join("") || '<div class="arow"><span class="mut">Belum ada data.</span></div>'}</div><p class="mut" style="font-size:13px">Omzet dihitung dari pesanan berstatus Diproses, Dikirim, atau Selesai.</p><button class="btn" onclick="csv()">Unduh CSV</button>`;
}
function csv() {
  const q = (x) => '"' + String(x ?? "").replace(/"/g, '""') + '"', from = rg ? Date.now() - rg * 864e5 : 0;
  const rows = allO.filter((o) => new Date(o.created_at) >= from);
  const r = ["No,Tanggal,Nama,HP,Area,Item,Total,Status"].concat(rows.map((o) => [o.no, wibDate(o.created_at), o.name, o.phone, o.area, (o.order_items || []).map((i) => i.qty + "x " + i.product_name).join("; "), o.total, o.status].map(q).join(",")));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF" + r.join("\n")], { type: "text/csv;charset=utf-8" })); a.download = "laporan-bouquet-cantik.csv"; a.click();
}
let bf = { src: "upload" }, bnl = [], pdl = [];
const bKeep = () => { if ($("bt")) { bf.title = $("bt").value; bf.subtitle = $("bs").value; } if ($("bl")) bf.product_id = $("bl").value || null; };
const bSrc = (v) => { bKeep(); bf = { ...bf, src: v, image_url: null, product_id: null }; banner(); };
function bPick(id) { bKeep(); const p = pdl.find((x) => x.id == id); bf.product_id = id || null; bf.image_url = p ? imgs(p)[0] || null : null; if (p && !bf.title) bf.title = p.name; banner(); }
async function bUp(file) {
  if (!file) return; bKeep(); $("bm").textContent = "Mengunggah banner…";
  try {
    const { data } = await db.auth.getSession();
    const r = await fetch(CFG.UPLOAD_URL, { method: "PUT", headers: { "Content-Type": "image/webp", Authorization: "Bearer " + data.session.access_token }, body: await toWebp(file, 1600) });
    if (!r.ok) throw new Error("HTTP " + r.status + " " + (await r.text()));
    bf.image_url = (await r.json()).url; await banner();
  } catch (e) { $("bm").textContent = "Upload gagal: " + (e.message && e.message != "Failed to fetch" ? e.message : "diblokir browser (CORS) atau Worker tidak terjangkau"); }
}
async function banner() {
  const [{ data: l, error }, { data: ps }] = await Promise.all([db.from("banners").select().order("sort_order").order("created_at", { ascending: false }), db.from("products").select("id,name,image_url,images").order("name")]);
  if (error) { $("app").innerHTML = '<h1>Banner</h1><div class="err">Tabel banner belum ada. Jalankan schema.sql di SQL Editor Supabase.</div>'; return; }
  bnl = l || []; pdl = ps || [];
  const opt = (sel) => pdl.map((p) => `<option value="${p.id}"${p.id == sel ? " selected" : ""}>${esc(p.name)}</option>`).join("");
  const pv = bf.image_url ? `<img class="bprev" src="${esc(bf.image_url)}" alt="">` : "";
  $("app").innerHTML = `<h1>Banner</h1><div class="box"><div class="chips">${[["upload", "Upload gambar"], ["product", "Ambil dari produk"]].map(([v, t]) => `<button class="chip${bf.src == v ? " on" : ""}" onclick="bSrc('${v}')">${t}</button>`).join("")}</div>
  <div class="pform"><div class="col">
    ${bf.src == "upload" ? `<label for="bl">Tautkan ke produk (opsional)</label><select id="bl"><option value="">Tanpa tautan</option>${opt(bf.product_id)}</select>` : `<label for="bp">Pilih produk</label><select id="bp" onchange="bPick(this.value)"><option value="">Pilih produk…</option>${opt(bf.product_id)}</select><p class="mut" style="font-size:12px;margin:6px 0 0">Foto utama produk dipakai sebagai banner dan mengarah ke halaman produknya.</p>`}
    <label for="bt">Judul (opsional)</label><input id="bt" placeholder="Mis. Promo Wisuda Spesial" value="${esc(bf.title)}">
    <label for="bs">Teks kecil (opsional)</label><input id="bs" placeholder="Mis. Diskon 10% hingga akhir bulan" value="${esc(bf.subtitle)}">
  </div><div class="col">
    ${bf.src == "upload" ? `<label>Gambar banner</label><div class="drop" ondragover="event.preventDefault();this.classList.add('drag')" ondragleave="this.classList.remove('drag')" ondrop="event.preventDefault();this.classList.remove('drag');bUp(event.dataTransfer.files[0])"><input id="bi" type="file" accept="image/*" onchange="bUp(this.files[0])"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><b>Pilih atau tarik gambar ke sini</b><span>Disarankan 1600×600 px · bagian penting di tengah</span></div>${pv}` : `<label>Preview banner</label>${pv || '<div class="drop" style="cursor:default;opacity:.7"><b>Belum ada foto</b><span>Pilih produk di sebelah kiri</span></div>'}`}
  </div></div>
  <p class="mut" id="bm" style="margin:10px 0 0"></p>
  <div class="factions"><button class="btn" id="sbb" onclick="saveB()">Tambah banner</button></div></div>
  <div class="sech2"><span>Daftar Banner (${bnl.length})</span></div>
  ${bnl.map((b, i) => `<div class="box bl"><img class="bth" src="${esc(b.image_url)}" alt=""><div class="pi"><b>${esc(b.title || "(tanpa judul)")}</b>${b.active ? "" : ' <span class="st st4">Nonaktif</span>'}<div class="mut">${esc(b.subtitle || "")}</div><div class="mut">${b.product_id ? "Menuju: " + esc(pdl.find((p) => p.id == b.product_id)?.name || "produk") : "Tanpa tautan"}</div></div><div class="pa"><button class="btn alt sm" ${i ? "" : "disabled"} onclick="moveB(${i},-1)" aria-label="Naik">▲</button><button class="btn alt sm" ${i < bnl.length - 1 ? "" : "disabled"} onclick="moveB(${i},1)" aria-label="Turun">▼</button><button class="btn alt sm" onclick="tog('banners','${b.id}',${!b.active},banner)">${b.active ? "Nonaktifkan" : "Aktifkan"}</button><button class="btn alt sm" onclick="rm('banners','${b.id}',banner)">Hapus</button></div></div>`).join("") || '<p class="mut">Belum ada banner.</p>'}`;
}
async function saveB() {
  bKeep(); if (!bf.image_url) return $("bm").textContent = "Pilih gambar atau produk dulu.";
  $("sbb").disabled = true;
  const { error } = await db.from("banners").insert({ image_url: bf.image_url, title: bf.title || null, subtitle: bf.subtitle || null, product_id: bf.product_id || null, sort_order: bnl.length });
  if (error) { $("sbb").disabled = false; return $("bm").textContent = "Gagal menyimpan banner."; }
  bf = { src: bf.src }; toast("Banner tersimpan."); banner();
}
async function moveB(i, d) { const a = [...bnl], j = i + d; [a[i], a[j]] = [a[j], a[i]]; await Promise.all(a.map((b, k) => db.from("banners").update({ sort_order: k }).eq("id", b.id))); banner(); }
init();

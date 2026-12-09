const db = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { db: { schema: "bouquet" } });
const $ = (i) => document.getElementById(i);
const rp = (n) => "Rp" + (n || 0).toLocaleString("id-ID");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const imgTag = (p) => p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">` : '<div class="ph">💐</div>';
let toastT = null;
function toast(m) {
  let el = $("toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; document.body.appendChild(el); }
  el.textContent = m; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2600);
}
function ask(m, okText = "Ya, hapus", cancelText = "Batal") {
  return new Promise((res) => {
    const bg = document.createElement("div"); bg.className = "dlg-bg"; bg.setAttribute("role", "dialog"); bg.setAttribute("aria-modal", "true");
    bg.innerHTML = `<div class="dlg"><p>${esc(m).replace(/\n/g, "<br>")}</p><div class="dlg-a">${cancelText ? `<button type="button" class="btn alt sm" id="dc">${esc(cancelText)}</button>` : ""}<button type="button" class="btn sm" id="do">${esc(okText)}</button></div></div>`;
    const done = (v) => { bg.remove(); removeEventListener("keydown", kd); res(v); };
    const kd = (e) => { if (e.key === "Escape") done(false); };
    bg.onclick = (e) => { if (e.target === bg) done(false); };
    if (cancelText) bg.querySelector("#dc").onclick = () => done(false);
    bg.querySelector("#do").onclick = () => done(true);
    addEventListener("keydown", kd); document.body.appendChild(bg); bg.querySelector("#do").focus();
  });
}

// v3: food log — protein + kcal rings, quick-add common Thai foods, weekly adjust.
import { S, today, addDays, thDate, logBody, saveSettings } from '../store.js';
import { h, icon, sheet, toast, $, $$ } from '../ui.js';
import { ring } from '../charts.js';
import { targets, foodOf, totals, weeklyCheck, FOODS, GOALS } from '../nutrition.js';
import { bodySheet } from './measure.js';

const r0 = (v) => Math.round(v);

// small card for the Today screen
export function foodCard() {
  const t = targets(), tot = totals(foodOf());
  if (!t) return `<section class="card"><div class="row between"><h3>อาหารวันนี้</h3><a href="#/food" class="small">เปิด ›</a></div><p class="mute small">บันทึกน้ำหนักก่อน แอปถึงคำนวณเป้าโปรตีน/แคลอรี่ให้ได้</p></section>`;
  return `<a class="card foodcard" href="#/food"><div class="row between"><h3>อาหารวันนี้</h3><span class="small">บันทึก ›</span></div>
    <div class="row gap center">
      <div class="ringbox">${ring(tot.p / t.protein, { size: 74, color: 'var(--good)', label: `${r0(tot.p)}` })}<span class="mute tiny">โปรตีน / ${t.protein} ก.</span></div>
      <div class="ringbox">${ring(tot.k / t.kcal, { size: 74, color: tot.k > t.kcal * 1.05 ? 'var(--bad)' : 'var(--acc)', label: `${r0(tot.k)}` })}<span class="mute tiny">kcal / ${t.kcal}</span></div>
      <div class="grow small">${tot.p >= t.protein ? '<b class="good">โปรตีนครบแล้ว ✓</b>' : `ขาดโปรตีนอีก <b>${r0(t.protein - tot.p)} ก.</b>`}<br><span class="mute">${tot.k <= t.kcal ? `เหลือ ${r0(t.kcal - tot.k)} kcal` : `เกิน ${r0(tot.k - t.kcal)} kcal`}</span></div>
    </div></a>`;
}

export function renderFood(root, dateArg) {
  let date = dateArg || today();
  const draw = () => {
    const t = targets(), list = foodOf(date), tot = totals(list), wk = weeklyCheck();
    root.innerHTML = `
    <header class="top sticky"><a href="#/today" class="icon-btn">${icon('back')}</a><div class="grow"><div class="mute small">อาหาร</div><h2>${date === today() ? 'วันนี้' : thDate(date, true)}</h2></div>
      <div class="row gap"><button class="icon-btn" id="prev">‹</button><button class="icon-btn" id="next" ${date >= today() ? 'disabled' : ''}>›</button></div></header>
    <div class="pad">
      ${t ? `<section class="card"><div class="row gap center around">
          <div class="ringbox">${ring(tot.p / t.protein, { size: 96, stroke: 9, color: 'var(--good)', label: `${r0(tot.p)}` })}<span class="small">โปรตีน <span class="mute">/ ${t.protein} ก.</span></span></div>
          <div class="ringbox">${ring(tot.k / t.kcal, { size: 96, stroke: 9, color: tot.k > t.kcal * 1.05 ? 'var(--bad)' : 'var(--acc)', label: `${r0(tot.k)}` })}<span class="small">แคลอรี่ <span class="mute">/ ${t.kcal}</span></span></div>
        </div>
        <p class="center small">${tot.p >= t.protein ? '<b class="good">โปรตีนครบแล้ว ✓</b>' : `ขาดโปรตีนอีก <b>${r0(t.protein - tot.p)} ก.</b>`} · ${tot.k <= t.kcal ? `เหลือ <b>${r0(t.kcal - tot.k)}</b> kcal` : `<b class="bad">เกิน ${r0(tot.k - t.kcal)}</b> kcal`}</p></section>`
      : `<div class="banner info small">ยังไม่มีน้ำหนักตัว — <button class="lnk" id="needw">บันทึกน้ำหนัก</button> แล้วแอปจะคำนวณเป้าให้</div>`}

      <button class="btn big" id="add">${icon('plus', 'inline')} เพิ่มอาหาร</button>
      <section class="card"><h3>กินไปแล้ว</h3>
        ${list.length ? `<div class="list">${list.map((f, i) => `<div class="li food"><span class="grow"><b>${h(f.n)}</b><span class="mute small"> · ${r0(f.p * (f.q || 1))} ก. · ${r0(f.k * (f.q || 1))} kcal</span></span>
          <span class="qty"><button data-q="${i}" data-d="-0.5">−</button><b class="mono">×${f.q || 1}</b><button data-q="${i}" data-d="0.5">+</button></span></div>`).join('')}</div>` : '<div class="empty">ยังไม่ได้บันทึก — กินอะไรก็กดเพิ่ม ไม่ต้องเป๊ะ</div>'}
      </section>

      <section class="card"><h3>เช็กรายสัปดาห์</h3>${weekHtml(wk)}</section>

      ${t ? `<section class="card"><div class="row between"><h3>เป้าของคุณ</h3><a href="#/settings" class="small">ตั้งค่า ›</a></div>
        <div class="stats3 flat"><div class="stat"><b>${t.kcal}</b><span>kcal/วัน</span></div><div class="stat"><b>${t.protein}</b><span>โปรตีน ก.</span></div><div class="stat"><b>${t.carbs}/${t.fat}</b><span>คาร์บ/ไขมัน ก.</span></div></div>
        <p class="mute small">เป้าหมาย: <b>${h(t.goal.th)}</b> — ${h(t.goal.note)} · คำนวณจาก ${t.w.toFixed(1)} kg${t.bf ? `, ไขมัน ${t.bf.v}% (${t.bf.src === 'inbody' ? 'InBody' : 'สายวัด'})` : ''} · เผาผลาญทั้งวัน ~${t.tdee} kcal${S.settings.kcalAdjust ? ` · ปรับแล้ว ${S.settings.kcalAdjust > 0 ? '+' : ''}${S.settings.kcalAdjust}` : ''}</p>
        ${t.missing === 'height' ? '<p class="small warnc">ใส่ส่วนสูงในตั้งค่า ตัวเลขจะแม่นขึ้น</p>' : ''}
        <p class="mute tiny">ตัวเลขทั้งหมดเป็นค่าประมาณ — สิ่งที่แม่นกว่าคือ “น้ำหนักเฉลี่ยเปลี่ยนไปเท่าไหร่” แอปจะใช้ข้อนั้นปรับเป้าให้ทุกสัปดาห์</p></section>` : ''}
    </div>`;
    $('#prev', root).onclick = () => { date = addDays(date, -1); draw(); };
    $('#next', root).onclick = () => { if (date < today()) { date = addDays(date, 1); draw(); } };
    $('#add', root).onclick = () => addSheet(date, draw);
    const nw = $('#needw', root); if (nw) nw.onclick = () => bodySheet();
    const ap = $('#apply', root); if (ap) ap.onclick = async () => { await saveSettings({ kcalAdjust: (+S.settings.kcalAdjust || 0) + wk.delta }); toast('ปรับเป้าแล้ว'); draw(); };
    $$('[data-q]', root).forEach((b) => (b.onclick = async () => {
      const l = foodOf(date).map((x) => ({ ...x })), i = +b.dataset.q;
      l[i].q = Math.round(((l[i].q || 1) + +b.dataset.d) * 10) / 10;
      if (l[i].q <= 0) l.splice(i, 1);
      await logBody({ date, food: l }); draw();
    }));
  };
  draw();
}

function weekHtml(wk) {
  const eat = wk.logged ? `<p class="small">7 วันล่าสุด บันทึก ${wk.logged} วัน · เฉลี่ย <b>${wk.avgK}</b> kcal · โปรตีน <b>${wk.avgP}</b> ก./วัน</p>` : '';
  if (!wk.ready) return `${eat}<p class="mute small">ชั่งน้ำหนักให้ได้ 2 สัปดาห์ (อย่างน้อยสัปดาห์ละ 3–4 วัน) แล้วแอปจะเทียบค่าเฉลี่ยและบอกว่าควรกินเพิ่มหรือลด</p>`;
  const msg = { ok: '<b class="good">กำลังดี ✓</b> ทำแบบนี้ต่อ', slow: '<b class="warnc">ลดช้ากว่าเป้า</b> — แนะนำลด 150 kcal/วัน', fast: '<b class="warnc">ลดเร็วเกินไป</b> เสี่ยงเสียกล้าม — แนะนำเพิ่ม 150 kcal/วัน' }[wk.advice];
  return `${eat}<p class="small">น้ำหนักเฉลี่ย ${wk.prev.toFixed(1)} → <b>${wk.now.toFixed(1)}</b> kg (${wk.rate > 0 ? '+' : ''}${wk.rate.toFixed(2)}% ต่อสัปดาห์)</p><p class="small">${msg}</p>
    ${wk.delta ? `<button class="btn ghost mini" id="apply">ปรับเป้า ${wk.delta > 0 ? '+' : ''}${wk.delta} kcal</button>` : ''}
    <p class="mute tiny">ถ้าโปรตีนไม่ถึงเป้าเกือบทุกวัน แก้ข้อนั้นก่อนปรับแคลอรี่</p>`;
}

function addSheet(date, done) {
  const mine = S.settings.customFoods || [];
  const recent = []; for (let i = S.body.length - 1; i >= 0 && recent.length < 8; i--) for (const f of S.body[i].food || []) if (!recent.some((r) => r.n === f.n)) recent.push(f);
  const row = (f) => `<button class="pk-row" data-f='${h(JSON.stringify({ n: f.n, p: f.p, k: f.k }))}'><span class="grow"><b>${h(f.n)}</b><span class="mute small">โปรตีน ${f.p} ก. · ${f.k} kcal</span></span>${icon('plus', 'inline')}</button>`;
  const all = [...(mine.length ? [['ของฉัน', mine]] : []), ...FOODS.map(([g, xs]) => [g, xs.map(([n, p, k]) => ({ n, p, k }))])];
  sheet(`<h3>เพิ่มอาหาร</h3>
    <input class="search" id="fq" type="search" placeholder="ค้นหา เช่น ไก่, ข้าว, เวย์">
    <div id="flist" class="pk-list"></div>
    <details class="howto" id="own"><summary>＋ กรอกเอง (ไม่มีในรายการ)</summary>
      <label class="field"><span>ชื่อ</span><input id="fn" placeholder="เช่น ข้าวกล่องร้านประจำ"></label>
      <div class="grid2"><label class="field"><span>โปรตีน (ก.)</span><input id="fp" type="number" inputmode="decimal"></label><label class="field"><span>แคลอรี่ (kcal)</span><input id="fk" type="number" inputmode="decimal"></label></div>
      <label class="toggle"><input type="checkbox" id="fsave" checked><span>เก็บไว้ในรายการของฉัน</span></label>
      <p class="mute tiny">ไม่รู้ค่าเป๊ะ ใส่ประมาณได้ — ดูฉลากโภชนาการ หรือเทียบกับเมนูใกล้เคียงในรายการ</p>
      <button class="btn wide" id="fadd">เพิ่ม</button></details>`, {
    cls: 'tall',
    onOpen: (el, close) => {
      const list = el.querySelector('#flist');
      const draw = (q = '') => {
        q = q.trim().toLowerCase();
        list.innerHTML = q ? all.flatMap(([, xs]) => xs).filter((f) => f.n.toLowerCase().includes(q)).map(row).join('') || '<div class="empty">ไม่เจอ — กรอกเองด้านล่าง</div>'
          : (recent.length ? `<div class="pk-group">ล่าสุด</div>${recent.map(row).join('')}` : '') + all.map(([g, xs]) => `<div class="pk-group">${h(g)}</div>${xs.map(row).join('')}`).join('');
      };
      draw();
      el.querySelector('#fq').oninput = (e) => draw(e.target.value);
      const add = async (f) => { await logBody({ date, food: [...foodOf(date).map((x) => ({ ...x })), { ...f, q: 1 }] }); toast(`เพิ่ม ${f.n}`); done(); };
      list.addEventListener('click', async (e) => { const b = e.target.closest('[data-f]'); if (!b) return; await add(JSON.parse(b.dataset.f)); close(); });
      el.querySelector('#fadd').onclick = async () => {
        const n = el.querySelector('#fn').value.trim(), p = +el.querySelector('#fp').value || 0, k = +el.querySelector('#fk').value || 0;
        if (!n || (!p && !k)) return toast('ใส่ชื่อ + โปรตีนหรือแคลอรี่');
        if (el.querySelector('#fsave').checked && !mine.some((x) => x.n === n)) await saveSettings({ customFoods: [...mine, { n, p, k }] });
        await add({ n, p, k }); close();
      };
    },
  });
}

// Exercise picker (search the whole library, any body part) + "create my own exercise" form.
// Used by: swap in workout, add exercise in workout, empty "choose my own" session, retag in history.
import { S, allExercises, ex, saveCustomEx, getPhoto } from '../store.js';
import { MUSCLES } from '../three/rig.js';
import { GROUPS, EQ_TH, EXERCISES } from '../../data/exercises.js';
import { bodyIcon } from '../bodymap.js';
import { h, icon, sheet, toast, $, $$ } from '../ui.js';

const groupOf = (e) => e.eq === 'cardio' ? 'cardio' : (Object.entries(GROUPS).find(([, g]) => e.primary.some((m) => g.muscles.includes(m))) || ['other'])[0];
const GROUP_ORDER = [...Object.keys(GROUPS), 'cardio', 'other'];
const GROUP_TH = { ...Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, g.th])), cardio: 'คาร์ดิโอ', other: 'อื่นๆ' };

const row = (e, extra = '') => `<button class="pk-row" data-id="${e.id}">${bodyIcon(e.primary, e.secondary, 40)}
  <span class="grow"><b>${h(e.name)}</b>${e.user ? ' <i class="mtag mine">ของฉัน</i>' : ''}<span class="mute small">${h(e.th)} · ${EQ_TH[e.eq] || ''}${extra}</span></span>${icon('plus', 'inline')}</button>`;

/**
 * openPicker({ title, hint, current, suggested, onPick(id), exclude })
 * current: exercise id being swapped (its muscles go to the "same muscle" section)
 */
export function openPicker({ title = 'เลือกท่า', hint = '', current = null, suggested = [], exclude = [], footer = '', onPick }) {
  let q = '', gf = 'all', ef = 'all';
  const cur = current ? ex(current) : null;
  const skip = new Set([current, ...exclude].filter(Boolean));

  const list = (el) => {
    const all = allExercises().filter((e) => !skip.has(e.id));
    const filtering = q || gf !== 'all' || ef !== 'all';
    const match = (e) =>
      (gf === 'all' || groupOf(e) === gf || (GROUPS[gf] && e.eq !== 'cardio' && e.primary.some((m) => GROUPS[gf].muscles.includes(m)))) &&
      (ef === 'all' || e.eq === ef) &&
      (!q || (e.name + ' ' + e.th + ' ' + [...e.primary, ...e.secondary].map((m) => (MUSCLES[m] ? MUSCLES[m].th : '')).join(' ') + ' ' + (EQ_TH[e.eq] || '')).toLowerCase().includes(q.toLowerCase()));
    let html = '';
    if (!filtering) {
      const sug = [...new Set(suggested)].filter((id) => !skip.has(id)).map(ex);
      if (sug.length) html += `<h4>ท่าทดแทน</h4>${sug.map((e) => row(e)).join('')}`;
      if (cur && cur.primary.length) {
        const same = all.filter((e) => !suggested.includes(e.id) && e.primary.some((m) => cur.primary.includes(m)));
        if (same.length) html += `<h4>กล้ามเดียวกัน (${cur.primary.map((m) => MUSCLES[m] ? MUSCLES[m].th : m).join(' · ')})</h4>${same.map((e) => row(e)).join('')}`;
      }
      const mine = all.filter((e) => e.user);
      if (mine.length) html += `<h4>ท่าที่สร้างเอง</h4>${mine.map((e) => row(e)).join('')}`;
      html += `<h4>ทุกท่า — เปลี่ยนเป็นส่วนไหนก็ได้</h4>`;
      for (const g of GROUP_ORDER) {
        const xs = all.filter((e) => !e.user && groupOf(e) === g); if (!xs.length) continue;
        html += `<div class="pk-group">${GROUP_TH[g]}</div>${xs.map((e) => row(e)).join('')}`;
      }
    } else {
      const xs = all.filter(match);
      html = xs.length ? xs.map((e) => row(e)).join('') : `<div class="empty">ไม่พบท่า${q ? ` “${h(q)}”` : ''}</div>`;
    }
    html += `<button class="btn ghost wide" data-create>${icon('plus', 'inline')} ไม่เจอเครื่องนี้? สร้างท่าใหม่${q ? ` “${h(q)}”` : ''}</button>`;
    el.innerHTML = html;
  };

  sheet(`<h3>${h(title)}</h3>${hint ? `<p class="mute small">${h(hint)}</p>` : ''}
    <input class="search" id="pk_q" type="search" placeholder="ค้นหา เช่น crunch, ปีก, เครื่อง" autocomplete="off">
    <div class="chips scroll" id="pk_g">${[['all', 'ทุกส่วน'], ...GROUP_ORDER.filter((g) => g !== 'other').map((g) => [g, GROUP_TH[g]])].map(([k, t]) => `<button data-g="${k}" class="chip ${k === 'all' ? 'acc' : ''}">${t}</button>`).join('')}</div>
    <div class="chips scroll" id="pk_e">${[['all', 'ทุกอุปกรณ์'], ...Object.entries(EQ_TH)].map(([k, t]) => `<button data-e="${k}" class="chip ${k === 'all' ? 'acc' : ''}">${t}</button>`).join('')}</div>
    ${footer}
    <div id="pk_list" class="pk-list"></div>`, {
    cls: 'tall',
    onOpen: (el, close) => {
      const L = $('#pk_list', el);
      list(L);
      $('#pk_q', el).oninput = (e) => { q = e.target.value.trim(); list(L); };
      $('#pk_g', el).onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; gf = b.dataset.g; $$('#pk_g .chip', el).forEach((x) => x.classList.toggle('acc', x === b)); list(L); };
      $('#pk_e', el).onclick = (e) => { const b = e.target.closest('[data-e]'); if (!b) return; ef = b.dataset.e; $$('#pk_e .chip', el).forEach((x) => x.classList.toggle('acc', x === b)); list(L); };
      L.addEventListener('click', (e) => {
        if (e.target.closest('[data-create]')) { close(); createExerciseSheet({ name: q, onCreated: (id) => onPick && onPick(id) }); return; }
        const b = e.target.closest('[data-id]'); if (!b) return;
        const rem = el.querySelector('#remember');
        close(); onPick && onPick(b.dataset.id, { remember: !!(rem && rem.checked) });
      });
    },
  });
}

// ---------- create / edit my own exercise
function guessMotion(eq, primary) {
  let best = null, score = -1;
  for (const e of EXERCISES) {
    const s = e.primary.filter((m) => primary.includes(m)).length * 2 + (e.eq === eq ? 1 : 0) - (e.primary[0] === primary[0] ? 0 : 0.5);
    if (s > score) { score = s; best = e; }
  }
  return best && score > 0 ? best.motion : 'stand';
}

export function resizeImage(file, max = 800) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('เปิดรูปไม่ได้')); };
    img.src = url;
  });
}

export function createExerciseSheet({ name = '', edit = null, onCreated } = {}) {
  const d = edit ? ex(edit) : { name, eq: 'machine', unit: 'lb', perSide: false, kind: 'weight', primary: [], secondary: [], note: '' };
  const prim = new Set(d.primary), sec = new Set(d.secondary);
  let eq = d.eq, unit = d.unit, kind = d.kind, photo = null;
  const mchips = (id, set) => `<div class="chips" id="${id}">${Object.entries(MUSCLES).map(([k, m]) => `<button type="button" data-m="${k}" class="chip ${set.has(k) ? 'acc' : ''}">${m.th}</button>`).join('')}</div>`;
  sheet(`<h3>${edit ? 'แก้ไขท่าของฉัน' : 'สร้างท่าใหม่'}</h3>
    <p class="mute small">สำหรับเครื่องที่ไม่มีในคลัง — ถ่ายรูปเครื่องเก็บไว้ได้ แล้วส่งออกไปให้ Claude ทำเป็นท่าถาวรพร้อมภาพทีหลัง (ตั้งค่า → ท่าที่สร้างเอง)</p>
    <label class="field"><span>ชื่อท่า / ชื่อเครื่อง *</span><input id="cx_n" value="${h(d.name || '')}" placeholder="เช่น Abdominal Machine ตัวสีดำ"></label>
    <div class="field"><span>อุปกรณ์</span><div class="chips" id="cx_eq">${Object.entries(EQ_TH).map(([k, t]) => `<button type="button" data-eq="${k}" class="chip ${k === eq ? 'acc' : ''}">${t}</button>`).join('')}</div></div>
    <div class="grid2">
      <div class="field"><span>หน่วยน้ำหนัก</span><div class="seg" id="cx_u"><button type="button" data-u="kg" class="${unit === 'kg' ? 'on' : ''}">kg</button><button type="button" data-u="lb" class="${unit === 'lb' ? 'on' : ''}">lb</button></div></div>
      <div class="field"><span>จดเป็น</span><div class="seg" id="cx_k"><button type="button" data-k="weight" class="${kind === 'weight' ? 'on' : ''}">น้ำหนัก</button><button type="button" data-k="bw" class="${kind === 'bw' ? 'on' : ''}">ตัวเปล่า</button><button type="button" data-k="time" class="${kind === 'time' ? 'on' : ''}">วินาที</button></div></div>
    </div>
    <label class="toggle"><input type="checkbox" id="cx_ps" ${d.perSide ? 'checked' : ''}><span>น้ำหนักต่อข้าง (ดัมเบล / ใส่แผ่นแยกข้าง)</span></label>
    <div class="field"><span>กล้ามหลัก * (แตะเลือก)</span>${mchips('cx_p', prim)}</div>
    <div class="field"><span>กล้ามรอง</span>${mchips('cx_s', sec)}</div>
    <label class="field"><span>วิธีเล่น / โน้ต</span><textarea id="cx_note" rows="2" placeholder="เช่น เบาะช่อง 4 · ดันด้ามบนลง">${h((d.cues || [])[0] || d.note || '')}</textarea></label>
    <div class="field"><span>รูปเครื่อง (ไม่บังคับ)</span>
      <div class="row gap"><label class="btn ghost">${icon('scale', 'inline')} ถ่าย / เลือกรูป<input id="cx_ph" type="file" accept="image/*" capture="environment" hidden></label><span id="cx_pv" class="cx-pv"></span></div></div>
    <button class="btn big" id="cx_ok">${edit ? 'บันทึก' : 'สร้างแล้วใช้เลย'}</button>`, {
    onOpen: (el, close) => {
      if (edit && d.hasPhoto) getPhoto(edit).then((p) => { if (p) $('#cx_pv', el).innerHTML = `<img src="${p}" alt="">`; });
      $('#cx_n', el).focus();
      $('#cx_eq', el).onclick = (e) => {
        const b = e.target.closest('[data-eq]'); if (!b) return; eq = b.dataset.eq;
        $$('#cx_eq .chip', el).forEach((x) => x.classList.toggle('acc', x === b));
        unit = ['machine', 'cable'].includes(eq) ? 'lb' : 'kg'; $$('#cx_u button', el).forEach((x) => x.classList.toggle('on', x.dataset.u === unit));
        if (eq === 'bodyweight' && kind === 'weight') { kind = 'bw'; $$('#cx_k button', el).forEach((x) => x.classList.toggle('on', x.dataset.k === kind)); }
        if (eq === 'plate' || eq === 'dumbbell') $('#cx_ps', el).checked = true;
      };
      $('#cx_u', el).onclick = (e) => { const b = e.target.closest('[data-u]'); if (!b) return; unit = b.dataset.u; $$('#cx_u button', el).forEach((x) => x.classList.toggle('on', x === b)); };
      $('#cx_k', el).onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; $$('#cx_k button', el).forEach((x) => x.classList.toggle('on', x === b)); };
      const tog = (id, set, other) => ($('#' + id, el).onclick = (e) => {
        const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m;
        if (set.has(m)) set.delete(m); else { set.add(m); other.delete(m); }
        $$(`#cx_p .chip`, el).forEach((x) => x.classList.toggle('acc', prim.has(x.dataset.m)));
        $$(`#cx_s .chip`, el).forEach((x) => x.classList.toggle('acc', sec.has(x.dataset.m)));
      });
      tog('cx_p', prim, sec); tog('cx_s', sec, prim);
      $('#cx_ph', el).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { photo = await resizeImage(f); $('#cx_pv', el).innerHTML = `<img src="${photo}" alt="">`; } catch (err) { toast(err.message); }
      };
      $('#cx_ok', el).onclick = async () => {
        const nm = $('#cx_n', el).value.trim();
        if (!nm) return toast('ใส่ชื่อท่าก่อน');
        if (!prim.size) return toast('เลือกกล้ามหลักอย่างน้อย 1 อย่าง');
        const primary = [...prim], note = $('#cx_note', el).value.trim();
        const def = { id: edit || undefined, name: nm, th: nm, eq, unit: kind === 'bw' && eq === 'bodyweight' ? 'kg' : unit, kind, perSide: $('#cx_ps', el).checked,
          inc: unit === 'lb' ? 5 : 2.5, primary, secondary: [...sec], cues: note ? [note] : [], motion: guessMotion(eq, primary) };
        const id = await saveCustomEx(def, photo);
        close(); toast(edit ? 'บันทึกแล้ว' : `สร้าง “${h(nm)}” แล้ว`);
        onCreated && onCreated(id);
      };
    },
  });
}

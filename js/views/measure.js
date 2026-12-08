// v3: "วัดร่างกาย" sheet — weight, tape measurements, InBody numbers, progress photo.
import { S, today, logBody, saveSettings, setProgressPhoto } from '../store.js';
import { h, sheet, toast } from '../ui.js';
import { navyBF } from '../nutrition.js';
import { resizeImage } from './picker.js';

const F = (id, label, last, step = '0.5', unit = '') => `<label class="field"><span>${label}${unit ? ` <i class="mute">(${unit})</i>` : ''}</span><input id="${id}" type="number" inputmode="decimal" step="${step}" placeholder="${last ?? ''}"></label>`;
const lastOf = (k) => { for (let i = S.body.length - 1; i >= 0; i--) if (S.body[i][k]) return S.body[i][k]; return ''; };

export function bodySheet({ tab = 'quick' } = {}) {
  let photo = null;
  sheet(`<h3>บันทึกร่างกาย</h3>
    <div class="seg wide" id="mt"><button data-t="quick">น้ำหนัก</button><button data-t="tape">สายวัด</button><button data-t="inbody">InBody</button><button data-t="photo">รูป</button></div>
    <label class="field"><span>วันที่</span><input id="m_d" type="date" value="${today()}"></label>

    <div data-pane="quick">
      ${F('m_weight', 'น้ำหนัก', lastOf('weight'), '0.1', 'kg')}
      <p class="mute small">ชั่งตอนเช้า หลังเข้าห้องน้ำ ก่อนกิน — รายวันแกว่ง ±1 kg ปกติ แอปดูค่าเฉลี่ย 7 วันให้</p>
      ${S.settings.height ? '' : F('m_height', 'ส่วนสูง (ใส่ครั้งเดียว)', '', '0.5', 'ซม.')}
    </div>

    <div data-pane="tape">
      <div class="grid2">${F('m_waist', 'เอว (ระดับสะดือ)', lastOf('waist'), '0.5', 'ซม.')}${F('m_neck', 'คอ (ใต้ลูกกระเดือก)', lastOf('neck'), '0.5', 'ซม.')}
        ${F('m_chest', 'อก (แนวหัวนม)', lastOf('chest'), '0.5', 'ซม.')}${F('m_arm', 'ต้นแขน (เกร็ง)', lastOf('arm'), '0.5', 'ซม.')}
        ${F('m_thigh', 'ต้นขา (จุดใหญ่สุด)', lastOf('thigh'), '0.5', 'ซม.')}</div>
      <div id="m_est" class="banner info small"></div>
      <details class="howto"><summary>วิธีวัดให้แม่น</summary><ul class="cues">
        <li>วัดตอนเช้า ก่อนกิน ยืนตรง หายใจออกปกติ <b>ห้ามแขม่ว</b></li>
        <li>สายวัดแนบผิว ขนานพื้น ไม่รัดจนเนื้อบุ๋ม · วัด 2 ครั้งเอาค่าเฉลี่ย</li>
        <li><b>เอว + คอ + ส่วนสูง</b> → แอปประมาณ % ไขมันให้ (สูตร US Navy คลาด ±3–4% แต่ดูแนวโน้มได้ดี)</li>
        <li>วัดสัปดาห์ละครั้งพอ — เอวลด แต่อก/แขนไม่ลด = ไขมันลง กล้ามยังอยู่ ✓</li></ul></details>
    </div>

    <div data-pane="inbody">
      <div class="grid2">${F('m_bf', 'ไขมัน (PBF)', lastOf('bf'), '0.1', '%')}${F('m_smm', 'มวลกล้ามเนื้อ (SMM)', lastOf('smm'), '0.1', 'kg')}
        ${F('m_vfat', 'ไขมันช่องท้อง (ระดับ)', lastOf('vfat'), '1')}${F('m_iw', 'น้ำหนักบนเครื่อง', '', '0.1', 'kg')}</div>
      <p class="mute small">ดูจากใบผล InBody: <b>PBF</b> = Percent Body Fat · <b>SMM</b> = Skeletal Muscle Mass · วัดเวลาเดิม สภาพเดิมทุกครั้ง (เช้า ท้องว่าง ไม่ออกกำลังก่อน)</p>
    </div>

    <div data-pane="photo">
      <p class="mute small">ถ่าย <b>หน้า / ข้าง / หลัง</b> เดือนละครั้ง ที่เดิม แสงเดิม ท่าเดิม — เป็นตัววัดหุ่นที่ดีที่สุด (รูปอยู่ในเครื่องนี้เท่านั้น)</p>
      <div class="row gap"><label class="btn ghost">📷 ถ่าย / เลือกรูป<input id="m_ph" type="file" accept="image/*" hidden></label><span id="m_pv" class="cx-pv"></span></div>
    </div>
    <button class="btn big" id="m_save">บันทึก</button>`, {
    onOpen: (el, close) => {
      const $ = (s) => el.querySelector(s);
      const show = (t) => { el.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== t; }); el.querySelectorAll('#mt button').forEach((b) => b.classList.toggle('on', b.dataset.t === t)); };
      show(tab);
      $('#mt').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t); };
      const est = () => {
        const w = +$('#m_waist').value || +lastOf('waist'), n = +$('#m_neck').value || +lastOf('neck'), ht = +S.settings.height;
        const v = navyBF(w, n, ht);
        $('#m_est').innerHTML = !ht ? 'ใส่ส่วนสูงในแท็บ “น้ำหนัก” ก่อน แล้วแอปจะประมาณ % ไขมันให้' : v ? `ประมาณ % ไขมัน: <b>${v}%</b> <span class="mute">(จากเอว ${w} · คอ ${n} · สูง ${ht})</span>` : 'ใส่เอว + คอ แล้วแอปจะประมาณ % ไขมันให้';
      };
      ['#m_waist', '#m_neck'].forEach((s) => { $(s).oninput = est; }); est();
      $('#m_ph').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; photo = await resizeImage(f, 900); $('#m_pv').innerHTML = `<img src="${photo}" alt="">`; };
      $('#m_save').onclick = async () => {
        const date = $('#m_d').value || today(), e = { date };
        const num = (id) => { const x = $(id); const v = x ? parseFloat(x.value) : NaN; return Number.isFinite(v) ? v : null; };
        const map = { weight: '#m_weight', waist: '#m_waist', neck: '#m_neck', chest: '#m_chest', arm: '#m_arm', thigh: '#m_thigh', bf: '#m_bf', smm: '#m_smm', vfat: '#m_vfat' };
        for (const [k, id] of Object.entries(map)) { const v = num(id); if (v != null) e[k] = v; }
        if (e.weight == null && num('#m_iw') != null) e.weight = num('#m_iw');
        const ht = num('#m_height'); if (ht) await saveSettings({ height: ht });
        if (Object.keys(e).length === 1 && !photo && !ht) return toast('ใส่อย่างน้อย 1 ค่า');
        if (Object.keys(e).length > 1) await logBody(e);
        if (photo) await setProgressPhoto(date, photo);
        close(); toast('บันทึกแล้ว');
      };
    },
  });
}

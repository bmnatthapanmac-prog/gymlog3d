// Body composition + nutrition targets (v3). All numbers are estimates meant for trend-following, not lab values.
import { S, avg7, today, addDays } from './store.js';

// ---------- body composition
export const latest = (key) => { for (let i = S.body.length - 1; i >= 0; i--) if (S.body[i][key] != null && S.body[i][key] !== '') return S.body[i]; return null; };

// US Navy formula (men, cm). Needs height + waist + neck.
export function navyBF(waist, neck, height) {
  if (!waist || !neck || !height || waist <= neck) return null;
  const v = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450;
  return Math.max(3, Math.min(50, Math.round(v * 10) / 10));
}

// Best available body-fat %: InBody (measured) wins over the tape estimate if it is not much older.
export function bodyFat() {
  const ib = latest('bf'), h = S.settings.height;
  const w = latest('waist'), n = latest('neck');
  const nv = w && n ? { v: navyBF(+w.waist, +n.neck, +h), date: w.date > n.date ? w.date : n.date, src: 'tape' } : null;
  const inb = ib ? { v: +ib.bf, date: ib.date, src: 'inbody' } : null;
  if (inb && (!nv || !nv.v || inb.date >= addDays(nv.date, -28))) return inb;
  return nv && nv.v ? nv : inb;
}

export const weightNow = () => avg7('weight') || (latest('weight') && +latest('weight').weight) || S.settings.bodyweight || null;

// ---------- targets
export const GOALS = {
  cut: { th: 'ลดไขมัน', deficit: 0.15, protein: 2.0, rate: [-1.0, -0.5, -0.25], note: 'ลดน้ำหนัก ~0.5% ต่อสัปดาห์ รักษากล้ามไว้' },
  recomp: { th: 'รีคอมพ์', deficit: 0.07, protein: 2.0, rate: [-0.5, -0.2, 0.1], note: 'ลดไขมันช้าๆ พร้อมสร้างกล้าม น้ำหนักแทบไม่เปลี่ยน' },
  maintain: { th: 'คงที่', deficit: 0, protein: 1.8, rate: [-0.25, 0, 0.25], note: 'รักษาน้ำหนัก' },
  gain: { th: 'เพิ่มกล้าม', deficit: -0.08, protein: 1.8, rate: [0.1, 0.25, 0.5], note: 'เพิ่มน้ำหนัก ~0.25% ต่อสัปดาห์' },
};
export const ACTIVITY = { 1.4: 'เบา (ซ้อม 3 วัน)', 1.55: 'ปานกลาง (ซ้อม 4–5 วัน)', 1.7: 'หนัก (ซ้อม + เตะบอล/คาร์ดิโอเยอะ)' };

export function targets() {
  const st = S.settings, w = weightNow(), h = +st.height || null, age = +st.age || 26;
  if (!w) return null;
  const bf = bodyFat(), goal = GOALS[st.goal || 'cut'];
  const bmr = bf && bf.v ? 370 + 21.6 * w * (1 - bf.v / 100) : h ? 10 * w + 6.25 * h - 5 * age + 5 : 24 * w;
  const tdee = bmr * (+st.activity || 1.55);
  const kcal = Math.round((tdee * (1 - goal.deficit) + (+st.kcalAdjust || 0)) / 10) * 10;
  const protein = Math.round(goal.protein * w / 5) * 5;
  const fat = Math.round(0.8 * w);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs, bmr: Math.round(bmr), tdee: Math.round(tdee), w, bf, goal, missing: !h ? 'height' : null };
}

// ---------- food log (stored on the body entry of that date: body.food = [{n, p, k, q}])
export const foodOf = (date = today()) => (S.body.find((b) => b.date === date) || {}).food || [];
export function totals(list) {
  return list.reduce((a, f) => ({ p: a.p + (+f.p || 0) * (f.q || 1), k: a.k + (+f.k || 0) * (f.q || 1) }), { p: 0, k: 0 });
}

// Weekly check: compare 7-day average weight with the week before, against the goal's band.
export function weeklyCheck() {
  const t = today(), now = avg7('weight', t), prev = avg7('weight', addDays(t, -7));
  const days = S.body.filter((b) => b.food && b.food.length && b.date > addDays(t, -7));
  const avgK = days.length ? Math.round(days.reduce((a, b) => a + totals(b.food).k, 0) / days.length) : null;
  const avgP = days.length ? Math.round(days.reduce((a, b) => a + totals(b.food).p, 0) / days.length) : null;
  if (!now || !prev) return { ready: false, avgK, avgP, logged: days.length };
  const rate = ((now - prev) / prev) * 100, g = GOALS[S.settings.goal || 'cut'];
  let advice = 'ok', delta = 0;
  if (rate > g.rate[2]) { advice = 'slow'; delta = -150; }
  else if (rate < g.rate[0]) { advice = 'fast'; delta = +150; }
  return { ready: true, now, prev, rate, advice, delta, avgK, avgP, logged: days.length };
}

// Common Thai/gym foods — per serving, approximate (protein g, kcal). Good enough to steer, not to weigh.
export const FOODS = [
  ['โปรตีน', [
    ['อกไก่ต้ม/ย่าง 100 ก.', 31, 165], ['อกไก่ 7-Eleven 1 ซอง', 24, 120], ['ไข่ไก่ 1 ฟอง', 6, 75], ['ไข่ขาว 1 ฟอง', 3.5, 17],
    ['เวย์โปรตีน 1 สกู๊ป', 24, 120], ['นมจืด 1 กล่อง (200 มล.)', 6.5, 130], ['นมโปรตีนสูง 1 ขวด', 20, 150], ['กรีกโยเกิร์ต 1 ถ้วย', 10, 100],
    ['หมูสันใน 100 ก.', 27, 145], ['ปลาแซลมอน 100 ก.', 22, 200], ['ปลาขาว/ปลานิล 100 ก.', 20, 100], ['ทูน่ากระป๋อง (น้ำแร่)', 20, 90],
    ['กุ้ง 100 ก.', 24, 100], ['เต้าหู้แข็ง 100 ก.', 12, 120], ['เนื้อวัว 100 ก.', 26, 220],
  ]],
  ['แป้ง / ผลไม้', [
    ['ข้าวสวย 1 ทัพพี', 2.5, 100], ['ข้าวกล้อง 1 ทัพพี', 2.5, 95], ['ข้าวเหนียว 1 ห่อ', 5, 300], ['ขนมปังโฮลวีท 1 แผ่น', 4, 80],
    ['ข้าวโอ๊ต 40 ก.', 5, 150], ['มันหวาน 1 หัวกลาง', 2, 110], ['กล้วยหอม 1 ลูก', 1.3, 105], ['แอปเปิล 1 ลูก', 0.5, 95],
  ]],
  ['จานเดียว', [
    ['กะเพราไก่ ไข่ดาว + ข้าว', 30, 650], ['ข้าวมันไก่', 25, 600], ['ข้าวผัด', 15, 600], ['ผัดไทย', 18, 600],
    ['ก๋วยเตี๋ยวน้ำ (ไก่/หมู)', 18, 380], ['ข้าวไข่เจียว', 15, 550], ['ส้มตำ + ไก่ย่าง (ไม่มีข้าวเหนียว)', 30, 350],
    ['สลัดอกไก่', 25, 300], ['สุกี้น้ำ', 25, 350], ['ข้าวหมูกรอบ/หมูแดง', 22, 650], ['ข้าวขาหมู', 25, 700], ['ชาบู/หมูกระทะ (1 มื้อ)', 45, 1100],
  ]],
  ['เครื่องดื่ม / ขนม', [
    ['ชาไทย/กาแฟเย็น 1 แก้ว', 3, 250], ['อเมริกาโน่ (ไม่หวาน)', 0, 10], ['น้ำอัดลม 1 กระป๋อง', 0, 140], ['เบียร์ 1 กระป๋อง', 1, 150],
    ['ถั่ว/อัลมอนด์ 1 กำมือ', 6, 170], ['โปรตีนบาร์ 1 แท่ง', 20, 200], ['ขนม/ของหวาน 1 ชิ้น', 3, 300],
  ]],
];

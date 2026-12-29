// กติกาและการคำนวณของ Sword HUD (ไม่แตะหน้าจอและ SillyTavern จึงทดสอบแยกได้)
// ทุกค่าคิดใหม่จากประวัติแชตทุกครั้ง: สถานะที่บอทส่ง + เหตุการณ์ที่ผู้เล่นกดในแชทเฮด
// ดังนั้น swipe, regenerate หรือลบข้อความ ค่าจะย้อนตามเอง

import { SLOTS, GEAR, GEAR_SETS, TRAVEL, EMERGENCY } from './world.js';

export const HUNTING = 'ช่วงชิง';
// กติกาที่ใช้กับคำตอบที่มาหลังรุ่นนี้เท่านั้น (ติดเลขไว้กับคำตอบตอนมาถึง) แชตเก่าจึงไม่เปลี่ยนย้อนหลัง
export const RULE = 3;
export const RANKS = ['F', 'E', 'D', 'C', 'B', 'A'];
export const APTS = ['ดาบ', 'ว่องไว', 'เวท', 'ทรหด'];

// ค่าตั้งต้นสำหรับการ์ดรุ่นเก่า (การ์ด v4 ส่งค่าทั้งหมดมาเองใน data.extensions.sword_hud)
export const DEFAULT_CFG = {
    monsters: [
        ['ก็อบลิน', 'F', 'ซุ่มเงียบ', 'ขว้างแม่น'], ['ค้างคาว', 'F', 'คลื่นเสียง', 'มองในมืด'], ['สไลม์', 'F', 'ต้านกรด', 'คืนรูป'],
        ['หมาป่า', 'E', 'สัมผัสไว', 'พุ่งทะยาน'], ['แมงมุม', 'E', 'ใยเหนียว', 'พิษอ่อน'], ['โครงกระดูก', 'E', 'ต้านพิษ', 'วิชาดาบ'],
        ['ซาลาแมนเดอร์', 'D', 'เสริมไฟ', 'ต้านไฟ'], ['เหยี่ยวพายุ', 'D', 'ใบมีดลม', 'ตาเหยี่ยว'], ['กิ้งก่าสายฟ้า', 'D', 'ประกายสายฟ้า', 'ต้านสายฟ้า'],
        ['หมาป่าหิมะ', 'D', 'คมน้ำแข็ง', 'ต้านหนาว'], ['หมีสองหัว', 'D', 'พละกำลัง', 'หนังหนา'],
    ],
    rankLevel: { F: 1, E: 2, D: 3, C: 4, B: 5, A: 6 },
    skills: {
        'ช่วงชิง': ['ล่าสกิล', 'ล้มมอนแล้วชิงสกิลของมันได้ ทอยแยกทีละสกิล ได้เลเวลเท่าของมัน'],
        'กระแสจิต': ['ติดตัว', 'คุยกับผู้ถือในใจ คนอื่นไม่ได้ยิน', '0 MP'],
        'พลังจิต': ['ใช้งาน', 'ขยับและลอยตัวดาบได้เอง', '5 MP'],
        'แบ่งปันสกิล': ['ติดตัว', 'ให้ผู้ถือใช้สกิลของดาบได้', '0 MP'],
        'ประเมิน': ['ใช้งาน', 'ดูข้อมูลและจุดอ่อนของเป้าหมาย', '3 MP'],
        'ฟื้นฟู': ['ใช้งาน', 'รักษาบาดแผลให้ผู้ถือ', '10 MP'],
        'เสริมร่างกาย': ['ใช้งาน', 'เพิ่มแรงและความเร็วให้ผู้ถือชั่วครู่', '6 MP'],
    },
    stages: [[1, 'ดาบไร้นาม']],
    odds: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
    formulas: { hp: [25, 5], mp: [45, 5] },
    materials: {}, stone: ['หินเวทก้อนเล็ก', 20],
    potion: { name: 'น้ำยาฟื้นฟู', price: 100, heal: 30 },
    startGold: 0, startPotions: 0,
    jobs: [], jobFee: 500, aptBase: {}, apt: {},
    quests: [], rankNeed: [2, 3, 4, 5, 6], maxQuests: 3, rareChance: 0.2,
    fusion: { cost: 2, minLv: 3 }, recipes: [],
    gear: GEAR, gearSets: GEAR_SETS, travel: TRAVEL,
    // แต้มที่ใช้อัปจากเลเวลปัจจุบัน (ช่องที่ 1–9) ยิ่งสูงยิ่งแพง รวม 1→10 = 25 แต้ม
    upCost: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5],
    // การ์ดตามมังงะ: absorb = ดูดหินเวทแล้วได้สกิลเอง ช่วงชิงได้จากบอส unlockBoss เท่านั้น
    absorb: false, unlockBoss: '', unlockHint: '',
    // โอกาสที่หินเวทหนึ่งก้อนมีสกิลแต่ละอย่างของมอน (1 = แน่นอน) บอสและเป้าใบหายากแน่นอนเสมอ
    absorbRate: 1,
    // ช่วงชิง: stealEvery = ใช้ได้หนึ่งครั้งในกี่วันของเรื่อง (0 = ครั้งเดียวต่อการต่อสู้), stealPenalty = โอกาสหารด้วยค่านี้
    stealEvery: 0, stealPenalty: 1,
    // HP ของใบดาบ แยกจาก HP ฟราน: { max: [ฐาน, เพิ่มต่อเลเวลดาบ], repairMp, repairHeal } (null = การ์ดเก่า ไม่มีระบบนี้)
    swordHp: null,
    // กันแต่งชัยชนะเอง: เลเวลดาบขั้นต่ำที่ล้มมอนแต่ละแรงก์ได้ (บอสปลดช่วงชิงใช้ bossLevel)
    killLevel: { F: 1, E: 1, D: 2, C: 4, B: 6, A: 10 }, bossLevel: 4,
    // EXP ต่อมอน 1 ตัว (บอสได้สองเท่า บวกอีก 10 จากหินเวท) และ EXP เนื้อเรื่องที่ยอมให้ต่อคำตอบ
    killExp: { F: 20, E: 40, D: 90, C: 200, B: 400, A: 800 }, storyExp: 20,
    // เหตุฉุกเฉิน: โอกาสต่อคำตอบ, ต้องเว้นกี่คำตอบ, เริ่มเกิดได้ตั้งแต่คำตอบที่เท่าไร
    emergency: EMERGENCY, emergencyRate: 0.09, emergencyGap: 8, emergencyFrom: 6,
};

export function makeCfg(card) {
    const c = card ?? {};
    // การ์ดตามมังงะ (absorb) ไม่มีช่วงชิงแล้ว (การ์ดใส่ steal: true ถ้าจะเอากลับ) และดาบมีวิชาดาบติดตัวแต่แรก
    const cfg = { ...DEFAULT_CFG, ...c, skills: { ...DEFAULT_CFG.skills, ...(c.skills ?? {}) }, full: (c.version ?? 1) >= 2,
        steal: c.steal ?? !c.absorb, baseSkills: c.baseSkills ?? (c.absorb ? ['วิชาดาบ'] : []), aliases: c.aliases ?? {} };
    // การ์ดเปลี่ยนชื่อมอนหรือวัตถุดิบได้: ชื่อเก่าในชุดอุปกรณ์ของตัวเสริมและในแชตเก่านับเป็นชื่อใหม่
    if (Object.keys(cfg.aliases).length) cfg.gear = cfg.gear.map(g => ({ ...g, items: g.items.map(([name, n]) => [cfg.aliases[name] ?? name, n]) }));
    return cfg;
}

// ---------- อ่านบล็อกสถานะ ----------

export const num = (s, def) => {
    const m = String(s ?? '').replaceAll(',', '').match(/-?\d+/);
    return m ? Number(m[0]) : def;
};
export const has = s => !!s && s !== '-' && s !== 'ไม่มี' && s !== 'เว้นว่าง';
export const clean = s => String(s ?? '').replace(/[|{}]/g, ' ').trim();
const bare = s => clean(String(s ?? '').replace(/👑/g, '').replace(/[(（[].*$/, ''));
const pair = (s, max) => {
    const [a, b] = String(s ?? '').split('/');
    return [num(a, 0), num(b, max)];
};

export function statusBlock(text) {
    const all = [...String(text ?? '').matchAll(/<sword_status>([\s\S]*?)<\/sword_status>/gi)];
    return all.length ? all[all.length - 1][1] : null;
}
export function parseFields(block) {
    const d = {};
    for (const line of String(block ?? '').split(/\r\n?|\n/)) {
        const m = line.replaceAll('*', '').match(/^[\s-]*([a-z_]+)\s*[:：](.*)$/i);
        if (m) d[m[1].toLowerCase()] = m[2].trim();
    }
    return d;
}
export function parseSkills(s) {
    return String(s ?? '').split(/[,，、]/).map(x => {
        const tag = /Lv\.?\s*(\d+)/i, m = x.match(tag), [name, lv] = x.replace(tag, '').split(/[:：]/);
        return [bare(name), Math.max(1, Math.min(10, num(m ? m[1] : lv, 1)))];
    }).filter(x => has(x[0]));
}
// prey: "ชื่อ x2 | สกิล:เลเวล, สกิล:เลเวล ; ชื่อ | ..."  มอนที่อยู่ในตารางใช้สกิลและเลเวลจากตารางเสมอ
export function parsePrey(text, cfg) {
    if (!has(text)) return [];
    return String(text).split(/[;；]/).map(part => {
        const [head = '', list = ''] = part.split(/[|｜]/);
        let name = head.trim(), count = 1;
        const m = name.match(/^(.*?)\s*(?:[x×]\s*(\d+)|(\d+)\s*(?:ตัว|ตน))$/i);
        if (m) [name, count] = [m[1], Number(m[2] ?? m[3])];
        name = bare(name);
        name = cfg.aliases?.[name] ?? name;
        if (!has(name)) return null;
        const known = cfg.monsters.find(x => x[0] === name);
        const skills = known
            ? [known[2], known[3]].map(s => [s, Math.min(10, cfg.rankLevel[known[1]] + (known[4] ? 1 : 0))])
            : parseSkills(list).filter(s => s[0] !== HUNTING).slice(0, 3).map(s => [s[0], Math.min(6, s[1])]);
        return { name, count: Math.min(10, Math.max(1, count || 1)), skills, rank: known?.[1] ?? null, boss: !!known?.[4] };
    }).filter(Boolean);
}

// ค่าที่จำต่อจากบล็อกก่อนได้ ถ้าบล็อกใหม่ไม่ได้ใส่มา
const STICKY = ['loc', 'time', 'mode', 'lv', 'exp', 'mp', 'cores', 'fran_lv', 'hp', 'sword_hp', 'bond', 'skills'];

// ---------- ค่าที่ใช้ร่วมกัน ----------

const isBot = m => !!m && !m.isUser && !m.isSystem && !m.isNarrator;
export function lastBot(messages) {
    for (let i = messages.length - 1; i >= 0; i--) if (isBot(messages[i])) return i;
    return -1;
}
const jobOf = (S, cfg) => cfg.jobs.find(j => j.id === S.job) ?? null;
export const upCost = (cfg, lv) => cfg.upCost[lv] ?? cfg.upCost[cfg.upCost.length - 1] ?? 1;

const FX = { def: v => `ป้องกัน ${v}`, hp: v => `HP +${v}`, mp: v => `MP +${v}`, dice: v => `เต๋าต่อสู้ +${v}`, dodge: v => `หลบหลีก ${v > 0 ? '+' : ''}${v}%` };
export const fxText = fx => Object.entries(fx ?? {}).map(([k, v]) => FX[k]?.(v) ?? '').filter(Boolean).join(' · ');
// คำอธิบายเต็มของชิ้นหรือโบนัสชุด: ค่าตัวเลขตามด้วยคุณสมบัติ
export const gearText = x => [fxText(x.fx), ...(x.res ?? [])].filter(Boolean).join(' · ');
// ดาเมจที่ชุดช่วยลด (%) จากพลังป้องกันรวม ยิ่งสูงยิ่งลดได้น้อยลงเรื่อยๆ ไม่ถึง 100
export const damageCut = def => Math.round(100 * def / (def + 250));
// ผลรวมจากอุปกรณ์ที่ใส่อยู่ รวมโบนัสครบชุด
export function gearStats(S, cfg) {
    const worn = SLOTS.map(([slot]) => cfg.gear.find(g => g.id === S.worn[slot])).filter(Boolean);
    const total = { def: 0, hp: 0, mp: 0, dice: 0, dodge: 0 }, res = new Set();
    const add = x => {
        for (const [k, v] of Object.entries(x.fx ?? {})) total[k] = (total[k] ?? 0) + v;
        (x.res ?? []).forEach(r => res.add(r));
    };
    worn.forEach(add);
    const sets = Object.entries(cfg.gearSets).map(([key, set]) => {
        const size = cfg.gear.filter(g => g.set === key).length, have = worn.filter(g => g.set === key).length;
        return { ...set, key, size, have, full: size > 0 && have === size };
    });
    sets.filter(x => x.full).forEach(add);
    return { worn, sets, total, res: [...res], cut: damageCut(total.def) };
}
// วัตถุดิบที่ห้ามขาย: เควสต์ที่รับไว้ และอุปกรณ์ที่ปักหมุดไว้
function questHold(S, cfg) {
    const hold = new Map();
    for (const id of S.quests.keys()) {
        const q = cfg.quests.find(x => x.id === id);
        if (q?.item) hold.set(q.item, (hold.get(q.item) ?? 0) + q.n);
    }
    return hold;
}
function pinHold(S, cfg) {
    const hold = new Map();
    for (const id of S.pins) {
        for (const [item, n] of cfg.gear.find(g => g.id === id)?.items ?? []) hold.set(item, (hold.get(item) ?? 0) + n);
    }
    return hold;
}
function freeItems(S, cfg) {
    const quest = questHold(S, cfg), pinned = pinHold(S, cfg);
    return [...S.items].map(([name, qty]) => [name, qty - (quest.get(name) ?? 0) - (pinned.get(name) ?? 0)]).filter(x => x[1] > 0);
}
// กัลลัสอยู่ตรงหน้า (เหตุการณ์ระหว่างเดินทางที่ยังไม่จบ) ลดค่าแรง
const openTrip = S => (S.travel && S.travel.bot === S.botAt ? S.travel : null);
const discountOf = S => {
    const t = openTrip(S);
    return t && t.done?.opt !== 'pass' ? t.ev.discount ?? 0 : 0;
};
const gearPrice = (g, off) => Math.round(g.gold * (100 - off) / 100);
const curLv = S => S.over.lv ?? S.lv;
const franLv = S => num(S.fields.fran_lv, 1);
function maxOf(S, cfg, key) {
    if (key === 'sword_hp') {
        const [base, step] = cfg.swordHp.max;
        return base + step * curLv(S) + S.offsets.sword_hp;
    }
    if (cfg.full) {
        const [base, step] = cfg.formulas[key];
        return base + step * (key === 'hp' ? franLv(S) : curLv(S)) + (jobOf(S, cfg)?.[key] ?? 0) + gearStats(S, cfg).total[key] + S.offsets[key];
    }
    return S.over[`${key}Max`] ?? pair(S.fields[key], key === 'hp' ? 40 : 50)[1];
}
const curOf = (S, cfg, key) => Math.min(S.over[key] ?? pair(S.fields[key], 0)[0], maxOf(S, cfg, key));
// HP ใบดาบ: บอทรายงานในบรรทัด sword_hp ถ้ายังไม่เคยรายงานถือว่าเต็ม
function bladeOf(S, cfg) {
    const max = maxOf(S, cfg, 'sword_hp');
    return Math.max(0, Math.min(max, S.over.sword_hp ?? num(String(S.fields.sword_hp ?? '').split('/')[0], max)));
}
export const priceOf = (cfg, item) => Object.values(cfg.materials).find(m => m[0] === item)?.[1] ?? cfg.stone[1];
export const questProgress = (S, q) => Math.min(q.n, q.kill ? S.quests.get(q.id)?.kills ?? 0 : S.items.get(q.item) ?? 0);
export const money = n => `${Number(n).toLocaleString('en-US')} G`;

// มอนที่เป็นเป้าของใบประกาศหายาก: ชิงสกิลได้เฉพาะตัวที่ล้มตอนถือเควสต์
const rareTargets = cfg => new Set(cfg.quests.filter(q => q.rare && q.kill).map(q => q.kill));
// สกิลที่มีจริง = ของดาบ + สกิลเนื้อเรื่องที่บอทเพิ่มเอง (สกิลมอนต้องมาจากช่วงชิงเท่านั้น)
// การ์ดตามมังงะ (absorb): บอทให้สกิลเองไม่ได้ รับเฉพาะสกิลเริ่มต้นหรือสกิลตอนเกิดใหม่ที่การ์ดรู้จัก (เผื่อบล็อกแรกลืมใส่) ที่ Lv.1
function ownedSkills(S, cfg) {
    const special = new Set([...monsterSkills(cfg), ...cfg.recipes.map(r => r.name), ...(cfg.absorb ? [HUNTING] : [])]);
    let extras = parseSkills(S.fields.skills).filter(([n]) => !S.skills.has(n) && !S.removed.has(n) && !special.has(n));
    if (cfg.absorb) extras = extras.filter(([n]) => Object.hasOwn(cfg.skills, n)).map(([n]) => [n, 1]);
    const owned = new Map([...S.skills, ...extras]);
    if (!cfg.steal) owned.delete(HUNTING);
    return owned;
}

// ---------- พับประวัติแชตเป็นสถานะ ----------

// ค่าสุ่ม 0 ถึง <1 ที่ได้เท่าเดิมทุกครั้งที่คิดใหม่จากคีย์เดิม (FNV-1a แล้วผสมบิต)
export function luck(key) {
    let h = 2166136261;
    for (const ch of key) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}
// วันของเรื่องจากบรรทัด time เช่น "วันที่ 3 บ่าย" (รับเลขไทยด้วย)
const dayOf = time => Number(String(time ?? '').replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0E50).match(/(?:วันที่|วัน|Day)\s*(\d+)/i)?.[1] ?? 0);
export function stealOdds(cfg, lv) {
    const base = Math.min(99, cfg.odds[Math.min(10, lv)]);
    return cfg.absorb && cfg.stealPenalty > 1 ? Math.round(base / cfg.stealPenalty) : base;
}

export const gainText = g => (g.from ? `${g.name} Lv.${g.from} → Lv.${g.lv}` : `ได้สกิลใหม่ ${g.name} Lv.${g.lv}`);

// ดูดหินเวทของมอนที่ตาย: ได้สกิลของมัน ได้สกิลเดิมซ้ำเลเวลขึ้น (นับทีละก้อน)
// found(n, name) = หินเวทของตัวที่ n มีสกิลนั้นไหม
function absorb(S, p, cfg, say, found) {
    const before = new Map(), dropped = new Set();
    const gain = (name, top) => {
        const own = S.skills.get(name) ?? 0;
        if (!before.has(name)) before.set(name, own);
        S.skills.set(name, own ? Math.min(10, Math.max(own + 1, top)) : top);
        S.removed.delete(name);
        dropped.add(name);
    };
    // ตัวที่โดนช่วงชิงไปแล้ว หินเวทของมันไม่มีสกิลนั้นอีก (ก้อนเดียว)
    const stolen = S.stolen.get(p.name);
    S.stolen.delete(p.name);
    for (let n = 0; n < p.count; n++) {
        for (const [name, top] of p.skills) if (!(n === 0 && stolen?.has(name)) && found(n, name)) gain(name, top);
        if (cfg.steal && p.name === cfg.unlockBoss) gain(HUNTING, 1);
    }
    const gains = [...before].map(([name, from]) => ({ name, from, lv: S.skills.get(name) })).filter(g => g.lv > g.from);
    // สกิลที่หินเวทรอบนี้ไม่มีเลยสักก้อน
    const missed = p.skills.map(s => s[0]).filter(name => !dropped.has(name) && !(p.count === 1 && stolen?.has(name)));
    for (const name of missed) if (!S.skills.has(name)) S.removed.add(name);   // บอทเติมเข้ารายการเองไม่ได้
    if (!gains.length && !missed.length) return;
    S.absorbed.push({ name: p.name, count: p.count, gains, missed });
    for (const g of gains) S.fresh.add(g.name);
    const what = [gains.map(gainText).join(', '), missed.length ? `ไม่มีสกิล ${missed.join(', ')}` : ''].filter(Boolean).join(' · ');
    say(`ดูดหินเวท${p.name}${p.count > 1 ? ` ${p.count} ก้อน` : ''}: ${what}`);
}

const holdsQuestFor = (S, cfg, name, i = Infinity) =>
    [...S.quests].some(([id, state]) => state.since < i && cfg.quests.find(q => q.id === id)?.kill === name);

const expTotal = (lv, exp) => 50 * lv * (lv - 1) + exp;   // เลเวลถัดไปใช้ เลเวล x 100
function expLevel(total) {
    let lv = 1;
    while (total >= expTotal(lv + 1, 0)) lv += 1;
    return [lv, total - expTotal(lv, 0)];
}

// ค่าที่ตัวเสริมปรับเอง: จำค่าก่อนปรับไว้ด้วย เผื่อคำตอบถัดไปของบอทส่งค่าเก่ากลับมา
function adjust(S, cfg, key, value) {
    const now = key === 'hp' || key === 'mp' ? curOf(S, cfg, key) : key === 'sword_hp' && cfg.swordHp ? bladeOf(S, cfg)
        : S.over[key] ?? num(String(S.fields[key] ?? '').split('/')[0], 0);
    (S.stale[key] ??= []).push(now);
    S.over[key] = value;
}

// บอทไม่ได้ส่งค่าที่ตัวเสริมเพิ่งปรับ หรือส่งค่าก่อนปรับกลับมา (เช่น HP ก่อนดื่มน้ำยา): ยึดค่าที่ปรับแล้ว
// คืนค่าที่ต้องยึดต่อ: บอทที่ลอกบล็อกเก่าซ้ำหลายตาติดกันก็ยังไม่ทำให้โทษหรือผลยาหาย
function keepOurs(S, d) {
    const held = { over: {}, stale: {} };
    for (const key of ['hp', 'mp', 'sword_hp', 'bond', 'exp', 'lv']) {
        const to = S.over[key], old = S.stale[key];
        if (to === undefined || old === undefined) continue;
        const put = text => String(text).replace(/\d[\d,]*/, String(to));
        if (!has(d[key])) d[key] = has(S.fields[key]) ? put(S.fields[key]) : String(to);
        else if (old.includes(num(d[key], null))) d[key] = put(d[key]);
        else continue;                                  // บอทให้ค่าใหม่แล้ว: เชื่อบอทตามเดิม
        held.over[key] = to;
        held.stale[key] = old;
    }
    return held;
}

// มอนที่แรงก์เกินกำลังดาบไม่นับว่าตาย ยกเว้นเป้าเควสต์ที่รับไว้ หรือศึกที่ระบบเป็นคนจัดให้
function gate(S, cfg, prey) {
    const lv = curLv(S), ok = [], rejected = [];
    const held = new Set([...S.quests.keys()].map(id => cfg.quests.find(q => q.id === id)?.kill).filter(Boolean));
    for (const p of prey) {
        const need = p.name === cfg.unlockBoss ? cfg.bossLevel : cfg.killLevel[p.rank] ?? 1;
        // มอนนอกรายการไม่มีสกิลให้ดูด (กันแต่งมอนพร้อมสกิลขึ้นมาเอง)
        if (lv >= need || held.has(p.name) || S.sanction[p.name] > 0) ok.push(p.rank || !cfg.absorb ? p : { ...p, skills: [] });
        else rejected.push(p);
    }
    return { prey: ok, rejected };
}

// EXP ที่เขียนเกินของจริงถูกตัด: เครดิตมาจากมอนที่นับได้ บวกเผื่อเนื้อเรื่องเล็กน้อยต่อคำตอบ
function capExp(S, cfg, d, prey) {
    for (const p of prey) S.credit += ((cfg.killExp[p.rank] ?? cfg.killExp.F) * (p.boss ? 2 : 1) + 10) * p.count;
    const baseLv = curLv(S), baseExp = S.over.exp ?? num(String(S.fields.exp ?? '').split('/')[0], 0);
    const base = Math.max(expTotal(baseLv, baseExp), S.expTop ?? 0);
    const lv = Math.max(1, num(d.lv, baseLv)), exp = num(String(d.exp ?? '').split('/')[0], baseExp);
    const gain = expTotal(lv, exp) - base, limit = S.credit + cfg.storyExp;
    S.credit = Math.max(0, S.credit - Math.max(0, Math.min(gain, limit) - cfg.storyExp));
    // ฟรานเลเวลขึ้นได้ทีละ 1 ต่อคำตอบ
    const fran = Math.max(franLv(S), S.franTop);
    if (num(d.fran_lv, fran) > fran + 1) d.fran_lv = String(fran + 1);
    if (gain <= limit) return null;
    const [toLv, toExp] = expLevel(base + limit);
    d.lv = String(toLv);
    d.exp = `${toExp}/${toLv * 100}`;
    return { lv: toLv, exp: toExp };
}

function applyStatus(S, m, i, cfg, say = () => {}) {
    if (!m || m.isUser) return;
    const block = statusBlock(m.mes);
    if (block === null) return;
    const d = parseFields(block);
    const rule = m.rule ?? 0, gated = S.started && rule >= RULE && cfg.full;
    if (dayOf(d.time) > S.day) S.day = dayOf(d.time);   // วันของเรื่องไม่ย้อนกลับ
    const held = rule >= RULE ? keepOurs(S, d) : { over: {}, stale: {} };
    // บอทไม่ส่ง sword_hp มา: ยึดค่าหลังซ่อมหรือแก้ค่า ไม่ย้อนกลับไปค่าเก่า
    if (!has(d.sword_hp) && S.over.sword_hp !== undefined) d.sword_hp = String(S.over.sword_hp);
    for (const key of STICKY) if (!has(d[key]) && S.fields[key] !== undefined) d[key] = S.fields[key];
    let prey = parsePrey(d.prey, cfg), rejected = [], fixed = null;
    if (gated) {
        ({ prey, rejected } = gate(S, cfg, prey));
        fixed = capExp(S, cfg, d, prey);
    }
    const lv = num(d.lv, S.started ? S.lv : 1);
    if (!S.started) {
        S.started = true;
        S.lv = S.lvTop = lv;
        S.sp = Math.max(0, num(d.sp, 0));
        for (const [name, l] of parseSkills(d.skills)) if (!(cfg.absorb && name === HUNTING)) S.skills.set(name, l);
        if (!cfg.absorb && !S.skills.has(HUNTING)) S.skills.set(HUNTING, 1);
        for (const name of cfg.baseSkills) if (Object.hasOwn(cfg.skills, name) && !S.skills.has(name)) S.skills.set(name, 1);
    } else {
        // แต้มสกิลเป็นของตัวเสริม: เพิ่มตามเลเวลดาบที่ขึ้น
        if (lv > S.lvTop) {
            S.sp += lv - S.lvTop;
            S.lvTop = lv;
        }
        S.lv = lv;
    }
    const total = expTotal(lv, num(String(d.exp ?? '').split('/')[0], 0));
    S.expTop = gated ? Math.max(S.expTop ?? 0, total) : total;
    S.franTop = gated ? Math.max(S.franTop, num(d.fran_lv, 1)) : num(d.fran_lv, 1);
    S.fields = d;
    S.statusAt = i;
    S.rule = rule;
    S.over = { ...held.over, ...(fixed ? { lv: fixed.lv, exp: fixed.exp } : {}) };
    S.stale = held.stale;
    S.sanction = {};
    S.rejected = rejected.map(p => p.name);
    S.expFixed = !!fixed;
    if (rejected.length) say(`ไม่นับการล้ม ${S.rejected.join(', ')}: แรงก์สูงเกินกำลังตอนนี้ มันยังไม่ตาย`);
    if (fixed) say(`EXP ดาบนับตามมอนที่ล้มได้จริง ตอนนี้ Lv.${fixed.lv} EXP ${fixed.exp}/${fixed.lv * 100}`);
    S.fresh = new Set();
    S.prey = prey;
    S.foes = cfg.absorb ? parsePrey(d.foe, cfg) : [];
    S.absorbed = [];
    if (!cfg.full) return;
    const rare = rareTargets(cfg);
    for (const [at, p] of S.prey.entries()) {
        if (rare.has(p.name)) p.locked = !holdsQuestFor(S, cfg, p.name, i);
        const item = cfg.materials[p.name]?.[0] ?? cfg.stone[0];
        S.items.set(item, (S.items.get(item) ?? 0) + p.count);
        if (cfg.absorb) S.stones += p.count;   // ตัวเสริมนับหินเวทเอง ไม่พึ่งเลขที่บอทเขียน
        for (const [id, state] of S.quests) {
            if (state.since < i && cfg.quests.find(q => q.id === id)?.kill === p.name) state.kills += p.count;
        }
        if (cfg.absorb && !p.locked) {
            // บอส เป้าใบหายาก และคำตอบที่ไม่มีเมล็ดสุ่ม (มาก่อนรุ่นนี้) ได้สกิลแน่นอน
            const sure = m.seed === undefined || cfg.absorbRate >= 1 || p.boss || rare.has(p.name);
            absorb(S, p, cfg, say, (n, name) => sure || luck(`${m.seed}|${at}|${p.name}|${n}|${name}`) < cfg.absorbRate);
        }
    }
    if (!cfg.absorb) return;
    for (const p of S.foes) if (rare.has(p.name)) p.locked = !holdsQuestFor(S, cfg, p.name, i);
    // ศัตรูที่หายจากฉาก = จบการต่อสู้นั้นแล้ว เริ่มนับโอกาสช่วงชิงใหม่
    const alive = new Set(S.foes.map(p => p.name));
    for (const name of S.tried) if (!alive.has(name)) S.tried.delete(name);
    for (const name of [...S.stolen.keys()]) if (!alive.has(name)) S.stolen.delete(name);
}

// คืนค่า true ถ้าเหตุการณ์มีผลจริง (เงื่อนไขครบ)
const APPLY = {
    hunt(S, e, cfg, say) {
        for (const ev of e.hunt.log ?? []) {
            S.skills.set(ev.name, Math.max(S.skills.get(ev.name) ?? 0, ev.lv));
            S.removed.delete(ev.name);
            if (ev.up) [S.sp, S.lvTop] = [ev.left, ev.at];          // รูปแบบของตัวเสริม 1.0
            else if (e.pos === S.statusAt) S.fresh.add(ev.name);
        }
        for (const line of e.hunt.lines ?? []) say(line);
        if (e.hunt.steal) S.stealDay = e.hunt.day ?? S.day;
        for (const s of e.hunt.steal ?? []) {
            S.tried.add(s.foe);
            if (s.taken.length) S.stolen.set(s.foe, new Set(s.taken));
            // สกิลที่ชิงพลาด บอทเติมเข้ารายการเองไม่ได้
            for (const name of s.failed ?? []) if (!S.skills.has(name)) S.removed.add(name);
        }
        return true;
    },
    up(S, e, cfg, say) {
        const cur = S.skills.get(e.name) ?? e.from ?? 0;
        // การอัปที่กดไว้ก่อนมีกติกาแต้มแพงขึ้น (ไม่มี e.rule) ยังคิด 1 แต้ม แชตเดิมจึงไม่เปลี่ยน
        const cost = e.rule === 2 ? upCost(cfg, cur) : 1;
        if (!cur || cur >= 10 || S.sp < cost || (e.name === HUNTING && !cfg.steal)) return false;   // ตัดช่วงชิงแล้ว: แต้มที่เคยอัปได้คืน
        S.skills.set(e.name, cur + 1);
        S.sp -= cost;
        say(`ใช้ ${cost} แต้มสกิล อัปเกรด ${e.name} เป็น Lv.${cur + 1}${e.name === HUNTING ? ` (โอกาสช่วงชิง ${stealOdds(cfg, cur + 1)}%)` : ''}`);
        return true;
    },
    sell(S, e, cfg, say) {
        let total = 0;
        const sold = [];
        for (const [old, qty] of e.list) {
            const item = cfg.aliases[old] ?? old;
            const have = S.items.get(item) ?? 0, n = Math.min(have, qty);
            if (n <= 0) continue;
            S.items.set(item, have - n);
            total += priceOf(cfg, item) * n;
            sold.push(`${item} x${n}`);
        }
        if (!sold.length) return false;
        S.gold += total;
        say(`ขาย ${sold.join(', ')} ได้ ${money(total)}`);
        return true;
    },
    buy(S, e, cfg, say) {
        const p = cfg.potion;
        if (S.gold < p.price) return false;
        S.gold -= p.price;
        S.potions += 1;
        say(`ซื้อ${p.name} 1 ขวด (จ่าย ${money(p.price)})`);
        return true;
    },
    use(S, e, cfg, say, set) {
        if (S.potions < 1) return false;
        S.potions -= 1;
        const max = maxOf(S, cfg, 'hp'), next = Math.min(max, curOf(S, cfg, 'hp') + cfg.potion.heal);
        set('hp', next);
        say(`ฟรานดื่ม${cfg.potion.name} ตอนนี้ HP เป็น ${next}/${max} แล้ว`);
        return true;
    },
    // ดาบซ่อมตัวเอง: ใช้ MP ฟื้น HP ใบดาบ
    repair(S, e, cfg, say, set) {
        const r = cfg.swordHp;
        if (!r) return false;
        const max = maxOf(S, cfg, 'sword_hp'), now = bladeOf(S, cfg), mp = curOf(S, cfg, 'mp');
        if (now >= max || mp < r.repairMp) return false;
        const next = Math.min(max, now + r.repairHeal);
        set('sword_hp', next);
        set('mp', mp - r.repairMp);
        say(`อาจารย์ซ่อมใบดาบ (MP -${r.repairMp}) ตอนนี้ HP ดาบ ${next}/${max} MP ${mp - r.repairMp}`);
        return true;
    },
    job(S, e, cfg, say) {
        const job = cfg.jobs.find(j => j.id === e.job);
        if (!job || S.job === job.id) return false;
        // อาชีพลับ: swipe อาจทำให้สกิลหรือเควสต์ที่ใช้ปลดหายไป จึงเช็กเงื่อนไขซ้ำที่นี่ (อาชีพปกติคงพฤติกรรมเดิม)
        if (job.secret) {
            const owned = ownedSkills(S, cfg);
            if (!jobCheck(job, owned, aptitude(owned, cfg), S.done).ok) return false;
        }
        if (S.job) {
            if (S.gold < cfg.jobFee) return false;
            S.gold -= cfg.jobFee;
            say(`ฟรานเปลี่ยนอาชีพเป็น${job.name}ที่กิลด์ (จ่าย ${money(cfg.jobFee)})`);
        } else say(`ฟรานลงทะเบียนกับกิลด์นักผจญภัย อาชีพ${job.name} แรงก์ ${RANKS[S.rank]}`);
        S.job = job.id;
        return true;
    },
    accept(S, e, cfg, say) {
        const q = cfg.quests.find(x => x.id === e.quest);
        if (!q || !S.job || S.quests.has(q.id) || (q.rare && !S.posted.has(q.id))
            || RANKS.indexOf(q.rank) > S.rank || S.quests.size >= cfg.maxQuests) return false;
        S.quests.set(q.id, { since: e.pos, kills: 0 });
        say(`ฟรานรับเควสต์กิลด์ "${q.name}" (รางวัล ${money(q.gold)})`);
        return true;
    },
    abandon(S, e, cfg, say) {
        const q = cfg.quests.find(x => x.id === e.quest);
        if (!q || !S.quests.delete(q.id)) return false;
        say(`ฟรานยกเลิกเควสต์ "${q.name}"`);
        return true;
    },
    turnin(S, e, cfg, say) {
        const q = cfg.quests.find(x => x.id === e.quest);
        if (!q || !S.quests.has(q.id) || questProgress(S, q) < q.n) return false;
        if (q.item) S.items.set(q.item, S.items.get(q.item) - q.n);
        S.quests.delete(q.id);
        S.gold += q.gold;
        S.done.set(q.id, (S.done.get(q.id) ?? 0) + 1);
        S.posted.delete(q.id);
        const atTop = S.rank === RANKS.length - 1;
        let promoted = '';
        // นับเลื่อนแรงก์เฉพาะเควสต์แรงก์ตัวเองหรือต่ำกว่าหนึ่งขั้น
        if (S.rank < RANKS.length - 1 && RANKS.indexOf(q.rank) >= S.rank - 1) {
            S.rankProg += 1;
            if (S.rankProg >= cfg.rankNeed[S.rank]) {
                S.rank += 1;
                S.rankProg = 0;
                promoted = ` และได้เลื่อนเป็นแรงก์ ${RANKS[S.rank]}`;
            }
        }
        say(`ฟรานส่งเควสต์ "${q.name}" สำเร็จ ได้ ${money(q.gold)}${promoted}`);
        // แรงก์สูงสุด: ส่งงานแต่ละครั้งมีโอกาสที่ใบประกาศหายากจะขึ้นกระดาน (ผลทอย e.roll บันทึกไว้ตอนกด)
        if (atTop && e.roll < cfg.rareChance) {
            const waiting = cfg.quests.filter(x => x.rare && x.id !== q.id && !S.posted.has(x.id) && !S.quests.has(x.id));
            const next = waiting[Math.floor(e.roll / cfg.rareChance * waiting.length)];
            if (next) {
                S.posted.add(next.id);
                say(`มีใบประกาศหายากขึ้นกระดานกิลด์: "${next.name}"`);
            }
        }
        return true;
    },
    fuse(S, e, cfg, say) {
        const r = cfg.recipes.find(x => x.name === e.name);
        if (!r || S.skills.has(r.name) || S.sp < cfg.fusion.cost) return false;
        const lvs = r.from.map(n => S.skills.get(n) ?? 0);
        if (lvs.some(l => l < cfg.fusion.minLv)) return false;
        const lv = Math.min(...lvs);
        S.sp -= cfg.fusion.cost;
        S.skills.set(r.name, lv);
        S.removed.delete(r.name);
        S.fresh.add(r.name);
        say(`หลอมรวม ${r.from.join(' + ')} เป็นสกิลใหม่ "${r.name}" Lv.${lv}`);
        return true;
    },
    craft(S, e, cfg, say) {
        const g = cfg.gear.find(x => x.id === e.gear);
        if (!g || S.gear.has(g.id) || (g.rank && (!S.job || RANKS.indexOf(g.rank) > S.rank))) return false;
        const price = gearPrice(g, discountOf(S)), held = questHold(S, cfg);
        if (S.gold < price || g.items.some(([item, n]) => (S.items.get(item) ?? 0) - (held.get(item) ?? 0) < n)) return false;
        const before = gearStats(S, cfg).sets.filter(x => x.full).map(x => x.key);
        S.gold -= price;
        for (const [item, n] of g.items) S.items.set(item, S.items.get(item) - n);
        S.gear.add(g.id);
        S.pins.delete(g.id);
        S.worn[g.slot] = g.id;
        say(`กัลลัสทำ${g.name}ให้ฟรานเสร็จ ฟรานสวมใส่ทันที (จ่าย ${money(price)}, ${gearText(g)})`);
        for (const set of gearStats(S, cfg).sets) {
            if (set.full && !before.includes(set.key)) say(`ฟรานใส่${set.name}ครบชุดแล้ว ได้${set.bonus} (${gearText(set)})`);
        }
        return true;
    },
    wear(S, e, cfg, say) {
        const g = cfg.gear.find(x => x.id === e.gear);
        if (!g || !S.gear.has(g.id) || S.worn[g.slot] === g.id) return false;
        S.worn[g.slot] = g.id;
        say(`ฟรานเปลี่ยนมาใส่${g.name}`);
        return true;
    },
    pin(S, e, cfg) {
        const g = cfg.gear.find(x => x.id === e.gear);
        if (!g || S.gear.has(g.id)) return false;
        if (!S.pins.delete(g.id)) S.pins.add(g.id);
        return true;
    },
    // ออกเดินทาง: สุ่มเหตุการณ์ได้ครั้งเดียวต่อคำตอบของบอทหนึ่งครั้ง (e.roll บันทึกไว้ตอนกด)
    travel(S, e, cfg) {
        if (openTrip(S) || !cfg.travel.length || fighting(S) || (S.emg && !S.emg.done)) return false;
        const sum = cfg.travel.reduce((a, x) => a + (x.w ?? 1), 0);
        let at = e.roll * sum;
        const ev = cfg.travel.find(x => (at -= x.w ?? 1) < 0) ?? cfg.travel[cfg.travel.length - 1];
        // ของจากมอนแรงก์ B ขึ้นไปต้องล่าเอง พ่อค้าข้างทางไม่มีขาย
        const all = [...new Set(cfg.gear.flatMap(g => g.items.map(x => x[0])))];
        const sold = new Set(cfg.monsters.filter(m => cfg.rankLevel[m[1]] <= cfg.rankLevel.C).map(m => cfg.materials[m[0]]?.[0]));
        const wanted = all.some(x => sold.has(x)) ? all.filter(x => sold.has(x)) : all;
        const item = wanted[Math.floor(e.loot * wanted.length)];
        S.travel = { id: e.id, ev, bot: S.botAt, offer: [item, priceOf(cfg, item) * 2], done: null };
        return true;
    },
    pick(S, e, cfg, say, set) {
        const t = openTrip(S);
        const ch = t?.ev.choices.find(c => c.id === e.opt);
        if (!ch || t.id !== e.travel || t.done) return false;
        const st = choiceState(S, cfg, t, ch);
        if (!st.ok) return false;
        const won = st.chance === undefined || e.roll * 100 < st.chance;
        const out = [];
        pay(S, cfg, ch, st, set, out);
        effects(S, cfg, (won ? ch.win : ch.lose) ?? {}, e.loot, set, out);
        if (ch.fight) S.sanction[ch.fight] = 3;
        if (ch.offer) {
            S.items.set(t.offer[0], (S.items.get(t.offer[0]) ?? 0) + 1);
            out.push(`ได้ ${t.offer[0]} x1`);
        }
        if (ch.sell) {
            let total = 0;
            for (const [item, n] of freeItems(S, cfg)) {
                total += Math.floor(priceOf(cfg, item) * n * ch.sell);
                S.items.set(item, S.items.get(item) - n);
            }
            S.gold += total;
            out.push(`ขายวัตถุดิบได้ ${money(total)}`);
        }
        const story = (won ? ch.winText : ch.loseText) ?? '';
        t.done = { opt: ch.id, won: st.chance === undefined ? null : won, story, result: out.join(', ') };
        return true;
    },
    // เลือกทางรับมือเหตุฉุกเฉิน
    rescue(S, e, cfg, say, set) {
        const em = S.emg, ch = em?.ev.choices.find(c => c.id === e.opt);
        if (!ch || em.id !== e.emg || em.done) return false;
        const st = choiceState(S, cfg, em, ch);
        if (!st.ok) return false;
        const won = st.chance === undefined || e.roll * 100 < st.chance, out = [];
        pay(S, cfg, ch, st, set, out);
        effects(S, cfg, (won ? ch.win : ch.lose) ?? {}, e.loot, set, out);
        if (won && ch.foe) S.sanction[ch.foe[0]] = ch.foe[1];
        em.done = { opt: ch.id, won: st.chance === undefined ? null : won, story: (won ? ch.winText : ch.loseText) ?? '', result: out.join(', ') };
        em.doneAt = S.botAt;
        return true;
    },
    // ปุ่มเรียกเหตุฉุกเฉิน (ใช้ในหน้า DEV)
    alarm(S, e, cfg, say) {
        if (!cfg.full || !S.started || (S.emg && !S.emg.done)) return false;
        return spawn(S, cfg, e.roll, e.id, say);
    },
    edit(S, e, cfg, say, set) {
        const s = e.set ?? {};
        if (s.lv !== undefined) {
            set('lv', s.lv);
            S.lvTop = s.lv;
        }
        if (s.lv !== undefined || s.exp !== undefined) S.expTop = null;
        for (const key of cfg.swordHp ? ['hp', 'mp', 'sword_hp'] : ['hp', 'mp']) {
            if (s[`${key}Max`] === undefined) continue;
            if (cfg.full) S.offsets[key] += s[`${key}Max`] - maxOf(S, cfg, key);
            else set(`${key}Max`, s[`${key}Max`]);
        }
        for (const key of ['hp', 'mp', 'sword_hp', 'exp', 'bond']) if (s[key] !== undefined) set(key, s[key]);
        if (s.sp !== undefined) S.sp = s.sp;
        if (s.gold !== undefined) S.gold = s.gold;
        if (s.rank !== undefined) [S.rank, S.rankProg] = [s.rank, 0];
        for (const [name, lv] of e.add ?? []) {
            S.skills.set(name, lv);
            S.removed.delete(name);
        }
        for (const name of e.remove ?? []) {
            S.skills.delete(name);
            S.removed.add(name);
        }
        say('ผู้ถือปรับค่าในระบบ ให้ใช้ค่าที่ยืนยันด้านล่าง');
        return true;
    },
};

// ---------- ผลของตัวเลือก (เดินทางและเหตุฉุกเฉิน) ----------

function pay(S, cfg, ch, st, set, out) {
    if (st.gold) {
        S.gold -= st.gold;
        out.push(`จ่าย ${money(st.gold)}`);
    }
    if (ch.cost?.mp) {
        set('mp', curOf(S, cfg, 'mp') - ch.cost.mp);
        out.push(`MP -${ch.cost.mp}`);
    }
    if (ch.cost?.potion) {
        S.potions -= ch.cost.potion;
        out.push(`ใช้${cfg.potion.name} ${ch.cost.potion} ขวด`);
    }
}

function effects(S, cfg, fx, loot, set, out) {
    if (fx.gold !== undefined) {
        const amount = Array.isArray(fx.gold) ? fx.gold[0] + Math.floor(loot * (fx.gold[1] - fx.gold[0] + 1)) : fx.gold;
        const g = Math.max(amount, -S.gold);
        S.gold += g;
        if (g) out.push(g > 0 ? `ได้ ${money(g)}` : `เสีย ${money(-g)}`);
    }
    if (fx.hp) {
        // โดนดาเมจ: ชุดช่วยลดตามพลังป้องกัน (อย่างน้อยยังโดน 1)
        const delta = fx.hp < 0 ? -Math.max(1, Math.round(-fx.hp * (100 - gearStats(S, cfg).cut) / 100)) : fx.hp;
        const cur = curOf(S, cfg, 'hp'), next = Math.max(1, Math.min(maxOf(S, cfg, 'hp'), cur + delta));
        set('hp', next);
        if (next !== cur) out.push(`HP ${next > cur ? '+' : ''}${next - cur}`);
        if (delta !== fx.hp) out.push(`ชุดช่วยลดดาเมจจาก ${-fx.hp} เหลือ ${-delta}`);
    }
    if (fx.bond) {
        set('bond', Math.max(0, Math.min(100, (S.over.bond ?? num(S.fields.bond, 0)) + fx.bond)));
        out.push(`ความผูกพัน ${fx.bond > 0 ? '+' : ''}${fx.bond}`);
    }
    if (fx.potion) {
        S.potions += fx.potion;
        out.push(`ได้${cfg.potion.name} ${fx.potion} ขวด`);
    }
    if (fx.loot) {
        const pool = cfg.monsters.filter(m => cfg.rankLevel[m[1]] <= cfg.rankLevel.D).map(m => cfg.materials[m[0]]?.[0]).filter(Boolean);
        const item = pool[Math.floor(loot * pool.length)] ?? cfg.stone[0];
        S.items.set(item, (S.items.get(item) ?? 0) + fx.loot);
        out.push(`ได้ ${item} x${fx.loot}`);
    }
}

// ---------- เหตุฉุกเฉิน ----------

const fighting = S => S.rule >= RULE && S.foes.length > 0;

function spawn(S, cfg, roll, id, say) {
    const pool = cfg.emergency.filter(x => !x.guild || S.job);
    if (!pool.length) return false;
    let at = roll * pool.reduce((a, x) => a + (x.w ?? 1), 0);
    const ev = pool.find(x => (at -= x.w ?? 1) < 0) ?? pool[pool.length - 1];
    S.emg = { id, ev, replies: 0, done: null, doneAt: null };
    say(`⚠ เหตุฉุกเฉิน: ${ev.title}`);
    return true;
}

// เลือกไม่ทัน
function lapse(S, m, cfg, say, i) {
    const counted = (m.statusTs ?? 0) > 0;
    const set = (key, value) => { if (!counted) adjust(S, cfg, key, value); };
    const out = [], late = S.emg.ev.late;
    effects(S, cfg, late, 0.5, set, out);
    S.emg.done = { opt: null, won: false, story: late.text, result: out.join(', ') };
    S.emg.doneAt = i;
    say(`เหตุฉุกเฉินสายเกินไป: ${late.text}${out.length ? ` (${out.join(', ')})` : ''}`);
}

// เรียกหลังคำตอบของบอทแต่ละข้อความ: นับเวลา หรือสุ่มเหตุใหม่จากเมล็ดของคำตอบ (คิดใหม่กี่ครั้งก็ได้ผลเดิม)
function emergencyTick(S, m, i, cfg, say) {
    if (S.emg) {
        if (!S.emg.done) { if (++S.emg.replies >= S.emg.ev.limit) lapse(S, m, cfg, say, i); }
        else if (S.emg.doneAt < i) [S.emg, S.emgEnd] = [null, S.bots];
        return;
    }
    if (!cfg.full || !S.started || (m.rule ?? 0) < RULE || m.seed === undefined) return;
    const resting = S.emgEnd !== null && S.bots - S.emgEnd <= cfg.emergencyGap;
    if (S.bots < cfg.emergencyFrom || resting || fighting(S)) return;
    const mode = S.fields.mode ?? '', pace = /สบาย/.test(mode) ? 0.6 : /โหด/.test(mode) ? 1.6 : 1;
    if (luck(`${m.seed}|emg`) < cfg.emergencyRate * pace) spawn(S, cfg, luck(`${m.seed}|which`), `e${i}-${m.seed}`, say);
}

/**
 * messages: [{ isUser, isSystem, isNarrator, mes, hunt, statusTs, anchors }]
 * journal:  [{ id, at, ts, t, ... }] เหตุการณ์ที่ผู้เล่นกด (ผูกกับข้อความล่าสุดในตอนนั้น)
 *           id เป็นรหัสของเหตุการณ์ ส่วนรหัสเควสต์/อาชีพอยู่ในช่อง quest และ job
 * upTo = อ่านสถานะถึงข้อความไหน (ตอน swipe จะไม่อ่านข้อความที่กำลังถูกแทน)
 */
export function compute({ messages, journal = [], cfg, upTo = messages.length - 1 }) {
    const S = {
        started: false, statusAt: -1, fields: {}, over: {}, prey: [],
        lv: 1, lvTop: 1, sp: 0, skills: new Map(), removed: new Set(), fresh: new Set(), offsets: { hp: 0, mp: 0, sword_hp: 0 },
        gold: cfg.startGold, potions: cfg.startPotions, items: new Map(),
        job: null, rank: 0, rankProg: 0, quests: new Map(), done: new Map(), posted: new Set(),
        gear: new Set(), worn: {}, pins: new Set(), travel: null, botAt: -1,
        news: [], events: 0, applied: new Set(),
        foes: [], absorbed: [], tried: new Set(), stolen: new Map(), day: 1, stealDay: null, stones: 0,
        rule: 0, stale: {}, credit: 0, expTop: null, franTop: 0, rejected: [], expFixed: false, sanction: {},
        emg: null, emgEnd: null, bots: 0,
    };
    const end = messages.length - 1;
    const anchor = new Map();
    messages.forEach((m, i) => (m.anchors ?? []).forEach(id => anchor.set(id, i)));
    const events = [];
    messages.slice(0, upTo + 1).forEach((m, i) => {
        if (m.hunt) events.push({ t: 'hunt', pos: i, ts: m.hunt.ts ?? 0, hunt: m.hunt });
    });
    for (const e of journal) {
        const pos = anchor.get(e.id) ?? e.at;
        if (pos >= 0 && pos <= end) events.push({ ...e, pos });
    }
    events.sort((a, b) => a.pos - b.pos || a.ts - b.ts);
    // ประกาศผลครั้งเดียว: เฉพาะเหตุการณ์ที่บอทยังไม่ได้ตอบต่อ
    const replied = lastBot(messages.slice(0, upTo + 1));
    let k = 0;
    for (let i = 0; i <= end; i++) {
        if (i <= upTo) {
            const tell = text => i >= replied && S.news.push(text);
            applyStatus(S, messages[i], i, cfg, tell);
            if (isBot(messages[i])) {
                S.botAt = i;
                S.bots += 1;
                emergencyTick(S, messages[i], i, cfg, tell);
            }
        }
        for (; k < events.length && events[k].pos === i; k++) {
            const e = events[k];
            const news = i >= replied;
            const say = text => news && S.news.push(text);
            // สถานะที่ "ขอใหม่" รวมผลของเหตุการณ์ก่อนหน้าไว้แล้ว จึงไม่บวกค่าซ้ำ
            const counted = (messages[i].statusTs ?? 0) >= e.ts;
            const set = (key, value) => { if (!counted) adjust(S, cfg, key, value); };
            if (APPLY[e.t]?.(S, e, cfg, say, set)) {
                S.events += 1;
                if (e.id) S.applied.add(e.id);
            }
        }
    }
    return S;
}

// ---------- อาชีพ ----------

export function aptitude(owned, cfg) {
    return Object.fromEntries(APTS.map(k => [k, (cfg.aptBase[k] ?? 1) + (cfg.apt[k] ?? []).filter(n => owned.has(n)).length]));
}
export function jobCheck(job, owned, apt, done) {
    const anyOk = !job.any || job.any.some(n => owned.has(n));
    const lack = (job.all ?? []).filter(n => !owned.has(n));
    const aptOk = !job.apt || apt[job.apt[0]] >= job.apt[1];
    const alt = !!job.orApt && apt[job.orApt[0]] >= job.orApt[1];
    // อาชีพลับต้องส่งเควสต์ของมันสำเร็จก่อนด้วย
    const questOk = !job.quest || (done?.get(job.quest) ?? 0) > 0;
    const ok = questOk && ((anyOk && !lack.length && aptOk) || alt);
    if (ok) {
        const by = [...(job.all ?? []), ...(job.any ?? []).filter(n => owned.has(n)).slice(0, 1)];
        const free = !job.any && !job.all && !job.apt && !job.orApt;
        return { ok, why: free ? 'เลือกได้เสมอ' : `ปลดด้วย ${by.join(', ') || `${job.orApt[0]} ${job.orApt[1]}`}` };
    }
    if (!anyOk) lack.push(job.orApt || job.any.length > 2 ? job.need : job.any.join('/'));
    if (!aptOk) lack.push(`${job.apt[0]} ${job.apt[1]}`);
    if (!questOk) lack.push('เควสต์ใบประกาศหายาก');
    return { ok, why: `ขาด ${lack.join(', ')}` };
}

// ---------- เหตุการณ์ระหว่างเดินทาง ----------

// ตัวเลือกกดได้ไหม ต้องจ่ายอะไร และโอกาสสำเร็จเท่าไร
export function choiceState(S, cfg, t, ch) {
    const cost = ch.cost ?? {};
    const gold = ch.offer ? t.offer[1] : cost.gold ?? 0;
    let why = '';
    if (ch.need && !ownedSkills(S, cfg).has(ch.need)) why = `ต้องมีสกิล${ch.need}`;
    else if (gold > S.gold) why = 'เงินไม่พอ';
    else if ((cost.mp ?? 0) > curOf(S, cfg, 'mp')) why = 'MP ไม่พอ';
    else if ((cost.potion ?? 0) > S.potions) why = 'ไม่มีน้ำยา';
    else if (ch.sell && !freeItems(S, cfg).length) why = 'ไม่มีของที่ขายได้';
    const stats = gearStats(S, cfg).total;
    let bonus = ch.stat === 'fight' ? stats.dice * 5 : ch.stat === 'run' ? stats.dodge : 0;
    if (ch.foe) bonus += foeDice(S, cfg, ch.foe[0]) * 10;
    const chance = ch.chance === undefined ? undefined : Math.max(5, Math.min(95, ch.chance + bonus));
    const label = ch.offer ? `ซื้อ${t.offer[0]} 1 ชิ้น (${money(gold)})` : ch.label;
    return { ok: !why, why, chance, gold, label };
}

// ---------- ข้อมูลสำหรับหน้าจอ ----------

export function skillInfo(name, cfg) {
    return cfg.skills[name] ?? cfg.recipes.find(r => r.name === name)?.info
        ?? ['สกิลใหม่', 'สกิลที่เพิ่งค้นพบ ดูรายละเอียดจากเนื้อเรื่อง', '? MP'];
}
export const monsterSkills = cfg => new Set(cfg.monsters.flatMap(m => [m[2], m[3]]));

// ---------- ATK / DEF ----------
// คิดจากค่าที่มีอยู่แล้วทั้งหมด บอทไม่ต้องจำหรือรายงานเพิ่ม
export const EVO = [0, 10, 30, 60, 100, 150];          // หินเวทสะสมที่ต้องถึงของวิวัฒนาการแต่ละแรงค์
export const evoRank = cores => EVO.filter(n => cores >= n).length;
const JOB_STAT = {                                     // อาชีพ: [ATK, DEF]
    sword: [40, 10], magic: [25, 10], mage: [0, 0], healer: [0, 30], shadow: [35, 0],
    breaker: [20, 40], hunter: [30, 15], dragon: [60, 50], night: [50, -20],
};
const FOE_STAT = { F: [60, 60], E: [90, 100], D: [130, 150], C: [200, 230], B: [290, 340], A: [420, 500] };  // มอน: [ATK, DEF] ตามแรงก์

function foeDice(S, cfg, name) {
    const m = cfg.monsters.find(x => x[0] === name);
    if (!m) return 0;
    const v = { cores: S.stones, lv: curLv(S), franLv: franLv(S), def: gearStats(S, cfg).total.def };
    return versus(sheetOf(S, cfg, v, ownedSkills(S, cfg)), { name, rank: m[1], boss: !!m[4] })?.dice ?? 0;
}

function sheetOf(S, cfg, v, owned) {
    const rank = evoRank(v.cores), job = JOB_STAT[S.job] ?? [0, 0];
    const lvSum = kind => (cfg.apt[kind] ?? []).reduce((a, n) => a + (owned.get(n) ?? 0), 0);
    const total = parts => ({ total: Math.max(0, parts.reduce((a, p) => a + p[1], 0)), parts: parts.filter((p, i) => i === 0 || p[1]) });
    const atk = total([['พื้นฐาน', 120], ['เลเวลดาบ', 12 * (v.lv - 1)], ['สกิลสายดาบ', 6 * lvSum('ดาบ')], ['อาชีพ', job[0]], ['วิวัฒนาการ', 50 * (rank - 1)]]);
    const def = total([['พื้นฐาน', 80], ['เลเวลฟราน', 8 * (v.franLv - 1)], ['สกิลสายทรหด', 6 * lvSum('ทรหด')], ['อาชีพ', job[1]], ['วิวัฒนาการ', 20 * (rank - 1)], ['อุปกรณ์', v.def ?? 0]]);
    return { atk, def, rank, cores: v.cores, next: EVO[rank] ?? null };
}
// เทียบกับมอนตรงหน้า: ATK ได้แต้มเต๋า DEF เปลี่ยนดาเมจที่โดน
export function versus(sheet, foe) {
    const base = FOE_STAT[foe?.rank];
    if (!base) return null;
    const boost = foe.boss ? 1.25 : 1, atk = Math.round(base[0] * boost), def = Math.round(base[1] * boost);
    const dice = Math.max(-2, Math.min(3, Math.trunc((sheet.atk.total - def) / 50)));
    const raw = (atk / Math.max(1, sheet.def.total) - 1) * 25;
    const dmg = Math.max(-30, Math.min(30, Math.round(raw / 5) * 5)) || 0;
    return { name: foe.name, rank: foe.rank, boss: foe.boss, atk, def, dice, dmg };
}
export const versusNote = x => `เทียบกับ${x.name}: เต๋าต่อสู้ ${x.dice > 0 ? '+' : ''}${x.dice} · ดาเมจที่ฟรานโดน ${x.dmg > 0 ? 'มากขึ้น' : x.dmg < 0 ? 'น้อยลง' : 'เท่าปกติ'}${x.dmg ? ` ราว ${Math.abs(x.dmg)}%` : ''}`;

export function viewOf(S, messages, cfg) {
    const d = S.fields;
    const skills = [...ownedSkills(S, cfg)].map(([name, lv]) => ({ name, lv, cost: lv < 10 ? upCost(cfg, lv) : 0, info: skillInfo(name, cfg), fresh: S.fresh.has(name) }));
    const owned = new Map(skills.map(s => [s.name, s.lv]));
    const lv = curLv(S);
    const live = S.statusAt >= 0 && messages.slice(S.statusAt + 1).every(m => m.isSystem || m.isNarrator);
    const hunted = cfg.steal ? messages[S.statusAt]?.hunt?.done ?? null : null;
    // การ์ดตามมังงะ: ช่วงชิงใช้กับศัตรูที่ยังไม่ตาย และต้องปลดล็อกก่อน
    const unlocked = cfg.steal && (!cfg.absorb || owned.has(HUNTING));
    // ช่วงชิงแบบมีรอบพัก: เหลืออีกกี่วันของเรื่องถึงใช้ได้อีก
    const weekly = cfg.steal && !!cfg.absorb && cfg.stealEvery > 0;
    const stealWait = weekly && S.stealDay !== null ? Math.max(0, S.stealDay + cfg.stealEvery - S.day) : 0;
    const targets = !cfg.steal ? []
        : !cfg.absorb ? S.prey
        : !unlocked ? []
        : weekly ? (hunted || !stealWait ? S.foes : [])
        : S.foes.filter(p => hunted || !S.tried.has(p.name));
    const prey = targets.filter(p => p.skills.length && !p.locked);
    // ใบดาบร้าว (HP ดาบ 0) ใช้สกิลไม่ได้ รวมถึงช่วงชิง
    const cracked = !!cfg.swordHp && bladeOf(S, cfg) <= 0;
    const v = {
        started: S.started, statusAt: S.statusAt, full: cfg.full,
        missing: S.started && lastBot(messages) > S.statusAt,
        live, prey: live && (hunted || !cracked) ? prey : [], hunted, canHunt: live && prey.length > 0 && !hunted && !cracked, cracked,
        lockedPrey: live ? [...new Set([...S.prey, ...(unlocked ? S.foes : [])].filter(p => p.locked).map(p => p.name))] : [],
        absorb: !!cfg.absorb, unlocked, absorbed: live ? S.absorbed : [],
        weekly, stealWait, day: S.day, stealEvery: cfg.stealEvery, stealPenalty: cfg.stealPenalty,
        steal: !!cfg.steal,
        tried: live && cfg.steal && !weekly ? S.foes.filter(p => S.tried.has(p.name)).map(p => p.name) : [],
        loc: d.loc || '-', time: d.time || '-', mode: d.mode || 'ปกติ', cores: cfg.full && cfg.absorb ? S.stones : num(d.cores, 0),
        mood: d.mood || '-', dice: has(d.dice) ? d.dice : '', notice: has(d.notice) && !falseLevelUp(d.notice, lv, S.expFixed || S.rejected.length > 0, skills.map(s => s.name)) ? d.notice : '', quest: has(d.quest) ? d.quest : '',
        choices: String(d.choices ?? '').split(/[|｜]/).map(x => x.trim()).filter(has),
        lv,
        exp: [S.over.exp ?? pair(d.exp, 0)[0], pair(d.exp, lv * 100)[1] || lv * 100],
        hp: [curOf(S, cfg, 'hp'), maxOf(S, cfg, 'hp')], mp: [curOf(S, cfg, 'mp'), maxOf(S, cfg, 'mp')],
        sword: cfg.swordHp ? [bladeOf(S, cfg), maxOf(S, cfg, 'sword_hp')] : null,
        bond: S.over.bond ?? num(d.bond, 0), franLv: franLv(S),
        sp: S.sp, skills, odds: stealOdds(cfg, owned.get(HUNTING) ?? 1),
        gold: S.gold, potions: S.potions, rank: S.rank, rankProg: S.rankProg,
    };
    if (!cfg.full) return v;

    v.job = jobOf(S, cfg);
    v.apt = aptitude(owned, cfg);
    v.jobs = cfg.jobs.map(j => ({ ...j, ...jobCheck(j, owned, v.apt, S.done), current: j.id === S.job }));
    v.quests = cfg.quests.map(q => {
        const active = S.quests.has(q.id), have = active || q.item ? questProgress(S, q) : 0;
        const rank = RANKS.indexOf(q.rank), posted = S.posted.has(q.id);
        const hidden = !active && (q.rare ? !posted : rank > S.rank + 1);
        return { ...q, active, posted, have, ready: active && have >= q.n, locked: rank > S.rank, hidden, times: S.done.get(q.id) ?? 0, order: rank };
    });
    v.rareWaiting = S.rank === RANKS.length - 1 && v.quests.some(q => q.rare) && !v.quests.some(q => q.rare && !q.hidden);
    v.activeCount = S.quests.size;
    const quest = questHold(S, cfg), pinned = pinHold(S, cfg);
    v.items = [...S.items].filter(([, n]) => n > 0).map(([name, qty]) => {
        const q = quest.get(name) ?? 0, need = q + (pinned.get(name) ?? 0);
        return { name, qty, price: priceOf(cfg, name), need, forQuest: q > 0, free: Math.max(0, qty - need) };
    });
    const stats = gearStats(S, cfg), off = discountOf(S);
    v.discount = off;
    v.gear = cfg.gear.map(g => {
        const owns = S.gear.has(g.id), price = gearPrice(g, off);
        const needs = g.items.map(([item, n]) => [item, Math.max(0, (S.items.get(item) ?? 0) - (quest.get(item) ?? 0)), n]);
        const locked = !!g.rank && (!v.job || RANKS.indexOf(g.rank) > S.rank);
        return {
            ...g, owns, worn: S.worn[g.slot] === g.id, price, needs, locked, pinned: S.pins.has(g.id), fxText: fxText(g.fx),
            ready: !owns && !locked && S.gold >= price && needs.every(([, have, n]) => have >= n),
        };
    });
    v.slots = SLOTS.map(([key, label]) => ({ key, label, item: v.gear.find(g => g.slot === key && g.worn) ?? null }));
    v.sets = stats.sets.map(x => ({ ...x, fxText: gearText(x) }));
    v.def = stats.total.def;
    v.cut = stats.cut;
    v.res = stats.res;
    v.sheet = sheetOf(S, cfg, v, owned);
    // ศัตรูที่ยังยืนอยู่มาก่อน ถ้าไม่มีใช้ตัวที่เพิ่งล้ม
    const facing = live ? S.foes.find(p => p.rank) : null, fallen = live && !facing ? S.prey.find(p => p.rank) : null;
    const vs = versus(v.sheet, facing ?? fallen);
    v.sheet.vs = vs && { ...vs, alive: !!facing };
    v.fighting = fighting(S);
    v.rejected = live ? S.rejected : [];
    v.expFixed = live && S.expFixed;
    const em = shownEmergency(S);
    v.emg = em && {
        id: em.id, icon: em.ev.icon, title: em.ev.title, text: em.ev.text, done: em.done, left: em.ev.limit - em.replies,
        line: em.done ? em.ev.choices.find(c => c.id === em.done.opt)?.line ?? '' : '',
        choices: em.done ? [] : em.ev.choices.map(c => ({ id: c.id, ...choiceState(S, cfg, em, c) })),
    };
    const t = openTrip(S);
    v.travel = t && {
        id: t.id, icon: t.ev.icon, title: t.ev.title, text: t.ev.text, done: t.done,
        line: t.done ? t.ev.choices.find(c => c.id === t.done.opt)?.line ?? '' : '',
        choices: t.done ? [] : t.ev.choices.map(c => ({ id: c.id, open: c.open ?? null, ...choiceState(S, cfg, t, c) })),
    };
    v.recipes = cfg.recipes.map(r => {
        const owns = owned.has(r.name);
        const missing = r.from.filter(n => !owned.has(n));
        const low = r.from.filter(n => owned.has(n) && owned.get(n) < cfg.fusion.minLv);
        const lack = [missing.length ? `ขาด ${missing.join(', ')}` : '', ...low.map(n => `${n} Lv ${owned.get(n)} (ต้อง ${cfg.fusion.minLv})`)].filter(Boolean).join(' · ');
        return {
            ...r, owns, from: r.from, lvs: r.from.map(n => owned.get(n) ?? 0),
            hidden: !!r.secret && !owns && missing.length > 0,
            state: owns ? 'มีแล้ว' : lack || 'พร้อม',
            ready: !owns && !missing.length && !low.length,
        };
    });
    return v;
}

// เหตุฉุกเฉินที่ยังต้องแสดง: ยังไม่ได้เลือก หรือเพิ่งจบและบอทยังไม่ได้เล่า
const shownEmergency = S => (S.emg && (!S.emg.done || S.emg.doneAt === S.botAt) ? S.emg : null);

// ---------- ช่วงชิง ----------

export function rollHunt(v, rng = Math.random, only = null) {
    if (!v.canHunt) return null;
    const owned = new Map(v.skills.map(s => [s.name, s.lv]));
    const log = [], rows = [], lines = [], steal = [], tries = [];
    // only = ชื่อเป้าหมายที่เลือก (ช่วงชิงแบบมีรอบพัก เลือกได้ตัวเดียว)
    const targets = only ? v.prey.filter(p => p.name === only) : v.weekly ? v.prey.slice(0, 1) : v.prey;
    if (!targets.length) return null;
    for (const p of targets) {
        const got = [], missed = [];
        for (const [name, top] of p.skills) {
            const die = Math.min(100, Math.floor(rng() / 0.01) + 1), ok = die <= v.odds, own = owned.get(name) ?? 0;
            const next = Math.max(own ? Math.min(10, own + 1) : 1, top);
            rows.push([`${targets.length > 1 ? `${p.name}: ` : ''}${name} · ทอยได้ ${die} (ต้อง ${v.odds} ลงมา) ${ok ? `✓ ได้ Lv.${next}` : '✗ พลาด'}`, ok]);
            tries.push({ foe: p.name, name, die, ok, lv: next });
            if (ok) {
                owned.set(name, next);
                log.push({ name, lv: next });
                got.push(`${name} Lv.${next} (ทอย ${die})`);
            } else missed.push(`${name} (ทอย ${die})`);
        }
        const taken = log.slice(log.length - got.length).map(e => e.name);
        steal.push({ foe: p.name, taken, failed: p.skills.map(s => s[0]).filter(n => !owned.has(n)) });
        const lost = v.absorb && got.length ? ` (${p.name}ยังไม่ตาย แต่เสียสกิลนั้นไปแล้ว)` : '';
        lines.push(`ช่วงชิงจาก${p.name} โอกาส ${v.odds}% : ${got.length ? `สำเร็จ ได้ ${got.join(', ')}` : 'ล้มเหลว ไม่ได้สกิลใหม่'}${missed.length ? `, พลาด ${missed.join(', ')}` : ''}${lost}`);
    }
    return { log, done: { rows }, lines, tries, ts: Date.now(), ...(v.absorb ? { steal, day: v.day } : {}) };
}

// ---------- กันบอทแต่งผลช่วงชิง ----------

// ประกาศหนึ่งชิ้น = 【...】 หรือ 【ผู้ประกาศ】/【ระบบ】 ที่ตามด้วยข้อความในบรรทัดเดียวกัน
const ANNOUNCE = /【\s*(?:ผู้ประกาศ|ระบบ)\s*】[^\n【]*|【[^】]{0,300}】/g;
const GAINED = /ได้รับสกิล|ได้สกิล|สกิลใหม่|เรียนรู้สกิล/;
const STOLE = /ช่วงชิง[^】]{0,80}?(สำเร็จ|ล้มเหลว|พลาด)|(เริ่ม|ทำงาน)[^】]{0,40}ช่วงชิง/;
const CHANCE = /มีโอกาส|โอกาส(ที่จะ)?ช่วงชิง/;

// hunt = ผลช่วงชิงที่บอทได้รับก่อนเขียนคำตอบนี้ (null = ยังไม่มีการช่วงชิง ผลใด ๆ จึงแต่งเอง)
// บอทไม่รู้ว่ามอนไม่ถูกนับจนกว่าจะถึงตาถัดไป ประกาศดาบเลเวลอัปของตานั้นจึงอาจไม่จริง
function falseLevelUp(text, lv, capped, skills) {
    if (!/เลเวล|\blv|level/i.test(text) || !/อัป|อัพ|เพิ่มเป็น|ขึ้นเป็น|level\s*up/i.test(text)) return false;
    if (/ฟราน|สกิล|ยังไม่|ต้อง/.test(text) || [...skills].some(n => text.includes(n))) return false;
    const claimed = Math.max(0, ...[...text.matchAll(/(?:เลเวล|\blv|level|→)[^\d\n]{0,20}(\d+)/gi)].map(x => Number(x[1])));
    return claimed ? claimed > lv : capped;
}

function madeUp(text, hunt, owned, skills, absorbing) {
    if (CHANCE.test(text)) return false;
    const named = [...skills].filter(n => text.includes(n));
    // การ์ดตามมังงะ: "ปลดล็อกช่วงชิงสำเร็จ" คือการได้สกิล ไม่ใช่ผลการช่วงชิง
    const stole = STOLE.test(text) && !(absorbing && /ปลดล็อก|ได้รับสกิล|ได้สกิล/.test(text));
    // ประกาศปลดล็อกช่วงชิงทั้งที่ยังไม่ได้หินเวทบอส = แต่งเอง
    if (absorbing && !owned.has(HUNTING) && /ปลดล็อก[^】]{0,40}ช่วงชิง|ช่วงชิง[^】]{0,20}ปลดล็อก/.test(text) && !/ยังไม่|ยังล็อก/.test(text)) return true;
    if (!(stole || (GAINED.test(text) && named.length))) return false;
    // สกิลจากหินเวทเป็นของจริง พูดถึงได้ถ้ามีอยู่แล้ว
    if (absorbing && !stole) return named.some(n => !owned.has(n));
    if (!hunt) return true;
    if (/ล้มเหลว|พลาด|ไม่สำเร็จ|ไม่ได้/.test(text)) return false;
    return named.some(n => !owned.has(n)) || (!hunt.log?.length && /ช่วงชิง/.test(text) && /สำเร็จ/.test(text));
}

// ตัดผลช่วงชิงและเลเวลอัปที่บอทเขียนเองออกจากคำตอบ (ทั้งในเนื้อเรื่องและบรรทัด notice)
// S = สถานะก่อนคำตอบนี้, own = ผลช่วงชิงที่กดบนคำตอบนี้แล้ว (บอทอาจเขียนต่อหลังกด)
export function scrubClaims(mes, S, hunt, cfg, own = null, seed, rule = 0) {
    const fields = parseFields(statusBlock(mes) ?? '');
    const prey = parsePrey(fields.prey, cfg), foes = cfg.absorb ? parsePrey(fields.foe, cfg) : [];
    const skills = new Set([...monsterSkills(cfg), ...[...prey, ...foes].flatMap(p => p.skills.map(s => s[0])), ...(cfg.absorb ? [HUNTING] : [])]);
    const known = [hunt, own].filter(Boolean);
    const result = known.length ? { log: known.flatMap(h => h.log ?? []) } : null;
    const owned = new Map([...S.skills, ...(own?.log ?? []).map(e => [e.name, e.lv])]);
    // การ์ดตามมังงะ: มอนที่ตายในคำตอบนี้ ดาบได้สกิลของมันจริง
    const after = Object.assign(structuredClone(S), { expFixed: false, rejected: [] });
    applyStatus(after, { mes, seed, rule }, Infinity, cfg);
    if (cfg.absorb) for (const [name, lv] of after.skills) if (!owned.has(name)) owned.set(name, lv);
    const lv = curLv(after), capped = after.expFixed || after.rejected.length > 0;
    const fake = text => madeUp(text, result, owned, skills, cfg.absorb) || falseLevelUp(text, lv, capped, skills);
    const cut = [];
    let note = !cfg.absorb && prey.length && !own ? '【ผู้ประกาศ】 ตรวจพบเป้าหมายที่ช่วงชิงได้ รออาจารย์สั่งช่วงชิง' : '';
    const prose = part => part.replace(ANNOUNCE, unit => {
        if (!fake(unit)) return unit;
        cut.push(unit);
        const out = note;
        note = '';
        return out;
    });
    const status = block => block.replace(/^([ \t]*\**notice\**[ \t]*[:：][ \t]*)(.+)$/mi, (all, head, body) => {
        const wrapped = /^【.*】\s*$/.test(body);
        let dropping = false;
        const keep = (wrapped ? body.trim().slice(1, -1) : body).split(/\s*[,，]\s*/).filter(part => {
            // รายการสกิลที่ต่อจากประกาศปลอม เช่น "ได้รับสกิล: ก Lv.1, ข Lv.1"
            // และค่าที่ต่อท้ายประกาศเลเวลอัปปลอม เช่น "MP สูงสุด +5, SP +1"
            dropping = (dropping && ([...skills].some(n => part.trim().startsWith(n)) || /^(MP|HP|SP|ATK|DEF|แต้มสกิล|พลังเวท)/i.test(part.trim()))) || fake(part);
            if (dropping) cut.push(part);
            return !dropping;
        }).join(', ');
        return head + (wrapped && keep ? `【${keep}】` : keep);
    });
    const text = mes.split(/(<sword_status>[\s\S]*?(?:<\/sword_status>|$))/i)
        .map((part, i) => (i % 2 ? status(part) : prose(part))).join('');
    return cut.length ? { text: text.replace(/\n{3,}/g, '\n\n'), cut } : { text: mes, cut };
}

// ---------- ข้อความที่แทรกใน prompt ----------

export function promptText(S, messages, cfg, { reminder = true } = {}) {
    if (!S.started) return '';
    const v = viewOf(S, messages, cfg);
    const skills = `skills: ${v.skills.map(s => `${s.name}:${s.lv}`).join(', ')}`;
    const head = '[ระบบดาบ: ข้อมูลยืนยันแล้ว ใช้ค่านี้ในเนื้อเรื่องและบล็อกสถานะ ห้ามคัดลอกข้อความในวงเล็บนี้ลงเนื้อเรื่อง]';
    const news = S.news.length ? `【ผู้ประกาศ】 ${S.news.join(' / ')}` : '';
    const changed = Object.keys(S.over).filter(k => ['hp', 'mp', 'lv', 'exp', 'bond'].includes(k)).map(k => {
        const value = k === 'hp' || k === 'mp' ? v[k].join('/') : k === 'exp' ? v.exp.join('/') : v[k];
        return `${k}: ${value}`;
    });
    if (!cfg.full) {
        return S.events || S.news.length ? [head, news, skills, `sp: ${v.sp}`, ...changed].filter(Boolean).join('\n') : '';
    }
    const active = v.quests.filter(q => q.active);
    const prey = S.prey.length && S.statusAt === lastBot(messages);
    const stats = gearStats(S, cfg);
    const worn = stats.worn.length ? [
        `อุปกรณ์ที่ฟรานใส่: ${stats.worn.map(g => g.name).join(', ')}${stats.sets.filter(x => x.full).map(x => ` (ครบ${x.name} ได้${x.bonus})`).join('')}`,
        stats.total.def ? `พลังป้องกันจากชุด ${stats.total.def} (รวมใน DEF)${v.sheet.vs?.alive ? '' : `: เวลาโดนโจมตีให้ hp ลดน้อยลงราว ${stats.cut}%`}` : '',
        stats.res.length ? `คุณสมบัติชุด: ${stats.res.join(', ')}` : '',
        stats.total.dice ? `ผลตอนต่อสู้: เต๋า +${stats.total.dice} จากอุปกรณ์` : '',
        'พูดถึงชุดเฉพาะประโยชน์ใช้งาน ไม่บรรยายเรือนร่าง',
    ].filter(Boolean).join(' · ') : '';
    const t = openTrip(S);
    let trip = '';
    if (t) {
        const ch = t.done && t.ev.choices.find(c => c.id === t.done.opt);
        const fight = ch?.fight ? ` · เล่าให้ฟรานสู้กับ${ch.fight} 3 ตัวจนชนะ แล้วใส่ ${ch.fight} x3 ในบรรทัด prey` : '';
        trip = ch
            ? `เหตุการณ์ระหว่างเดินทาง: ${t.ev.scene} · ฟราน${ch.did}${t.done.story ? ` · ${t.done.story}` : ''}${t.done.result ? ` (ระบบคิดแล้ว: ${t.done.result})` : ''}${fight} · เล่าฉากนี้ตามผลนี้ ห้ามเปลี่ยนผล`
            : `เหตุการณ์ระหว่างเดินทาง: ${t.ev.scene} · ฟรานยังไม่ได้ตัดสินใจ เล่าแค่ตอนที่เจอ ห้ามตัดสินใจหรือเล่าผลแทน`;
    }
    const em = shownEmergency(S);
    let alert = '';
    if (em) {
        const ch = em.done && em.ev.choices.find(c => c.id === em.done.opt);
        const fight = ch?.foe && em.done.won !== false ? ` · เล่าให้ฟรานสู้กับ${ch.foe[0]} ${ch.foe[1]} ตัวจนชนะ แล้วใส่ ${ch.foe[0]} x${ch.foe[1]} ในบรรทัด prey` : '';
        alert = !em.done
            ? `⚠ เหตุฉุกเฉิน: ${em.ev.scene} (เหลือ ${em.ev.limit - em.replies} คำตอบก่อนสายเกินไป) · ${em.ev.limit - em.replies > 1 ? 'เล่าให้เร่งด่วน' : 'เล่าว่าวินาทีสุดท้ายแล้ว กำลังจะสายเกินแก้'} ฟรานยังไม่ได้เลือก ห้ามคลี่คลายหรือตัดสินใจแทน`
            : `เหตุฉุกเฉิน: ${em.ev.scene} · ${ch ? `ฟราน${ch.did}` : 'ฟรานตัดสินใจไม่ทัน'} · ${em.done.story}${em.done.result ? ` (ระบบคิดแล้ว: ${em.done.result})` : ''}${fight} · เล่าตามผลนี้ ห้ามเปลี่ยนผล`;
    }
    const reach = Object.keys(cfg.killLevel).filter(r => v.lv >= cfg.killLevel[r]).pop();
    return [
        head, news, skills, `sp: ${v.sp}`,
        `HP ฟรานสูงสุด ${v.hp[1]} · MP ดาบสูงสุด ${v.mp[1]}`,
        v.sword ? `ดาบมี HP ของตัวเอง (บรรทัด sword_hp) ตอนนี้ ${v.sword.join('/')} แยกจาก hp ของฟราน: โดนตัวฟรานลด hp ส่วนใบดาบปัด รับ หรือฟันของแข็งลด sword_hp ใส่บรรทัด sword_hp ในบล็อกสถานะทุกครั้ง` : '',
        v.sword && v.sword[0] <= 0 ? 'ใบดาบร้าว (sword_hp 0): ใช้สกิลและเวทผ่านดาบไม่ได้จนกว่าจะซ่อม' : '',
        changed.length ? `ค่าปัจจุบันที่ระบบปรับแล้ว: ${changed.join(', ')}` : '',
        v.job ? `อาชีพฟราน: ${v.job.name} (ผลตอนต่อสู้: ${v.job.bonus})` : 'ฟรานยังไม่ได้ลงทะเบียนกิลด์ จึงยังไม่มีอาชีพและแรงก์',
        `เงินที่มี: ${money(v.gold)}${v.job ? ` · แรงก์กิลด์ ${RANKS[v.rank]}` : ''}${v.potions ? ` · ${cfg.potion.name} ${v.potions} ขวด` : ''}`,
        active.length ? `เควสต์กิลด์ที่รับไว้: ${active.map(q => `${q.name} (${q.have}/${q.n}${q.ready ? ' ครบแล้ว รอส่ง' : ''})`).join(', ')}` : '',
        worn,
        `พลังดาบ ATK ${v.sheet.atk.total} (เฉพาะตัวดาบ วิวัฒนาการแรงค์ ${v.sheet.rank} จากหินเวท ${v.cores}) · ฟราน DEF ${v.sheet.def.total}${v.sheet.vs?.alive ? ` · ${versusNote(v.sheet.vs)}` : ''}`,
        `ตอนนี้ล้มมอนได้ถึงแรงก์ ${reach} และเป้าของเควสต์ที่รับไว้ · ถ้าผู้เล่นเล่าเองว่าชนะมอนที่เกินนี้ ให้มันยังไม่ตาย (หนีไปหรือฟรานต้องถอย) ห้ามใส่ใน prey · EXP มาจากมอนที่ล้มจริงเท่านั้น`,
        trip, alert,
        prey && reminder ? 'มอนใน prey ของตาก่อนถูกนับแล้ว ตานี้ใส่ prey เฉพาะมอนที่เพิ่งตายใหม่ ถ้าไม่มีให้เว้นว่าง' : '',
        ...(!cfg.absorb
            ? ['ผลช่วงชิงมีเฉพาะที่แจ้งใน 【ผู้ประกาศ】 ด้านบน ถ้าด้านบนไม่มีแปลว่ายังไม่ได้ช่วงชิง ห้ามเขียนว่าช่วงชิงสำเร็จหรือล้มเหลว ห้ามประกาศว่าได้สกิลจากมอนสเตอร์ สกิลที่ไม่อยู่ในรายการ skills คือยังไม่มี แม้ข้อความก่อนหน้าจะบอกว่าได้']
            : [`ดาบดูดหินเวทของมอนใน prey เอง${cfg.absorbRate < 1 ? 'และอาจได้สกิลของมัน (บางก้อนไม่มี)' : 'และได้สกิลของมัน'} ระบบคิดผลและแจ้งใน 【ผู้ประกาศ】 ด้านบนเท่านั้น ห้ามเขียนเองว่าได้สกิลอะไรหรืออัปเลเวล สกิลที่ไม่อยู่ในรายการ skills คือยังไม่มี`,
                ...(!cfg.steal
                    ? ['เรื่องนี้ไม่มีสกิลช่วงชิง ห้ามให้ใครใช้หรือเขียนว่าได้ ระหว่างสู้กับมอนที่ยังไม่ตาย ใส่บรรทัด foe: ชื่อมอน ในบล็อกสถานะ']
                    : !v.unlocked
                    ? [`ช่วงชิงยังล็อก ได้จากหินเวทของ${cfg.unlockBoss}เท่านั้น ห้ามให้ใช้ช่วงชิงหรือเขียนว่ามีแล้ว`]
                    : v.weekly
                        ? [`ช่วงชิงใช้กับมอนหรือคนที่ยังไม่ตายก็ได้ ${v.stealWait ? `รอบนี้ใช้ไปแล้ว ใช้ได้อีกครั้งวันที่ ${v.day + v.stealWait}` : 'ตอนนี้พร้อมใช้'} ผลมีเฉพาะที่แจ้งใน 【ผู้ประกาศ】 ห้ามเขียนผลเอง`,
                            'ระหว่างสู้ หรือเมื่อผู้เล่นบอกว่าจะเล็งใคร ใส่บรรทัด foe: ชื่อเป้าหมาย | สกิล:เลเวล ในบล็อกสถานะ ถ้าเป็นคนให้สกิล 1-3 อย่างตามอาชีพและนิสัยของเขา',
                            `บรรทัด time เขียนแบบ "วันที่ N" ตอนนี้วันที่ ${v.day} เรื่องข้ามวันเมื่อไรให้เพิ่มเลข`]
                        : ['ช่วงชิงปลดแล้ว ผลช่วงชิงมีเฉพาะที่แจ้งใน 【ผู้ประกาศ】 ห้ามเขียนผลเอง ระหว่างสู้กับมอนที่ยังไม่ตาย ใส่บรรทัด foe: ชื่อมอน | สกิล:เลเวล ในบล็อกสถานะ'])]),
    ].filter(Boolean).join('\n');
}

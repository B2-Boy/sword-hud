// กติกาและการคำนวณของ Sword HUD (ไม่แตะหน้าจอและ SillyTavern จึงทดสอบแยกได้)
// ทุกค่าคิดใหม่จากประวัติแชตทุกครั้ง: สถานะที่บอทส่ง + เหตุการณ์ที่ผู้เล่นกดในแชทเฮด
// ดังนั้น swipe, regenerate หรือลบข้อความ ค่าจะย้อนตามเอง

export const HUNTING = 'ช่วงชิง';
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
    stages: [[1, 'ดาบไร้นาม', 'เพิ่งตื่นในร่างใหม่ แต่จิตยังคม'], [10, 'ดาบเหล็กตื่นรู้', 'พลังจิตแรงขึ้นจนรู้สึกได้'],
        [25, 'ดาบรูนวิญญาณ', 'อักขระบนใบดาบเรืองแสง'], [50, 'ดาบดาราอรุณ', 'ร่างสูงสุดที่ยังไม่มีใครเคยเห็น']],
    odds: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99],
    formulas: { hp: [25, 5], mp: [45, 5] },
    materials: {}, stone: ['หินเวทก้อนเล็ก', 20],
    potion: { name: 'น้ำยาฟื้นฟู', price: 100, heal: 30 },
    startGold: 0, startPotions: 0,
    jobs: [], jobFee: 500, aptBase: {}, apt: {},
    quests: [], rankNeed: [2, 3, 4, 5, 6], maxQuests: 3, rareChance: 0.2,
    fusion: { cost: 2, minLv: 3 }, recipes: [],
    // การ์ดตามมังงะ: absorb = ดูดหินเวทแล้วได้สกิลเอง ช่วงชิงได้จากบอส unlockBoss เท่านั้น
    absorb: false, unlockBoss: '', unlockHint: '',
    // โอกาสที่หินเวทหนึ่งก้อนมีสกิลแต่ละอย่างของมอน (1 = แน่นอน) บอสและเป้าใบหายากแน่นอนเสมอ
    absorbRate: 1,
    // ช่วงชิง: stealEvery = ใช้ได้หนึ่งครั้งในกี่วันของเรื่อง (0 = ครั้งเดียวต่อการต่อสู้), stealPenalty = โอกาสหารด้วยค่านี้
    stealEvery: 0, stealPenalty: 1,
    // HP ของใบดาบ แยกจาก HP ฟราน: { max: [ฐาน, เพิ่มต่อเลเวลดาบ], repairMp, repairHeal } (null = การ์ดเก่า ไม่มีระบบนี้)
    swordHp: null,
};

export function makeCfg(card) {
    const c = card ?? {};
    return { ...DEFAULT_CFG, ...c, skills: { ...DEFAULT_CFG.skills, ...(c.skills ?? {}) }, full: (c.version ?? 1) >= 2 };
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
const curLv = S => S.over.lv ?? S.lv;
const franLv = S => num(S.fields.fran_lv, 1);
function maxOf(S, cfg, key) {
    if (key === 'sword_hp') {
        const [base, step] = cfg.swordHp.max;
        return base + step * curLv(S) + S.offsets.sword_hp;
    }
    if (cfg.full) {
        const [base, step] = cfg.formulas[key];
        return base + step * (key === 'hp' ? franLv(S) : curLv(S)) + (jobOf(S, cfg)?.[key] ?? 0) + S.offsets[key];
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
function ownedSkills(S, cfg) {
    const special = new Set([...monsterSkills(cfg), ...cfg.recipes.map(r => r.name), ...(cfg.absorb ? [HUNTING] : [])]);
    const extras = parseSkills(S.fields.skills).filter(([n]) => !S.skills.has(n) && !S.removed.has(n) && !special.has(n));
    return new Map([...S.skills, ...extras]);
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
export function stealOdds(cfg, lv, bonus = 0) {
    const base = Math.min(99, cfg.odds[Math.min(10, lv)] + bonus);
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
        if (p.name === cfg.unlockBoss) gain(HUNTING, 1);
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

function applyStatus(S, m, i, cfg, say = () => {}) {
    if (!m || m.isUser) return;
    const block = statusBlock(m.mes);
    if (block === null) return;
    const d = parseFields(block);
    if (dayOf(d.time) > S.day) S.day = dayOf(d.time);   // วันของเรื่องไม่ย้อนกลับ
    // บอทไม่ส่ง sword_hp มา: ยึดค่าหลังซ่อมหรือแก้ค่า ไม่ย้อนกลับไปค่าเก่า
    if (!has(d.sword_hp) && S.over.sword_hp !== undefined) d.sword_hp = String(S.over.sword_hp);
    for (const key of STICKY) if (!has(d[key]) && S.fields[key] !== undefined) d[key] = S.fields[key];
    const lv = num(d.lv, S.started ? S.lv : 1);
    if (!S.started) {
        S.started = true;
        S.lv = S.lvTop = lv;
        S.sp = Math.max(0, num(d.sp, 0));
        for (const [name, l] of parseSkills(d.skills)) if (!(cfg.absorb && name === HUNTING)) S.skills.set(name, l);
        if (!cfg.absorb && !S.skills.has(HUNTING)) S.skills.set(HUNTING, 1);
    } else {
        // แต้มสกิลเป็นของตัวเสริม: เพิ่มตามเลเวลดาบที่ขึ้น
        if (lv > S.lvTop) {
            S.sp += lv - S.lvTop;
            S.lvTop = lv;
        }
        S.lv = lv;
    }
    S.fields = d;
    S.statusAt = i;
    S.over = {};
    S.fresh = new Set();
    S.prey = parsePrey(d.prey, cfg);
    S.foes = cfg.absorb ? parsePrey(d.foe, cfg) : [];
    S.absorbed = [];
    if (!cfg.full) return;
    const rare = rareTargets(cfg);
    for (const [at, p] of S.prey.entries()) {
        if (rare.has(p.name)) p.locked = !holdsQuestFor(S, cfg, p.name, i);
        const item = cfg.materials[p.name]?.[0] ?? cfg.stone[0];
        S.items.set(item, (S.items.get(item) ?? 0) + p.count);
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
        if (!cur || cur >= 10 || S.sp < 1) return false;
        S.skills.set(e.name, cur + 1);
        S.sp -= 1;
        say(`ใช้ 1 แต้มสกิล อัปเกรด ${e.name} เป็น Lv.${cur + 1}${e.name === HUNTING ? ` (โอกาสช่วงชิง ${stealOdds(cfg, cur + 1)}%)` : ''}`);
        return true;
    },
    sell(S, e, cfg, say) {
        let total = 0;
        const sold = [];
        for (const [item, qty] of e.list) {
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
    edit(S, e, cfg, say, set) {
        const s = e.set ?? {};
        if (s.lv !== undefined) {
            set('lv', s.lv);
            S.lvTop = s.lv;
        }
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
        news: [], events: 0, applied: new Set(),
        foes: [], absorbed: [], tried: new Set(), stolen: new Map(), day: 1, stealDay: null,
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
        if (i <= upTo) applyStatus(S, messages[i], i, cfg, text => i >= replied && S.news.push(text));
        for (; k < events.length && events[k].pos === i; k++) {
            const e = events[k];
            const news = i >= replied;
            const say = text => news && S.news.push(text);
            // สถานะที่ "ขอใหม่" รวมผลของเหตุการณ์ก่อนหน้าไว้แล้ว จึงไม่บวกค่าซ้ำ
            const counted = (messages[i].statusTs ?? 0) >= e.ts;
            const set = (key, value) => { if (!counted) S.over[key] = value; };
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

// ---------- ข้อมูลสำหรับหน้าจอ ----------

export function skillInfo(name, cfg) {
    return cfg.skills[name] ?? cfg.recipes.find(r => r.name === name)?.info
        ?? ['สกิลใหม่', 'สกิลที่เพิ่งค้นพบ ดูรายละเอียดจากเนื้อเรื่อง', '? MP'];
}
export const monsterSkills = cfg => new Set(cfg.monsters.flatMap(m => [m[2], m[3]]));

export function viewOf(S, messages, cfg) {
    const d = S.fields;
    const skills = [...ownedSkills(S, cfg)].map(([name, lv]) => ({ name, lv, info: skillInfo(name, cfg), fresh: S.fresh.has(name) }));
    const owned = new Map(skills.map(s => [s.name, s.lv]));
    const lv = curLv(S);
    const live = S.statusAt >= 0 && messages.slice(S.statusAt + 1).every(m => m.isSystem || m.isNarrator);
    const hunted = messages[S.statusAt]?.hunt?.done ?? null;
    // การ์ดตามมังงะ: ช่วงชิงใช้กับศัตรูที่ยังไม่ตาย และต้องปลดล็อกก่อน
    const unlocked = !cfg.absorb || owned.has(HUNTING);
    // ช่วงชิงแบบมีรอบพัก: เหลืออีกกี่วันของเรื่องถึงใช้ได้อีก
    const weekly = !!cfg.absorb && cfg.stealEvery > 0;
    const stealWait = weekly && S.stealDay !== null ? Math.max(0, S.stealDay + cfg.stealEvery - S.day) : 0;
    const targets = !cfg.absorb ? S.prey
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
        tried: live && !weekly ? S.foes.filter(p => S.tried.has(p.name)).map(p => p.name) : [],
        loc: d.loc || '-', time: d.time || '-', mode: d.mode || 'ปกติ', cores: num(d.cores, 0),
        mood: d.mood || '-', dice: has(d.dice) ? d.dice : '', notice: has(d.notice) ? d.notice : '', quest: has(d.quest) ? d.quest : '',
        choices: String(d.choices ?? '').split(/[|｜]/).map(x => x.trim()).filter(has),
        lv, stage: Math.max(0, cfg.stages.filter(s => lv >= s[0]).length - 1),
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
    const needed = new Map();
    for (const q of v.quests) if (q.active && q.item) needed.set(q.item, (needed.get(q.item) ?? 0) + q.n);
    v.items = [...S.items].filter(([, n]) => n > 0).map(([name, qty]) => ({
        name, qty, price: priceOf(cfg, name), need: needed.get(name) ?? 0, free: Math.max(0, qty - (needed.get(name) ?? 0)),
    }));
    v.recipes = cfg.recipes.map(r => {
        const owns = owned.has(r.name);
        const missing = r.from.filter(n => !owned.has(n));
        const low = r.from.filter(n => owned.has(n) && owned.get(n) < cfg.fusion.minLv);
        return {
            ...r, owns, from: r.from, lvs: r.from.map(n => owned.get(n) ?? 0),
            hidden: !!r.secret && !owns && missing.length > 0,
            state: owns ? 'มีแล้ว' : missing.length ? `ขาด ${missing.join(', ')}` : low.length ? `${low[0]} Lv ${owned.get(low[0])} (ต้อง ${cfg.fusion.minLv})` : 'พร้อม',
            ready: !owns && !missing.length && !low.length,
        };
    });
    return v;
}

// ---------- ช่วงชิง ----------

export function rollHunt(v, rng = Math.random, only = null) {
    if (!v.canHunt) return null;
    const owned = new Map(v.skills.map(s => [s.name, s.lv]));
    const log = [], rows = [], lines = [], steal = [];
    // only = ชื่อเป้าหมายที่เลือก (ช่วงชิงแบบมีรอบพัก เลือกได้ตัวเดียว)
    const targets = only ? v.prey.filter(p => p.name === only) : v.weekly ? v.prey.slice(0, 1) : v.prey;
    if (!targets.length) return null;
    for (const p of targets) {
        const got = [], missed = [];
        for (const [name, top] of p.skills) {
            const die = Math.min(100, Math.floor(rng() / 0.01) + 1), ok = die <= v.odds, own = owned.get(name) ?? 0;
            const next = Math.max(own ? Math.min(10, own + 1) : 1, top);
            rows.push([`${targets.length > 1 ? `${p.name}: ` : ''}${name} · ทอยได้ ${die} (ต้อง ${v.odds} ลงมา) ${ok ? `✓ ได้ Lv.${next}` : '✗ พลาด'}`, ok]);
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
    return { log, done: { rows }, lines, ts: Date.now(), ...(v.absorb ? { steal, day: v.day } : {}) };
}

// ---------- กันบอทแต่งผลช่วงชิง ----------

// ประกาศหนึ่งชิ้น = 【...】 หรือ 【ผู้ประกาศ】/【ระบบ】 ที่ตามด้วยข้อความในบรรทัดเดียวกัน
const ANNOUNCE = /【\s*(?:ผู้ประกาศ|ระบบ)\s*】[^\n【]*|【[^】]{0,300}】/g;
const GAINED = /ได้รับสกิล|ได้สกิล|สกิลใหม่|เรียนรู้สกิล/;
const STOLE = /ช่วงชิง[^】]{0,80}?(สำเร็จ|ล้มเหลว|พลาด)|(เริ่ม|ทำงาน)[^】]{0,40}ช่วงชิง/;
const CHANCE = /มีโอกาส|โอกาส(ที่จะ)?ช่วงชิง/;

// hunt = ผลช่วงชิงที่บอทได้รับก่อนเขียนคำตอบนี้ (null = ยังไม่มีการช่วงชิง ผลใด ๆ จึงแต่งเอง)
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

// ตัดผลช่วงชิงที่บอทเขียนเองออกจากคำตอบ (ทั้งในเนื้อเรื่องและบรรทัด notice)
// S = สถานะก่อนคำตอบนี้, own = ผลช่วงชิงที่กดบนคำตอบนี้แล้ว (บอทอาจเขียนต่อหลังกด)
export function scrubClaims(mes, S, hunt, cfg, own = null, seed) {
    const fields = parseFields(statusBlock(mes) ?? '');
    const prey = parsePrey(fields.prey, cfg), foes = cfg.absorb ? parsePrey(fields.foe, cfg) : [];
    const skills = new Set([...monsterSkills(cfg), ...[...prey, ...foes].flatMap(p => p.skills.map(s => s[0])), ...(cfg.absorb ? [HUNTING] : [])]);
    const known = [hunt, own].filter(Boolean);
    const result = known.length ? { log: known.flatMap(h => h.log ?? []) } : null;
    const owned = new Map([...S.skills, ...(own?.log ?? []).map(e => [e.name, e.lv])]);
    // การ์ดตามมังงะ: มอนที่ตายในคำตอบนี้ ดาบได้สกิลของมันจริง
    if (cfg.absorb) {
        const after = structuredClone(S);
        applyStatus(after, { mes, seed }, Infinity, cfg);
        for (const [name, lv] of after.skills) if (!owned.has(name)) owned.set(name, lv);
    }
    const fake = text => madeUp(text, result, owned, skills, cfg.absorb);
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
            dropping = (dropping && [...skills].some(n => part.trim().startsWith(n))) || fake(part);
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
    return [
        head, news, skills, `sp: ${v.sp}`,
        `HP ฟรานสูงสุด ${v.hp[1]} · MP ดาบสูงสุด ${v.mp[1]}`,
        v.sword ? `ดาบมี HP ของตัวเอง (บรรทัด sword_hp) ตอนนี้ ${v.sword.join('/')} แยกจาก hp ของฟราน: โดนตัวฟรานลด hp ส่วนใบดาบปัด รับ หรือฟันของแข็งลด sword_hp ใส่บรรทัด sword_hp ในบล็อกสถานะทุกครั้ง` : '',
        v.sword && v.sword[0] <= 0 ? 'ใบดาบร้าว (sword_hp 0): ใช้สกิลและเวทผ่านดาบไม่ได้จนกว่าจะซ่อม' : '',
        changed.length ? `ค่าปัจจุบันที่ระบบปรับแล้ว: ${changed.join(', ')}` : '',
        v.job ? `อาชีพฟราน: ${v.job.name} (ผลตอนต่อสู้: ${v.job.bonus})` : 'ฟรานยังไม่ได้ลงทะเบียนกิลด์ จึงยังไม่มีอาชีพและแรงก์',
        `เงินที่มี: ${money(v.gold)}${v.job ? ` · แรงก์กิลด์ ${RANKS[v.rank]}` : ''}${v.potions ? ` · ${cfg.potion.name} ${v.potions} ขวด` : ''}`,
        active.length ? `เควสต์กิลด์ที่รับไว้: ${active.map(q => `${q.name} (${q.have}/${q.n}${q.ready ? ' ครบแล้ว รอส่ง' : ''})`).join(', ')}` : '',
        prey && reminder ? 'มอนใน prey ของตาก่อนถูกนับแล้ว ตานี้ใส่ prey เฉพาะมอนที่เพิ่งตายใหม่ ถ้าไม่มีให้เว้นว่าง' : '',
        ...(!cfg.absorb
            ? ['ผลช่วงชิงมีเฉพาะที่แจ้งใน 【ผู้ประกาศ】 ด้านบน ถ้าด้านบนไม่มีแปลว่ายังไม่ได้ช่วงชิง ห้ามเขียนว่าช่วงชิงสำเร็จหรือล้มเหลว ห้ามประกาศว่าได้สกิลจากมอนสเตอร์ สกิลที่ไม่อยู่ในรายการ skills คือยังไม่มี แม้ข้อความก่อนหน้าจะบอกว่าได้']
            : [`ดาบดูดหินเวทของมอนใน prey เอง${cfg.absorbRate < 1 ? 'และอาจได้สกิลของมัน (บางก้อนไม่มี)' : 'และได้สกิลของมัน'} ระบบคิดผลและแจ้งใน 【ผู้ประกาศ】 ด้านบนเท่านั้น ห้ามเขียนเองว่าได้สกิลอะไรหรืออัปเลเวล สกิลที่ไม่อยู่ในรายการ skills คือยังไม่มี`,
                ...(!v.unlocked
                    ? [`ช่วงชิงยังล็อก ได้จากหินเวทของ${cfg.unlockBoss}เท่านั้น ห้ามให้ใช้ช่วงชิงหรือเขียนว่ามีแล้ว`]
                    : v.weekly
                        ? [`ช่วงชิงใช้กับมอนหรือคนที่ยังไม่ตายก็ได้ ${v.stealWait ? `รอบนี้ใช้ไปแล้ว ใช้ได้อีกครั้งวันที่ ${v.day + v.stealWait}` : 'ตอนนี้พร้อมใช้'} ผลมีเฉพาะที่แจ้งใน 【ผู้ประกาศ】 ห้ามเขียนผลเอง`,
                            'ระหว่างสู้ หรือเมื่อผู้เล่นบอกว่าจะเล็งใคร ใส่บรรทัด foe: ชื่อเป้าหมาย | สกิล:เลเวล ในบล็อกสถานะ ถ้าเป็นคนให้สกิล 1-3 อย่างตามอาชีพและนิสัยของเขา',
                            `บรรทัด time เขียนแบบ "วันที่ N" ตอนนี้วันที่ ${v.day} เรื่องข้ามวันเมื่อไรให้เพิ่มเลข`]
                        : ['ช่วงชิงปลดแล้ว ผลช่วงชิงมีเฉพาะที่แจ้งใน 【ผู้ประกาศ】 ห้ามเขียนผลเอง ระหว่างสู้กับมอนที่ยังไม่ตาย ใส่บรรทัด foe: ชื่อมอน | สกิล:เลเวล ในบล็อกสถานะ'])]),
    ].filter(Boolean).join('\n');
}

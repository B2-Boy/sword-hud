// หน้าจอของหน้าต่างสถานะ: วาดใหม่ทั้งหน้าจากข้อมูลที่ engine คำนวณให้
import { PANEL_CSS, PARCH_CSS, swordFace } from './assets.js';
import { HUNTING, RANKS, APTS, money, monsterSkills, gainText } from './engine.js';
import { SLOTS } from './world.js';

const TABS = ['ดาบ', 'ฟราน', 'สกิล', 'กระเป๋า', 'กิลด์'];
const APT_COLORS = ['#f1d58a', '#9fe0a8', '#b48cff', '#e0656f'];

function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props ?? {})) {
        if (value === undefined || value === null || value === false) continue;
        if (key === 'class') el.className = value;
        else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
        else el.setAttribute(key, value === true ? '' : value);
    }
    el.append(...kids.flat(2).filter(k => k !== null && k !== undefined && k !== false && k !== ''));
    return el;
}
const button = (cls, label, onclick, disabled) => h('button', { type: 'button', class: cls, onclick, disabled }, label);
const div = (cls, ...kids) => h('div', { class: cls }, ...kids);
// ไม่ให้ตัวเลขกับ MP ถูกตัดคนละบรรทัด
const mpText = mp => (mp ?? '').replace(' ', '\u00a0');

function bar(label, value, max, color) {
    const fill = h('i');
    fill.style.cssText = `width:${max > 0 ? Math.max(0, Math.min(100, value * 100 / max)) : 0}%;background:${color}`;
    return div('bar', div('bl', h('span', null, label), h('span', null, `${value} / ${max}`)), div('tr', fill));
}
const grid = items => div('grid', items.filter(Boolean).map(([label, value]) => div('box', h('span', null, label), h('b', null, String(value)))));

export function renderPanel(root, ctx) {
    root.innerHTML = `<style>${PANEL_CSS}${ctx.classic ? '' : PARCH_CSS}</style>`;
    const w = div(ctx.classic ? 'w' : 'w parch');
    root.append(w);
    const screens = { job: jobScreen, fuse: fuseScreen, edit: editScreen, gear: gearScreen, image: imageScreen };
    (screens[ctx.ui.screen] ?? mainScreen)(w, ctx);
    if (ctx.ui.msg) w.append(div('toast', ctx.ui.msg));
}

// ---------- หน้าหลัก ----------

function header({ v, cfg, act }) {
    const face = div('face');
    swordFace(face);
    const change = h('button', { type: 'button', class: 'face-btn', title: 'เปลี่ยนรูปดาบ', 'aria-label': 'เปลี่ยนรูปดาบ', onclick: () => act.screen('image') }, face, h('i', null, '🖼'));
    return div('hd', change,
        div('grow',
            div('nm', cfg.stages[0]?.[1] ?? ''),
            div('muted', `โหมด${v.mode}${!v.steal ? '' : ` · ช่วงชิง ${!v.unlocked ? '🔒' : v.stealWait ? `⏳ อีก ${v.stealWait} วัน` : `${v.odds}%`}`}`),
            h('div', { class: 'muted', id: 'loc' }, `📍 ${v.loc} · ${v.time}`)),
        div('lv', h('small', null, 'LEVEL'), String(v.lv)));
}

function mainScreen(w, ctx) {
    const { v, cfg, ui, act, busy } = ctx;
    w.append(header(ctx));
    if (v.emg) w.append(alarmBox(ctx));
    if (v.rejected?.length) w.append(div('warn', `🚫 ไม่นับการล้ม ${v.rejected.join(', ')}: แรงก์สูงเกินกำลังตอนนี้`));
    if (v.expFixed) w.append(div('nt', 'ระบบปรับ EXP ให้ตรงกับมอนที่ล้มได้จริง'));
    if (busy.requesting) w.append(div('warn', 'กำลังขอสถานะใหม่จากบอท...'));
    else if (v.missing && !busy.generating) {
        w.append(div('warn', div('grow', 'บอทไม่ได้ส่งสถานะในข้อความล่าสุด ค่าที่เห็นเป็นของตาก่อน'),
            button('', 'ขอใหม่', act.refreshStatus)));
    }
    if (v.notice) w.append(div('nt', `【ระบบ】 ${v.notice}`));
    if (v.dice) w.append(div('dc', `🎲 เต๋าชะตา: ${v.dice}`));
    if (v.absorbed.length) w.append(absorbBox(ctx));
    if (v.prey.length) w.append(huntBox(ctx));
    else if (v.tried.length) w.append(div('nt', `ใช้ช่วงชิงกับ${v.tried.join(', ')}ในการต่อสู้นี้ไปแล้ว`));
    if (v.weekly && v.unlocked && !v.hunted) {
        if (v.stealWait) w.append(div('nt', `⏳ ช่วงชิงใช้ได้อีกครั้งวันที่ ${v.day + v.stealWait} (อีก ${v.stealWait} วัน)`));
        else if (!v.prey.length && !v.cracked) {
            w.append(div('aim', button('wide', '🎯 เล็งช่วงชิงคนหรือมอนตรงหน้า', () => act.setInput('(อาจารย์เล็งคนตรงหน้าเป็นเป้าช่วงชิง แต่ยังไม่ได้ใช้)'))));
        }
    }
    if (v.travel) w.append(tripBox(ctx));
    if (v.lockedPrey?.length) w.append(div('nt', `🔒 ${v.lockedPrey.join(', ')}: ${v.absorb ? 'ได้สกิลเฉพาะตอนถือเควสต์ใบประกาศหายาก' : 'ชิงสกิลได้เฉพาะตัวที่ล้มตอนถือเควสต์ใบประกาศหายาก'}`));
    if (v.sheet && !ctx.classic) w.append(statusSheet(ctx));
    else w.append(div('bars', bar('HP ฟราน', v.hp[0], v.hp[1], '#e0656f'), v.sword && bar('HP ดาบ', v.sword[0], v.sword[1], '#f0a35e'), bar('MP ดาบ', v.mp[0], v.mp[1], '#5aaefc')));
    if (v.sword && v.sword[0] < v.sword[1]) w.append(repairRow(ctx));
    if (cfg.full) w.append(jobCard(ctx));
    if (cfg.full && !v.travel) {
        const blocked = v.emg && !v.emg.done ? '⚠️ มีเหตุฉุกเฉินรออยู่ ออกเดินทางไม่ได้' : v.fighting ? '⚔️ กำลังต่อสู้อยู่ ออกเดินทางไม่ได้' : '';
        w.append(div('gowrap', button('wide go', blocked || '🧭 ออกเดินทาง (เจอเหตุการณ์สุ่ม)',
            () => act.run({ t: 'travel', roll: Math.random(), loot: Math.random() }, '', { screen: null }), busy.generating || !!blocked)));
    }

    const sections = [tabSword, tabFran, tabSkills, tabBag, tabGuild];
    w.append(h('nav', null, TABS.map((name, i) => button(ui.tab === i ? 'on' : '', name, () => act.tab(i)))));
    sections.forEach((fill, i) => {
        const section = h('section', { id: `p${i}`, class: ui.tab === i ? 'on' : '' });
        if (!cfg.full && i >= 4) section.append(div('muted', 'กระเป๋าและกิลด์ต้องใช้การ์ดเวอร์ชั่น 4'));
        else fill(section, ctx);
        w.append(section);
    });

    const active = v.quests?.filter(q => q.active) ?? [];
    if (v.quest) w.append(div('qs', h('b', null, 'ภารกิจ'), v.quest));
    if (active.length) w.append(div('qs', h('b', null, 'เควสต์'), active.map(q => `${q.name} ${q.have}/${q.n}`).join(' · ')));
}

// ---------- หน้าต่างสเตตัส (แผ่นกระดาษขอบเขียว) ----------

// เส้นใต้แต่ละช่องทำหน้าที่เป็นหลอดค่าไปด้วย: เต็มเส้น = ค่าเต็ม
function gauge(value, max) {
    const fill = h('i');
    fill.style.width = `${max > 0 ? Math.max(0, Math.min(100, value * 100 / max)) : 0}%`;
    return div('gauge', fill);
}
function statusSheet({ v, ui, act }) {
    const s = v.sheet;
    const stat = (key, label, sum) => h('button', {
        type: 'button', class: ui.stat === key ? 'prow tap open' : 'prow tap', 'data-stat': key, 'aria-expanded': String(ui.stat === key),
        onclick: () => act.set({ stat: ui.stat === key ? null : key }),
    }, h('span', null, label), h('b', null, String(sum.total)), div('gauge', h('i')));
    const pool = (label, [value, max]) => h('div', { class: value * 4 <= max ? 'prow low' : 'prow' }, h('span', null, label), h('b', null, `${value}/${max}`), gauge(value, max));
    const small = (label, value) => div('paper small', h('span', null, label), h('b', null, String(value)));
    const big = div('paper big', stat('atk', 'พลังโจมตี', s.atk), stat('def', 'พลังป้องกัน', s.def),
        pool('พลังเวทที่มี', v.mp), v.sword && pool('ความทนทาน', v.sword), pool('HP ฟราน', v.hp));
    const side = div('minis',
        small('วิวัฒนาการ', `แรงค์ ${s.rank}`),
        small('ค่าหินเวท', s.next ? `${s.cores}/${s.next}` : `${s.cores} เต็ม`),
        small('เมมโมรี่', `${v.skills.length} สกิล`),
        small('แต้ม', v.sp));
    const box = h('div', { class: 'sheet', id: 'sheet' }, big, side);
    if (s[ui.stat]) {
        box.append(div('paper why', h('b', null, ui.stat === 'atk' ? `ATK ${s.atk.total} มาจาก` : `DEF ${s.def.total} มาจาก`),
            ...s[ui.stat].parts.map(([name, n]) => div('part', h('span', null, name), h('span', null, `${n > 0 ? '+' : ''}${n}`)))));
    }
    if (s.vs) {
        const x = s.vs, sign = n => (n > 0 ? `+${n}` : `${n}`);
        box.append(div('paper vs',
            div('who', h('b', null, `${x.alive ? 'ตรงหน้า' : 'ตัวที่เพิ่งล้ม'}: ${x.name}`), h('small', null, `แรงก์ ${x.rank}${x.boss ? ' บอส' : ''} · ATK ${x.atk} · DEF ${x.def}`)),
            h('span', { class: x.dice > 0 ? 'good' : x.dice < 0 ? 'bad' : 'even' }, `เต๋า ${sign(x.dice)}`),
            h('span', { class: x.dmg < 0 ? 'good' : x.dmg > 0 ? 'bad' : 'even' }, x.dmg ? `โดน ${sign(x.dmg)}%` : 'โดนปกติ')));
    }
    return box;
}

function imageScreen(w, { ui, act }) {
    const shot = div('face shot');
    swordFace(shot);
    const input = h('input', { type: 'file', accept: 'image/*', id: 'sword-file', onchange: e => e.target.files[0] && act.picture(e.target.files[0], ui.cut !== false) });
    const cut = h('input', { type: 'checkbox', id: 'sword-cut', checked: ui.cut !== false, onchange: e => { ui.cut = e.target.checked; } });
    w.append(div('page', back(act),
        div('', div('muted', 'ใช้กับแชทเฮด หัวหน้าต่าง และอนิเมชัน'), h('h1', null, 'รูปดาบ')),
        shot,
        h('label', { class: 'main-btn pickfile' }, 'เลือกรูปจากเครื่อง', input),
        h('label', { class: 'cut' }, cut, 'ลบพื้นหลังสีขาวให้'),
        div('muted', 'รูปเก็บอยู่ในเครื่องนี้เท่านั้น'),
        button('wide', 'ใช้รูปเดิม', () => act.plainSword())));
}

function absorbBox({ v }) {
    const box = h('div', { class: 'hunt', id: 'absorb' });
    box.append(div('ht', '✨ ดูดหินเวทแล้ว'));
    for (const a of v.absorbed) {
        box.append(div('hn', `${a.name}${a.count > 1 ? ` x${a.count}` : ''}`), ...a.gains.map(g => div('rr ok', gainText(g))));
        if (a.missed?.length) box.append(div('rr no', `หินเวทไม่มีสกิล ${a.missed.join(', ')}`));
    }
    return box;
}

function huntBox({ v, ui, act }) {
    const box = h('div', { class: 'hunt', id: 'hunt' });
    const names = v.prey.map(p => `${p.name}${p.count > 1 ? ` x${p.count}` : ''}${p.boss ? ' (บอส)' : ''}`).join(', ');
    const title = !v.absorb ? '🎯 ล้มได้' : v.weekly ? '🎯 เป้าหมาย' : '⚔️ กำลังสู้';
    box.append(div('ht', `${title}: ${names}`));
    if (v.hunted) {
        box.append(div('hn', 'ช่วงชิงไปแล้ว'), ...v.hunted.rows.map(([text, ok]) => div(`rr ${ok ? 'ok' : 'no'}`, text)),
            div('hn', 'บอทรู้ผลแล้ว พิมพ์ตาต่อไปได้เลย'));
        return box;
    }
    const steal = (label, only) => div('two', button('', `⚔️ ${label} · โอกาส ${v.odds}%`, () => {
        if (ui.spinning) return;
        const shown = act.hunt(only);
        if (!shown) return;
        // ผลทอยบันทึกแล้ว แอนิเมชันแค่ถ่วงเวลาก่อนเปิดเผย
        ui.spinning = true;
        const spin = div('spin', '…');
        box.replaceChildren(div('ht', 'กำลังช่วงชิง...'), spin);
        const tick = setInterval(() => { spin.textContent = 1 + Math.floor(Math.random() * 100); }, 70);
        Promise.all([shown, new Promise(done => setTimeout(done, 900))]).then(() => {
            clearInterval(tick);
            ui.spinning = false;
            act.update();
        });
    }));
    box.append(div('chips', v.prey.flatMap(p => p.skills.map(([name, lv]) => h('span', { class: 'chip' }, `${v.prey.length > 1 ? `${p.name} · ` : ''}${name} Lv.${lv}`)))));
    // มีรอบพัก: ได้ครั้งเดียว จึงต้องเลือกเป้าหมายเดียว
    if (v.weekly && v.prey.length > 1) box.append(...v.prey.map(p => steal(`ช่วงชิงจาก${p.name}`, p.name)));
    else box.append(steal('ช่วงชิงสกิล'));
    const every = v.stealEvery === 7 ? 'สัปดาห์ละครั้ง' : `${v.stealEvery} วันครั้ง`;
    box.append(div('hn', !v.absorb ? 'ทอยแยกทีละสกิล · ได้เลเวลตามแรงก์มอน · กดได้ครั้งเดียว'
        : v.weekly ? `ไม่ต้องฆ่า ใช้กับคนก็ได้ · ${every}${v.stealPenalty > 1 ? ` · โอกาสหาร ${v.stealPenalty} เพราะไม่ใช่การฆ่า` : ''}`
        : 'ดึงจากตัวที่ยังไม่ตาย ได้แล้วมันจะเสียสกิลนั้น ลองได้ครั้งเดียวต่อการต่อสู้'));
    return box;
}

function alarmBox({ v, act, busy }) {
    const e = v.emg, d = e.done;
    const head = div('tt', h('b', null, `${e.icon} ${e.title}`), h('span', null, !d ? `เหลือ ${e.left} ตอบ` : d.opt === null ? 'ไม่ทัน' : d.won === false ? 'พลาด' : 'รอดแล้ว'));
    if (!d) {
        return div('emg', head, div('tx', e.text),
            e.choices.map(c => button('opt', `${c.label}${c.chance === undefined ? '' : ` · โอกาส ${c.chance}%`}${c.ok ? '' : ` (${c.why})`}`,
                () => act.run({ t: 'rescue', emg: e.id, opt: c.id, roll: Math.random(), loot: Math.random() }, '', { screen: null }), !c.ok || busy.generating)));
    }
    return div('emg over', head,
        d.story ? div(d.won === false ? 'rr no' : 'rr ok', d.story) : null,
        d.result ? div('got', d.result) : null,
        button('main-btn', 'ให้บอทเล่าฉากนี้', () => act.tell(e.line || '*ตั้งตัวแล้วมองสถานการณ์ตรงหน้า*'), busy.generating),
        div('hn', 'หรือปิดหน้าต่างแล้วพิมพ์เองก็ได้ บอทรู้ผลแล้ว'));
}

function tripBox({ v, act, busy }) {
    const t = v.travel;
    const box = h('div', { class: 'trip', id: 'trip' }, div('tt', `${t.icon} ${t.title}`), div('tx', t.text));
    if (!t.done) {
        for (const c of t.choices) {
            const odds = c.chance === undefined ? '' : ` · โอกาส ${c.chance}%`;
            const why = c.ok ? '' : ` (${c.why})`;
            box.append(button('opt', `${c.label}${odds}${why}`, () => act.run(
                { t: 'pick', travel: t.id, opt: c.id, roll: Math.random(), loot: Math.random() }, '', { screen: c.open }), !c.ok || busy.generating));
        }
        return box;
    }
    const failed = t.done.won === false;
    if (t.done.story) box.append(div(failed ? 'rr no' : 'rr ok', t.done.story));
    if (t.done.result) box.append(div('got', t.done.result));
    box.append(button('main-btn', 'ให้บอทเล่าฉากนี้', () => act.tell(t.line), busy.generating),
        div('hn', 'หรือปิดหน้าต่างแล้วพิมพ์เองก็ได้ บอทรู้ผลแล้ว'));
    return box;
}

function jobCard({ v, act }) {
    if (!v.job) {
        const here = v.loc.includes('กิลด์') ? 'ตอนนี้อยู่ที่กิลด์แล้ว' : 'ลงทะเบียนกิลด์เพื่อรับอาชีพและเควสต์';
        return div('job', div('grow', h('b', null, 'ฟรานยังไม่มีอาชีพ'), div('muted', here)),
            button('alt-btn', 'ลงทะเบียน', () => act.screen('job')));
    }
    return div('job', div('grow',
        div('row', h('b', null, `ฟราน · ${v.job.name}`), h('span', { class: 'muted' }, `แรงก์ ${RANKS[v.rank]} · ${money(v.gold)}`)),
        div('muted', v.job.bonus)));
}

// ---------- แท็บ ----------

// ใบดาบสึก: ปุ่มซ่อมตัวเองด้วย MP (ซ่อนเมื่อ HP ดาบเต็ม)
function repairRow({ v, cfg, act }) {
    const { repairMp, repairHeal } = cfg.swordHp;
    return div('warn',
        div('grow', v.sword[0] <= 0 ? '⚠️ ใบดาบร้าว ใช้สกิลและเวทไม่ได้จนกว่าจะซ่อม' : `ซ่อมตัวเอง: ใช้ MP ${repairMp} ได้ HP ดาบ +${repairHeal}`),
        button('', '🔧 ซ่อม', () => act.run({ t: 'repair' }, 'ซ่อมใบดาบแล้ว'), v.mp[0] < repairMp));
}

function tabSword(s, { v }) {
    s.append(bar('EXP', v.exp[0], v.exp[1], '#f1d58a'),
        grid([v.steal && ['โอกาสช่วงชิง', v.unlocked ? `${v.odds}%` : '🔒'], ['แต้มสกิล', v.sp], ['แก่นที่ดูดแล้ว', v.cores], ['โหมด', v.mode]]));
}

function tabFran(s, { v, cfg, act }) {
    const bond = v.bond >= 90 ? 'ใจเดียวกัน' : v.bond >= 70 ? 'ครอบครัว' : v.bond >= 40 ? 'คู่หู' : v.bond >= 20 ? 'เริ่มเชื่อใจ' : 'ยังระแวง';
    s.append(bar(`ความผูกพัน · ${bond}`, v.bond, 100, '#ff9ec4'),
        grid([['เลเวลฟราน', v.franLv], ['อารมณ์ตอนนี้', v.mood],
            ...(cfg.full ? [['อาชีพ', v.job?.name ?? '-'], ['แรงก์กิลด์', v.job ? RANKS[v.rank] : '-']] : [])]));
    if (!cfg.full) return;
    s.append(...[div('title', 'อุปกรณ์สวมใส่'),
        div('eqs', v.slots.map(x => div(x.item ? 'eq on' : 'eq',
            h('span', null, x.label), h('b', null, x.item?.name ?? 'ว่าง'), h('small', null, x.item?.fxText ?? '-')))),
        defLine(v), tags(v.res),
        ...setLines(v),
        button('wide', '⚒️ สั่งทำ / เปลี่ยนอุปกรณ์', () => act.screen('gear'))].filter(Boolean));
}

// แสดงเฉพาะชุดที่ใส่อยู่อย่างน้อยหนึ่งชิ้น
const setLines = v => v.sets.filter(x => x.have).map(x => div(x.full ? 'setl full' : 'setl', `${x.name} ${x.have}/${x.size} · ${x.full ? 'ได้' : 'ครบชุดได้'}${x.bonus}: ${x.fxText}`));

const SKILL_GROUPS = [['พื้นฐาน', 'พื้นฐาน'], ['ดาบ', '⚔️ สายดาบ'], ['เวท', '✨ สายเวท'], ['ว่องไว', '💨 สายว่องไว'], ['ทรหด', '🛡️ สายทรหด']];

function tabSkills(s, ctx) {
    const { v, cfg, ui, act } = ctx;
    s.append(div('h', `แตะสกิลเพื่อดูหรืออัปเกรด · แต้มเหลือ ${v.sp}`));
    if (v.steal && !v.unlocked) s.append(div('nt', `🔒 ช่วงชิง: ปลดเมื่อดูดหินเวทของ${cfg.unlockBoss}${cfg.unlockHint ? ` (${cfg.unlockHint})` : ''}`));
    if (v.skills.length <= 10) s.append(skillGrid(v.skills, ctx));
    else {
        // สกิลเยอะ: แยกหมวดพับได้ เปิดทีละหมวด (เริ่มที่หมวดที่มีสกิลใหม่)
        const kind = name => Object.keys(cfg.apt).find(k => cfg.apt[k].includes(name)) ?? 'พื้นฐาน';
        const groups = SKILL_GROUPS.map(([key, label]) => ({ key, label, list: v.skills.filter(x => kind(x.name) === key) })).filter(g => g.list.length);
        const open = ui.cat ?? (groups.find(g => g.list.some(x => x.fresh)) ?? groups[0]).key;
        for (const g of groups) {
            const on = g.key === open;
            s.append(h('button', { type: 'button', class: on ? 'cat on' : 'cat', 'data-cat': g.key, 'aria-expanded': String(on), onclick: () => act.cat(g.key, on) },
                h('b', null, g.label), g.list.some(x => x.fresh) && h('span', { class: 'fresh' }, 'ใหม่!'), h('small', null, `${g.list.length} สกิล ${on ? '▴' : '▾'}`)));
            if (on) s.append(skillGrid(g.list, ctx));
        }
    }
    if (cfg.full && cfg.recipes.length) s.append(button('wide', 'หลอมรวมสกิล', () => act.screen('fuse')));

    const owned = new Set(v.skills.map(x => x.name));
    const all = monsterSkills(cfg);
    const got = [...all].filter(n => owned.has(n)).length;
    s.append(button('wide', `📖 สมุดสกิลมอนสเตอร์ ${got} / ${all.size} ${ui.dex ? '▴' : '▾'}`, () => act.set({ dex: !ui.dex })));
    if (!ui.dex) return;
    for (const [name, rank, a, b, boss] of cfg.monsters) {
        s.append(div('mon', h('b', null, `${name} (${rank}${boss ? ' · บอส' : ''})`),
            [a, b, ...(cfg.steal && cfg.absorb && name === cfg.unlockBoss ? [HUNTING] : [])].map(n => h('span', { class: owned.has(n) ? 'core got' : 'core' }, owned.has(n) ? n : '???'))));
    }
}

function skillGrid(list, ctx) {
    const grid = div('tiles'), at = list.findIndex(x => x.name === ctx.ui.open);
    const rowEnd = at < 0 ? -1 : Math.min(at | 1, list.length - 1);   // กล่องรายละเอียดอยู่ใต้แถวของปุ่มที่แตะ
    list.forEach((x, i) => {
        grid.append(skillTile(x, ctx));
        if (i === rowEnd) grid.append(skillDetail(list[at], ctx));
    });
    return grid;
}

const skillCost = (x, v) => x.name === HUNTING ? `โอกาส ${v.odds}%` : x.info[0] === 'ติดตัว' ? 'ติดตัว' : mpText(x.info[2]);

function skillTile(x, { v, ui, act }) {
    const on = ui.open === x.name;
    return h('button', { type: 'button', class: on ? 'tile on' : 'tile', 'aria-expanded': String(on), onclick: () => act.set({ open: on ? '' : x.name }) },
        h('b', null, x.name), h('i', null, `Lv.${x.lv}`), h('small', null, skillCost(x, v), x.fresh && h('span', { class: 'fresh' }, 'ใหม่!')));
}

function skillDetail(x, { v, act }) {
    const [type, desc] = x.info;
    const more = div('more', h('b', null, `${x.name} · Lv.${x.lv}`), div('', `${type} · ${desc}`));
    if (type === 'ใช้งาน') more.append(button('act', 'ใช้สกิล', () => act.setInput(`(อาจารย์ใช้สกิล ${x.name})`)));
    if (x.lv < 10) {
        const short = x.cost - v.sp;
        more.append(button('act', short > 0 ? `อัปเกรด ${x.cost} แต้ม (ขาด ${short})` : `อัปเกรด ${x.cost} แต้ม`,
            () => act.run({ t: 'up', name: x.name, from: x.lv, rule: 2 }, `อัปเกรด ${x.name} เป็น Lv.${x.lv + 1} แล้ว`), short > 0));
    }
    return div('sk open detail', more);
}

function tabBag(s, { v, cfg, act }) {
    s.append(div('row', div('title', 'ของจากมอน'), h('span', { class: 'gold' }, money(v.gold))));
    if (!v.items.length) s.append(div('muted', 'ยังไม่มีของ ล้มมอนแล้วของจะเข้ากระเป๋าเอง'));
    for (const item of v.items) {
        const held = item.need > 0;
        s.append(div(held ? 'item hl' : 'item',
            div('qty', `×${item.qty}`),
            div('grow', h('b', null, item.name),
                held ? h('span', { class: 'ok-text muted' }, `เก็บไว้${item.forQuest ? 'ส่งเควสต์' : 'ทำอุปกรณ์'} (${Math.min(item.qty, item.need)}/${item.need})`)
                    : h('span', { class: 'muted' }, `ชิ้นละ ${money(item.price)}`)),
            item.free > 0
                ? button('alt-btn', `ขาย +${money(item.free * item.price)}`, () => act.run({ t: 'sell', list: [[item.name, item.free]] }, `ขาย ${item.name} แล้ว`))
                : div('side muted', 'ล็อกขาย')));
    }
    const sellable = v.items.filter(i => i.free > 0);
    const total = sellable.reduce((sum, i) => sum + i.free * i.price, 0);
    if (sellable.length > 1) {
        s.append(button('main-btn', `ขายวัสดุทั้งหมด +${money(total)}`,
            () => act.run({ t: 'sell', list: sellable.map(i => [i.name, i.free]) }, `ขายวัสดุแล้ว ได้ ${money(total)}`)));
    }
    const p = cfg.potion;
    s.append(div('title', 'ของใช้'), div('item',
        div('qty', `×${v.potions}`),
        div('grow', h('b', null, p.name), h('span', { class: 'muted' }, `HP ฟราน +${p.heal}`)),
        button('alt-btn', 'ใช้', () => act.run({ t: 'use' }, `ฟรานดื่ม${p.name}แล้ว`), v.potions < 1 || v.hp[0] >= v.hp[1]),
        button('ghost-btn', `ซื้อ ${money(p.price)}`, () => act.run({ t: 'buy' }, `ซื้อ${p.name}แล้ว`), v.gold < p.price)),
        div('muted', 'ฆ่ามอนแล้วของเข้ากระเป๋าเอง ตัวเสริมเป็นคนนับ จำนวนจึงไม่เพี้ยนตามบอท'));
}

function tabGuild(s, { v, cfg, act }) {
    if (!v.job) {
        s.append(div('muted', 'ฟรานยังไม่ได้ลงทะเบียนกับกิลด์นักผจญภัย ลงทะเบียนแล้วจะได้อาชีพ แรงก์ F และกระดานเควสต์'),
            h('div', { style: 'margin-top:10px' }, button('main-btn', 'ลงทะเบียน เลือกอาชีพ', () => act.screen('job'))));
        return;
    }
    const top = RANKS.length - 1;
    s.append(div('guild',
        div('row', h('b', null, `ฟราน · ${v.job.name}`), h('span', { class: 'gold' }, money(v.gold))),
        div('ladder', RANKS.map((r, i) => h('span', { class: i < v.rank ? 'past' : i === v.rank ? 'now' : '' }, r))),
        div('muted', v.rank >= top ? 'แรงก์สูงสุดแล้ว' : `ส่งเควสต์อีก ${cfg.rankNeed[v.rank] - v.rankProg} ครั้ง จะเลื่อนเป็นแรงก์ ${RANKS[v.rank + 1]}`),
        v.rank >= 2 && v.rank < top && div('muted', `นับเฉพาะเควสต์แรงก์ ${RANKS[v.rank - 1]} ขึ้นไป`)));

    s.append(div('title', `กระดานเควสต์ (รับอยู่ ${v.activeCount}/${cfg.maxQuests})`));
    if (v.rareWaiting) s.append(h('div', { class: 'muted', id: 'rare-hint' }, `ใบประกาศหายากยังไม่ขึ้นกระดาน ส่งเควสต์แต่ละครั้งมีโอกาส ${Math.round(cfg.rareChance * 100)}%`));
    const weight = q => q.active ? (q.ready ? 0 : 1) : q.locked ? 3 : 2;
    const board = v.quests.filter(q => !q.hidden).sort((a, b) => weight(a) - weight(b) || b.order - a.order);
    for (const q of board) {
        const progress = q.active ? ` · ${q.kill ? 'ล้มแล้ว' : 'มีแล้ว'} ${q.have}/${q.n}` : '';
        const info = `แรงก์ ${q.rank} · รางวัล ${money(q.gold)}${progress}${q.times ? ` · ส่งแล้ว ${q.times} ครั้ง` : ''}`;
        let side;
        if (q.ready) side = button('alt-btn', 'ส่งงาน', () => act.run({ t: 'turnin', quest: q.id, roll: Math.random() }, `ส่งเควสต์แล้ว ได้ ${money(q.gold)}`));
        else if (q.active) {
            side = div('side', div('ok-text', 'กำลังทำ'), button('link', 'ยกเลิก', () => act.run({ t: 'abandon', quest: q.id }, 'ยกเลิกเควสต์แล้ว')));
        } else if (q.locked) side = div('side no-text', `ต้องแรงก์ ${q.rank}`);
        else side = button('alt-btn', 'รับ', () => act.run({ t: 'accept', quest: q.id }, 'รับเควสต์แล้ว'), v.activeCount >= cfg.maxQuests);
        const title = h('b', null, q.name, q.rare && h('span', { class: 'rare' }, 'หายาก'));
        s.append(div(q.active ? 'item hl' : q.locked ? 'item lock' : 'item', div('grow', title, h('span', { class: 'muted' }, info)), side));
    }
    s.append(button('wide', `เปลี่ยนอาชีพ (${money(cfg.jobFee)})`, () => act.screen('job')),
        div('muted', 'รับเควสต์แล้วบอทจะใส่เข้าเนื้อเรื่องในตาถัดไป ส่งงานได้เมื่อครบ เงินและแรงก์ตัวเสริมคิดให้เอง'));
}

// ---------- หน้าย่อย ----------

// พลังป้องกันรวมของชุดที่ใส่อยู่
const defLine = v => (v.def ? div('defl', `🛡️ พลังป้องกัน ${v.def} จากชุด · รวมอยู่ใน DEF แล้ว`) : null);
const tags = list => (list?.length ? div('res', list.map(r => h('span', null, r))) : null);

function gearScreen(w, { v, cfg, ui, act }) {
    const groups = [
        ...Object.entries(cfg.gearSets).map(([key, set]) => ({ key, name: set.short ?? set.name, set: v.sets.find(x => x.key === key), list: v.gear.filter(g => g.set === key) })),
        { key: '', name: 'ทั่วไป', list: v.gear.filter(g => !g.set) },
    ];
    const at = groups.find(x => x.key === ui.gset) ?? groups.find(x => x.list.some(g => g.ready))
        ?? groups.find(x => x.list.some(g => g.worn)) ?? groups[groups.length - 1];
    const page = div('page', button('back', '‹ กลับ', () => act.screen(null)),
        div('row', div('', div('muted', 'ช่างตีเหล็กกัลลัส'), h('h1', null, 'อุปกรณ์ของฟราน')), h('span', { class: 'gold' }, money(v.gold))),
        v.discount ? div('sale', `กัลลัสอยู่ตรงหน้า ค่าแรงลด ${v.discount}%`) : null,
        defLine(v),
        div('gtabs', groups.map(x => button(x === at ? 'on' : '', x.set ? `${x.name} ${x.set.have}/${x.set.size}` : x.name, () => act.set({ gset: x.key })))),
        at.set ? div(at.set.full ? 'setl full' : 'setl', `${at.set.full ? '✨ ได้' : 'ครบชุดได้'}${at.set.bonus}: ${at.set.fxText}`) : null,
        at.set?.note ? div('muted', at.set.note) : null);
    w.append(page);
    const slotName = Object.fromEntries(SLOTS);
    for (const g of at.list) {
        let side;
        if (g.worn) side = div('side ok-text', 'ใส่อยู่');
        else if (g.owns) side = button('alt-btn', 'ใส่', () => act.run({ t: 'wear', gear: g.id }, `ใส่${g.name}แล้ว`));
        else if (g.locked) side = div('side no-text', `ต้องแรงก์ ${g.rank}`);
        else side = button('alt-btn', `สั่งทำ ${money(g.price)}`, () => act.run({ t: 'craft', gear: g.id }, `ได้${g.name}แล้ว ฟรานใส่ให้เลย`), !g.ready);
        const card = div(g.worn ? 'gearc worn' : 'gearc',
            div('row', div('grow', h('b', null, g.name), div('muted', `${slotName[g.slot]} · ${g.fxText}${g.dur ? ` · ทนทาน ${g.dur}` : ''}`)), side),
            tags(g.res));
        if (!g.owns) {
            card.append(div('mats', g.needs.map(([item, have, n]) => h('span', { class: have >= n ? 'mat ok' : 'mat' }, `${item} ${Math.min(have, n)}/${n}`)),
                v.gold < g.price && h('span', { class: 'mat' }, `เงินขาด ${money(g.price - v.gold)}`)),
                button(g.pinned ? 'pin on' : 'pin', g.pinned ? '📌 เก็บวัตถุดิบไว้อยู่ (แตะเพื่อเลิก)' : '📌 เก็บวัตถุดิบไว้ ไม่ให้ขาย', () => act.run({ t: 'pin', gear: g.id }, '')));
        }
        page.append(card);
    }
    page.append(div('muted', 'วัตถุดิบได้จากการล้มมอนหรือเหตุการณ์ระหว่างเดินทาง ใส่แล้วบอทจะรู้ในตาถัดไป'));
}

const back = (act, label = '‹ กลับ') => button('back', label, () => act.screen(null));

function jobScreen(w, { v, cfg, ui, act }) {
    const change = !!v.job;
    const choices = v.jobs.filter(j => j.ok && !j.current);
    const picked = choices.find(j => j.id === ui.pick) ?? choices[0];
    const scale = Math.max(6, ...APTS.map(k => v.apt[k]));
    const apt = div('apt', h('b', null, 'ความถนัด (พื้นฐาน + สกิลที่มี)'), APTS.map((k, i) => {
        const fill = h('i');
        fill.style.cssText = `width:${v.apt[k] * 100 / scale}%;background:${APT_COLORS[i]}`;
        return div('', h('span', null, k), div('tr', fill), h('span', null, String(v.apt[k])));
    }));
    const card = j => {
        const veiled = j.secret && !j.ok && !j.current;
        return h('button', {
            type: 'button', class: j.current ? 'pick locked' : picked?.id === j.id ? 'pick sel' : j.ok ? 'pick' : 'pick locked',
            'data-job': j.id, disabled: !j.ok || j.current, onclick: () => act.set({ pick: j.id }),
        }, div('row', h('b', null, veiled ? '???' : j.name), h('span', { class: j.ok ? 'ok-text' : 'no-text' }, j.current ? 'อาชีพปัจจุบัน' : veiled ? 'อาชีพลับ' : j.why)),
            div('', veiled ? 'ยังไม่มีใครรู้เงื่อนไข' : j.bonus));
    };
    const locked = v.jobs.filter(j => !j.ok && !j.current);
    const fee = change ? cfg.jobFee : 0;
    w.append(div('page', back(act),
        div('', div('muted', 'กิลด์นักผจญภัย เมืองอเลสซา'), h('h1', null, change ? 'เปลี่ยนอาชีพของฟราน' : 'ลงทะเบียน: เลือกอาชีพให้ฟราน')),
        apt,
        v.jobs.filter(j => j.ok || j.current).map(card),
        locked.length ? div('muted', 'ยังล็อกอยู่ ล่าสกิลให้ครบแล้วค่อยมาเปลี่ยน') : null,
        locked.map(card),
        button('main-btn', !picked ? 'ยังไม่มีอาชีพอื่นที่เปลี่ยนได้' : change ? `เปลี่ยนเป็น${picked.name} (${money(fee)})` : `ยืนยันอาชีพ${picked.name}`,
            () => act.run({ t: 'job', job: picked.id }, `ฟรานเป็น${picked.name}แล้ว`, { screen: null, tab: 4 }), !picked || v.gold < fee),
        div('muted', change && v.gold < fee ? `เงินไม่พอ ต้องมี ${money(fee)} (มี ${money(v.gold)})` : `เปลี่ยนภายหลังได้ที่กิลด์ ค่าธรรมเนียม ${money(cfg.jobFee)}`)));
}

function fuseScreen(w, { v, cfg, ui, act }) {
    const shown = v.recipes.filter(r => !r.hidden);
    const picked = shown.find(r => r.name === ui.pick) ?? shown.find(r => r.ready) ?? shown.find(r => !r.owns) ?? shown[0];
    const { cost, minLv } = cfg.fusion;
    const page = div('page', back(act),
        div('row', div('', div('muted', 'แท็บสกิล'), h('h1', null, 'หลอมรวมสกิล')), h('span', { class: 'gold' }, `แต้มสกิล ${v.sp}`)),
        div('muted', `ใช้ ${cost} แต้ม วัตถุดิบต้อง Lv ${minLv} ขึ้นไป สำเร็จแน่นอน สกิลเดิมไม่หาย`));
    w.append(page);
    if (picked) {
        const [, desc, mp] = picked.info;
        const slots = picked.from.flatMap((n, i) => [i ? div('plus', '+') : null,
            div('slot', h('b', null, n), div('muted', picked.lvs[i] ? `Lv ${picked.lvs[i]}` : 'ยังไม่มี'))]);
        page.append(div('fuse', div('slots', slots), div('gold', '↓'),
            div('result', h('b', null, picked.name), div('', `${desc} · ${mpText(mp)}`)),
            button('main-btn', picked.owns ? 'หลอมแล้ว' : `หลอมรวม (${cost} แต้ม)`,
                () => act.run({ t: 'fuse', name: picked.name }, `หลอมรวมสำเร็จ ได้ ${picked.name}`, { screen: null, tab: 2 }),
                !picked.ready || v.sp < cost),
            picked.ready && v.sp < cost ? div('muted', 'แต้มสกิลไม่พอ') : null));
    }
    page.append(div('title', 'สูตรทั้งหมด'));
    for (const r of shown) {
        const state = h('span', { class: r.owns || r.ready ? 'ok-text' : r.state.startsWith('ขาด') ? 'no-text' : 'low-text' }, r.state);
        page.append(h('button', { type: 'button', class: picked?.name === r.name ? 'recipe sel' : 'recipe', onclick: () => act.set({ pick: r.name }) },
            div('row', h('b', null, r.name), state), div('muted', r.from.join(' + '))));
    }
    const secret = v.recipes.length - shown.length;
    if (secret) {
        page.append(div('recipe secret', div('row', h('b', null, '???'), h('span', { class: 'muted' }, 'ยังไม่ค้นพบ')),
            div('muted', `มีสูตรลับอีก ${secret} สูตร ล่าสกิลให้ครบจะโผล่เอง`)));
    }
    page.append(div('muted', 'หลอมแล้วบอทจะรู้ว่าดาบมีสกิลใหม่ในตาถัดไป'));
}

function editScreen(w, { v, cfg, ui, act }) {
    const now = { hp: v.hp[0], hpMax: v.hp[1], mp: v.mp[0], mpMax: v.mp[1], lv: v.lv, exp: v.exp[0], bond: v.bond, sp: v.sp, gold: v.gold, rank: v.rank, ...(v.sword ? { sword_hp: v.sword[0], sword_hpMax: v.sword[1] } : {}) };
    ui.draft ??= { base: now, values: { ...now }, add: {}, remove: [] };
    const draft = ui.draft;
    const fields = [['hp', 'HP ฟราน'], ['hpMax', 'HP สูงสุด'], ...(v.sword ? [['sword_hp', 'HP ดาบ'], ['sword_hpMax', 'HP ดาบสูงสุด']] : []), ['mp', 'MP ดาบ'], ['mpMax', 'MP สูงสุด'], ['lv', 'เลเวลดาบ'], ['exp', 'EXP'],
        ['bond', 'ความผูกพัน'], ['sp', 'แต้มสกิล'], ...(cfg.full ? [['gold', 'เงิน (G)']] : [])];
    const box = div('fields', fields.map(([key, label]) => h('label', null, label, h('input', {
        type: 'number', inputmode: 'numeric', 'data-key': key, value: draft.values[key], min: 0,
        oninput: e => { draft.values[key] = e.target.value; },
    }))));
    if (cfg.full) {
        const select = h('select', { 'data-key': 'rank', onchange: e => { draft.values.rank = e.target.value; } },
            RANKS.map((r, i) => h('option', { value: i, selected: Number(draft.values.rank) === i }, r)));
        box.append(h('label', null, 'แรงก์กิลด์', select));
    }

    const current = [...v.skills.filter(s => !draft.remove.includes(s.name)), ...Object.entries(draft.add).map(([name, lv]) => ({ name, lv }))];
    const pills = div('pills', current.map(s => button('pill', `${s.name} ${s.lv} ×`, () => {
        if (draft.add[s.name]) delete draft.add[s.name];
        else draft.remove.push(s.name);
        act.update();
    })));
    const have = new Set(current.map(s => s.name));
    const names = [...new Set([...Object.keys(cfg.skills), ...cfg.recipes.filter(r => !r.secret).map(r => r.name)])].filter(n => !have.has(n) && (cfg.steal || n !== HUNTING));
    const pick = h('select', { 'aria-label': 'เลือกสกิลที่จะเพิ่ม' }, h('option', { value: '' }, 'เลือกสกิลที่จะเพิ่ม'), names.map(n => h('option', { value: n }, n)));
    const add = button('alt-btn', 'เพิ่ม', () => {
        if (!pick.value) return;
        if (draft.remove.includes(pick.value)) draft.remove.splice(draft.remove.indexOf(pick.value), 1);
        else draft.add[pick.value] = 1;
        act.update();
    });

    const save = () => {
        const set = {};
        for (const [key, value] of Object.entries(draft.values)) {
            const n = Math.round(Number(value));
            if (value === '' || !Number.isFinite(n) || n === Number(draft.base[key])) continue;
            set[key] = Math.max(key === 'lv' || key === 'hpMax' || key === 'mpMax' || key === 'sword_hpMax' ? 1 : 0, Math.min(key === 'bond' ? 100 : key === 'rank' ? RANKS.length - 1 : 999999, n));
        }
        const added = Object.entries(draft.add);
        if (!Object.keys(set).length && !added.length && !draft.remove.length) return act.screen(null);
        act.run({ t: 'edit', set, add: added, remove: draft.remove }, 'บันทึกแล้ว บอทจะยึดค่าใหม่ในตาถัดไป', { screen: null });
    };
    w.append(div('page', back(act),
        div('', div('muted', 'แก้ค่าเอง'), h('h1', null, 'แก้ค่าสถานะ')),
        div('muted', 'ใช้ตอนบอทคิดเลขผิดหรืออยากโกงเล่น ๆ บอทจะยึดค่าใหม่ในตาถัดไป'),
        box,
        div('title', 'สกิลที่มี (แตะ × เพื่อลบ)'),
        pills,
        div('row', div('grow', pick), add),
        div('two-btn', button('ghost-btn', 'ยกเลิก', () => act.screen(null)), button('main-btn', 'บันทึก', save))));
}

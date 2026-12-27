// หน้าจอของหน้าต่างสถานะ: วาดใหม่ทั้งหน้าจากข้อมูลที่ engine คำนวณให้
import { PANEL_CSS, swordFace } from './assets.js';
import { HUNTING, RANKS, APTS, money, monsterSkills, gainText } from './engine.js';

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
const grid = items => div('grid', items.map(([label, value]) => div('box', h('span', null, label), h('b', null, String(value)))));

export function renderPanel(root, ctx) {
    root.innerHTML = `<style>${PANEL_CSS}</style>`;
    const w = div('w');
    root.append(w);
    const screens = { job: jobScreen, fuse: fuseScreen, edit: editScreen, image: imageScreen };
    (screens[ctx.ui.screen] ?? mainScreen)(w, ctx);
    if (ctx.ui.msg) w.append(div('toast', ctx.ui.msg));
}

// ---------- หน้าหลัก ----------

function header({ v, cfg, act, image, imageFailed }) {
    const face = div('face');
    swordFace(face, image, imageFailed);
    const change = h('button', { type: 'button', class: 'face-btn', title: 'เปลี่ยนรูปดาบ', 'aria-label': 'เปลี่ยนรูปดาบ', onclick: () => act.screen('image') }, face, h('i', null, '🖼'));
    return div('hd', change,
        div('grow',
            div('nm', cfg.stages[0]?.[1] ?? ''),
            div('muted', `โหมด${v.mode} · ช่วงชิง ${!v.unlocked ? '🔒' : v.stealWait ? `⏳ อีก ${v.stealWait} วัน` : `${v.odds}%`}`),
            h('div', { class: 'muted', id: 'loc' }, `📍 ${v.loc} · ${v.time}`)),
        div('lv', h('small', null, 'LEVEL'), String(v.lv)));
}

function mainScreen(w, ctx) {
    const { v, cfg, ui, act, busy } = ctx;
    w.append(header(ctx));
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
    if (v.lockedPrey?.length) w.append(div('nt', `🔒 ${v.lockedPrey.join(', ')}: ${v.absorb ? 'ได้สกิลเฉพาะตอนถือเควสต์ใบประกาศหายาก' : 'ชิงสกิลได้เฉพาะตัวที่ล้มตอนถือเควสต์ใบประกาศหายาก'}`));
    w.append(div('bars', bar('HP ฟราน', v.hp[0], v.hp[1], '#e0656f'), v.sword && bar('HP ดาบ', v.sword[0], v.sword[1], '#f0a35e'), bar('MP ดาบ', v.mp[0], v.mp[1], '#5aaefc')));
    if (v.sword && v.sword[0] < v.sword[1]) w.append(repairRow(ctx));
    if (cfg.full) w.append(jobCard(ctx));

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
        if (ui.spinning || !act.hunt(only)) return;
        // ผลทอยบันทึกแล้ว แอนิเมชันแค่ถ่วงเวลาก่อนเปิดเผย
        ui.spinning = true;
        const spin = div('spin', '…');
        box.replaceChildren(div('ht', 'กำลังช่วงชิง...'), spin);
        const tick = setInterval(() => { spin.textContent = 1 + Math.floor(Math.random() * 100); }, 70);
        setTimeout(() => {
            clearInterval(tick);
            ui.spinning = false;
            act.update();
        }, 900);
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
        grid([['โอกาสช่วงชิง', v.unlocked ? `${v.odds}%` : '🔒'], ['แต้มสกิล', v.sp], ['แก่นที่ดูดแล้ว', v.cores], ['โหมด', v.mode]]));
}

function tabFran(s, { v, cfg }) {
    const bond = v.bond >= 90 ? 'ใจเดียวกัน' : v.bond >= 70 ? 'ครอบครัว' : v.bond >= 40 ? 'คู่หู' : v.bond >= 20 ? 'เริ่มเชื่อใจ' : 'ยังระแวง';
    s.append(bar(`ความผูกพัน · ${bond}`, v.bond, 100, '#ff9ec4'),
        grid([['เลเวลฟราน', v.franLv], ['อารมณ์ตอนนี้', v.mood],
            ...(cfg.full ? [['อาชีพ', v.job?.name ?? '-'], ['แรงก์กิลด์', v.job ? RANKS[v.rank] : '-']] : [])]));
}

function tabSkills(s, ctx) {
    const { v, cfg, ui, act } = ctx;
    s.append(div('h', `แตะสกิลเพื่อดูรายละเอียดหรืออัปเกรด · แต้มเหลือ ${v.sp}`));
    if (!v.unlocked) s.append(div('nt', `🔒 ช่วงชิง: ปลดเมื่อดูดหินเวทของ${cfg.unlockBoss}${cfg.unlockHint ? ` (${cfg.unlockHint})` : ''}`));
    for (const x of v.skills) s.append(skillRow(x, ctx));
    if (cfg.full && cfg.recipes.length) s.append(button('wide', 'หลอมรวมสกิล', () => act.screen('fuse')));

    const owned = new Set(v.skills.map(x => x.name));
    const all = monsterSkills(cfg);
    const got = [...all].filter(n => owned.has(n)).length;
    s.append(button('wide', `📖 สมุดสกิลมอนสเตอร์ ${got} / ${all.size} ${ui.dex ? '▴' : '▾'}`, () => act.set({ dex: !ui.dex })));
    if (!ui.dex) return;
    for (const [name, rank, a, b, boss] of cfg.monsters) {
        s.append(div('mon', h('b', null, `${name} (${rank}${boss ? ' · บอส' : ''})`),
            [a, b, ...(cfg.absorb && name === cfg.unlockBoss ? [HUNTING] : [])].map(n => h('span', { class: owned.has(n) ? 'core got' : 'core' }, owned.has(n) ? n : '???'))));
    }
}

function skillRow(x, { v, ui, act }) {
    const [type, desc, mp] = x.info;
    const hunting = x.name === HUNTING;
    const open = ui.open === x.name;
    const left = h('span', null, x.name, h('span', { class: 'pips' }, '●'.repeat(Math.min(10, x.lv))), x.fresh && h('span', { class: 'fresh' }, 'ใหม่!'));
    const top = h('button', { type: 'button', class: 'top', onclick: () => act.set({ open: open ? '' : x.name }) },
        left, h('em', null, hunting ? `โอกาส ${v.odds}%` : type === 'ติดตัว' ? 'ติดตัว' : mpText(mp)));
    const more = div('more', div('', `${type} · Lv.${x.lv} · ${desc}`));
    if (type === 'ใช้งาน') more.append(button('act', 'ใช้สกิล', () => act.setInput(`(อาจารย์ใช้สกิล ${x.name})`)));
    if (v.sp > 0 && x.lv < 10) more.append(button('act', 'อัปเกรด 1 แต้ม', () => act.run({ t: 'up', name: x.name, from: x.lv }, `อัปเกรด ${x.name} เป็น Lv.${x.lv + 1} แล้ว`)));
    return div(open ? 'sk open' : 'sk', top, more);
}

function tabBag(s, { v, cfg, act }) {
    s.append(div('row', div('title', 'ของจากมอน'), h('span', { class: 'gold' }, money(v.gold))));
    if (!v.items.length) s.append(div('muted', 'ยังไม่มีของ ล้มมอนแล้วของจะเข้ากระเป๋าเอง'));
    for (const item of v.items) {
        const held = item.need > 0;
        s.append(div(held ? 'item hl' : 'item',
            div('qty', `×${item.qty}`),
            div('grow', h('b', null, item.name),
                held ? h('span', { class: 'ok-text muted' }, `เก็บไว้ส่งเควสต์ (${Math.min(item.qty, item.need)}/${item.need})`)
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

function imageScreen(w, { ui, act, image, imageFailed }) {
    ui.draft ??= { url: image };
    const shot = div('face shot');
    swordFace(shot, image, imageFailed);
    const input = h('input', { type: 'url', 'aria-label': 'ลิงก์รูปดาบ', placeholder: 'https://files.catbox.moe/xxxxxx.png', autocomplete: 'off', value: ui.draft.url, oninput: e => { ui.draft.url = e.target.value; } });
    w.append(div('page', back(act),
        div('', div('muted', 'รูปบนแชทเฮดและหน้าต่าง'), h('h1', null, 'รูปดาบ')),
        shot,
        input,
        div('muted', 'อัปรูปขึ้น catbox.moe แล้ววางลิงก์ไฟล์ (ลงท้าย .png .jpg .webp หรือ .gif) รูปสี่เหลี่ยมจัตุรัสพื้นโปร่งใสจะพอดีที่สุด ลิงก์เก็บไว้ในเครื่องนี้ ไม่ติดไปกับการ์ด'),
        div('two-btn', button('ghost-btn', 'ใช้รูปเดิม', () => act.image('')), button('main-btn', 'บันทึก', () => act.image(input.value)))));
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
    const names = [...new Set([...Object.keys(cfg.skills), ...cfg.recipes.filter(r => !r.secret).map(r => r.name)])].filter(n => !have.has(n));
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

// แชทเฮดสถานะดาบ: อ่านบล็อก <sword_status> จากแชต แสดงในหน้าต่างลอย คิดระบบเกม และส่งค่าที่ยืนยันให้บอทผ่าน prompt
import { makeCfg, compute, viewOf, promptText, rollHunt, scrubClaims, statusBlock, parseFields, lastBot, clean, has, RULE } from './engine.js';
import { renderPanel } from './panel.js';
import { runForm } from './form.js';
import { swordFace, setSwordImage, readPicture, PANEL_CSS, FORM_CSS } from './assets.js';
import { playAbsorb, playSteal, playLevelUp, playAlarm, clearFx } from './fx.js';
import { setTheme } from './theme.js';

const KEY = 'sword_hud';
const IDS = 'sword_hud_ids';
const STATUS = /<sword_status>([\s\S]*?)<\/sword_status>/i;
const STATUS_ANY = /(?:```[a-z]*\s*)?<sword_status>[\s\S]*?(?:<\/sword_status>(?:\s*```)?|$)/gi;
const START = /<sword_start\s*\/?>/i;
const ASK = '[ระบบดาบ] ข้อความล่าสุดไม่มีบล็อกสถานะที่ใช้ได้ ตอบกลับด้วยบล็อก <sword_status> ... </sword_status> ตามรูปแบบที่กำหนดเพียงอย่างเดียว คำนวณจากค่าล่าสุดและเหตุการณ์ในข้อความล่าสุด ห้ามเขียนเนื้อเรื่องหรือคำอธิบายอื่น';
const SIZE = 58;
const ctx = () => SillyTavern.getContext();
const PAW = '<svg width="20" height="20" viewBox="-26 -24 52 52" aria-hidden="true" fill="currentColor"><ellipse cx="0" cy="12" rx="15" ry="13"/><circle cx="-17" cy="-6" r="7"/><circle cx="-6" cy="-15" r="7"/><circle cx="8" cy="-15" r="7"/><circle cx="19" cy="-5" r="7"/></svg>';
const icon = path => `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

let head, win, trash, root, drag = null, unseen = false, seen = '', painted = '';
let shownLv = null;   // เลเวลที่หน้าจอรู้แล้ว ใช้บอกว่าเพิ่งเลเวลอัป
let freshReply = -1;  // ข้อความที่เพิ่งได้คำตอบใหม่: เล่นอนิเมชันเฉพาะอันนี้ (ลบหรือปัดย้อนกลับไม่เล่นซ้ำ)
let shownAlarm = '';  // เหตุฉุกเฉินที่เตือนไปแล้ว
const ui = { tab: 0, screen: null, open: '', dex: false, pick: null, draft: null, msg: '', spinning: false };
// SillyTavern ตั้ง data-generating ที่ body ระหว่างรอคำตอบ
const busy = { get generating() { return document.body.dataset.generating === 'true'; }, requesting: false };

function settings() {
    const all = ctx().extensionSettings;
    all[KEY] ??= { side: 'right', y: null, hidden: false };
    return all[KEY];
}
function card() {
    const c = ctx();
    return c.groupId || c.characterId === undefined ? null : c.characters[c.characterId] ?? null;
}
const cardCfg = () => card()?.data?.extensions?.[KEY] ?? null;
// เปิดไว้เป็นค่าเริ่มต้น ปิดได้จากปุ่มอุ้งเท้าในหน้าต่างหรือเมนูไม้กายสิทธิ์
const themeOn = () => !!cardCfg() && settings().theme !== false;
const isSwordChat = () => !!card() && (!!cardCfg() || ctx().chat.some(m => STATUS.test(m.mes) || START.test(m.mes)));

// ---------- ข้อมูลในไฟล์แชต ----------

// ผลช่วงชิงผูกกับคำตอบแต่ละ swipe ส่วนเหตุการณ์อื่นอยู่ใน journal ของแชต
const swipeKey = m => String(m?.swipe_id ?? 0);
const readData = m => m?.[KEY]?.[swipeKey(m)] ?? {};
function writeData(m, vars) {
    m[KEY] ??= {};
    m[KEY][swipeKey(m)] = { ...readData(m), ...structuredClone(vars) };
}
const journal = () => ctx().chatMetadata[KEY]?.journal ?? [];
const persist = () => ctx().saveChat();
const adapt = m => ({
    isUser: !!m.is_user, isSystem: !!m.is_system, isNarrator: m.extra?.type === 'narrator', mes: m.mes ?? '',
    hunt: readData(m).sword_hunt ?? null, seed: readData(m).seed, rule: readData(m).rule ?? 0, statusTs: readData(m).status_ts ?? 0, anchors: m[IDS] ?? [],
});

// ตอนปัดขอคำตอบใหม่ SillyTavern ชี้ swipe_id ไปช่องที่ยังไม่มีคำตอบ ข้อความที่ค้างอยู่เป็นของเก่าและช่องใหม่ยังไม่มีเมล็ดสุ่ม
// ถ้านับจะได้สกิลครบทุกตัวแบบหลอก จึงไม่อ่านข้อความนั้นจนกว่าคำตอบใหม่จะมา
const swiping = () => {
    const m = ctx().chat.at(-1);
    return !!m && !m.is_user && Array.isArray(m.swipes) && (m.swipe_id ?? 0) >= m.swipes.length;
};
function snapshot(upTo) {
    const messages = ctx().chat.map(adapt), cfg = makeCfg(cardCfg());
    if (swiping()) Object.assign(messages.at(-1), { isSystem: true, mes: '', hunt: null });
    return { messages, cfg, S: compute({ messages, journal: journal(), cfg, upTo: upTo ?? messages.length - 1 }) };
}
function view() {
    const s = snapshot();
    return { ...s, v: viewOf(s.S, s.messages, s.cfg) };
}
const isForm = v => !v.started && ctx().chat.length === 1 && START.test(ctx().chat[0].mes);
// การ์ดที่มีบทนำยาว (<sword_intro>) ไม่เปิดฟอร์มทับเอง ให้อ่านก่อนแล้วแตะดาบ
const hasIntro = () => /<sword_intro\b/i.test(ctx().chat[0]?.mes ?? '');

// เมล็ดสุ่มของหินเวท: ใส่ครั้งเดียวตอนคำตอบมาถึง เก็บไว้กับคำตอบ (แยกทุก swipe) คิดใหม่กี่รอบก็ได้ผลเดิม
// คำตอบที่มาก่อนรุ่นนี้ไม่มีเมล็ด จึงได้สกิลแน่นอนเหมือนเดิม ไม่ย้อนแก้ของเก่า
function sow(i) {
    const m = ctx().chat[i];
    if (!m || m.is_user || m.is_system || !isSwordChat() || readData(m).seed !== undefined) return;
    if (!makeCfg(cardCfg()).full) return;   // การ์ดเก่าไม่มีกติกาเหล่านี้
    writeData(m, { seed: Math.random().toString(36).slice(2, 10), rule: RULE });
}

// บอทบางครั้งประกาศผลช่วงชิงเองก่อนระบบจะทอย: ตัดออกจากคำตอบ ของเดิมเก็บไว้ใน sword_cut
function scrub(i) {
    const c = ctx(), m = c.chat[i];
    if (!m?.mes || m.is_user || m.is_system || m.extra?.type === 'narrator' || !isSwordChat()) return;
    const messages = c.chat.map(adapt), cfg = makeCfg(cardCfg());
    if (!cfg.full) return;
    const S = compute({ messages, journal: journal(), cfg, upTo: i - 1 });
    if (!S.started) return;
    const prev = messages.slice(0, i).findLast(x => !x.isUser && !x.isSystem && !x.isNarrator);
    const { text, cut } = scrubClaims(m.mes, S, prev?.hunt ?? null, cfg, readData(m).sword_hunt ?? null, readData(m).seed, readData(m).rule);
    if (!cut.length) return;
    writeData(m, { sword_cut: cut });
    m.mes = text;
    if (m.swipes) m.swipes[m.swipe_id ?? 0] = text;
    c.updateMessageBlock(i, m);
    persist();
}

// SillyTavern เรียกก่อนประกอบ prompt ทุกครั้ง ตอน swipe ข้อความที่กำลังถูกแทนยังอยู่ในแชต จึงข้ามไป
function inject(upTo) {
    let text = '';
    if (isSwordChat() && upTo >= 0) {
        const { messages, cfg, S } = snapshot(upTo);
        text = promptText(S, messages.slice(0, upTo + 1), cfg, { reminder: !busy.requesting });
    }
    // position 1 = แทรกในแชต, depth 0, role 0 = system
    ctx().setExtensionPrompt(KEY, text, 1, 0, false, 0);
}
globalThis.swordHudInterceptor = async (_chat, _size, _abort, type) => {
    inject(ctx().chat.length - (type === 'swipe' ? 2 : 1));
};

// ---------- ปุ่มในหน้าต่าง ----------

const act = {
    // เหตุการณ์ของผู้เล่น: บันทึกเฉพาะเมื่อกติกายอมให้มีผล
    run(fields, done, after) {
        const chat = ctx().chat, at = chat.length - 1;
        if (at < 0) return false;
        const meta = ctx().chatMetadata;
        meta[KEY] ??= { journal: [] };
        const event = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, at, ts: Date.now(), ...fields };
        const before = snapshot().S.posted;
        meta[KEY].journal.push(event);
        const { S } = snapshot();
        if (!S.applied.has(event.id)) {
            meta[KEY].journal.pop();
            ui.msg = 'ทำไม่ได้ในตอนนี้';
            paint();
            return false;
        }
        (chat[at][IDS] ??= []).push(event.id);
        persist();
        if ([...S.posted].some(id => !before.has(id))) done = `${done} · มีใบประกาศหายากขึ้นกระดาน!`;
        Object.assign(ui, { draft: null, pick: null, msg: done ?? '' }, after);
        paint();
        if (after && 'screen' in after) win.querySelector('.sword-hud-body').scrollTop = 0;
        badge();
        return true;
    },
    hunt(only) {
        const { v } = view();
        const rolled = rollHunt(v, undefined, only);
        if (!rolled) {
            toastr.info(v.absorb ? 'ช้าไป การต่อสู้นั้นผ่านไปแล้ว' : 'ช้าไป ซากของเป้าหมายสลายไปแล้ว');
            paint();
            return false;
        }
        const { tries, ...result } = rolled;   // tries ใช้กับอนิเมชันอย่างเดียว ไม่เก็บลงแชต
        const m = ctx().chat[v.statusAt];
        const old = readData(m).sword_hunt;
        const steal = result.steal && [...(old?.steal ?? []), ...result.steal];
        writeData(m, { sword_hunt: { ...result, log: [...(old?.log ?? []), ...result.log], lines: [...(old?.lines ?? []), ...result.lines], ...(steal ? { steal } : {}) } });
        persist();
        badge();
        return playSteal(tries, v.odds);   // Promise ที่จบตอนเฉลยผล
    },
    async tell(text) {
        if (busy.generating || busy.requesting) return toastr.info('รอให้บอทตอบเสร็จก่อน');
        closeWin();
        await ctx().executeSlashCommandsWithOptions(`/send ${clean(text)}|/trigger`);
    },
    setInput(text) {
        const box = document.getElementById('send_textarea');
        box.value = clean(text);
        box.dispatchEvent(new Event('input', { bubbles: true }));
        closeWin();
    },
    tab(i) {
        Object.assign(ui, { tab: i, msg: '' });
        paint();
        // เลื่อนให้แถบแท็บขึ้นมาอยู่บนสุด เนื้อหาของแท็บจะได้ไม่หลุดใต้จอ
        const nav = root.querySelector('nav'), body = win.querySelector('.sword-hud-body');
        if (nav) body.scrollTop += nav.getBoundingClientRect().top - body.getBoundingClientRect().top;
    },
    set(patch) {
        Object.assign(ui, { msg: '' }, patch);
        paint();
    },
    cat(key, isOpen) {
        // สลับหมวดสกิล: หัวหมวดที่แตะต้องอยู่ที่เดิมบนจอ แม้หมวดด้านบนจะยุบ
        const body = win.querySelector('.sword-hud-body'), top = () => root.querySelector(`[data-cat="${key}"]`)?.getBoundingClientRect().top;
        const before = top();
        Object.assign(ui, { cat: isOpen ? '' : key, open: '', msg: '' });
        paint();
        const now = top();
        if (before !== undefined && now !== undefined) body.scrollTop += now - before;
    },
    async picture(file, cut) {
        try {
            settings().image = await readPicture(file, cut);
        } catch {
            return toastr.warning('เปิดรูปนี้ไม่ได้ ลองรูป png หรือ jpg', 'รูปดาบ');
        }
        ctx().saveSettingsDebounced();
        ui.msg = 'เปลี่ยนรูปดาบแล้ว';
        paint();
    },
    plainSword() {
        settings().image = '';
        ctx().saveSettingsDebounced();
        ui.msg = 'กลับไปใช้รูปดาบเดิมแล้ว';
        paint();
    },
    screen(name) {
        Object.assign(ui, { screen: name, pick: null, draft: null, msg: '' });
        paint();
        win.querySelector('.sword-hud-body').scrollTop = 0;
    },
    update() {
        painted = '';
        paint();
        badge();
    },
    async refreshStatus() {
        const c = ctx();
        if (busy.generating || busy.requesting) return toastr.info('รอให้บอทตอบเสร็จก่อน');
        const i = lastBot(c.chat.map(adapt)), m = c.chat[i];
        if (!m || START.test(m.mes)) return toastr.info('ยังไม่มีคำตอบของบอทให้ขอสถานะ');
        const chatId = c.getCurrentChatId(), swipe = swipeKey(m);
        busy.requesting = true;
        ui.msg = '';
        paint();
        try {
            const reply = String(await c.generateQuietPrompt({ quietPrompt: ASK }));
            let block = statusBlock(reply)
                ?? (/^\s*\**lv\**\s*[:：]/mi.test(reply) ? reply.replace(/```[a-z]*|<\/?sword_status>/gi, '') : null);
            if (block === null) throw new Error('บอทไม่ได้ส่งบล็อกสถานะกลับมา');
            // เปลี่ยนแชตหรือ swipe ระหว่างรอ: ทิ้งคำตอบ
            if (ctx().getCurrentChatId() !== chatId || ctx().chat[i] !== m || swipeKey(m) !== swipe) return;
            // การล้มมอนในข้อความนี้เกิดขึ้นแล้ว ถ้าบล็อกใหม่ไม่มี prey ให้คงของเดิมไว้
            // ศัตรูที่ยังสู้อยู่ (foe) ก็คงไว้เช่นกัน
            for (const key of ['prey', 'foe']) {
                const old = parseFields(statusBlock(m.mes))[key];
                if (has(old) && !has(parseFields(block)[key])) block = `${block.trim()}\n${key}: ${old}`;
            }
            m.mes = `${m.mes.replace(STATUS_ANY, '').trimEnd()}\n\n<sword_status>\n${block.trim()}\n</sword_status>`;
            if (m.swipes) m.swipes[m.swipe_id ?? 0] = m.mes;
            writeData(m, { status_ts: Date.now() });
            freshReply = i;
            c.updateMessageBlock(i, m);
            await persist();
            ui.msg = 'ได้สถานะใหม่แล้ว';
        } catch (error) {
            toastr.error(error.message, 'ขอสถานะใหม่ไม่สำเร็จ');
        } finally {
            busy.requesting = false;
            refresh();
        }
    },
};
const formApi = {
    getLastMessageId: () => ctx().chat.length - 1,
    triggerSlash: async command => {
        closeWin();
        await ctx().executeSlashCommandsWithOptions(command);
    },
};

// ---------- วาด ----------

function paintOther(form) {
    const key = form ? 'form' : `wait:${lastBot(ctx().chat.map(adapt))}:${busy.requesting}:${busy.generating}`;
    if (painted === key) return;
    painted = key;
    if (form) {
        root.innerHTML = `<style>${FORM_CSS}</style><div class="w"></div>`;
        runForm(root, formApi, cardCfg() ?? {});
        return;
    }
    root.innerHTML = `<style>${PANEL_CSS}</style><div class="w"><div class="page"><div class="muted"></div></div></div>`;
    const late = lastBot(ctx().chat.map(adapt)) > 0 && !busy.generating;
    root.querySelector('.muted').textContent = busy.requesting ? 'กำลังขอสถานะจากบอท...' : late ? 'บอทไม่ได้ส่งสถานะมา' : 'รอบอทส่งสถานะแรก...';
    if (late && !busy.requesting) {
        const ask = document.createElement('button');
        Object.assign(ask, { type: 'button', className: 'main-btn', textContent: 'ขอสถานะ', onclick: act.refreshStatus });
        root.querySelector('.page').append(ask);
    }
}
function paint(known) {
    if (!isSwordChat()) return;
    const { v, cfg } = known ?? view();
    drawFace();
    win.querySelector('.sword-hud-edit').hidden = !v.started;
    win.querySelector('.sword-hud-refresh').hidden = isForm(v) || !ctx().chat.length;
    if (!v.started) return paintOther(isForm(v));
    const classic = !!settings().classic;
    const image = settings().image ?? '';
    const key = JSON.stringify([v, cfg.version, busy.generating, busy.requesting, ui, classic, image]);
    if (painted === key) return;
    const fresh = !painted.startsWith('[');   // เพิ่งเปลี่ยนมาจากฟอร์มหรือหน้ารอ
    painted = key;
    renderPanel(root, { v, cfg, ui, act, busy, classic });
    if (fresh) toTop();
}

function drawFace() {
    setSwordImage(settings().image);
    swordFace(head.querySelector('.sword-hud-face'));
}

function badge(known) {
    const v = known ?? view().v;
    let text = '';
    const urgent = !!v.emg && !v.emg.done;
    if (urgent) text = '⚠';
    else if (v.canHunt || (win.hidden && isForm(v))) text = '!';
    else if (unseen && win.hidden) text = '•';
    head.querySelector('.sword-hud-badge').textContent = text;
    head.classList.toggle('alarm', urgent);
}

function refresh() {
    setTheme(themeOn());
    const paw = win.querySelector('.sword-hud-theme');
    paw.hidden = !cardCfg();
    paw.setAttribute('aria-pressed', String(themeOn()));
    const active = isSwordChat();
    head.hidden = !active || settings().hidden;
    if (!active) {
        win.hidden = true;
        seen = painted = '';
        shownLv = null;
        return;
    }
    // ระหว่างรอคำตอบจากการปัด ค้างหน้าจอเดิมไว้ ไม่คิดใหม่และไม่แจ้งเตือน
    if (swiping() && seen) return place();
    const current = view(), v = current.v;
    const form = isForm(v);
    const m = ctx().chat[v.statusAt];
    const key = v.started ? `${v.statusAt}:${swipeKey(m)}:${statusBlock(m.mes)}` : form ? 'form' : 'wait';
    if (key !== seen) {
        if (v.started && seen && win.hidden) unseen = true;
        // คำตอบใหม่: เล่นอนิเมชันดูดหินเวทและเลเวลอัป (เปิดแชตครั้งแรก ลบข้อความ หรือปัดย้อนกลับไม่เล่น)
        if (v.started && shownLv !== null && v.statusAt === freshReply) {
            freshReply = -1;
            if (v.absorbed?.length) playAbsorb(v.absorbed);
            if (v.lv > shownLv) playLevelUp(shownLv, v.lv);
            if (v.rejected?.length) toastr.warning(`ไม่นับการล้ม ${v.rejected.join(', ')} (แรงก์เกินกำลัง)`, 'ระบบดาบ');
        }
        if (seen && !busy.requesting && ui.msg !== 'ได้สถานะใหม่แล้ว') ui.msg = '';
        seen = key;
        paint(current);
        if (form && !settings().hidden) hasIntro() ? closeWin() : openWin();
    } else paint(current);
    shownLv = v.started ? v.lv : null;
    // เหตุฉุกเฉินใหม่: เตือนครั้งเดียว (เปิดแชตที่มีเหตุค้างอยู่ก็เตือน)
    const alarm = v.emg && !v.emg.done ? v.emg.id : '';
    if (alarm && alarm !== shownAlarm) {
        playAlarm(v.emg);
        toastr.warning(`${v.emg.title} · แตะดาบเพื่อเลือกภายใน ${v.emg.left} คำตอบ`, '⚠️ เหตุฉุกเฉิน');
    }
    shownAlarm = alarm;
    drawFace();
    badge(v);
    place();
}

// ---------- แชทเฮด ----------

function bounds() {
    const top = document.getElementById('top-bar')?.getBoundingClientRect().bottom ?? 0;
    const form = document.getElementById('send_form')?.getBoundingClientRect().top || window.innerHeight;
    return { top: top + 6, bottom: Math.min(form, window.innerHeight) - 6 };
}
// ปิดอยู่: เกาะขอบจอ ลากได้ / เปิดอยู่: แชทเฮดขึ้นมุมบน หน้าต่างอยู่ใต้
function place() {
    if (drag?.moved) return;
    const s = settings(), b = bounds(), open = !win.hidden;
    const lowest = Math.max(b.top, b.bottom - SIZE);
    const y = open ? b.top : Math.min(Math.max(s.y ?? lowest - 40, b.top), lowest);
    head.style.top = `${y}px`;
    head.style.left = `${open || s.side === 'right' ? window.innerWidth - SIZE - 8 : 8}px`;
    if (open) {
        win.style.top = `${b.top + SIZE + 8}px`;
        win.style.maxHeight = `${Math.max(160, b.bottom - b.top - SIZE - 8)}px`;
    }
}
function toTop() {
    win.querySelector('.sword-hud-body').scrollTop = 0;
}
function openWin() {
    win.hidden = false;
    toTop();
    unseen = false;
    badge();
    place();
}
function closeWin() {
    win.hidden = true;
    badge();
    place();
}
const toggle = () => (win.hidden ? openWin() : closeWin());
function overTrash() {
    const a = head.getBoundingClientRect(), t = trash.getBoundingClientRect();
    return Math.hypot(a.left + a.width / 2 - t.left - t.width / 2, a.top + a.height / 2 - t.top - t.height / 2) < 56;
}

function flipTheme() {
    settings().theme = settings().theme === false;
    ctx().saveSettingsDebounced();
    refresh();
    if (!cardCfg()) toastr.info('ธีมแมวดำจะขึ้นตอนเปิดการ์ดดาบ');
}

function build() {
    head = document.createElement('button');
    head.id = 'sword-hud-head';
    head.type = 'button';
    head.hidden = true;
    head.title = 'สถานะดาบ';
    head.innerHTML = '<span class="sword-hud-face"></span><i class="sword-hud-badge"></i>';
    win = document.createElement('div');
    win.id = 'sword-hud-win';
    win.hidden = true;
    win.innerHTML = '<div class="sword-hud-bar"><span>สถานะดาบ</span>'
        + `<button type="button" class="sword-hud-btn sword-hud-theme" title="ธีมแมวดำ" aria-label="ธีมแมวดำ เปิดปิด">${PAW}</button>`
        + `<button type="button" class="sword-hud-btn sword-hud-refresh" title="ขอสถานะใหม่" aria-label="ขอสถานะใหม่">${icon('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>')}</button>`
        + `<button type="button" class="sword-hud-btn sword-hud-edit" title="แก้ค่า" aria-label="แก้ค่า">${icon('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>')}</button>`
        + `<button type="button" class="sword-hud-btn sword-hud-close" title="ปิด" aria-label="ปิดหน้าต่าง">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`
        + '</div><div class="sword-hud-body"></div>';
    trash = document.createElement('div');
    trash.id = 'sword-hud-trash';
    trash.textContent = '✕';
    document.body.append(win, head, trash);
    root = win.querySelector('.sword-hud-body').attachShadow({ mode: 'open' });
    win.querySelector('.sword-hud-close').addEventListener('click', closeWin);
    win.querySelector('.sword-hud-theme').addEventListener('click', flipTheme);
    win.querySelector('.sword-hud-refresh').addEventListener('click', act.refreshStatus);
    win.querySelector('.sword-hud-edit').addEventListener('click', () => act.screen(ui.screen === 'edit' ? null : 'edit'));
    // ไม่ให้ SillyTavern ตีความการแตะในหน้าต่างว่าเป็นการแตะนอกเมนู
    for (const el of [head, win]) el.addEventListener('click', e => e.stopPropagation());

    head.addEventListener('pointerdown', e => {
        drag = { x: e.clientX, y: e.clientY, left: head.offsetLeft, top: head.offsetTop, moved: false };
        head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 8) return;
        drag.moved = true;
        win.hidden = true;
        head.classList.add('drag');
        trash.classList.add('on');
        trash.style.top = `${bounds().bottom - 66}px`;
        head.style.left = `${drag.left + dx}px`;
        head.style.top = `${drag.top + dy}px`;
        trash.classList.toggle('hot', overTrash());
    });
    const drop = e => {
        if (!drag) return;
        const { moved } = drag;
        const s = settings();
        if (moved && overTrash()) {
            s.hidden = true;
            head.hidden = true;
            toastr.info('เปิดแชทเฮดอีกครั้งได้จากเมนูไม้กายสิทธิ์ข้างช่องพิมพ์');
        } else if (moved) {
            s.side = head.offsetLeft + SIZE / 2 < window.innerWidth / 2 ? 'left' : 'right';
            s.y = head.offsetTop;
        }
        drag = null;
        head.classList.remove('drag');
        trash.classList.remove('on', 'hot');
        if (moved) ctx().saveSettingsDebounced();
        else if (e.type === 'pointerup') toggle();
        badge();
        place();
    };
    head.addEventListener('pointerup', drop);
    head.addEventListener('pointercancel', drop);
    head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    window.addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);

    const item = document.createElement('div');
    item.id = 'sword-hud-menu';
    item.className = 'list-group-item flex-container flexGap5 interactable';
    item.tabIndex = 0;
    item.innerHTML = '<div class="extensionsMenuExtensionButton">🗡</div><span>แชทเฮดดาบ เปิด/ซ่อน</span>';
    item.addEventListener('click', () => {
        const s = settings();
        s.hidden = !s.hidden;
        if (s.hidden) closeWin();
        ctx().saveSettingsDebounced();
        refresh();
        if (!isSwordChat()) toastr.info('แชตนี้ไม่ใช่การ์ดดาบ จึงไม่มีแชทเฮด');
    });
    const themeItem = document.createElement('div');
    themeItem.id = 'sword-hud-theme-menu';
    themeItem.className = item.className;
    themeItem.tabIndex = 0;
    themeItem.innerHTML = '<div class="extensionsMenuExtensionButton">🐾</div><span>ธีมแมวดำ เปิด/ปิด</span>';
    themeItem.addEventListener('click', flipTheme);
    document.getElementById('extensionsMenu')?.append(item, themeItem);
}

function init() {
    build();
    const { eventSource, eventTypes } = ctx();
    const later = () => setTimeout(refresh, 50);
    eventSource.on(eventTypes.CHAT_CHANGED, () => {
        unseen = false;
        seen = painted = '';
        shownLv = null;
        freshReply = -1;
        shownAlarm = '';
        clearFx();
        win.hidden = true;
        Object.assign(ui, { tab: 0, screen: null, open: '', pick: null, draft: null, msg: '' });
        // แชตที่เปิดค้างไว้: แก้เฉพาะคำตอบล่าสุด
        setTimeout(() => scrub(ctx().chat.findLastIndex(m => !m.is_user && !m.is_system)), 40);
        later();
    });
    eventSource.on(eventTypes.MESSAGE_RECEIVED, index => {
        freshReply = Number(index);
        sow(Number(index));
        scrub(Number(index));
    });
    for (const name of ['GENERATION_STARTED', 'GENERATION_ENDED', 'GENERATION_STOPPED', 'MESSAGE_RECEIVED',
        'MESSAGE_SWIPED', 'MESSAGE_DELETED', 'MESSAGE_EDITED', 'MESSAGE_UPDATED']) {
        eventSource.on(eventTypes[name], later);
    }
    eventSource.on(eventTypes.MESSAGE_SENT, index => {
        // ส่งข้อความใหม่หลังย้อนแชต: เหตุการณ์ของช่วงที่ถูกลบไปแล้วทิ้งได้
        const meta = ctx().chatMetadata[KEY];
        if (meta) {
            const anchored = new Set(ctx().chat.flatMap(m => m[IDS] ?? []));
            const keep = meta.journal.filter(e => anchored.has(e.id) || e.at < index);
            if (keep.length !== meta.journal.length) {
                meta.journal = keep;
                persist();
            }
        }
        later();
    });
    eventSource.on(eventTypes.MESSAGE_SWIPE_DELETED, ({ messageId, swipeId }) => {
        const m = ctx().chat[messageId];
        if (m?.[KEY]) {
            m[KEY] = Object.fromEntries(Object.entries(m[KEY]).filter(([k]) => Number(k) !== swipeId)
                .map(([k, v]) => [Number(k) > swipeId ? Number(k) - 1 : Number(k), v]));
            persist();
        }
        later();
    });
    later();
}
init();

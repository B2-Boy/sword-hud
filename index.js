// แชทเฮดสถานะดาบ: อ่านบล็อก <sword_status> จากแชต แสดงในหน้าต่างลอย และส่งผลช่วงชิงให้บอทผ่าน prompt
import { runPanel } from './panel.js';
import { runForm } from './form.js';
import { PANEL_HTML, PANEL_CSS, FORM_CSS } from './assets.js';

const KEY = 'sword_hud';
const STATUS = /<sword_status>([\s\S]*?)<\/sword_status>/i;
const START = /<sword_start\s*\/?>/i;
const SIZE = 58;
const ctx = () => SillyTavern.getContext();

let head, win, trash, root, drag = null, unseen = false, shown = '';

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
const isSwordChat = () => !!card() && (!!cardCfg() || ctx().chat.some(m => STATUS.test(m.mes) || START.test(m.mes)));

// ข้อมูลเกมของแต่ละข้อความ เก็บแยกตาม swipe และถูกบันทึกไปพร้อมไฟล์แชต
const swipeKey = m => String(m?.swipe_id ?? 0);
const readData = m => m?.[KEY]?.[swipeKey(m)] ?? {};
function writeData(m, vars) {
    m[KEY] ??= {};
    m[KEY][swipeKey(m)] = { ...readData(m), ...structuredClone(vars) };
}

function latestStatus(upTo = ctx().chat.length - 1) {
    for (let i = upTo; i >= 0; i--) {
        const m = ctx().chat[i];
        const found = m && !m.is_user && m.mes.match(STATUS);
        if (found) return { id: i, raw: found[1].trim() };
    }
    return null;
}
const field = (raw, key) => raw.replaceAll('*', '').match(new RegExp(`^[\\s-]*${key}\\s*[:：](.*)$`, 'mi'))?.[1].trim() ?? '';

// รวมสกิลที่ล่าได้และแต้มที่ใช้ไปจากทุกข้อความ แล้วฉีดเข้า prompt บอทจึงรู้โดยไม่ต้องมีข้อความในแชต
function inject(upTo = ctx().chat.length - 1) {
    let text = '';
    const status = isSwordChat() ? latestStatus(upTo) : null;
    if (status) {
        const skills = new Map();
        for (const part of field(status.raw, 'skills').split(/[,，、]/)) {
            const [name, lv] = part.split(/[:：]/);
            if (name.trim()) skills.set(name.trim(), parseInt(lv) || 1);
        }
        let upgrade = null, events = 0, news = [];
        for (let i = 0; i <= upTo; i++) {
            const hunt = readData(ctx().chat[i]).sword_hunt;
            for (const ev of hunt?.log ?? []) {
                skills.set(ev.name, Math.max(skills.get(ev.name) ?? 0, ev.lv));
                if (ev.up) upgrade = ev;
                events++;
            }
            if (i === status.id) news = hunt?.lines ?? [];
        }
        // ประกาศผลครั้งเดียว: ถ้าบอทตอบหลังสถานะนั้นแล้ว ไม่ต้องประกาศซ้ำ
        if (ctx().chat.slice(status.id + 1, upTo + 1).some(m => !m.is_user && !m.is_system)) news = [];
        if (events || news.length) {
            const lv = parseInt(field(status.raw, 'lv')) || 1;
            const sp = upgrade ? upgrade.left + Math.max(0, lv - upgrade.at) : parseInt(field(status.raw, 'sp')) || 0;
            text = ['[ระบบดาบ: ข้อมูลยืนยันแล้ว ใช้ค่านี้ในบล็อกสถานะ ห้ามคัดลอกข้อความในวงเล็บนี้ลงเนื้อเรื่อง]',
                news.length ? `【ผู้ประกาศ】 ${news.join(' / ')}` : '',
                `skills: ${[...skills].map(([n, l]) => `${n}:${l}`).join(', ')}`,
                `sp: ${sp}`].filter(Boolean).join('\n');
        }
    }
    // position 1 = แทรกในแชต, depth 0, role 0 = system
    ctx().setExtensionPrompt(KEY, text, 1, 0, false, 0);
}

function panelApi(me) {
    return {
        cfg: cardCfg() ?? {},
        getCurrentMessageId: () => me,
        getLastMessageId: () => ctx().chat.length - 1,
        getChatMessages: range => {
            const [from, to = from] = String(range).split('-').map(Number);
            return ctx().chat.slice(from, to + 1).map((m, i) => ({
                message_id: from + i,
                message: m.mes,
                role: m.is_user ? 'user' : (m.is_system || m.extra?.type === 'narrator') ? 'system' : 'assistant',
                data: readData(m),
            }));
        },
        getVariables: ({ message_id }) => readData(ctx().chat[message_id]),
        insertOrAssignVariables: (vars, { message_id }) => {
            const m = ctx().chat[message_id];
            if (!m) return;
            writeData(m, vars);
            ctx().saveChat();
            badge();
        },
        setChatMessages: async () => {},
        triggerSlash: async command => {
            if (command.startsWith('/sys ')) return;   // ผลส่งให้บอทผ่าน inject() แทนข้อความในแชต
            if (command.startsWith('/setinput ')) closeWin();
            await ctx().executeSlashCommandsWithOptions(command);
        },
    };
}
const formApi = {
    getLastMessageId: () => ctx().chat.length - 1,
    triggerSlash: async command => {
        closeWin();
        await ctx().executeSlashCommandsWithOptions(command);
    },
};

function drawFace(lv) {
    const box = document.createElement('template');
    box.innerHTML = PANEL_HTML;
    const svg = box.content.querySelector('svg.sw');
    const stages = cardCfg()?.stages ?? [[1], [10], [25], [50]];
    const stage = Math.max(0, stages.filter(s => lv >= s[0]).length - 1);
    svg.removeAttribute('class');
    svg.querySelector(`#s${Math.min(3, stage)}`)?.classList.add('on');
    head.querySelector('.sword-hud-face').replaceChildren(svg);
}

function render(status, form) {
    if (status) {
        const open = root.getElementById('full')?.classList.contains('on');
        const tab = open ? root.querySelector('nav button.on')?.dataset.p : null;
        root.innerHTML = `<style>${PANEL_CSS}</style>${PANEL_HTML}`;
        root.getElementById('raw').textContent = status.raw;
        runPanel(root, panelApi(status.id));
        if (tab) {
            root.getElementById('tg').click();
            root.querySelector(`nav button[data-p="${tab}"]`)?.click();
        }
    } else if (form) {
        root.innerHTML = `<style>${FORM_CSS}</style><div class="w"></div>`;
        runForm(root, formApi, cardCfg() ?? {});
    } else {
        root.innerHTML = '<div style="padding:18px;text-align:center;color:#e8e2d4;background:#14141a">รอบอทส่งสถานะแรก…</div>';
    }
}

function badge() {
    const status = latestStatus();
    let text = '';
    if (status && status.id === ctx().chat.length - 1
        && /\|/.test(field(status.raw, 'prey')) && !readData(ctx().chat[status.id]).sword_hunt?.done) text = '!';
    else if (unseen && win.hidden) text = '•';
    head.querySelector('.sword-hud-badge').textContent = text;
}

function refresh() {
    const active = isSwordChat();
    head.hidden = !active || settings().hidden;
    if (!active) {
        win.hidden = true;
        shown = '';
        return;
    }
    const status = latestStatus();
    const form = !status && ctx().chat.length === 1 && START.test(ctx().chat[0].mes);
    const key = status ? `${status.id}:${swipeKey(ctx().chat[status.id])}:${status.raw}` : form ? 'form' : 'wait';
    if (key !== shown) {
        render(status, form);
        drawFace(status ? parseInt(field(status.raw, 'lv')) || 1 : 1);
        if (status && shown && win.hidden) unseen = true;
        if (form && !settings().hidden) openWin();
        shown = key;
    }
    badge();
    place();
}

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
function openWin() {
    win.hidden = false;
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
    win.innerHTML = '<div class="sword-hud-bar"><span>สถานะดาบ</span><button type="button" class="sword-hud-close">✕</button></div><div class="sword-hud-body"></div>';
    trash = document.createElement('div');
    trash.id = 'sword-hud-trash';
    trash.textContent = '✕';
    document.body.append(win, head, trash);
    root = win.querySelector('.sword-hud-body').attachShadow({ mode: 'open' });
    win.querySelector('.sword-hud-close').addEventListener('click', closeWin);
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
    document.getElementById('extensionsMenu')?.append(item);
}

// SillyTavern เรียกก่อนประกอบ prompt ทุกครั้ง ตอน swipe ข้อความที่กำลังถูกแทนยังอยู่ในแชต จึงข้ามไป
globalThis.swordHudInterceptor = async (_chat, _size, _abort, type) => {
    inject(ctx().chat.length - (type === 'swipe' ? 2 : 1));
};

function init() {
    build();
    const { eventSource, eventTypes } = ctx();
    const later = () => setTimeout(refresh, 50);
    eventSource.on(eventTypes.CHAT_CHANGED, () => { unseen = false; shown = ''; win.hidden = true; later(); });
    for (const name of ['MESSAGE_SENT', 'MESSAGE_RECEIVED', 'MESSAGE_SWIPED', 'MESSAGE_DELETED', 'MESSAGE_EDITED', 'MESSAGE_UPDATED', 'GENERATION_ENDED', 'GENERATION_STOPPED']) {
        eventSource.on(eventTypes[name], later);
    }
    eventSource.on(eventTypes.MESSAGE_SWIPE_DELETED, ({ messageId, swipeId }) => {
        const m = ctx().chat[messageId];
        if (m?.[KEY]) {
            m[KEY] = Object.fromEntries(Object.entries(m[KEY]).filter(([k]) => Number(k) !== swipeId)
                .map(([k, v]) => [Number(k) > swipeId ? Number(k) - 1 : Number(k), v]));
            ctx().saveChat();
        }
        later();
    });
    later();
}
init();

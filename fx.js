// อนิเมชันของระบบดาบ: ลอยทับหน้าแชตสั้น ๆ ใน shadow root ของตัวเอง ไม่บังช่องพิมพ์ แตะการ์ดเพื่อข้าม
import { swordFace } from './assets.js';

const FX_CSS = `
:host{position:fixed;top:0;left:0;width:100vw;height:100vh;height:100dvh;z-index:4000;display:flex;align-items:center;justify-content:center;pointer-events:none;font-family:'Noto Sans Thai',Sarabun,system-ui,sans-serif;line-height:1.4}
*{box-sizing:border-box;margin:0;padding:0}
.card{position:relative;width:min(290px,calc(100vw - 32px));padding:14px;border-radius:18px;border:1px solid #8a7440;background:radial-gradient(circle at 50% 36%,#2f3558,#12131f 74%);box-shadow:0 18px 50px #000d,0 0 0 100vmax #0007;color:#e8e2d4;text-align:center;overflow:hidden;pointer-events:auto;cursor:pointer}
.head{position:relative;font-size:17px;font-weight:700;color:#f1d58a}
.from{position:relative;font-size:12px;color:#aaa6ba}
.scene{position:relative;height:148px;margin:4px 0 8px}
.gem{position:absolute;left:50%;top:6px;width:52px;height:60px;margin-left:-26px}
.gem svg,.blade svg,.blade img{display:block;width:100%;height:100%}
.blade img{object-fit:contain}
.blade{position:absolute;left:50%;bottom:0;width:84px;height:84px;margin-left:-42px}
.ring{position:absolute;left:50%;bottom:2px;width:80px;height:80px;margin-left:-40px;border-radius:50%;border:2px solid #f1d58a;opacity:0}
.dot{position:absolute;left:50%;top:36px;width:7px;height:7px;margin:-3px 0 0 -3px;border-radius:50%;opacity:0}
.chips{position:relative;display:flex;flex-direction:column;gap:6px}
.chip{border-radius:9px;padding:6px 8px;font-size:13px;font-weight:600;border:1px solid #45465a;background:#232539}
.chip.new{border-color:#f1d58a;background:#3a3116;color:#ffe9a6}
.chip.up{border-color:#5fb8ff;background:#16293f;color:#bfe2ff}
.chip.miss{color:#8f8ca0;font-weight:400;font-size:12px}
.chip.fail{border-color:#7a3644;background:#2b1922;color:#ffa9b0}
.orb{position:absolute;left:50%;top:4px;width:42px;height:42px;margin-left:-21px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#ffe3f0,#e0559a 46%,#551545);box-shadow:0 0 16px 4px #e0559a80}
.tether{position:absolute;left:50%;top:40px;height:50px;width:4px;margin-left:-2px;border-radius:2px;background:repeating-linear-gradient(#d8ccff 0 7px,transparent 7px 12px);box-shadow:0 0 10px 2px #8f7bff80;transform-origin:50% 100%}
.tether.broken{background:repeating-linear-gradient(#ff5d68 0 7px,transparent 7px 12px);box-shadow:0 0 10px 2px #b3202c}
.die{position:absolute;left:50%;top:34px;margin-left:34px;min-width:48px;text-align:left;font-size:30px;font-weight:900;color:#fff;text-shadow:0 0 12px #8f7bff;opacity:0}
.stamp{position:absolute;left:0;right:0;top:14px;font-size:32px;font-weight:900;letter-spacing:2px;white-space:nowrap;opacity:0}
.stamp.win{color:#ffe9a6;text-shadow:0 0 16px #f1a93a,0 2px 4px #000}
.stamp.lose{color:#ff8a93;text-shadow:0 0 14px #b3202c,0 2px 4px #000}
.stamp.dud{color:#cbc7da;text-shadow:0 2px 6px #000,0 0 10px #000}
.rays{position:absolute;left:50%;top:50%;width:250px;height:250px;margin:-125px 0 0 -125px;border-radius:50%;background:repeating-conic-gradient(#f1d58a40 0 9deg,transparent 9deg 24deg);-webkit-mask:radial-gradient(closest-side,#000 25%,transparent);mask:radial-gradient(closest-side,#000 25%,transparent)}
.scene.level{height:100px}
.scene.level .blade{width:96px;height:96px;margin-left:-48px}
.title{position:relative;font-size:28px;font-weight:900;letter-spacing:3px;color:#ffe9a6;text-shadow:0 0 16px #f1a93a}
.lv{position:relative;height:42px;margin-bottom:8px;font-size:30px;font-weight:800}
.lv span{position:absolute;left:0;right:0}
.lv .old{color:#77728a;opacity:0}
.card.alarm{text-align:center;border-color:#e5484d;background:radial-gradient(circle at 50% 36%,#5a1c22,#1c0b0e 74%);color:#ffe3e3}
.title.danger{font-size:23px;letter-spacing:1px;color:#ff9aa0;text-shadow:0 0 16px #e5484d}
.big{font-size:54px;margin:10px 0 6px}
`;

const GEM = '<svg viewBox="0 0 52 60" aria-hidden="true"><path d="M26 2 49 17 43 47 26 58 9 47 3 17Z" fill="#6a52d9"/><path d="M26 2V58L9 47 3 17Z" fill="#8a73ff"/><path d="M26 2 49 17 26 25 3 17Z" fill="#cbbfff"/><path d="M26 25 43 47 26 58 9 47Z" fill="#4b36a8"/><path class="crack" d="M25 7 31 19 21 29 33 39 24 53" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="70"/></svg>';

let chain = Promise.resolve(), round = 0;

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function el(parent, cls, text) {
    const node = document.createElement('div');
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
}
const move = (node, frames, delay, duration, easing = 'ease-out') => node.animate(frames, { delay, duration, easing, fill: 'both' });
// เฟรมเรียงตามเวลาจริง (มิลลิวินาที) ใช้เมื่อชิ้นเดียวต้องขยับหลายจังหวะ
function track(node, steps) {
    const start = steps[0][0], length = steps.at(-1)[0] - start;
    return move(node, steps.map(([at, frame]) => ({ ...frame, offset: (at - start) / length })), start, length, 'linear');
}
const stampIn = (node, delay) => move(node, [{ opacity: 0, transform: 'scale(2.2) rotate(-8deg)' }, { opacity: 1, transform: 'scale(1) rotate(-8deg)' }], delay, 320, 'cubic-bezier(.2,1.6,.4,1)');
const showStill = node => { node.style.opacity = 1; node.style.transform = 'rotate(-8deg)'; };
const pop = (node, delay) => move(node, [{ opacity: 0, transform: 'translateY(12px) scale(.92)' }, { opacity: 1, transform: 'none' }], delay, 320, 'cubic-bezier(.2,1.5,.4,1)');

// แสดงทีละการ์ด อันใหม่รออันก่อนจบ
function show(total, build) {
    const mine = round;
    chain = chain.then(() => mine === round && new Promise(done => {
        const host = document.createElement('div');
        host.id = 'sword-hud-fx';
        const root = host.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = FX_CSS;
        root.append(style);
        const card = el(root, 'card');
        card.setAttribute('role', 'status');
        document.body.append(host);
        build(card);
        const life = card.animate([
            { opacity: 0, transform: 'scale(.86)', offset: 0 }, { opacity: 1, transform: 'none', offset: 220 / total },
            { opacity: 1, transform: 'none', offset: 1 - 300 / total }, { opacity: 0, transform: 'translateY(-14px)', offset: 1 },
        ], { duration: total, fill: 'forwards' });
        const end = () => { host.remove(); done(); };
        life.finished.then(end, end);
        card.addEventListener('click', end);
    }));
    return chain;
}

export function clearFx() {
    round++;
    document.getElementById('sword-hud-fx')?.remove();
    chain = Promise.resolve();
}

// เตือนเหตุฉุกเฉิน: การ์ดแดงกับไอคอนสั่น
export function playAlarm(e) {
    const still = calm();
    return show(2000, card => {
        card.classList.add('alarm');
        el(card, 'title danger', '⚠ เหตุฉุกเฉิน!');
        const icon = el(card, 'big', e.icon);
        el(card, 'head', e.title);
        el(card, 'from', `เลือกภายใน ${e.left} คำตอบ`);
        if (still) return;
        move(icon, [0, -14, 14, -11, 11, -6, 6, 0].map(x => ({ transform: `translateX(${x}px) rotate(${x / 2}deg)` })), 260, 750, 'linear');
    });
}

/** rows: v.absorbed จาก engine [{ name, count, gains: [{ name, from, lv }], missed: [] }] */
export function playAbsorb(rows) {
    const chips = rows.flatMap(r => [
        ...r.gains.map(g => (g.from ? ['up', `${g.name}  Lv.${g.from} → Lv.${g.lv}`] : ['new', `✨ ใหม่! ${g.name} Lv.${g.lv}`])),
        ...r.missed.map(name => ['miss', `ไม่มีสกิล ${name}`]),
    ]);
    if (!chips.length) chips.push(['miss', 'หินก้อนนี้ไม่มีสกิล']);
    const still = calm(), dud = !rows.some(r => r.gains.length);
    const first = still ? 0 : dud ? 1500 : 1750;
    return show(first + chips.length * 220 + (dud ? 1700 : 2100), card => {
        el(card, 'head', 'ดูดหินเวท');
        el(card, 'from', rows.map(r => (r.count > 1 ? `${r.name} ×${r.count}` : r.name)).join(' · '));
        const scene = el(card, 'scene');
        const ring = el(scene, 'ring'), blade = el(scene, 'blade');
        swordFace(blade);
        const list = el(card, 'chips');
        chips.forEach(([kind, text], i) => {
            const chip = el(list, `chip ${kind}`, text);
            if (!still) pop(chip, first + i * 220);
        });
        const stamp = dud && el(scene, 'stamp dud', 'ไม่ติด…');
        if (still) { if (dud) showStill(stamp); return; }
        const gem = el(scene, 'gem');
        gem.innerHTML = GEM;
        if (dud) {
            // หินร้าว สีซีด แล้วร่วงเป็นเศษ ไม่มีแสงเข้าดาบ
            track(gem, [
                [100, { transform: 'scale(0) rotate(-30deg)', opacity: 0 }], [420, { transform: 'scale(1.12) rotate(0deg)', opacity: 1 }],
                [560, { transform: 'scale(1) rotate(0deg)' }], [720, { transform: 'scale(1.06) rotate(-5deg)' }], [860, { transform: 'scale(1.06) rotate(5deg)' }],
                [1000, { transform: 'scale(1) rotate(0deg)', opacity: 1 }], [1500, { transform: 'translateY(52px) rotate(30deg) scale(.85)', opacity: 0 }],
            ]);
            move(gem, [{ filter: 'drop-shadow(0 0 4px #8f7bff)' }, { filter: 'grayscale(1) brightness(.6)' }], 800, 260);
            move(gem.querySelector('.crack'), [{ strokeDashoffset: 70 }, { strokeDashoffset: 0 }], 560, 340, 'ease-in');
            for (let i = 0; i < 14; i++) {
                const dot = el(scene, 'dot');
                dot.style.background = '#8d8a9c';
                const x = ((i * 47) % 110) - 55, y = 58 + (i * 29) % 44;
                move(dot, [
                    { transform: `translate(${x * .25}px,0) scale(1)`, opacity: 0 }, { transform: `translate(${x * .7}px,${y * .4}px) scale(1.1)`, opacity: .9, offset: .3 },
                    { transform: `translate(${x}px,${y + 30}px) scale(.4)`, opacity: 0 },
                ], 1000 + (i % 5) * 40, 800, 'ease-in');
            }
            move(blade, [{ transform: 'none', filter: 'none' }, { transform: 'rotate(10deg) translateY(3px)', filter: 'grayscale(1) brightness(.55)' }], 1100, 450);
            stampIn(stamp, 1220);
            return;
        }
        move(gem, [
            { transform: 'scale(0) rotate(-30deg)', opacity: 0, offset: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .3 },
            { transform: 'scale(1)', opacity: 1, offset: .45 }, { transform: 'scale(1.06) rotate(-5deg)', opacity: 1, offset: .62 },
            { transform: 'scale(1.06) rotate(5deg)', opacity: 1, offset: .74 }, { transform: 'scale(1.55)', opacity: 0, offset: 1 },
        ], 100, 1050, 'linear');
        move(gem, [{ filter: 'drop-shadow(0 0 4px #8f7bff)' }, { filter: 'drop-shadow(0 0 22px #c3b5ff) brightness(1.7)' }], 450, 550);
        move(gem.querySelector('.crack'), [{ strokeDashoffset: 70 }, { strokeDashoffset: 0 }], 560, 340, 'ease-in');
        for (let i = 0; i < 22; i++) {
            const dot = el(scene, 'dot');
            const color = ['#c3b5ff', '#8fe3ff', '#ffe9a6'][i % 3];
            dot.style.cssText = `background:${color};box-shadow:0 0 9px 2px ${color}`;
            const a = (i / 22) * Math.PI * 2, r = 38 + (i * 37) % 34;
            move(dot, [
                { transform: 'translate(0,0) scale(.4)', opacity: 0, offset: 0 },
                { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * .7}px) scale(1.3)`, opacity: 1, offset: .38 },
                { transform: 'translate(0,70px) scale(.25)', opacity: .2, offset: 1 },
            ], 930 + (i % 7) * 26, 720, 'cubic-bezier(.45,0,.7,1)');
        }
        move(blade, [
            { transform: 'scale(1)', filter: 'none', offset: 0 }, { transform: 'scale(1.22)', filter: 'brightness(2.1) drop-shadow(0 0 14px #ffe9a6)', offset: .35 },
            { transform: 'scale(1)', filter: 'drop-shadow(0 0 6px #f1d58a)', offset: 1 },
        ], 1500, 620);
        move(ring, [{ transform: 'scale(.4)', opacity: 0 }, { opacity: .95, offset: .08 }, { transform: 'scale(1.9)', opacity: 0 }], 1640, 650);   // ซ่อนไว้จนแสงเข้าดาบ
    });
}

const REVEAL = 1350;   // จังหวะเฉลยผลช่วงชิง

/** tries: [{ foe, name, die, ok, lv }] จาก rollHunt · คืน Promise ที่จบตอนเฉลยผล หน้าสถานะรอก่อนค่อยโชว์ */
export function playSteal(tries, odds) {
    const still = calm(), won = tries.some(t => t.ok);
    const first = still ? 0 : REVEAL + 450;
    let reveal;
    const shown = new Promise(done => { reveal = done; setTimeout(done, 8000); });
    show(first + tries.length * 240 + 2100, card => {
        if (still) reveal();
        else setTimeout(reveal, REVEAL);
        card.addEventListener('click', reveal);
        el(card, 'head', 'ช่วงชิง');
        el(card, 'from', `${[...new Set(tries.map(t => t.foe))].join(' · ')} · โอกาส ${odds}%`);
        const scene = el(card, 'scene'), ring = el(scene, 'ring'), blade = el(scene, 'blade');
        swordFace(blade);
        const list = el(card, 'chips');
        tries.forEach((t, i) => {
            const chip = el(list, `chip ${t.ok ? 'new' : 'fail'}`, t.ok ? `✓ ได้ ${t.name} Lv.${t.lv} · ทอย ${t.die}` : `✗ พลาด ${t.name} · ทอย ${t.die}`);
            if (!still) pop(chip, first + i * 240);
        });
        const stamp = el(scene, `stamp ${won ? 'win' : 'lose'}`, won ? 'ชิงสำเร็จ!' : 'พลาด!');
        if (still) return showStill(stamp);
        const tether = el(scene, 'tether'), orb = el(scene, 'orb'), die = el(scene, 'die');
        const tick = setInterval(() => { die.textContent = 1 + Math.floor(Math.random() * 100); }, 60);
        // ทอยครั้งเดียว: เลขหยุดที่ค่าจริง · หลายสกิล: หมุนจนจางหาย จะได้ไม่เห็นเลขที่ไม่ตรงกับผล
        const single = tries.length === 1;
        setTimeout(() => { clearInterval(tick); if (single) die.textContent = tries[0].die; }, single ? REVEAL - 350 : REVEAL + 100);
        move(die, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .9 }, { opacity: 0 }], 300, REVEAL - 250, 'linear');
        // ยื้อกันก่อนเฉลย
        const tug = [[80, { transform: 'translate(0,0) scale(0)', opacity: 0 }], [300, { transform: 'translate(0,0) scale(1.15)', opacity: 1 }], [440, { transform: 'translate(0,0) scale(1)' }]];
        for (let at = 560, i = 0; at < REVEAL - 80; at += 130, i++) tug.push([at, { transform: `translate(${i % 2 ? 6 : -6}px,${i % 3 - 1}px) scale(${1 + (i % 2) * .08})` }]);
        tug.push([REVEAL, { transform: 'translate(0,0) scale(1.12)', opacity: 1 }]);
        track(orb, won
            ? [...tug, [REVEAL + 470, { transform: 'translate(0,80px) scale(.15)', opacity: 0 }]]
            : [...tug, [REVEAL + 160, { transform: 'translate(52px,-6px) scale(1)' }], [REVEAL + 440, { transform: 'translate(98px,8px) scale(.55)', opacity: .5 }]]);
        track(tether, [
            [150, { transform: 'translateX(0) scaleY(0)', opacity: 0 }], [220, { opacity: 1 }], [520, { transform: 'translateX(0) scaleY(1)' }],
            [760, { opacity: .45 }], [920, { opacity: 1 }], [1080, { opacity: .45 }], [REVEAL, { transform: 'translateX(0) scaleY(1)', opacity: 1 }],
            ...(won ? [[REVEAL + 450, { transform: 'translateX(0) scaleY(0)', opacity: 1 }]] : [
                [REVEAL + 90, { transform: 'translateX(-8px) scaleY(1)' }],
                [REVEAL + 190, { transform: 'translateX(8px) scaleY(.9)' }],
                [REVEAL + 440, { transform: 'translateX(0) scaleY(.4)', opacity: 0 }],
            ]),
        ]);
        if (won) {
            for (let i = 0; i < 10; i++) {
                const dot = el(scene, 'dot'), x = ((i * 31) % 50) - 25;
                dot.style.cssText = 'top:24px;background:#ff9ccb;box-shadow:0 0 9px 2px #e0559a';
                move(dot, [{ transform: `translate(${x}px,0) scale(.5)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translate(0,82px) scale(.3)', opacity: 0 }], REVEAL + (i % 5) * 45, 450, 'ease-in');
            }
            move(blade, [
                { transform: 'scale(1)', filter: 'none', offset: 0 }, { transform: 'scale(1.22)', filter: 'brightness(2.1) drop-shadow(0 0 14px #ffe9a6)', offset: .35 },
                { transform: 'scale(1)', filter: 'drop-shadow(0 0 6px #f1d58a)', offset: 1 },
            ], REVEAL + 360, 600);
            move(ring, [{ transform: 'scale(.4)', opacity: 0 }, { opacity: .95, offset: .08 }, { transform: 'scale(1.9)', opacity: 0 }], REVEAL + 460, 650);
        } else {
            setTimeout(() => tether.classList.add('broken'), REVEAL);
            move(blade, [{ transform: 'none', filter: 'none' }, { transform: 'rotate(12deg) translateY(4px)', filter: 'grayscale(1) brightness(.55)' }], REVEAL, 450);
            move(scene, [0, -8, 7, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), REVEAL, 340, 'linear');
        }
        stampIn(stamp, won ? REVEAL + 420 : REVEAL + 220);
    });
    return shown;
}

export function playLevelUp(from, to) {
    const up = to - from, still = calm();
    return show(still ? 2600 : 3500, card => {
        if (!still) {
            const rays = el(card, 'rays');
            move(rays, [{ opacity: 0, transform: 'rotate(0deg) scale(.5)' }, { opacity: 1, transform: 'rotate(40deg) scale(1.1)', offset: .25 }, { opacity: .7, transform: 'rotate(150deg) scale(1.1)' }], 100, 3300, 'linear');
        }
        const title = el(card, 'title', 'LEVEL UP');
        const scene = el(card, 'scene level');
        const blade = el(scene, 'blade');
        swordFace(blade);
        const lv = el(card, 'lv');
        const next = document.createElement('span');
        next.textContent = `Lv ${to}`;
        lv.append(next);
        const gain = el(card, 'chips');
        const chip = el(gain, 'chip new', `แต้มสกิล +${up} · MP +${up * 5} · HP ดาบ +${up * 5}`);
        if (still) return;
        const old = document.createElement('span');
        old.className = 'old';
        old.textContent = `Lv ${from}`;
        lv.append(old);
        move(blade, [
            { transform: 'translateY(30px) scale(.4)', opacity: 0, filter: 'none', offset: 0 }, { transform: 'translateY(-6px) scale(1.18)', opacity: 1, filter: 'brightness(2) drop-shadow(0 0 18px #ffe9a6)', offset: .6 },
            { transform: 'none', opacity: 1, filter: 'drop-shadow(0 0 9px #f1d58a)', offset: 1 },
        ], 120, 800);
        move(title, [{ opacity: 0, transform: 'scale(2.4)' }, { opacity: 1, transform: 'scale(1)' }], 380, 420, 'cubic-bezier(.2,1.6,.4,1)');
        move(old, [{ opacity: 1, transform: 'none', offset: 0 }, { opacity: 1, transform: 'none', offset: .55 }, { opacity: 0, transform: 'translateY(-30px)', offset: 1 }], 200, 1150);
        move(next, [{ opacity: 0, transform: 'translateY(30px) scale(.8)' }, { opacity: 1, transform: 'none' }], 1150, 450, 'cubic-bezier(.2,1.8,.4,1)');
        pop(chip, 1550);
        for (let i = 0; i < 18; i++) {
            const dot = el(card, 'dot');
            const x = ((i * 53) % 250) - 125;
            dot.style.cssText = `top:auto;bottom:6px;background:#ffe9a6;box-shadow:0 0 8px 2px #f1b53a`;
            move(dot, [
                { transform: `translate(${x}px,20px) scale(.5)`, opacity: 0 }, { transform: `translate(${x * .9}px,-60px) scale(1)`, opacity: 1, offset: .35 },
                { transform: `translate(${x * .8}px,${-150 - (i % 5) * 22}px) scale(.2)`, opacity: 0 },
            ], 650 + (i % 9) * 110, 1300);
        }
    });
}

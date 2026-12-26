// ฟอร์มลงทะเบียนร่างดาบ ต่อจากฉากเปิดที่ดาบปักอยู่บนแท่น (ไม่มีให้เลือกจุดเริ่ม)
// ผู้ประกาศถามทีละข้อ ตัวเลือกอ่านจากการ์ดได้ (data.extensions.sword_hud.start)
const DEFAULTS = {
    gifts: [['ประเมิน', 'อ่านจุดอ่อน'], ['ฟื้นฟู', 'รักษาผู้ถือ'], ['เสริมร่างกาย', 'แรงและเร็ว']],
    modes: [['สบาย', 'เต๋า +3'], ['ปกติ', 'เต๋าตรง'], ['โหด', 'เต๋า -3']],
};
// คำตอบกับคำแซวของตัวเลือกมาตรฐาน ตัวเลือกที่การ์ดใส่เองจะแสดงชื่อกับคำอธิบายแทน
const LINES = {
    'ประเมิน': ['ส่องให้ละเอียดก่อนค่อยคิด', 'รอบคอบดี เสียดายที่วันนั้นไม่ได้มองซ้ายขวา'],
    'ฟื้นฟู': ['กัดฟันทน แล้วค่อยพักให้หาย', 'อึดดี ระบบชอบของที่ใช้ได้นาน'],
    'เสริมร่างกาย': ['ลุยก่อน คิดทีหลัง', 'พอจะเข้าใจแล้วว่าทำไมมาอยู่ตรงนี้'],
    'สบาย': ['ขอชิล ๆ เหนื่อยมาพอแล้ว', 'บันทึกว่า "รักสงบ" ไม่ใช่ขี้เกียจ'],
    'ปกติ': ['ตามดวงไปเลย', 'ดวงเพิ่งพาคุณมาปักแท่นนี่นะ แต่ได้'],
    'โหด': ['เอาโหด อยากรู้ว่าจะรอดไหม', 'กล้าดี ระบบไม่รับผิดชอบทุกกรณี'],
};
const clean = s => String(s).replace(/[|{}]/g, '').trim();

export function runForm(root, api, cfg) {
    const data = { ...DEFAULTS, ...(cfg.start ?? {}) };
    const box = root.querySelector('.w');
    const pairs = list => list.map(([value, note = '']) => ({ value, name: value, note }));
    const questions = [
        { key: 'gift', text: 'ตอนยังมีมือมีเท้า เจอปัญหาแล้วคุณทำอะไรเป็นอย่างแรก', options: pairs(data.gifts) },
        { key: 'mode', text: 'ตั้งค่าความยาก หลังจากนี้เอาแบบไหน', options: pairs(data.modes) },
    ];
    let name = '';
    let step = 0;          // 0 = ถามชื่อ, 1-2 = คำถาม, 3 = สรุป
    let answers = {};

    const add = (parent, tag, cls = '', text) => {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text !== undefined) el.textContent = text;
        if (tag === 'button') el.type = 'button';
        parent.append(el);
        return el;
    };
    const go = to => {
        step = to;
        draw();
        // เลื่อนเฉพาะในหน้าต่างของดาบ ไม่ให้หน้า SillyTavern ขยับตาม
        root.host.scrollTop = to ? root.host.scrollHeight : 0;
    };

    function draw() {
        box.replaceChildren();
        add(box, 'h1', '', '【 ลงทะเบียนร่างดาบ 】');
        add(box, 'div', 'sub', 'มีอะไรกำลังมาทางแท่น ตอบให้ทันก่อนมีคนจับด้าม');
        const log = add(box, 'div', 'talk');
        add(log, 'div', 'q', 'ก่อนจะมีผู้ใช้คนแรก ขอข้อมูลลงทะเบียนหน่อย ชาติก่อนคุณชื่ออะไร');
        if (step === 0) {
            const input = add(log, 'input');
            Object.assign(input, { type: 'text', maxLength: 30, value: name, placeholder: 'พิมพ์ชื่อ หรือเว้นว่างได้' });
            input.setAttribute('aria-label', 'ชื่อในชาติก่อน');
            input.addEventListener('input', () => { name = input.value; });
            input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) go(1); });
            add(log, 'button', 'chip', 'ต่อไป →').addEventListener('click', () => go(1));
        } else {
            add(log, 'div', 'a', clean(name) || 'จำไม่ได้แล้ว');
            for (const [index, question] of questions.entries()) {
                add(log, 'div', 'q', question.text);
                if (step === index + 1) {
                    for (const option of question.options) {
                        const label = LINES[option.value]?.[0] ?? [option.name, option.note].filter(Boolean).join(' · ');
                        const chip = add(log, 'button', 'chip', label);
                        chip.dataset.value = option.value;
                        chip.addEventListener('click', () => { answers[question.key] = option; go(step + 1); });
                    }
                    break;
                }
                const picked = answers[question.key];
                add(log, 'div', 'a', LINES[picked.value]?.[0] ?? picked.name);
                add(log, 'div', 'q', LINES[picked.value]?.[1] ?? 'รับทราบ');
            }
        }
        if (step > questions.length) {
            add(log, 'div', 'q', `ครบแล้ว: สกิลพิเศษ${answers.gift.value} ความยาก${answers.mode.value} เสียงฝีเท้าใกล้เข้ามาแล้ว ยืนยันแล้วแก้ไม่ได้`);
            confirmButton();
            add(box, 'button', 'again', '↺ ตอบใหม่').addEventListener('click', () => { answers = {}; go(0); });
        }
    }

    function confirmButton() {
        const button = add(box, 'button', '', '⚔️ ยืนยันลงทะเบียน');
        button.id = 'go';
        const msg = add(box, 'div');
        msg.id = 'msg';
        button.addEventListener('click', async () => {
            const text = `【ยืนยันการเกิดใหม่】 ชื่อชาติก่อน: ${clean(name).replace(/\//g, '') || 'จำไม่ได้'} / สกิลพิเศษ: ${clean(answers.gift.value)} / ${cfg.absorb ? '' : 'สกิลล่า: ช่วงชิง Lv.1 / '}แต้มสกิล: 2 / ความยาก: ${clean(answers.mode.value)}`;
            button.disabled = true;
            button.textContent = 'กำลังลงทะเบียน...';
            try {
                await api.triggerSlash(`/send ${text}|/trigger`);
            } catch (error) {
                button.disabled = false;
                button.textContent = '⚔️ ยืนยันลงทะเบียน';
                msg.textContent = `ส่งไม่สำเร็จ: ${error.message}`;
            }
        });
    }

    draw();
}

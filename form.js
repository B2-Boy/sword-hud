// ฟอร์มเกิดใหม่แบบสัมภาษณ์ ผู้ประกาศถามทีละข้อ ตัวเลือกอ่านจากการ์ดได้ (data.extensions.sword_hud.start)
const DEFAULTS = {
    gifts: [['ประเมิน', 'อ่านจุดอ่อน'], ['ฟื้นฟู', 'รักษาผู้ถือ'], ['เสริมร่างกาย', 'แรงและเร็ว']],
    modes: [['สบาย', 'เต๋า +3'], ['ปกติ', 'เต๋าตรง'], ['โหด', 'เต๋า -3']],
    scenes: [
        ['A ฟรานหนีหมีสองหัวมาเจอดาบบนแท่นกลางป่า', 'A · พบกันครั้งแรก', 'หมีสองหัวไล่เด็กหญิงแมวดำมาถึงแท่น'],
        ['B ฟรานพ้นจากทาสแล้ว มาสมัครกิลด์เมืองอเลสซา', 'B · กิลด์เมืองอเลสซา', 'สมัครนักผจญภัยท่ามกลางสายตาดูถูก'],
        ['C ภารกิจแรก บุกถ้ำก็อบลิน', 'C · ถ้ำก็อบลิน', 'เข้าฉากสู้และเก็บแก่นทันที'],
        ['D คืนพักแรมรอบกองไฟ ทำอาหารและคุยกัน', 'D · คืนรอบกองไฟ', 'ฉากสบาย ๆ สานความผูกพัน'],
    ],
};
// คำตอบกับคำแซวของตัวเลือกมาตรฐาน ตัวเลือกที่การ์ดใส่เองจะแสดงชื่อกับคำอธิบายแทน
const LINES = {
    'ประเมิน': ['ส่องให้ละเอียดก่อนค่อยคิด', 'รอบคอบดี เสียดายที่วันนั้นไม่ได้มองซ้ายขวา'],
    'ฟื้นฟู': ['กัดฟันทน แล้วค่อยพักให้หาย', 'อึดดี ระบบชอบของที่ใช้ได้นาน'],
    'เสริมร่างกาย': ['ลุยก่อน คิดทีหลัง', 'พอจะเข้าใจแล้วว่าทำไมมาอยู่ตรงนี้'],
    'สบาย': ['ขอชิล ๆ เหนื่อยมาพอแล้ว', 'บันทึกว่า "รักสงบ" ไม่ใช่ขี้เกียจ'],
    'ปกติ': ['ตามดวงไปเลย', 'ดวงเพิ่งพาคุณมาถึงนี่นะ แต่ได้'],
    'โหด': ['เอาโหด อยากรู้ว่าจะรอดไหม', 'กล้าดี ระบบไม่รับผิดชอบทุกกรณี'],
    [DEFAULTS.scenes[0][0]]: ['ปักอยู่บนแท่นกลางป่า', 'ไม่ต้องเดินเลย ดีต่อดาบ'],
    [DEFAULTS.scenes[1][0]]: ['ที่กิลด์เมืองอเลสซา', 'เพิ่งเกิดก็ไปสมัครงาน ขยันจริง'],
    [DEFAULTS.scenes[2][0]]: ['หน้าถ้ำก็อบลิน', 'วันแรกก็ลงถ้ำ ประกันไม่คุ้มครองนะ'],
    [DEFAULTS.scenes[3][0]]: ['ข้างกองไฟ', 'รับทราบ มาเพื่อกลิ่นเนื้อย่าง'],
};
const clean = s => String(s).replace(/[|{}]/g, '').trim();

export function runForm(root, api, cfg) {
    const data = { ...DEFAULTS, ...(cfg.start ?? {}) };
    const box = root.querySelector('.w');
    const pairs = list => list.map(([value, note = '']) => ({ value, name: value, note }));
    const questions = [
        { key: 'gift', text: 'ชาติก่อนเวลาเจอปัญหา คุณทำอะไรเป็นอย่างแรก', options: pairs(data.gifts) },
        { key: 'mode', text: 'ชีวิตใหม่อยากได้ความยากแบบไหน', options: pairs(data.modes) },
        {
            key: 'scene',
            text: 'อยากตื่นมาตรงไหน',
            options: data.scenes.map(([value, title = value, note = '']) => ({ value, name: title.replace(/^\S+ · /, ''), note })),
        },
    ];
    let name = '';
    let step = 0;          // 0 = ถามชื่อ, 1-3 = คำถาม, 4 = สรุป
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
        add(box, 'h1', '', '【 ระบบเกิดใหม่ 】');
        add(box, 'div', 'sub', 'ตอบคำถามผู้ประกาศทีละข้อ');
        const log = add(box, 'div', 'talk');
        add(log, 'div', 'q', 'ยินดีด้วย คุณตายแล้ว ก่อนแจกร่างดาบ ขอชื่อชาติก่อนลงทะเบียนหน่อย');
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
            add(log, 'div', 'q', `สรุป: ดาบสกิล${answers.gift.value} ความยาก${answers.mode.value} เริ่มที่ฉาก "${answers.scene.name}" ยืนยันแล้วคืนร่างไม่ได้`);
            confirmButton();
            add(box, 'button', 'again', '↺ ตอบใหม่').addEventListener('click', () => { answers = {}; go(0); });
        }
        add(box, 'div', 'foot', '⚔️ ติดตัวทุกดาบ: ช่วงชิง 10% · แต้มสกิล 2');
    }

    function confirmButton() {
        const button = add(box, 'button', '', '⚔️ ยืนยันรับร่างดาบ');
        button.id = 'go';
        const msg = add(box, 'div');
        msg.id = 'msg';
        button.addEventListener('click', async () => {
            const text = `【ยืนยันการเกิดใหม่】 ชื่อชาติก่อน: ${clean(name).replace(/\//g, '') || 'จำไม่ได้'} / สกิลพิเศษ: ${clean(answers.gift.value)} / สกิลล่า: ช่วงชิง Lv.1 / แต้มสกิล: 2 / ความยาก: ${clean(answers.mode.value)} / จุดเริ่ม: ${clean(answers.scene.value)}`;
            button.disabled = true;
            button.textContent = 'กำลังเกิดใหม่...';
            try {
                await api.triggerSlash(`/send ${text}|/trigger`);
            } catch (error) {
                button.disabled = false;
                button.textContent = '⚔️ ยืนยันรับร่างดาบ';
                msg.textContent = `ส่งไม่สำเร็จ: ${error.message}`;
            }
        });
    }

    draw();
}

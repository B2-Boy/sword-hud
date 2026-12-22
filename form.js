// ฟอร์มเกิดใหม่ ตัวเลือกอ่านจากการ์ดได้ (data.extensions.sword_hud.start)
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
const clean = s => String(s).replace(/[|{}]/g, '').trim();

export function runForm(root, api, cfg) {
    const data = { ...DEFAULTS, ...(cfg.start ?? {}) };
    const box = root.querySelector('.w');
    const add = (tag, cls, text) => {
        const el = document.createElement(tag);
        el.className = cls;
        if (text !== undefined) el.textContent = text;
        box.append(el);
        return el;
    };
    add('h1', '', '【 ระบบเกิดใหม่ 】');
    add('div', 'sub', 'ลงทะเบียนร่างดาบของคุณ');
    add('div', 'lab', 'ชื่อในชาติก่อน');
    const name = add('input', '');
    name.type = 'text';
    name.maxLength = 30;
    name.placeholder = 'เว้นว่างได้';
    add('div', 'lab', 'สกิลล่า (ติดตัวทุกดาบ)');
    add('div', 'info', '⚔️ ช่วงชิง 10% · แต้มสกิลเริ่มต้น 2').appendChild(document.createElement('small')).textContent = 'อัปได้สูงสุด 99% สกิลอื่นต้องล่าเอาจากมอนสเตอร์';

    const choices = (key, label, list, one, preferred) => {
        add('div', 'lab', label);
        const row = add('div', one ? 'row one' : 'row');
        list.forEach((item, i) => {
            const [value, title = value, note = ''] = one ? item : [item[0], item[0], item[1]];
            const lab = row.appendChild(document.createElement('label'));
            const input = lab.appendChild(document.createElement('input'));
            Object.assign(input, { type: 'radio', name: key, value, checked: preferred ? value === preferred : i === 0 });
            const span = lab.appendChild(document.createElement('span'));
            span.textContent = title;
            span.appendChild(document.createElement('small')).textContent = note;
        });
    };
    choices('gift', 'สกิลพิเศษ (เลือก 1)', data.gifts);
    choices('mode', 'ความยาก', data.modes, false, 'ปกติ');
    choices('start', 'จุดเริ่มเรื่อง', data.scenes, true);

    const go = add('button', '', '⚔️ ยืนยันการเกิดใหม่');
    go.id = 'go';
    const msg = add('div', '');
    msg.id = 'msg';
    const picked = key => clean(root.querySelector(`input[name="${key}"]:checked`)?.value ?? '');
    go.addEventListener('click', async () => {
        const text = `【ยืนยันการเกิดใหม่】 ชื่อชาติก่อน: ${clean(name.value) || 'จำไม่ได้'} / สกิลพิเศษ: ${picked('gift')} / สกิลล่า: ช่วงชิง Lv.1 / แต้มสกิล: 2 / ความยาก: ${picked('mode')} / จุดเริ่ม: ${picked('start')}`;
        go.disabled = true;
        go.textContent = 'กำลังเกิดใหม่...';
        try {
            await api.triggerSlash(`/send ${text}|/trigger`);
        } catch (error) {
            go.disabled = false;
            go.textContent = '⚔️ ยืนยันการเกิดใหม่';
            msg.textContent = `ส่งไม่สำเร็จ: ${error.message}`;
        }
    });
}

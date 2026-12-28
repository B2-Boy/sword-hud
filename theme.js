// ธีมแมวดำ: ใส่คลาสที่ body เฉพาะตอนเปิดการ์ดดาบ สีและลายอยู่ใน style.css
// กล่องประกาศแค่ห่อบรรทัด 【…】 ด้วย span ข้อความเดิมอยู่ครบ ปิดธีมแล้วหน้าตาเหมือนเดิม
const CLASS = 'sword-theme-cat';
const FONT = 'https://fonts.googleapis.com/css2?family=Mitr:wght@300;400;500&display=swap';
const MARK = /【\s*(ผู้ประกาศ|ระบบ)\s*】\s*/;

let active = false, watching = false, frame = 0;
const queue = new Set();

const make = className => Object.assign(document.createElement('span'), { className });
const isNotice = line => /^\s*【/.test(line.map(n => n.textContent).join(''));
const wrapped = line => line.some(n => n.nodeType === 1 && (n.matches('.sword-notice') || n.querySelector('.sword-notice')));

// ซ่อนหัว 【ผู้ประกาศ】 ด้วย CSS แล้วเอาคำไปทำป้ายของกล่องแทน
function markText(box) {
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let label = '';
    for (const node of nodes) {
        const hit = node.data.match(MARK);
        if (!hit) continue;
        const mark = node.splitText(hit.index);
        mark.splitText(hit[0].length);
        const span = make('sword-mark');
        mark.replaceWith(span);
        span.append(mark);
        label ||= hit[1];
    }
    return label || 'ประกาศ';
}

function wrap(first, last) {
    const box = make('sword-notice');
    first.before(box);
    for (let node = first; node;) {
        const next = node.nextSibling;
        box.append(node);
        if (node === last) break;
        node = next;
    }
    box.dataset.label = markText(box);
    for (const side of [box.previousSibling, box.nextSibling]) if (side?.nodeName === 'BR') side.classList.add('sword-gap');
}

function decorate(text) {
    for (const p of text.querySelectorAll('p')) {
        if (!p.textContent.includes('【')) continue;
        const lines = [[]];
        for (const node of p.childNodes) node.nodeName === 'BR' ? lines.push([]) : lines.at(-1).push(node);
        let from = null, to = null;
        const flush = () => {
            if (from) wrap(from, to);
            from = to = null;
        };
        for (const line of lines) {
            if (line.length && !wrapped(line) && isNotice(line)) {
                from ??= line[0];
                to = line.at(-1);
            } else flush();
        }
        flush();
    }
}

function run() {
    frame = 0;
    // ข้อความที่กำลังพิมพ์ออกมารอให้จบก่อน จะได้ไม่กะพริบ
    const generating = document.body.dataset.generating === 'true';
    for (const text of queue) {
        if (active && text.isConnected && !(generating && text.closest('.mes')?.classList.contains('last_mes'))) decorate(text);
    }
    queue.clear();
}
const schedule = () => { frame ||= requestAnimationFrame(run); };

function watch() {
    const chat = document.getElementById('chat');
    if (watching || !chat) return;
    watching = true;
    new MutationObserver(records => {
        if (!active) return;
        for (const { target, addedNodes } of records) {
            const text = (target.nodeType === 1 ? target : target.parentElement)?.closest('.mes_text');
            if (text) queue.add(text);
            for (const node of addedNodes) if (node.nodeType === 1) node.querySelectorAll('.mes_text').forEach(x => queue.add(x));
        }
        if (queue.size) schedule();
    }).observe(chat, { childList: true, subtree: true, characterData: true });
}

export function setTheme(value) {
    active = value;
    document.body.classList.toggle(CLASS, value);
    if (!value) return;
    if (!document.getElementById('sword-theme-font')) {
        document.head.append(Object.assign(document.createElement('link'), { id: 'sword-theme-font', rel: 'stylesheet', href: FONT }));
    }
    watch();
    document.querySelectorAll('#chat .mes_text').forEach(x => queue.add(x));
    schedule();
}

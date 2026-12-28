// ภาพดาบ (วาดใหม่ทั้งหมด) และสไตล์ของหน้าต่าง
export const SWORD_SVG = "<svg viewBox=\"0 0 64 64\" aria-label=\"ดาบ\">\n      <g transform=\"rotate(45 32 32)\">\n        <g>\n          <path d=\"M32 6L36 13V41H28V13Z\" fill=\"#8d93a1\"/>\n          <path d=\"M32 11V38\" stroke=\"#c3c9d6\" stroke-width=\"1.4\"/>\n          <rect x=\"22\" y=\"41\" width=\"20\" height=\"4\" rx=\"1\" fill=\"#7d6a45\"/>\n          <rect x=\"29.5\" y=\"45\" width=\"5\" height=\"12\" fill=\"#5a3f2a\"/>\n        </g>\n      </g>\n    </svg>";
// รูปดาบที่ผู้เล่นเลือกเองจากเครื่อง (data URI) ว่างไว้ = ใช้รูปวาดเดิม
let custom = '';
export function setSwordImage(url) { custom = url || ''; }
export function swordFace(el) {
    if (el.dataset.src === custom && el.firstChild) return;
    el.dataset.src = custom;
    if (!custom) { el.innerHTML = SWORD_SVG; return; }
    const img = document.createElement('img');
    img.alt = 'ดาบ';
    img.draggable = false;
    img.addEventListener('error', () => { el.innerHTML = SWORD_SVG; });
    img.src = custom;
    el.replaceChildren(img);
}

const sheetOfSize = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

// ลบเฉพาะสีขาวที่ต่อกับขอบรูป สีขาวที่อยู่ข้างในตัวรูปยังอยู่ครบ
function eraseWhite(c) {
    const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, total = w * c.height;
    const seen = new Uint8Array(total), todo = [];
    const add = i => {
        if (seen[i] || (p[i * 4 + 3] > 8 && Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) < 236)) return;
        seen[i] = 1;
        todo.push(i);
    };
    for (let x = 0; x < w; x++) { add(x); add(total - w + x); }
    for (let i = 0; i < total; i += w) { add(i); add(i + w - 1); }
    while (todo.length) {
        const i = todo.pop(), x = i % w;
        p[i * 4 + 3] = 0;
        if (x > 0) add(i - 1);
        if (x < w - 1) add(i + 1);
        if (i >= w) add(i - w);
        if (i < total - w) add(i + w);
    }
    g.putImageData(d, 0, 0);
}

function trim(c) {
    const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
            if (p[(y * c.width + x) * 4 + 3] <= 8) continue;
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
    }
    if (x1 < 0) return c;
    const out = sheetOfSize(x1 - x0 + 1, y1 - y0 + 1);
    out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
}

/** ย่อรูป ลบพื้นขาว ตัดขอบว่าง วางกลางกรอบจัตุรัสตามแนวเดิมของรูป แล้วคืนเป็น data URI */
export async function readPicture(file, cut) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
        let c = sheetOfSize(img.naturalWidth * k, img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        if (cut) eraseWhite(c);
        c = trim(c);
        const side = Math.max(c.width, c.height) * 1.04;   // เผื่อขอบนิดเดียว ปลายจะได้ไม่โดนกรอบกลมตัด
        const out = sheetOfSize(Math.min(320, side), Math.min(320, side)), g = out.getContext('2d'), s = out.width / side;
        g.imageSmoothingQuality = 'high';
        g.drawImage(c, (out.width - c.width * s) / 2, (out.height - c.height * s) / 2, c.width * s, c.height * s);
        return out.toDataURL('image/png');
    } finally {
        URL.revokeObjectURL(url);
    }
}

export const PANEL_CSS = `
:host{font-family:'Noto Sans Thai',Sarabun,system-ui,sans-serif;color:#e8e2d4;font-size:14px;line-height:1.5}
*{box-sizing:border-box}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer;margin:0}
button:disabled{opacity:.45;cursor:default}
h1{margin:0;font-size:19px;color:#f1d58a}
.w{background:#161826;padding-bottom:6px}
.muted{font-size:12px;color:#aaa6ba}
.gold{color:#f1d58a;font-weight:700}
.main-btn{min-height:46px;width:100%;flex:none;border-radius:10px;border:0;background:#f1d58a;color:#241c05;font-weight:700}
.alt-btn{min-height:44px;min-width:60px;flex:none;padding:0 10px;border-radius:9px;border:1px solid #6b5a36;background:#2e2712;color:#f1d58a;font-weight:600;font-size:12px}
.ghost-btn{min-height:44px;min-width:60px;flex:none;padding:0 10px;border-radius:9px;border:1px solid #4a4a5e;background:#2a2c3c;font-weight:600;font-size:12px}
.hd{display:flex;gap:12px;align-items:center;padding:12px 14px}
.face{width:60px;height:60px;flex:none;border-radius:10px;border:1px solid #8a7440;background:radial-gradient(circle,#2f3550,#12131d 72%)}
.face svg,.face img{display:block;width:100%;height:100%}
.face img{object-fit:contain;border-radius:9px}
.face-btn{position:relative;flex:none;margin:0;padding:0;background:none;border:0}
.face-btn i{position:absolute;right:-5px;bottom:-5px;width:22px;height:22px;border-radius:50%;border:1px solid #8a7440;background:#2e2712;font-size:11px;font-style:normal;line-height:20px;text-align:center}
.face.shot{align-self:center;width:180px;height:180px}
.pickfile{display:flex;align-items:center;justify-content:center;cursor:pointer}
.pickfile input{position:absolute;width:1px;height:1px;opacity:0}
.cut{display:flex;gap:8px;align-items:center;justify-content:center;min-height:44px;font-size:13px}
.w .cut input{flex:none;width:22px;min-width:0;height:22px;min-height:0;margin:0;padding:0;accent-color:#1d5a33}
.grow{flex:1;min-width:0}
.nm{font-size:16px;font-weight:700;color:#f1d58a}
.lv{text-align:center;color:#f1d58a;font-size:24px;font-weight:700;line-height:1.1}
.lv small{display:block;font-size:11px;color:#aaa6ba;font-weight:400}
.warn{margin:0 14px 10px;padding:8px 10px 8px 12px;border-radius:10px;border:1px solid #b98a2e;background:#33270f;display:flex;gap:10px;align-items:center;font-size:12px;color:#f6dfa6}
.warn button{min-height:40px;padding:0 12px;border-radius:8px;border:0;background:#f1d58a;color:#241c05;font-weight:700;font-size:12px}
.nt{margin:0 14px 10px;padding:8px 10px;border:1px solid #4d7fb8;border-radius:8px;background:#1b2f4a;color:#cfe6ff;font-size:13px}
.dc{margin:0 14px 8px;font-size:12px;color:#d9c8ff}
.bars{padding:0 14px}
.bar{margin-bottom:8px}
.bl{display:flex;justify-content:space-between;gap:8px;font-size:12px}
.tr{height:8px;background:#2c2e3d;border-radius:8px;overflow:hidden}
.tr i{display:block;height:100%;border-radius:8px}
.job{margin:4px 14px 0;padding:10px 12px;border-radius:10px;border:1px solid #554a78;background:#241d3a;display:flex;gap:10px;align-items:center}
.job b{color:#e4d6ff}
.job .muted{color:#c8bde6}
.row{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
nav{position:sticky;top:0;z-index:3;background:#161826;display:flex;margin-top:12px;border-top:1px solid #33301f;border-bottom:1px solid #33301f}
nav button{flex:1;height:44px;padding:0;background:none;border:0;border-bottom:2px solid transparent;color:#aaa6ba;font-size:12px;white-space:nowrap}
nav button.on{color:#f1d58a;border-bottom-color:#f1d58a;background:#242634;font-weight:600}
section{display:none;padding:12px 14px 0}
section.on{display:block}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.box{background:#ffffff0a;border:1px solid #ffffff14;border-radius:8px;padding:7px 10px}
.box span{display:block;font-size:11px;color:#aaa6ba}
.h{font-size:12px;color:#aaa6ba;margin:0 0 6px}
.sk{background:#ffffff0a;border:1px solid #ffffff14;border-radius:8px;margin-bottom:6px;padding:0 10px}
.sk.open{border-color:#8a7440;padding-bottom:8px}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;width:100%;min-height:40px;background:none;border:0;padding:0;text-align:left}
.sk em{font-style:normal;font-size:11px;color:#8fd0ff;white-space:nowrap}
.pips{color:#f1d58a;font-size:8px;letter-spacing:2px;margin-left:6px}
.fresh{font-size:10px;color:#9fe0a8;margin-left:6px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}
.tile{display:grid;grid-template-columns:1fr auto;align-content:center;align-items:baseline;column-gap:6px;min-width:0;min-height:46px;padding:4px 8px;text-align:left;background:#ffffff0a;border:1px solid #ffffff14;border-radius:8px}
.tile b{font-size:13px;line-height:1.35;overflow-wrap:anywhere}
.tile i{font-style:normal;font-size:11px;color:#f1d58a;white-space:nowrap}
.tile small{grid-column:1/-1;display:flex;justify-content:space-between;font-size:10.5px;color:#8fd0ff}
.tile .fresh{margin:0}
.tile.on{border-color:#f1d58a;background:#ffffff1c}
.tiles .detail{grid-column:1/-1;margin:0;padding-top:8px}
.cat{display:flex;align-items:center;gap:8px;width:100%;min-height:42px;margin-bottom:6px;padding:0 12px;text-align:left;background:#ffffff0a;border:1px solid #554a78;border-radius:8px;font-size:13px}
.cat small{margin-left:auto;font-size:11px;color:#aaa6ba}
.cat.on{background:#554a78;color:#fff}
.cat.on small{color:#e6defc}
.cat .fresh{margin:0}
.parch .tile{background:#cfcbaa66;border:1.5px solid #3f6f45;color:#2b271b}
.parch .tile i{color:#1d5a33;font-weight:700}
.parch .tile small{color:#57523d}
.parch .tile.on{background:#f4f0d6;border-width:2.5px}
.parch .cat{background:#cbc7a4;border:1.5px solid #2f6b3f;color:#1f3b24}
.parch .cat small{color:#3d4a2c}
.parch .cat.on{background:#1d5a33;color:#f4f0d6}
.parch .cat.on small,.parch .cat.on .fresh{color:#ffe59a}
.more{display:none;font-size:12px;color:#bbb6c6}
.open .more{display:block}
.act{margin:6px 6px 0 0;min-height:36px;border:1px solid #8a7440;background:#3a3013;border-radius:8px;padding:0 12px;font-size:12px}
.wide{width:100%;min-height:44px;margin-top:6px;background:none;border:1px solid #554a78;border-radius:8px;font-size:12px;color:#d9c8ff}
.mon{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:7px;font-size:12px}
.mon b{flex:1;min-width:120px;font-weight:600}
.core{font-size:12px;padding:2px 9px;border-radius:20px;border:1px dashed #555064;color:#77728a}
.core.got{border:1px solid #b48cff;color:#e4d6ff;background:#2b2045}
.title{margin:10px 0 6px;font-weight:700}
.item{display:flex;gap:10px;align-items:center;padding:6px 8px 6px 10px;border-radius:10px;background:#222434;border:1px solid #3b3d50;margin-bottom:8px;min-height:58px}
.item.hl{border-color:#9fe0a8}
.item.lock{border:2px dashed #4a4a5e;background:none;color:#aaa6ba}
.item b{display:block;font-weight:600}
.rare{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;background:#f1d58a;color:#241c05;font-size:10px;font-weight:700;vertical-align:middle}
.qty{width:40px;height:40px;flex:none;border-radius:8px;background:#11131c;display:flex;align-items:center;justify-content:center;font-weight:700}
.side{font-size:12px;text-align:center;flex:none;min-width:60px}
.link{background:none;border:0;padding:6px 4px;font-size:11px;color:#c9a79e;text-decoration:underline}
.guild{padding:12px;border-radius:12px;background:#241d3a;border:1px solid #554a78;display:flex;flex-direction:column;gap:8px}
.ladder{display:flex;gap:6px;font-size:12px;text-align:center}
.ladder span{flex:1;padding:3px 0;border-radius:6px;border:1px dashed #6f639a;color:#c8bde6}
.ladder span.past{border:1px solid #3a3157;background:#3a3157}
.ladder span.now{border:1px solid #f1d58a;background:#f1d58a;color:#241c05;font-weight:700}
.qs{padding:10px 14px 0;font-size:13px}
.qs b{color:#f1d58a;margin-right:6px}
.toast{padding:6px 14px 8px;font-size:12px;color:#9fe0a8}
.hunt{margin:0 14px 10px;padding:10px;border:1px solid #c8593f;border-radius:10px;background:#2a1714}
.ht{font-weight:700;color:#ffb199;margin-bottom:8px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.chip{border:1px solid #6e3a30;border-radius:20px;padding:3px 11px;font-size:12px}
.two button{width:100%;min-height:44px;border:1px solid #ffb199;border-radius:8px;background:#4a221a;font-weight:700}
.two+.two{margin-top:6px}
.aim{margin:0 14px 10px}
.hn{font-size:11px;color:#c9a79e;margin-top:6px}
.rr{font-size:13px;margin-top:4px}
.rr.ok{color:#9fe0a8}
.rr.no{color:#ff9a9a}
.spin{font-size:30px;text-align:center;font-weight:700;color:#ffd27a}
.page{padding:14px;display:flex;flex-direction:column;gap:10px}
.back{align-self:flex-start;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #4a4a5e;background:#2a2c3c;font-size:12px}
.apt{padding:8px 12px;border-radius:10px;background:#ffffff0a;border:1px solid #ffffff14;display:flex;flex-direction:column;gap:4px;font-size:12px}
.apt div{display:flex;align-items:center;gap:8px}
.apt span:first-child{width:44px}
.apt span:last-child{width:14px;text-align:right}
.apt .tr{flex:1}
.pick{display:block;width:100%;text-align:left;min-height:58px;padding:6px 12px;border-radius:10px;border:2px solid #3b3d50;background:#222434;font-size:12px}
.pick.sel{border-color:#f1d58a;background:#2e2712}
.pick.locked{border:2px dashed #4a4a5e;background:none;color:#aaa6ba;cursor:default}
.pick b{font-size:14px}
.pick .row span{text-align:right}
.ok-text{color:#9fe0a8}
.no-text{color:#ffb4a3}
.low-text{color:#ffd39a}
.fuse{padding:12px;border-radius:14px;background:#241d3a;border:1px solid #554a78;display:flex;flex-direction:column;gap:10px;text-align:center}
.slots{display:flex;align-items:center;gap:8px}
.slot{flex:1;min-width:0;padding:8px 4px;border-radius:10px;background:#11131c;border:1px solid #6b5a36}
.slot b{display:block}
.plus{font-size:20px;color:#f1d58a}
.result{padding:10px;border-radius:10px;background:#2e2712;border:2px solid #f1d58a}
.result b{display:block;font-size:17px;color:#f1d58a}
.recipe{display:block;width:100%;text-align:left;padding:8px 12px;border-radius:10px;background:#222434;border:1px solid #3b3d50;font-size:12px}
.recipe.sel{border-color:#f1d58a}
.recipe.secret{border:2px dashed #4a4a5e;background:none;cursor:default}
.recipe b{font-size:14px}
.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;font-size:12px}
.fields label{display:flex;flex-direction:column;gap:2px}
input,select{height:44px;width:100%;min-width:0;margin:0;padding:0 10px;border-radius:9px;border:1px solid #4a4a5e;background:#11131c;font-size:16px}
.pills{display:flex;flex-wrap:wrap;gap:8px}
.pill{min-height:40px;padding:0 12px;border-radius:999px;border:1px solid #6b5a36;background:#222434;font-size:13px}
.two-btn{display:flex;gap:10px}
.two-btn .ghost-btn{flex:1;min-height:46px;font-size:14px}
.two-btn .main-btn{flex:2}
.gowrap{padding:0 14px}
.go{border-color:#3f8f86;color:#9fe3d6;background:#11292a;font-size:13px}
.trip{margin:0 14px 10px;padding:10px;border:1px solid #3f8f86;border-radius:10px;background:#11292a;display:flex;flex-direction:column;gap:8px}
.tt{font-weight:700;color:#9fe3d6}
.tx{font-size:13px}
.opt{min-height:44px;width:100%;text-align:left;padding:6px 12px;border-radius:9px;border:1px solid #3f8f86;background:#17393a;font-size:13px}
.got{font-size:12px;color:#f1d58a}
.emg{margin:0 14px 10px;padding:10px;border:2px solid #e5484d;border-radius:10px;background:#3a1418;color:#ffe3e3;display:flex;flex-direction:column;gap:8px;animation:emg 1.2s ease-in-out infinite}
.emg.over{border-color:#b98a2e;animation:none}
.w .emg .tt{display:flex;justify-content:space-between;align-items:center;gap:8px;color:#ffb4b4}
.emg .tt span{flex:none;font-size:12px;border-radius:8px;padding:2px 8px;background:#e5484d;color:#fff}
.w .emg .opt{background:#51191f;border:1px solid #ff8a8e;color:#fff;border-radius:9px}
.w .emg .opt:disabled{opacity:.55}
.w .emg .hn{color:#e8b9b9}
.w .emg .got{color:#f1d58a}
.w .emg .rr.ok{color:#9fe0a8}
.w .emg .rr.no{color:#ff9a9a}
@keyframes emg{50%{box-shadow:0 0 16px 2px #e5484dcc}}
@media (prefers-reduced-motion:reduce){.emg{animation:none}}
.trip .hn{margin-top:0;color:#9ab8b3}
.eqs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.eq{border:2px dashed #4a4a5e;border-radius:10px;padding:7px 10px;min-width:0}
.eq.on{border:2px solid #8a7440;background:#2a2412}
.eq span,.eq small{display:block;font-size:11px;color:#aaa6ba}
.eq b{display:block;font-size:13px;color:#77728a}
.eq.on b{color:#e8e2d4}
.setl{margin-top:8px;padding:6px 10px;border-radius:8px;border:1px solid #554a78;font-size:12px;color:#d9c8ff}
.page .setl{margin-top:0}
.setl.full{border-color:#f1d58a;background:#2e2712;color:#f1d58a}
.sale{padding:8px 10px;border-radius:8px;border:1px solid #3f8f86;background:#11292a;font-size:12px;color:#9fe3d6}
.gearc{border-radius:10px;background:#222434;border:1px solid #3b3d50;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.gearc.worn{border-color:#f1d58a}
.gearc .row{align-items:center}
.mats{display:flex;flex-wrap:wrap;gap:6px;font-size:12px}
.mat{padding:1px 8px;border-radius:999px;border:1px solid #6e3a30;color:#ffb4a3}
.mat.ok{border-color:#3f6b4b;color:#9fe0a8}
.pin{align-self:flex-start;min-height:36px;padding:0 10px;border-radius:8px;border:1px dashed #6f639a;background:none;font-size:12px;color:#c8bde6}
.pin.on{border-style:solid;background:#2b2045}
.defl{margin-top:8px;font-size:12px;color:#9fe0a8}
.page .defl{margin-top:0}
.res{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.gearc .res{margin-top:0}
.res span{border:1px solid #3b3d50;border-radius:999px;padding:1px 8px;font-size:11px;color:#c8bde6}
.gtabs{display:flex;flex-wrap:wrap;gap:6px}
.gtabs button{min-height:36px;padding:0 11px;border-radius:999px;border:1px solid #554a78;background:none;font-size:12px;color:#d9c8ff}
.gtabs button.on{background:#554a78;color:#fff}
`;
// ธีมแผ่นกระดาษขอบเขียวบนฟ้า (กรอบวาดเองเป็น SVG ไม่ได้ใช้ภาพจากอนิเมะ)
const PAPER_A = "url(\"data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%20120%20120%22%20width=%22120%22%20height=%22120%22%3E%3Cpath%20d=%22M7.6%2013.0Q8.0%209.0%2012.5%206.9Q17.0%204.9%2020.5%204.3Q24.0%203.8%2027.0%204.9Q30.0%206.0%2033.5%206.5Q37.0%207.0%2041.0%205.1Q45.0%203.3%2049.0%204.7Q53.0%206.2%2056.5%205.7Q60.0%205.1%2064.0%204.2Q68.0%203.2%2071.5%204.6Q75.0%206.0%2079.0%204.5Q83.0%203.0%2086.5%204.5Q90.0%206.0%2093.5%205.8Q97.0%205.6%20101.0%204.4Q105.0%203.2%20108.5%206.1Q112.0%209.0%20111.7%2013.0Q111.4%2017.0%20112.4%2020.5Q113.5%2024.0%20113.8%2027.0Q114.0%2030.0%20115.0%2033.5Q116.1%2037.0%20113.8%2041.0Q111.6%2045.0%20111.9%2049.0Q112.2%2053.0%20113.5%2056.5Q114.8%2060.0%20115.8%2064.0Q116.9%2068.0%20115.7%2071.5Q114.5%2075.0%20113.9%2079.0Q113.3%2083.0%20113.7%2086.5Q114.0%2090.0%20115.5%2093.5Q117.0%2097.0%20114.1%20101.0Q111.1%20105.0%20111.0%20108.5Q111.0%20112.0%20108.0%20114.1Q105.0%20116.3%20101.0%20114.5Q97.0%20112.7%2093.5%20113.3Q90.0%20114.0%2086.5%20112.9Q83.0%20111.7%2079.0%20111.6Q75.0%20111.6%2071.5%20112.2Q68.0%20112.8%2064.0%20114.4Q60.0%20116.0%2056.5%20114.0Q53.0%20112.0%2049.0%20113.2Q45.0%20114.5%2041.0%20114.7Q37.0%20114.9%2033.5%20114.4Q30.0%20114.0%2027.0%20113.6Q24.0%20113.2%2020.5%20113.7Q17.0%20114.3%2013.0%20112.7Q9.0%20111.0%206.1%20108.0Q3.2%20105.0%203.2%20101.0Q3.2%2097.0%204.6%2093.5Q6.0%2090.0%205.1%2086.5Q4.1%2083.0%205.6%2079.0Q7.2%2075.0%206.3%2071.5Q5.5%2068.0%205.2%2064.0Q4.8%2060.0%205.7%2056.5Q6.5%2053.0%206.1%2049.0Q5.7%2045.0%205.2%2041.0Q4.7%2037.0%205.4%2033.5Q6.0%2030.0%206.9%2027.0Q7.9%2024.0%207.6%2020.5Q7.3%2017.0%207.6%2013.0Z%22%20fill=%22%23dad6b9%22%20stroke=%22%2315492a%22%20stroke-width=%227%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M10.0%2014.8Q11.5%2012.5%2014.2%2010.3Q17.0%208.2%2020.5%2010.0Q24.0%2011.7%2027.0%2010.6Q30.0%209.5%2033.5%208.6Q37.0%207.7%2041.0%209.1Q45.0%2010.5%2049.0%209.0Q53.0%207.5%2056.5%207.9Q60.0%208.3%2064.0%2010.1Q68.0%2011.9%2071.5%2010.0Q75.0%208.1%2079.0%209.1Q83.0%2010.2%2086.5%209.8Q90.0%209.5%2093.5%209.4Q97.0%209.3%20101.0%209.3Q105.0%209.3%20106.8%2010.9Q108.5%2012.5%20109.5%2014.8Q110.5%2017.0%20109.7%2020.5Q109.0%2024.0%20109.8%2027.0Q110.5%2030.0%20111.3%2033.5Q112.1%2037.0%20110.3%2041.0Q108.5%2045.0%20108.9%2049.0Q109.2%2053.0%20108.7%2056.5Q108.2%2060.0%20108.8%2064.0Q109.4%2068.0%20109.7%2071.5Q110.1%2075.0%20111.2%2079.0Q112.4%2083.0%20111.5%2086.5Q110.5%2090.0%20110.2%2093.5Q109.9%2097.0%20109.3%20101.0Q108.6%20105.0%20108.1%20106.8Q107.5%20108.5%20106.2%20108.9Q105.0%20109.3%20101.0%20111.1Q97.0%20112.9%2093.5%20111.7Q90.0%20110.5%2086.5%20109.5Q83.0%20108.4%2079.0%20109.7Q75.0%20111.1%2071.5%20110.5Q68.0%20109.9%2064.0%20110.6Q60.0%20111.3%2056.5%20110.5Q53.0%20109.7%2049.0%20110.6Q45.0%20111.4%2041.0%20111.0Q37.0%20110.5%2033.5%20110.5Q30.0%20110.5%2027.0%20110.9Q24.0%20111.2%2020.5%20111.8Q17.0%20112.4%2014.8%20110.0Q12.5%20107.5%2011.2%20106.2Q9.9%20105.0%208.8%20101.0Q7.8%2097.0%208.6%2093.5Q9.5%2090.0%208.5%2086.5Q7.4%2083.0%209.5%2079.0Q11.6%2075.0%2010.5%2071.5Q9.4%2068.0%208.7%2064.0Q8.0%2060.0%209.8%2056.5Q11.6%2053.0%2010.8%2049.0Q9.9%2045.0%2010.2%2041.0Q10.6%2037.0%2010.0%2033.5Q9.5%2030.0%2010.4%2027.0Q11.3%2024.0%209.9%2020.5Q8.5%2017.0%2010.0%2014.8Z%22%20fill=%22none%22%20stroke=%22%234f8a4c%22%20stroke-width=%221.6%22%20opacity=%22.7%22/%3E%3C/svg%3E\") 30 fill / 14px / 0 round";
const PAPER_B = "url(\"data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%20120%20120%22%20width=%22120%22%20height=%22120%22%3E%3Cpath%20d=%22M8.3%2013.0Q8.0%209.0%2012.5%206.4Q17.0%203.9%2020.5%205.5Q24.0%207.2%2027.0%206.6Q30.0%206.0%2033.5%206.4Q37.0%206.9%2041.0%206.4Q45.0%205.9%2049.0%205.0Q53.0%204.2%2056.5%206.0Q60.0%207.9%2064.0%207.9Q68.0%208.0%2071.5%207.0Q75.0%206.1%2079.0%206.1Q83.0%206.0%2086.5%206.0Q90.0%206.0%2093.5%205.2Q97.0%204.3%20101.0%203.6Q105.0%202.8%20108.5%205.9Q112.0%209.0%20112.6%2013.0Q113.2%2017.0%20113.9%2020.5Q114.5%2024.0%20114.3%2027.0Q114.0%2030.0%20112.6%2033.5Q111.2%2037.0%20113.6%2041.0Q115.9%2045.0%20114.1%2049.0Q112.3%2053.0%20112.3%2056.5Q112.3%2060.0%20111.7%2064.0Q111.1%2068.0%20114.1%2071.5Q117.2%2075.0%20116.4%2079.0Q115.5%2083.0%20114.8%2086.5Q114.0%2090.0%20115.2%2093.5Q116.4%2097.0%20115.6%20101.0Q114.7%20105.0%20112.9%20108.5Q111.0%20112.0%20108.0%20111.5Q105.0%20111.0%20101.0%20112.0Q97.0%20112.9%2093.5%20113.5Q90.0%20114.0%2086.5%20114.0Q83.0%20114.0%2079.0%20112.8Q75.0%20111.5%2071.5%20114.2Q68.0%20116.9%2064.0%20115.0Q60.0%20113.2%2056.5%20112.5Q53.0%20111.8%2049.0%20113.9Q45.0%20116.0%2041.0%20113.8Q37.0%20111.6%2033.5%20112.8Q30.0%20114.0%2027.0%20115.4Q24.0%20116.7%2020.5%20115.2Q17.0%20113.7%2013.0%20112.4Q9.0%20111.0%207.7%20108.0Q6.3%20105.0%205.7%20101.0Q5.0%2097.0%205.5%2093.5Q6.0%2090.0%206.0%2086.5Q5.9%2083.0%204.9%2079.0Q4.0%2075.0%203.5%2071.5Q3.0%2068.0%205.7%2064.0Q8.3%2060.0%206.3%2056.5Q4.3%2053.0%206.0%2049.0Q7.8%2045.0%206.0%2041.0Q4.1%2037.0%205.1%2033.5Q6.0%2030.0%207.5%2027.0Q9.0%2024.0%208.8%2020.5Q8.5%2017.0%208.3%2013.0Z%22%20fill=%22%23dad6b9%22%20stroke=%22%2315492a%22%20stroke-width=%227%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M11.5%2014.8Q11.5%2012.5%2014.2%2012.1Q17.0%2011.7%2020.5%209.7Q24.0%207.8%2027.0%208.6Q30.0%209.5%2033.5%208.4Q37.0%207.2%2041.0%209.6Q45.0%2011.9%2049.0%209.9Q53.0%208.0%2056.5%207.8Q60.0%207.7%2064.0%209.0Q68.0%2010.2%2071.5%209.5Q75.0%208.8%2079.0%2010.1Q83.0%2011.4%2086.5%2010.4Q90.0%209.5%2093.5%208.9Q97.0%208.2%20101.0%2010.0Q105.0%2011.7%20106.8%2012.1Q108.5%2012.5%20109.1%2014.8Q109.6%2017.0%20110.3%2020.5Q111.0%2024.0%20110.7%2027.0Q110.5%2030.0%20111.5%2033.5Q112.6%2037.0%20112.0%2041.0Q111.4%2045.0%20112.0%2049.0Q112.5%2053.0%20112.0%2056.5Q111.5%2060.0%20109.9%2064.0Q108.3%2068.0%20110.3%2071.5Q112.3%2075.0%20111.6%2079.0Q110.9%2083.0%20110.7%2086.5Q110.5%2090.0%20110.0%2093.5Q109.6%2097.0%20109.3%20101.0Q109.0%20105.0%20108.3%20106.8Q107.5%20108.5%20106.2%20110.3Q105.0%20112.2%20101.0%20111.5Q97.0%20110.9%2093.5%20110.7Q90.0%20110.5%2086.5%20111.6Q83.0%20112.6%2079.0%20112.2Q75.0%20111.8%2071.5%20112.3Q68.0%20112.7%2064.0%20111.8Q60.0%20110.8%2056.5%20111.1Q53.0%20111.5%2049.0%20111.2Q45.0%20111.0%2041.0%20110.2Q37.0%20109.3%2033.5%20109.9Q30.0%20110.5%2027.0%20111.6Q24.0%20112.7%2020.5%20111.1Q17.0%20109.6%2014.8%20108.5Q12.5%20107.5%2011.7%20106.2Q10.8%20105.0%2011.3%20101.0Q11.7%2097.0%2010.6%2093.5Q9.5%2090.0%209.9%2086.5Q10.2%2083.0%209.0%2079.0Q7.8%2075.0%209.4%2071.5Q11.1%2068.0%2010.7%2064.0Q10.3%2060.0%209.1%2056.5Q8.0%2053.0%207.7%2049.0Q7.3%2045.0%208.5%2041.0Q9.7%2037.0%209.6%2033.5Q9.5%2030.0%208.4%2027.0Q7.3%2024.0%209.4%2020.5Q11.5%2017.0%2011.5%2014.8Z%22%20fill=%22none%22%20stroke=%22%234f8a4c%22%20stroke-width=%221.6%22%20opacity=%22.7%22/%3E%3C/svg%3E\") 30 fill / 11px / 0 round";
export const PARCH_CSS = `
.w.parch{color:#2b271b;font-family:'Noto Serif Thai','Noto Serif',serif;padding-bottom:12px;
 background:radial-gradient(60% 34px at 18% 92px,#ffffff66,#ffffff00 70%),radial-gradient(45% 22px at 72% 70px,#ffffff4d,#ffffff00 70%),
 radial-gradient(70% 40px at 80% 250px,#ffffff52,#ffffff00 70%),radial-gradient(50% 30px at 8% 330px,#ffffff47,#ffffff00 70%),
 radial-gradient(65% 36px at 45% 520px,#ffffff38,#ffffff00 70%),radial-gradient(55% 28px at 90% 700px,#ffffff33,#ffffff00 70%),
 linear-gradient(180deg,#1f5b86 0,#3f86ab 220px,#5e9fb8 420px,#356f8e)}
.w.parch *{text-shadow:none}
.parch .paper,.parch .box,.parch .sk,.parch .item,.parch .job,.parch .guild,.parch .fuse,.parch .apt,.parch .hunt,.parch .trip,.parch .nt,.parch .warn,.parch .gearc,.parch .recipe,.parch .pick,.parch .slot,.parch .result,.parch .sale{border:0 solid transparent;border-image:${PAPER_A};background:none;color:#2b271b;border-radius:0}
.parch .box,.parch .sk,.parch .item,.parch .recipe,.parch .pick,.parch .slot,.parch .sale,.parch .paper.small{border-image:${PAPER_B}}
.parch .paper,.parch .box,.parch .sk,.parch .item,.parch .job,.parch .guild,.parch .fuse,.parch .apt,.parch .hunt,.parch .trip,.parch .nt,.parch .warn,.parch .gearc,.parch .recipe,.parch .pick,.parch .result,.parch .sale{border-width:11px}
.parch .box,.parch .sk,.parch .item,.parch .recipe,.parch .pick,.parch .slot,.parch .sale,.parch .paper.small{border-width:9px}
.parch .hd{color:#fdf8e6}
.parch .face-btn i{border-color:#15492a;background:#dad6b9}
.parch .cut{color:#f2f7f9}
.parch .hd .nm,.parch .hd .lv{color:#fff6cf;text-shadow:0 1px 3px #0b2a3dcc}
.parch .hd .muted,.parch .hd .lv small{color:#f2f7f9;text-shadow:0 1px 3px #0b2a3dcc}
.parch .face{border:2px solid #15492a;background:#dad6b9;border-radius:14px}
.parch .sheet{padding:0 10px;margin-bottom:8px;display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:8px 6px;align-items:start}
.parch .paper.big{padding:0 4px 2px}
.parch .prow{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;column-gap:6px;width:100%;margin:0;padding:3px 0 6px;background:none;border:0;border-radius:0;text-align:left;font-weight:700;color:#2b271b;min-height:36px}
.parch .prow span{font-size:14px;white-space:nowrap}
.parch .prow b{font-size:21px;line-height:1.25;margin-left:auto;font-variant-numeric:tabular-nums}
.parch .prow.tap span::after{content:' ▾';font-size:10px;color:#4f7a45}
.parch .prow.tap.open span::after{content:' ▴'}
.parch .prow.low b{color:#9a2f1c}
.parch .gauge{flex:0 0 100%;height:3px;margin-top:2px;background:#2b5c3a2e;border-radius:3px;overflow:hidden}
.parch .gauge i{display:block;height:100%;width:100%;background:#2f6b3f}
.parch .prow.low .gauge i{background:#a5412a}
.parch .minis{display:flex;flex-direction:column;gap:5px}
.parch .paper.small{display:flex;flex-direction:column;padding:0 4px;line-height:1.3}
.parch .paper.small span{font-size:11px;color:#4d4936}
.parch .paper.small b{font-size:16px;text-align:right;font-variant-numeric:tabular-nums}
.parch .paper.why,.parch .paper.vs{grid-column:1/-1}
.parch .paper.why{padding:0 6px;font-size:13px}
.parch .part{display:flex;justify-content:space-between;border-top:1px solid #2b5c3a40}
.parch .paper.vs{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;padding:0 4px;font-size:13px}
.parch .vs .who{flex:1 1 100%;display:flex;flex-direction:column;line-height:1.35}
.parch .vs small{font-size:11px;color:#57523d}
.parch .good,.parch .bad,.parch .even{font-weight:700;padding:0 9px;border-radius:999px;border:1.5px solid currentColor}
.parch .good{color:#1d6b32}.parch .bad{color:#9a2f1c}.parch .even{color:#57523d}
.parch .muted,.parch .box span,.parch .eq span,.parch .eq small,.parch .h,.parch .hn,.parch .trip .hn,.parch .more,.parch .job .muted,.parch .side,.parch .sk em,.parch .link{color:#57523d}
.parch .gold,.parch h1,.parch .nt,.parch .job b,.parch .ht,.parch .tt,.parch .got,.parch .result b,.parch .qs b,.parch .fresh{color:#1d5a33}
.parch .ok-text,.parch .rr.ok,.parch .mat.ok{color:#1d6b32}
.parch .no-text,.parch .rr.no,.parch .low-text,.parch .mat,.parch .spin{color:#9a2f1c}
.parch .mat,.parch .chip{border-color:#9a6a4a}.parch .mat.ok{border-color:#3f6b4b}
.parch .pips,.parch .plus{color:#8a6a14}
.parch .main-btn,.parch .warn button,.parch .rare,.parch .ladder span.now{background:#1d5a33;color:#f4f0d6;border-color:#1d5a33}
.parch .alt-btn,.parch .act,.parch .two button,.parch .opt,.parch .wide,.parch .pin,.parch .ghost-btn,.parch .back,.parch .pill,.parch .gtabs button{background:#cbc7a4;border:1.5px solid #2f6b3f;color:#1f3b24;border-radius:9px}
.parch .pin{border-style:dashed}.parch .pin.on{border-style:solid;background:#b8c99a}
.parch .gtabs button.on{background:#1d5a33;color:#f4f0d6}
.parch .wide,.parch .opt{margin-bottom:2px}
.parch .gowrap .wide,.parch .aim .wide,.parch .page .back{background:#dad6b9}
.parch nav{margin:12px 8px 0;border:0;background:#15492a;border-radius:10px;padding:3px;gap:2px}
.parch nav button{color:#e6e9cf;border:0;border-radius:8px}
.parch nav button.on{background:#dad6b9;color:#1f3b24;border:0}
.parch section.on{margin:8px 8px 0;border:11px solid transparent;border-image:${PAPER_A};padding:0 3px}
.parch section .paper,.parch section .box,.parch section .sk,.parch section .item,.parch section .job,.parch section .guild,.parch section .fuse,.parch section .recipe{border-image:none;border:1.5px solid #3f6f45;border-radius:10px;background:#cfcbaa66}
.parch section .box{padding:6px 10px}
.parch .job{margin:8px 10px 0;padding:0 6px}
.parch section .job{margin:4px 0 0;padding:8px 10px}
.parch .qs{margin:8px 8px 0;padding:0 8px;border:11px solid transparent;border-image:${PAPER_B}}
.parch .toast{color:#fdf8e6;text-shadow:0 1px 3px #0b2a3dcc}
.parch .dc{margin:0 10px 6px;color:#fdf8e6}
.parch .hunt,.parch .trip,.parch .nt,.parch .warn{margin-left:10px;margin-right:10px;padding:0 4px}
.parch .page>.muted,.parch .page>.row .muted,.parch .page>div[class=""]>.muted{color:#f2f7f9}
.parch .page>.defl{color:#e9f7d9;text-shadow:0 1px 3px #0b2a3dcc}
.parch .pick:disabled{opacity:.8}
.parch .page h1,.parch .page>.row .gold{color:#fff6cf;text-shadow:0 1px 3px #0b2a3dcc}
.parch .tr{background:#2b5c3a2e}
.parch .core{border-color:#7a755c;color:#6b6750}.parch .core.got{background:#1d5a33;color:#f4f0d6;border-color:#1d5a33}
.parch .eq{border:2px dashed #7a755c}.parch .eq.on{border:2px solid #2f6b3f;background:#b8c99a55}.parch .eq b{color:#6b6750}.parch .eq.on b{color:#2b271b}
.parch .defl{color:#1d6b32}
.parch .res span{border-color:#7a755c;color:#3f3b2b}
.parch .setl,.parch .setl.full{border-color:#2f6b3f;color:#1f3b24;background:#cbc7a4}
.parch .ladder span{border-color:#7a755c;color:#57523d}.parch .ladder span.past{background:#b8b492;border-color:#b8b492}
.parch .qty{background:#c3bf9d}
.parch input,.parch select{background:#efecd6;border-color:#2f6b3f;color:#2b271b}
`;
export const FORM_CSS = `:host{margin:0;padding:0;background:transparent}
:host{font-family:Sarabun,'Noto Sans Thai',system-ui,sans-serif;color:#d9ecff;font-size:14px;line-height:1.45}
div,button,input{box-sizing:border-box}
.w{max-width:480px;margin:0 auto;background:linear-gradient(170deg,#132642,#0b1020);border:1px solid #4d8fd6;border-radius:14px;padding:14px;box-shadow:inset 0 0 30px #2a6fc433}
h1{margin:0;text-align:center;font-size:17px;color:#9fd4ff;letter-spacing:1px}
.sub{text-align:center;font-size:12px;color:#7f9ac0;margin-bottom:10px}
input[type=text]{width:100%;margin:0;font:inherit;font-size:16px;color:#fff;background:#08101f;border:1px solid #35659c;border-radius:8px;padding:8px 10px}
.talk{display:flex;flex-direction:column;gap:7px}
.talk .q{align-self:flex-start;max-width:92%;background:#0b1830;border:1px solid #2c4a72;border-radius:12px 12px 12px 4px;padding:8px 11px}
.talk .q::before{content:'【 ผู้ประกาศ 】';display:block;font-size:11px;color:#f1d58a}
.talk .a{align-self:flex-end;max-width:85%;background:#1d4a7c;border-radius:12px 12px 4px 12px;padding:7px 11px}
.talk .chip{font:inherit;text-align:left;color:#d9ecff;background:#08101f;border:1px solid #4d8fd6;border-radius:999px;padding:9px 13px;cursor:pointer}
#go{width:100%;margin-top:12px;font:inherit;font-weight:700;color:#1b1503;background:linear-gradient(#f7df98,#d8ac48);border:0;border-radius:10px;padding:11px;cursor:pointer}
#go:disabled{opacity:.6}
.again{width:100%;margin-top:8px;font:inherit;color:#9fc3ee;background:transparent;border:1px solid #2c4a72;border-radius:8px;padding:7px 10px;cursor:pointer}
#msg{font-size:12px;color:#9fe0a8;margin-top:8px}`;

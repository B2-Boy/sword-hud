// ภาพดาบ (วาดใหม่ทั้งหมด) และสไตล์ของหน้าต่าง
export const SWORD_SVG = "<svg viewBox=\"0 0 64 64\" aria-label=\"ดาบ\">\n      <g transform=\"rotate(45 32 32)\">\n        <g class=\"st\" id=\"s0\">\n          <path d=\"M32 6L36 13V41H28V13Z\" fill=\"#8d93a1\"/>\n          <circle cx=\"30\" cy=\"20\" r=\"2\" fill=\"#9b5a32\"/>\n          <circle cx=\"34\" cy=\"29\" r=\"2.6\" fill=\"#9b5a32\"/>\n          <circle cx=\"31\" cy=\"37\" r=\"1.8\" fill=\"#b06a3c\"/>\n          <rect x=\"22\" y=\"41\" width=\"20\" height=\"4\" rx=\"1\" fill=\"#7d6a45\"/>\n          <rect x=\"29.5\" y=\"45\" width=\"5\" height=\"12\" fill=\"#5a3f2a\"/>\n        </g>\n        <g class=\"st\" id=\"s1\">\n          <path d=\"M32 3L37 11V41H27V11Z\" fill=\"#c9d1de\"/>\n          <path d=\"M32 3V41H27V11Z\" fill=\"#9ea8b8\"/>\n          <path d=\"M32 11V38\" stroke=\"#6fc3ff\" stroke-width=\"1.6\"/>\n          <rect x=\"20\" y=\"41\" width=\"24\" height=\"5\" rx=\"2\" fill=\"#c8a45a\"/>\n          <rect x=\"29\" y=\"46\" width=\"6\" height=\"11\" fill=\"#3c3f63\"/>\n          <circle cx=\"32\" cy=\"59\" r=\"3.5\" fill=\"#c8a45a\"/>\n        </g>\n        <g class=\"st\" id=\"s2\">\n          <path d=\"M32 1L39 12L36 41H28L25 12Z\" fill=\"#bfe9ff\"/>\n          <path d=\"M32 9V36M29 16L35 21M29 26L35 31\" stroke=\"#1f8fd1\" stroke-width=\"1.8\" fill=\"none\"/>\n          <path d=\"M17 36Q32 50 47 36Q44 48 32 47Q20 48 17 36Z\" fill=\"#d9bd74\"/>\n          <rect x=\"29\" y=\"46\" width=\"6\" height=\"11\" fill=\"#27365c\"/>\n          <circle cx=\"32\" cy=\"44\" r=\"3\" fill=\"#5fe0ff\"/>\n          <circle cx=\"32\" cy=\"59\" r=\"3.5\" fill=\"#d9bd74\"/>\n        </g>\n        <g class=\"st\" id=\"s3\">\n          <path d=\"M32 0L40 12L36 41H28L24 12Z\" fill=\"#fff3c4\"/>\n          <path d=\"M32 7V37\" stroke=\"#e0a52b\" stroke-width=\"2.4\"/>\n          <path d=\"M28 40L12 30L18 41L10 42L20 47L29 45Z\" fill=\"#f1d58a\"/>\n          <path d=\"M36 40L52 30L46 41L54 42L44 47L35 45Z\" fill=\"#f1d58a\"/>\n          <rect x=\"29\" y=\"45\" width=\"6\" height=\"12\" fill=\"#7a2f3d\"/>\n          <circle cx=\"32\" cy=\"42\" r=\"4\" fill=\"#ff7a59\"/>\n          <circle cx=\"32\" cy=\"59\" r=\"4\" fill=\"#f1d58a\"/>\n        </g>\n      </g>\n    </svg>";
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
.face svg{width:100%;height:100%}
.face g.st{display:none}
.face g.st.on{display:block}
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
nav{display:flex;margin-top:12px;border-top:1px solid #33301f;border-bottom:1px solid #33301f}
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
.more{display:none;font-size:12px;color:#bbb6c6}
.open .more{display:block}
.act{margin:6px 6px 0 0;min-height:36px;border:1px solid #8a7440;background:#3a3013;border-radius:8px;padding:0 12px;font-size:12px}
.wide{width:100%;min-height:44px;margin-top:6px;background:none;border:1px solid #554a78;border-radius:8px;font-size:12px;color:#d9c8ff}
.mon{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:7px;font-size:12px}
.mon b{flex:1;min-width:120px;font-weight:600}
.core{font-size:12px;padding:2px 9px;border-radius:20px;border:1px dashed #555064;color:#77728a}
.core.got{border:1px solid #b48cff;color:#e4d6ff;background:#2b2045}
.stage{border-left:2px solid #33301f;padding:6px 0 6px 14px;color:#77728a}
.stage.done{border-left-color:#f1d58a;color:#e8e2d4}
.stage small{display:block;font-size:11px}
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
.ch{padding:10px 14px 4px;display:flex;flex-direction:column;gap:8px}
.ch button{min-height:44px;text-align:left;padding:6px 12px;border-radius:9px;border:1px solid #6b5a36;background:#222434;font-size:13px}
.ch button:active{background:#3a3013}
.toast{padding:6px 14px 8px;font-size:12px;color:#9fe0a8}
.hunt{margin:0 14px 10px;padding:10px;border:1px solid #c8593f;border-radius:10px;background:#2a1714}
.ht{font-weight:700;color:#ffb199;margin-bottom:8px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.chip{border:1px solid #6e3a30;border-radius:20px;padding:3px 11px;font-size:12px}
.two button{width:100%;min-height:44px;border:1px solid #ffb199;border-radius:8px;background:#4a221a;font-weight:700}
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
#msg{font-size:12px;color:#9fe0a8;margin-top:8px}
.foot{margin-top:10px;text-align:center;font-size:11px;color:#8aa6cc}`;

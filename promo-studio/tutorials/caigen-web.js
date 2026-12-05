// 菜根機器人教學：網頁排班（車隊頁）實機錄影。用網站內建的本機示範資料（?carmock=），不需登入。
// 用法：node tutorials/caigen-web.js <網站檔案根目錄>
const path = require('path');
const fs = require('fs');
const { Recorder } = require('../src/tutorial/recorder');
const { composeSegments } = require('../src/tutorial/compose');

const SITE = process.argv[2];
if (!SITE || !fs.existsSync(path.join(SITE, 'app.html'))) { console.error('請給 Project-sekai-center 的檔案根目錄'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'jobs', 'caigen', 'web');
fs.mkdirSync(OUT, { recursive: true });
const ORIGIN = 'http://localhost:5173';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
async function serveLocal(ctx) {
  await ctx.route(ORIGIN + '/**', (route) => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    let f = path.join(SITE, p);
    if (!f.startsWith(SITE)) return route.fulfill({ status: 403, body: '' });
    if (p === '/' || p === '/app') f = path.join(SITE, 'app.html');
    else if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!fs.existsSync(f)) { if (!path.extname(p)) f = path.join(SITE, 'app.html'); else return route.fulfill({ status: 404, body: '' }); }
    route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const r = new Recorder({ outDir: OUT, setup: serveLocal, viewport: { width: 1280, height: 720 }, scale: 1.5, storage: { 'sekai-guide-hide': '1', 'sekai-hp-tip': '1', 'sekai-lang-hint': '1', 'sekai-intro': 'off' } });
  r.findTimeout = 3000;
  await r.start(ORIGIN + '/car?carmock=member');
  await sleep(1500);

  // ---------- 成員視角 ----------
  await r.begin('web-member', '08 · 網頁排班 — 成員');
  await r.say('在 Discord 打 `/我的 網頁` 拿到連結，用 Discord 或 Google 登入就是你的車隊頁。'.replace(/`/g, ''), 4200);
  await r.say('班表跟 Discord 是同一份：每列一個時段，P1 跑者、P2～P5 推手，後面是平均倍率。', 4500);
  await r.hl(null);
  await r.click('main button:has-text("二車")', '一個時段可以開好幾車，上面切換一車、二車、三車。', { wait: 2200 });
  await r.click('main button:has-text("一車")', null, { wait: 1200 });
  await r.click('main button:has-text("明天")', '日期按鈕換天，跨午夜的班也看得到。', { wait: 2000 });
  await r.click('main button:has-text("今天")', null, { wait: 1200 });
  await r.click('main button:has-text("缺 · 點此報班")', '看到「缺 · 點此報班」，點一下就能報這個座位。', { wait: 2600 });
  await r.hl('.car-pop', 0);
  await r.say('跟在 Discord 報班一樣：報班後由管理員確認；想排 S6 就選「報 S6」。', 4200);
  await r.click('.car-pop button:has-text("報推手")', null, { wait: 2400 });
  await r.key('Escape', 500);
  await r.say('要一次報整段，用下面的「我要報班」。', 1500);
  await r.select('main select >> nth=-1', { index: 0 }, null, { wait: 900 });
  await r.type('main input[placeholder*="時段 20-22"]', '21-23', '選日期、填時段：跨午夜就寫 22-26。', { wait: 1500 });
  await r.click('main button[role=radio][data-v="pusher"]', '選推手或 S6，按「報班」；同一格按「取消報班」就整段取消。', { wait: 1300 });
  await r.click('main button.car-mini.pri[data-act="add"]', null, { wait: 2600 });
  await r.hl('main :text("我的班")', 0);
  await r.say('「我的班」列出你所有的班與狀態：已排上、待確認或候補，一眼就知道。', 4500);
  await r.hl(null);
  await r.top(700);
  await r.click('main button[role=tab][data-v="board"]', '切到「看板」，就是每個座位一格的排班看板。', { wait: 3800 });
  await r.click('main button[role=tab][data-v="table"]', null, { wait: 1200 });
  await r.end();

  // ---------- 管理員視角 ----------
  await r.goto(ORIGIN + '/car?carmock=admin');
  await sleep(1200);
  await r.begin('web-admin', '08 · 網頁排班 — 管理員');
  await r.say('管理員登入後，多出設定、紀錄、系統分頁，以及每一列的管理按鈕。', 4000);
  await r.hl('main button:has-text("跑者自行報跑")', 0);
  await r.say('上方切換私車／車隊模式、開關跑者自行報跑、管理標記。', 3800);
  await r.hl(null);
  await r.click('main button:has-text("缺 · 點此排人")', '空座位點「缺 · 點此排人」，直接把人排進去。', { wait: 2400 });
  await r.hl('.car-pop', 0);
  await r.say('可以選自動（有 S6 倍率就排 S6）、指定 S6 或推手；還沒找到人，就先「用車隊佔位」。', 4800);
  await r.click('.car-pop button:has-text("佔位")', '車隊佔位只是先卡位：不算時數、不提醒、不簽到。', { wait: 3200 });
  await r.key('Escape', 400);
  await r.click('main button.car-mini[data-h="20:00"]:has-text("鎖班")', '「鎖班」後成員不能再自己報或取消，要改只能由管理員處理。', { wait: 3000 });
  await r.top(600);
  await r.click('main button[role=tab][data-v="board"]', '看板模式下可以直接拖拉排位。', { wait: 1800 });
  // 拖拉：把右側名單的人拖到座位上
  try {
    const from = await r.page.locator('main .car-wl:has-text("大雄")').first().boundingBox();
    const to = await r.page.locator('main .car-seat[data-pos="p5"]').first().boundingBox();
    if (from && to) {
      const a = [from.x + from.width / 2, from.y + from.height / 2], b = [to.x + to.width / 2, to.y + to.height / 2];
      await r.say('從旁邊的名單把人拖到座位上，就排好了；座位之間也能互相拖換。');
      r.focus({ x: Math.min(a[0], b[0]) - 80, y: Math.min(a[1], b[1]) - 80, w: Math.abs(a[0] - b[0]) + 160, h: Math.abs(a[1] - b[1]) + 160 });
      await r.sweep([[a[0] - 120, a[1] + 60], a], 700);
      await r.page.mouse.down(); await sleep(200);
      await r.sweep([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 30], b], 1600);
      await r.page.mouse.up(); await sleep(2200);
      r.focus(null); await sleep(1200);
    }
  } catch (e) { console.log('拖拉略過', e.message); }
  await r.click('main button[role=tab][data-v="table"]', null, { wait: 1000 });
  await r.hl('main button:has-text("重排補位")', 0);
  await r.say('快速操作：「重排補位」依倍率重新排位補空缺；「重繪看板」更新 Discord 的置頂圖。', 4500);
  await r.hl(null);
  await r.click('main button[role=tab][data-v="run"]', '排班工具：開班、指定跑者、代報班、複製班表、整段處理。', { wait: 1500 });
  await r.type('main input[placeholder*="時段，例"]', '23-25', null, { wait: 900 });
  await r.type('main input[placeholder*="跑者"]', '跑者A', '填時段、可選填跑者，按「開班」就開好了。', { wait: 900 });
  await r.click('main button.car-mini.pri[data-act="mark"]', null, { wait: 2600 });
  await r.click('main button[role=tab][data-v="copy"]', '「複製班表」可以把某天的班表整份複製到另一天。', { wait: 2600 });
  await r.click('main button[role=tab][data-v="range"]', '「整段處理」一次確認、取消或鎖定一整段時間。', { wait: 2600 });
  await r.top(700);
  await r.click('main button[role=tab][data-v="members"]', '「成員」分頁管理倍率、身分與標記。', { wait: 3600 });
  await r.click('main button[role=tab][data-v="stats"]', '「統計」看每個人的時數與出勤。', { wait: 3600 });
  await r.click('main button[role=tab][data-v="settings"]', '「設定」裡有提醒、截止時間，以及 Google 試算表同步。', { wait: 3800 });
  await r.click('main button[role=tab][data-v="sched"]', '網站上的每個動作都會即時同步到 Discord 與試算表。', { wait: 3500 });
  await r.end();

  await r.stop();
  const list = r.segments.map((s) => ({ data: r.segmentData(s), outFile: path.join(OUT, s.id + '.mp4') }));
  fs.writeFileSync(path.join(OUT, 'segments.json'), JSON.stringify(list, null, 1));
  await composeSegments(list, { log: console.log });
  console.log('DONE', list.map((x) => x.outFile).join(' '));
})().catch((e) => { console.error(e); process.exit(1); });

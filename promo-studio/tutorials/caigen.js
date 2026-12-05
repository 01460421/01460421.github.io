// 菜根機器人：私車排班與語音功能完整教學（宣傳片風格）
// 依《菜根機器人排班系統說明》《語音互動系統》編寫；指令與回覆用字以說明書為準。
// 用法：node tutorials/caigen.js [stills] → jobs/caigen/
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const { render, stills } = require(path.join(ROOT, 'src', 'render.js'));

const U = (name, text, t, extra = {}) => ({ who: 'user', name, text, t, ...extra });
const B = (t, embed, extra = {}) => ({ who: 'bot', t, embed, ...extra });

// 每一章：[章名, 副標, [場景…]]；場景 caps：[[相對秒, 長度, 字幕]]
const CH = [
  ['認識排班系統', '一份班表，三處同步', [
    { type: 'flow', dur: 16, kicker: 'OVERVIEW', title: '一個時段，從開班到簽到。', steps: [['開班', '跑者或管理員 bgn20-24'], ['報班', '推手 h20-24，先進待確認'], ['確認', '管理員確認或自動確認'], ['排位', '依規則排進 P2～P5'], ['鎖定', '手動、時間或滿班'], ['提醒・簽到', '開跑前 @ 已排上的人']],
      caps: [[0.5, 7, '排班系統管理私車「每一個小時由誰上車」。'], [7.5, 8, 'Discord、QQ 群、網站車隊頁操作的是同一份班表，任何一邊的改動另外兩邊都看得到。']] },
    { type: 'list', dur: 18, kicker: 'GLOSSARY', title: '先認識這些名詞。', cols: [330, 1250], rows: [['P1／跑者', '開車的人，固定佔 P1。'], ['P2～P5／推手', '坐 P2～P5 協助推分的成員。'], ['S6', '以 S6 倍率坐 P2，每時段只排一位。'], ['B1／外援', '以「外援」報班，坐 B1，不佔 P2～P5。'], ['倍率', '1.18～3.88，另可登記 S6、二開、三開、跑者倍率。'], ['待確認', '已報班但未確認，不佔座位。'], ['候補', '已確認但座位已滿，有人退出時自動遞補。'], ['鎖班', '鎖定後不收新報班，成員也不能自己取消。']],
      caps: [[0.5, 17, '這幾個名詞會一直出現：P1 跑者、P2～P5 推手、S6、外援、待確認、候補與鎖班。']] },
    { type: 'list', dur: 13, kicker: 'PERMISSIONS', title: '三種權限。', cols: [330, 1250], rows: [['成員', '已登記倍率的人：報班、取消自己的班、看班表。'], ['排班身份組', '用 `/設定 排班身份組` 指定：開班、換人、鎖班、確認、代報班；不能改設定。'], ['管理員', 'Discord 管理員、擁有者、`/系統 管理員` 加入的 ID，以及有管理類權限的版主。']],
      caps: [[0.5, 12, '說明書裡標示「管」的指令只有管理員或排班身份組能用；設定類只限管理員。']] },
  ]],
  ['註冊與倍率', '第一次使用，先登記', [
    { type: 'list', dur: 11, kicker: 'BEFORE YOU START', title: '報班前，三件事。', cols: [120, 1450], rows: [['1', '登記名字與倍率：沒登記會被擋，「請先 `/成員 註冊`」。'], ['2', '報班已開放：沒開會回「報班未開放」。管理員開班時會自動打開。'], ['3', '時段已開班：沒開班會回「跑者尚未報跑」。']],
      caps: [[0.5, 10, '順序不能顛倒：先登記，報班要開放，時段也要先開班。']] },
    { type: 'chat', dur: 15, kicker: 'REGISTER', title: '一行登記倍率。', body: '班表名「小蛋糕」，推手倍率 3.88。s 是 S6、d 是二開、r 是跑者倍率。',
      msgs: [U('小蛋糕', '%小蛋糕 h3.88', 1.2), B(3.6, { title: '✅ 登記完成', fields: [['班表名', '小蛋糕'], ['推手倍率', '3.88'], ['同步', '已同步 3 天的班表']] }), U('小蛋糕', '%小蛋糕 s3.85', 7.6), B(9.8, { title: '✅ 已更新 S6 倍率', fields: [['S6 倍率', '3.85'], ['身分', '推者+S6']] })],
      caps: [[0.8, 6, '在頻道打 `%名字 h倍率` 就登記好了，倍率要在 1.18～3.88 之間。'], [7.2, 7, '多項可以用斜線一次寫：`%小蛋糕 h3.88/%小蛋糕 s3.85`。']] },
    { type: 'chat', dur: 13, side: 'right', kicker: 'SLASH COMMAND', title: '或用 /成員 註冊。', body: '必填倍率；可選綜合力、身分、多開、二開／三開倍率、S6、跑者倍率、班表名。',
      msgs: [U('魚魚', '/成員 註冊 倍率:3.82 身分:推者+S6 多開:雙開 二開倍率:3.6', 1.0), B(5.2, { title: '✅ 註冊成功', fields: [['推手倍率', '3.82'], ['多開', '雙開（3.60）'], ['身分', '推者+S6']] })],
      caps: [[0.6, 6, '選雙開一定要填二開倍率；選三開要填二開和三開倍率。'], [6.8, 6, '改資料用 `/成員 修改`，看資料用 `/成員 查看`。']] },
    { type: 'list', dur: 11, kicker: 'MORE', title: '其他成員指令。', cols: [380, 1200], rows: [['`/成員 別名`', '設定小名，換人快捷與搜尋都認得。'], ['`/成員 時區`', '人在海外時設定，報班時段自動換算。'], ['`myid 12345678`', '綁定遊戲 ID，查排名才找得到你。']],
      caps: [[0.5, 10, '綁定遊戲 ID 之後，語音裡問「我的周回」也找得到你。']] },
  ]],
  ['報班與取消', '打一行，就報好', [
    { type: 'chat', dur: 15, kicker: 'FIRST SHIFT', title: '第一次報班。', body: '確認時段已開班後，打 h20-24 就報了今天 20～24 點的推手班。',
      msgs: [U('小蛋糕', 'h20-24', 1.2), B(3.0, { title: '✅ 報班成功', desc: '今天 20:00–24:00 · 推手\n待確認：等管理員確認後才會排上班表', fields: [['日期', '今天'], ['時段', '20–24'], ['倍率', '3.88']] })],
      caps: [[0.6, 7, '機器人回覆「報班成功」，並列出你今天所有已報的時段。'], [7.8, 7, '車隊沒開自動確認時會多一行「待確認」，要等管理員確認才會出現在班表上。']] },
    { type: 'list', dur: 24, kicker: 'SHORTCUTS', title: '文字快捷，全部寫法。', cols: [330, 1250], rows: [['`h20-24`', '報推手班，20～24 點'], ['`h20`', '單一小時，等於 h20-21'], ['`h2022`', '四位數寫法，等於 h20-22'], ['`s20-24`', '報 S6 班'], ['`d20-24`', '雙開報班（也可寫 h20-24 2）'], ['`h20-24 3`', '三開報班'], ['`h20-22, 23-24`', '多段一次報'], ['`h20-24 明天`', '報別天；也認 4/12、+1、後天'], ['`h20-24 2車`', '多車時報進二車'], ['`x20-24`', '取消自己的班，後面可接日期']],
      caps: [[0.5, 8, '全形半形都接受，時段可以用 -、~ 或「到」分隔。'], [9, 7, '對同一時段再報一次等於更新資料，已確認的狀態和報班順序都會保留。'], [16.5, 7, '同一時段多人報 S6，倍率最高的坐 P2，其他人自動改成推手排位。']] },
    { type: 'chat', dur: 13, side: 'right', kicker: 'SLASH', title: '/班表 報班', body: '角色可選推手、S6、外援；選外援會坐 B1，不佔 P2～P5。',
      msgs: [U('貓咪', '/班表 報班 時段:08-12 角色:外援 日期:明天', 1.0), B(4.6, { title: '✅ 報班成功', fields: [['日期', '明天'], ['時段', '08–12'], ['角色', '外援 · B1']] }), U('貓咪', 'x08-10 明天', 8.4), B(10.2, { title: '🗑️ 已取消', fields: [['日期', '明天'], ['時段', '08–10']] })],
      caps: [[0.6, 6, '斜線指令可以指定角色、日期和備註。'], [7.8, 5, '取消用 `x` 加時段，也可以用 `/班表 取消` 一次取消好幾天。']] },
    { type: 'list', dur: 13, kicker: 'AFTER MIDNIGHT', title: '凌晨的班，寫隔天。', cols: [420, 1160], rows: [['<span class="ng">✕</span> `h22-02`', '會報到「當天」22、23 點與「當天凌晨」0、1 點'], ['<span class="ok">✓</span> `h22-24`', '當天 22～24 點'], ['<span class="ok">✓</span> `h00-02 明天`', '隔天凌晨 0～2 點'], ['網站', '直接寫 22-26，會自動拆成兩天']],
      caps: [[0.5, 12, '快捷把一段時間都算在同一天；要報隔天凌晨請分開寫，或在網站寫 22-26。']] },
    { type: 'voice', dur: 14, kicker: 'BY VOICE', title: '用說的也可以。', lines: [{ who: 'me', text: '幫我報班 20 到 24', t: 1.4 }, { who: 'bot', label: '菜根機器人 · 語音指令 — 確認', text: '要幫你報今天 20–24 點的推手班嗎？', t: 4.2, buttons: ['*確認', '取消'] }],
      caps: [[0.6, 6, '`/語音 加入` 之後直接說「幫我報班 20 到 24」。'], [6.8, 7, '會改動班表的語音指令一律先跳出確認，按下才執行。']] },
  ]],
  ['班表的規則', '誰坐哪一格', [
    { type: 'board', dur: 17, kicker: 'SEATING', title: '依規則，自動排位。', rows: ['20:00'], cols: ['P1', 'P2', 'P3', 'P4', 'P5'], extra: '候補／報名',
      ops: [{ t: 0.8, r: 0, set: { 0: { n: '跑者', k: 'run' } } }, { t: 2.2, r: 0, wait: ['?小蛋糕 3.88', '?魚魚 3.82', '?貓咪 3.80', '?蛋糕 S6 3.85'] },
        { t: 6.0, r: 0, wait: [], set: { 1: { n: 'S6 蛋糕', k: 's6' } } }, { t: 6.6, r: 0, set: { 2: { n: '小蛋糕 3.88', k: 'push' } } }, { t: 7.2, r: 0, set: { 3: { n: '魚魚 3.82', k: 'push' } } }, { t: 7.8, r: 0, set: { 4: { n: '貓咪 3.80', k: 'push' } } }],
      caps: [[0.5, 5.2, '報班先是「待確認」，不佔座位、不會被提醒。'], [5.8, 6, '確認後：S6 一定坐 P2，其他人依倍率高低排進 P3～P5。'], [12, 5, '倍率先四捨五入到 0.02 的級距，相同時比報班先後；也可改成先報先上。']] },
    { type: 'board', dur: 16, kicker: 'WAITLIST', title: '滿了進候補，退出就遞補。', rows: ['21:00'], cols: ['P1', 'P2', 'P3', 'P4', 'P5'], extra: '候補',
      ops: [{ t: 0, r: 0, set: { 0: { n: '跑者', k: 'run' }, 1: { n: 'S6 蛋糕', k: 's6' }, 2: { n: '小蛋糕 3.88', k: 'push' }, 3: { n: '魚魚 3.82', k: 'push' }, 4: { n: '貓咪 3.80', k: 'push' } } },
        { t: 2.4, r: 0, wait: ['阿鈴 3.62', '小華 3.70'] }, { t: 4.0, r: 0, wait: ['小華 3.70', '阿鈴 3.62'], lock: true },
        { t: 8.0, r: 0, set: { 3: null } }, { t: 9.0, r: 0, set: { 3: { n: '小華 3.70', k: 'push' } }, wait: ['阿鈴 3.62'], lock: true }],
      caps: [[0.5, 3.6, '座位坐滿後，其他人依同樣的排序進候補。'], [4.2, 3.6, '坐滿時自動鎖班；有人退出會自動解鎖。'], [8, 7.5, '魚魚取消了：倍率最高的候補小華馬上遞補上去——依排序，不是依排隊先後。']] },
    { type: 'list', dur: 14, kicker: 'DEADLINE & LIMITS', title: '截止與報班限制。', cols: [460, 1120], rows: [['當天截止', '開跑前 1 小時；P2 已有人時提早到 2 小時。'], ['每時段最多幾人', '含候補。'], ['最多報幾天後', '成員可報的天數。'], ['每人每天／連續上限', '所有車合計，跨日也算。'], ['取消期限', '已排上的人在開跑前 N 小時內不能自己取消。']],
      caps: [[0.5, 13, '被擋下時，機器人會直接說原因，例如「已截止或無可報時段」。管理員與排班身份組不受這些限制。']] },
    { type: 'list', dur: 15, kicker: 'LOCKS', title: '四種鎖。', cols: [300, 600, 680], rows: [['種類', '來源', '成員自己取消'], ['手動鎖班', '`/班表鎖定`、網站鎖班', '不行'], ['時間鎖班', '每天定時自動鎖', '不行（管理員也要先解鎖）'], ['滿班自動鎖', 'P2～P5 坐滿', '可以，退出就解鎖遞補'], ['完全不鎖班', '設定開啟', '不受鎖限制']],
      caps: [[0.5, 14, '鎖定只擋新的報班和成員自己取消；管理員照樣可以換人、確認，候補也照常遞補。']] },
  ]],
  ['跑者與管理員', '開班、確認、調整', [
    { type: 'list', dur: 16, kicker: 'SETUP CHECKLIST', title: '建車檢查表。', cols: [300, 1280], rows: [['權限', '`/設定 排班身份組` 開放排班權'], ['跑隊資料', '`/系統 註冊跑隊`：期數、P1 名稱、倍率、綜合力'], ['車房頻道', '`/頻道 跑車頻道`：偵測房號，簽到需要它'], ['提醒頻道', '`/頻道 提醒頻道`，或 `/頻道 一鍵套用`'], ['班表看板', '`/頻道 班表看板`：自動更新的班表圖'], ['排班規則', '到網站「設定」調整排位、限制、鎖定與提醒']],
      caps: [[0.5, 15, '第一次開車照這張表設定一次，之後大部分都在網站「設定」調整。']] },
    { type: 'chat', dur: 14, kicker: 'OPEN A SHIFT', title: '開班，與取消開班。', body: '開班需要管理員或排班身份組，並會自動打開報班開關。',
      msgs: [U('菜根', 'bgn20-24', 1.0, { name: '菜根' }), B(2.8, { title: '🚗 已開班', fields: [['日期', '今天'], ['時段', '20–24'], ['報班', '已開放']] }), U('菜根', 'ccl23-24', 7.6, { name: '菜根' }), B(9.4, { title: '已取消開班', desc: '23–24 的 P2～P5、候補已清空並解除鎖定，已私訊通知受影響的推手。', color: '#ff9f0a' })],
      caps: [[0.6, 6.5, '`bgn20-24` 開班，也可以多段或接日期。'], [7.4, 6.5, '`ccl` 取消開班會清空該時段的人，並私訊通知被影響的推手。']] },
    { type: 'list', dur: 13, kicker: '/班表 確認', title: '確認排班的五種模式。', cols: [380, 1200], rows: [['面板 - 手動選擇', '選時段個別確認，或按全部確認、半自動'], ['全部 - 全自動確認', '當天待確認者全部確認，整天重排'], ['半自動', '全部確認後，只保留排進座位的人'], ['常設全自動-開', '開啟報班自動確認'], ['常設全自動-關', '恢復需人工確認']],
      caps: [[0.5, 12, '開了自動確認，任何管道的報班都立即確認並排位，滿了就進候補。']] },
    { type: 'chat', dur: 14, side: 'right', kicker: 'ADJUST', title: '換人與指定座位。', body: '限管理員與排班身份組，會私訊通知雙方。',
      msgs: [U('菜根', '20-23 小華->小明', 1.0, { name: '菜根' }), B(3.4, { title: '🔁 已換人', fields: [['時段', '20–23'], ['原成員', '小華'], ['新成員', '小明']] }), U('菜根', 'P3 小明 20-22 明天', 7.4, { name: '菜根' }), B(9.6, { title: '📌 已指定座位', fields: [['日期', '明天'], ['時段', '20–22'], ['座位', 'P3 · 小明']] })],
      caps: [[0.6, 6.5, '換人快捷：`20-23 小華->小明`；也可以用 `/班表 換人`。'], [7.4, 6.5, '`P3 小明 20-22 明天` 把人放進指定座位；改過的時段會標成「手動」。']] },
    { type: 'list', dur: 13, kicker: 'TIME LOCK', title: '時間鎖班。', cols: [420, 1160], rows: [['啟用自動鎖定', '預設關閉'], ['觸發時間', '預設 23:00'], ['鎖哪一天', '預設明天'], ['鎖定範圍', '預設 8-32（早上 8 點到隔天早上 8 點）'], ['缺額仍可報', '預設開啟：鎖後有空位照收']],
      caps: [[0.5, 12, '每天定時把隔天的班一次鎖上；個別時段要重開用 `/班表 缺額`。']] },
    { type: 'list', dur: 15, kicker: 'MODES', title: '車隊模式、跑者、多台車。', cols: [380, 1200], rows: [['車隊模式', '每個時段可以各自指定跑者：`/班表 跑者`'], ['跑者自行報跑', '登記過跑者倍率的人打 `r20-24` 自己開班'], ['已經有跑者時', '問我（預設）、同車、多開'], ['多台車', '`/設定 多車` 最多三台；報班加「2車」或在綁定頻道下指令']],
      caps: [[0.5, 14, '成員、倍率共用；班表、報班開關、鎖班與看板每台車分開。']] },
  ]],
  ['提醒與簽到', '不怕忘記上車', [
    { type: 'chat', dur: 16, kicker: 'REMINDER', title: '開跑前，自動提醒。', body: '預設開跑前 10 分鐘，@ 已排上 P2～P5 與 B1 的人；待確認與候補不會被 @。', channel: '排班提醒',
      msgs: [B(1.0, { title: '⏰ 20:00 班 · 10 分鐘後開跑', desc: '@小蛋糕 @魚魚 @貓咪 @蛋糕', fields: [['P1', '跑者'], ['P2', 'S6 蛋糕'], ['平均倍率', '3.84']] }, { time: '今天 19:50', buttons: ['*簽到'], press: 0, pressOk: 0, pressAt: 5.5 }), B(9.0, { title: '🛎️ 21:00 簽到', desc: '最近 5 分鐘在車房發過言的人自動算已簽到。', fields: [['已簽到', '3 / 4'], ['未簽到', '@貓咪']] }, { time: '今天 20:49' })],
      caps: [[0.6, 7.5, '提醒圖附「簽到」按鈕，按一下就完成。'], [8.4, 7.5, '每小時 49 分發簽到面板；開跑前 5 分與整點追 @ 未簽到的人，最多 3 次，仍未簽到就記鴿班。']] },
    { type: 'list', dur: 13, kicker: 'NOTIFICATIONS', title: '其他通知。', cols: [380, 1200], rows: [['每日公告', '11:30 早安提醒、23:30 明日公告'], ['班表異動', '被換人、取消開班時私訊通知'], ['個人', '`/每日班表訂閱`、`/通知設定`、`/班表匯出ics`'], ['招募', '`/公告 缺額招募` 掃描缺額並 @ 身分組']],
      caps: [[0.5, 12, '想每天收到自己的班表，用 `/每日班表訂閱`。']] },
  ]],
  ['班表圖片與試算表', '看得清楚，也能協作', [
    { type: 'chat', dur: 14, kicker: 'VIEW', title: '/班表 查看', body: '模式可選圖片、文字、Excel、美圖、美圖・清單風；快捷打「班表」「明天」就能看。',
      msgs: [U('小蛋糕', '班表', 1.0), B(2.6, { title: '📅 今天（私車）班表', desc: '20:00  跑者｜S6 蛋糕｜小蛋糕｜魚魚｜貓咪  3.84\n21:00  跑者｜S6 蛋糕｜小蛋糕｜小華｜貓咪  3.81\n22:00  跑者｜S6 蛋糕｜小蛋糕｜空｜空' }, { buttons: ['*推手報班', 'S6報班', '雙開', '三開', '重新整理', 'Excel'] })],
      caps: [[0.6, 7, '班表圖下面直接有報班按鈕，按了填時段就能報。'], [7.8, 6, '綁定看板頻道後，每次異動都會在幾秒內重繪同一張置頂圖，不洗頻道。']] },
    { type: 'flow', dur: 17, kicker: 'GOOGLE SHEETS', title: 'Google 試算表同步。', steps: [['確認服務帳號', '設定卡片會顯示信箱'], ['共用給機器人', '貼上信箱，權限選編輯者'], ['貼上網址', '一張表給一個車隊'], ['檢查連線', '確認讀寫正常'], ['選同步方向', '以機器人或試算表為準'], ['開啟自動同步', '預設每 60 秒一輪']],
      caps: [[0.5, 8, '在網站「設定 → Google 試算表同步」照步驟卡片做完六步。'], [8.8, 8, '試算表每天一個分頁；表上被改過的格子寫回機器人，Discord 剛報的班不會被舊表蓋掉。']] },
  ]],
  ['網頁排班', '不開 Discord，也能排班', [
    { type: 'clip', id: 'web-member' },
    { type: 'clip', id: 'web-admin' },
  ]],
  ['語音功能', '雙手在打歌，用說的', [
    { type: 'list', dur: 13, kicker: 'VOICE MODES', title: '三種互動模式。', cols: [300, 520, 760], rows: [['模式', '怎麼開始', '特性'], ['直接講（預設）', '直接說話', '每句都回'], ['對話模式', '喊「菜根」，說「掰掰」結束', '30 秒內免再喊'], ['即時對話', '`/語音 即時對話`', '延遲不到 1 秒，可以插話']],
      caps: [[0.5, 12, '先進語音頻道，打 `/語音 加入`；文字頻道出現你的字幕，就代表收到了。']] },
    { type: 'flow', dur: 15, kicker: 'PIPELINE', title: '一句話，六個步驟。', steps: [['收音', '解碼 48 kHz'], ['斷句', '停頓約 1 秒＝講完'], ['語音辨識', 'Gemini，備援 OpenAI'], ['自動校正', '對照表・術語・AI'], ['判斷意圖', '指令／查詢／閒聊'], ['語音回覆', '字幕＋朗讀']],
      caps: [[0.5, 14, '斷句與校正對辨識率影響最大：說完停一秒，一次一個人說。']] },
    { type: 'voice', dur: 15, kicker: 'RANKING ASSISTANT', title: '跑榜數字，直接問。', lines: [{ who: 'me', text: '樓下場均多少？差幾分？', t: 1.2 }, { who: 'bot', text: '樓下近一小時場均 2.31 萬，跟你差 18.6 萬分；照現在時速大約 3 小時會被追上。', t: 4.0 }],
      caps: [[0.5, 7, '問時速、周回、場均、樓上樓下、榜線或下小時誰上車，都會先抓即時資料再回答。'], [8, 6.5, '要問「我的」數字，先用 `/成員 綁定id` 綁定遊戲 ID。']] },
    { type: 'list', dur: 13, kicker: 'AUTO CORRECTION', title: '三層自動校正。', cols: [360, 1220], rows: [['常見聽錯', '報斑→報班、蔡根→菜根、常均→場均'], ['字母＋數字', '艾斯六→S6、屁二→P2、踢一百→T100'], ['AI 依名單', '成員名、車隊術語、「二十點」→「20點」'], ['自訂', '`/語音 校正詞` 新增聽成／應該是，或新增術語']],
      caps: [[0.5, 12, '有改動的字幕下面會標「已自動校正・原句」，方便核對。']] },
    { type: 'list', dur: 11, kicker: 'MUSIC', title: '也能點歌。', cols: [380, 1200], rows: [['`/語音 播放`', '網址或關鍵字點歌'], ['`/語音 跳過`、`/語音 暫停`', '下一首；暫停／繼續'], ['`/語音 音量`', '5～200%，建議不超過 100%'], ['`/語音 混音`', '有人說話時音樂壓低，不暫停']],
      caps: [[0.5, 10, '在播音樂時打 `/語音 離開`，機器人不會斷線。']] },
  ]],
  ['常見問題', '遇到狀況，先看這裡', [
    { type: 'list', dur: 22, kicker: 'FAQ', title: '常見問題。', cols: [560, 1020], rows: [['回「跑者尚未報跑」', '時段還沒開班，請先 `bgn20-24`'], ['回「報班未開放」', '請管理員 `/班表 開放`；多車各自獨立'], ['報班成功但班表沒我', '你在待確認或候補，用 `/我的 班表` 查'], ['回「已截止或無可報時段」', '已過截止或已鎖，請管理員代報或開缺額'], ['不能取消自己的班', '時段已鎖或已進入取消期限'], ['凌晨的班報錯日期', '分開寫 `h22-24` 與 `h00-02 明天`'], ['沒被提醒、沒有簽到面板', '只提醒已排上的人；簽到要設車房頻道']],
      caps: [[0.5, 21, '大部分的狀況，機器人的回覆都會直接寫出原因。']] },
    { type: 'list', dur: 18, kicker: 'CHEAT SHEET', title: '指令速查。', cols: [460, 1120], rows: [['`%名字 h3.88`', '登記倍率（s、d、r 另計）'], ['`h／s／d + 時段`', '報推手、S6、雙開班'], ['`x20-24`、`r20-24`', '取消；跑者自行報跑'], ['`/班表 查看`、`/我的 班表`', '看班表、看自己的班'], ['`bgn20-24`、`ccl20-24`', '［管］開班、取消開班'], ['`/班表 確認`、`/班表 換人`', '［管］確認、換人'], ['`/班表鎖定`、`/班表 缺額`', '［管］鎖班、開缺額']],
      caps: [[0.5, 17, '完整的說明書在網站「說明書 → 排班系統說明」，也可以下載 PDF。']] },
  ]],
];

// ---------- 組成時間軸 ----------
const scenes = [];
const caps = [];
const push = (s) => { scenes.push(s); };
push({ type: 'intro', dur: 4, small: '私車排班 · 語音 · 完整教學', brand: '菜根機器人' });
push({ type: 'hook', dur: 6, lines: ['一份班表。', 'Discord、網頁、試算表。', '同步。'] });
CH.forEach(([title, sub, list], i) => {
  push({ type: 'chapter', dur: 3, n: i + 1, total: CH.length, title, sub, kicker: `CHAPTER ${String(i + 1).padStart(2, '0')}` });
  for (const sc of list) push(sc);   // clip：實機錄影，不進舞台時間軸，之後插入
});
push({ type: 'outro', dur: 6, brand: '菜根機器人', line: '一份班表，三處同步。', cta: '開始排班', domain: 'project-sekai-center.com', iconStyle: 'mono' });
const clips = [];
let t = 0;
for (const s of scenes) { if (s.type === 'clip') { clips.push({ id: s.id, at: t }); continue; } s.start = t; if (s.caps) for (const [rt, d, text] of s.caps) caps.push({ t: t + rt, d, text }); t += s.dur; }
scenes.splice(0, scenes.length, ...scenes.filter((s) => s.type !== 'clip'));
const timeline = {
  width: 1920, height: 1080, fps: 30, bpm: 120, duration: t, dropAt: 999, outroAt: t - 6,
  palette: { accent: 'hsl(152 62% 52%)', accent2: 'hsl(190 80% 55%)', accent3: 'hsl(48 95% 58%)' },
  lang: 'zh-Hant', calm: true, scenes, captions: caps, cuts: scenes.map((s) => ({ t: s.start, type: s.type })),
};

module.exports = { timeline, clips };

if (require.main === module) {
  const J = path.join(ROOT, 'jobs', 'caigen');
  fs.mkdirSync(J, { recursive: true });
  console.log(`${(t / 60).toFixed(1)} 分鐘，${scenes.length} 個場景`);
  (async () => {
    if (process.argv[2] === 'chunk') {
      const [, , , from, to, out] = process.argv;
      await render({ timeline, assetsDir: J, outFile: out, from: +from, to: +to });
      return;
    }
    if (process.argv[2] === 'stills') {
      const times = (process.argv[3] || '').split(',').filter(Boolean).map(Number);
      const f = await stills({ timeline, assetsDir: J, times, outPattern: path.join(J, 'st_%t.jpg') });
      console.log(f.length); return;
    }
    // 配樂：網站原聲帶 BGM 交叉淡入串接
    const BGM = path.join(ROOT, 'jobs', 'tutorial-sekai', 'bgm');
    const dur = (f) => parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.toString());
    const tracks = fs.readdirSync(BGM).filter((f) => f.endsWith('.mp3')).sort((a, b) => parseInt(a) - parseInt(b)).map((f) => path.join(BGM, f));
    const XF = 3; let sum = 0; const list = [];
    while (sum < t + 5) for (const tr of tracks) { list.push(tr); sum += dur(tr) - XF; if (sum >= t + 5) break; }
    let fg = '', prev = '[0:a]';
    for (let i = 1; i < list.length; i++) { const o = i === list.length - 1 ? '[mix]' : `[a${i}]`; fg += `${prev}[${i}:a]acrossfade=d=${XF}:c1=tri:c2=tri${o};`; prev = o; }
    fg += `[mix]atrim=0:${t},volume=0.32,afade=t=in:d=1.5,afade=t=out:st=${t - 4}:d=4[out]`;
    const music = path.join(J, 'bgm.m4a');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...list.flatMap((x) => ['-i', x]), '-filter_complex', fg, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', music]);
    if (r.status !== 0) throw new Error(r.stderr.toString());
    // 舞台分段平行渲染（無聲），再把實機錄影插在對應位置，最後一起配樂
    const N = Math.max(1, parseInt(process.env.CHUNKS || '3', 10));
    const bounds = Array.from({ length: N + 1 }, (_, i) => Math.round((t * i / N) * 30) / 30);
    const parts = await Promise.all(bounds.slice(0, -1).map((f, i) => new Promise((res, rej) => {
      const out = path.join(J, `stage_${i}.mp4`);
      if (process.env.REUSE_STAGE && fs.existsSync(out)) return res(out);
      const p = require('child_process').spawn(process.execPath, [__filename, 'chunk', String(f), String(bounds[i + 1]), out], { stdio: ['ignore', 'ignore', 'inherit'] });
      p.on('close', (c) => (c === 0 ? res(out) : rej(new Error('chunk ' + i))));
    })));
    // 依插入點切舞台：stage 時間 → 片段
    const cutAt = [...new Set(clips.map((c) => c.at))];
    const stageAll = path.join(J, 'stage_all.mp4');
    fs.writeFileSync(path.join(J, 'stage_parts.txt'), parts.map((f) => `file '${f}'`).join('\n'));
    let rr = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(J, 'stage_parts.txt'), '-c', 'copy', stageAll]);
    if (rr.status !== 0) throw new Error(rr.stderr.toString());
    const seq = []; let pos = 0;
    cutAt.forEach((at, i) => {
      const f = path.join(J, `sp_${i}.mp4`);
      rr = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', stageAll, '-ss', String(pos), '-to', String(at), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-an', f]);
      if (rr.status !== 0) throw new Error(rr.stderr.toString());
      seq.push(f); for (const c of clips.filter((c) => c.at === at)) seq.push(path.join(J, 'web', c.id + '.mp4'));
      pos = at;
    });
    const tail = path.join(J, 'sp_tail.mp4');
    rr = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', stageAll, '-ss', String(pos), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-an', tail]);
    if (rr.status !== 0) throw new Error(rr.stderr.toString());
    seq.push(tail);
    fs.writeFileSync(path.join(J, 'seq.txt'), seq.map((f) => `file '${f}'`).join('\n'));
    const total = seq.reduce((a, f) => a + dur(f), 0);
    // 配樂重做成總長
    let fg2 = '', prev2 = '[0:a]'; const list2 = []; let sum2 = 0;
    while (sum2 < total + 5) for (const tr of tracks) { list2.push(tr); sum2 += dur(tr) - XF; if (sum2 >= total + 5) break; }
    for (let i = 1; i < list2.length; i++) { const o = i === list2.length - 1 ? '[mix]' : `[a${i}]`; fg2 += `${prev2}[${i}:a]acrossfade=d=${XF}:c1=tri:c2=tri${o};`; prev2 = o; }
    fg2 += `[mix]atrim=0:${total},volume=0.32,afade=t=in:d=1.5,afade=t=out:st=${total - 4}:d=4[out]`;
    rr = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...list2.flatMap((x) => ['-i', x]), '-filter_complex', fg2, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', music]);
    if (rr.status !== 0) throw new Error(rr.stderr.toString());
    rr = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(J, 'seq.txt'), '-i', music, '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(J, 'caigen-tutorial.mp4')]);
    if (rr.status !== 0) throw new Error(rr.stderr.toString());
    console.log(`總長 ${(total / 60).toFixed(1)} 分`);
    console.log('\nDONE');
  })().catch((e) => { console.error(e); process.exit(1); });
}

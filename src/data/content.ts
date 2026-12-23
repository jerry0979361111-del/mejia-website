// 首頁其餘區塊的內容：購房步驟、團隊、文章、AI 顧問問答。

import { cityList, cityCountZh } from './cities';

export const steps: { no: string; sub: string; title: string; body: string; link?: string; detail?: string }[] = [
  { no: '簽訂購屋意向書', sub: 'EOI', title: '簽訂購屋意向書（EOI）', body: '選定建案與戶別後簽署意向書並支付小額保留金，開發商會先為你保留這一戶。',
    detail: `<div class="pd-box"><p>正式提交 EOI 需要買家以下資訊：</p><ul><li>護照全名（英文）</li><li>聯絡地址（英文）</li><li>聯絡手機</li><li>聯絡信箱</li><li>喜歡的房號，至少 2 個</li><li>護照截圖</li><li>EOI 保留金匯款截圖</li></ul></div>
<figure class="pd-img"><img src="/img/process/eoi-1.webp" alt="購買意向書 EOI 第一頁" width="1092" height="1540" loading="lazy"></figure>
<figure class="pd-img"><img src="/img/process/eoi-2.webp" alt="購買意向書 EOI 第二頁" width="1092" height="1542" loading="lazy"></figure>` },
  { no: '開發商寄出合同', sub: 'Contract Issued', title: '開發商寄出合同', body: '開發商律師寄出正式買賣電子合同到買家信箱，美家協助安排你的澳洲律師審閱條款。',
    detail: `<p class="pd-strong">澳洲美家將錄音、錄影留底。目前台、澳只有我們這樣做。</p>
<figure class="pd-img pd-small"><img src="/img/process/contract-video.webp" alt="視訊說明合同並錄影留存" width="710" height="742" loading="lazy"></figure>` },
  { no: '簽訂買賣合同', sub: 'Exchange', title: '簽訂買賣合同', body: '確認條款無誤後雙方簽署，合同正式生效。海外買家若需取得 FIRB 許可，合同須在簽署時就寫明以取得許可或豁免證書為條件。',
    detail: `<h4>冷靜期 Cooling-off Period</h4><p>買方於法定冷靜期內可取消買賣契約，但須依規定支付解約費。</p><ul><li>維州：3 工作天｜0.2%</li><li>新州：5 工作天｜0.25%</li><li>昆州：5 工作天｜0.25%</li></ul>
<figure class="pd-img"><img src="/img/process/cooling-off-vic.webp" alt="維州買賣合同 Contract of sale of land 冷靜期說明" width="1200" height="965" loading="lazy"></figure>` },
  { no: '申請 FIRB', sub: 'Government Approval', title: '申請 FIRB', body: '海外買家須向澳洲外國投資審查委員會（FIRB）申請購屋許可，由美家與律師協助送件。',
    detail: `<p>申請 FIRB 前可先下載 <strong>myID</strong> 數位身分驗證 App；律師代辦時，依官方指示透過手機完成 4 位數驗證碼確認。</p>
<figure class="pd-img"><img src="/img/process/myid-zh.webp" alt="myID 繁體中文說明" width="1200" height="1735" loading="lazy"></figure>` },
  { no: 'AML 資金來源聲明', sub: 'Source of Funds Declaration', title: 'AML 資金來源聲明', body: 'AML 資金來源聲明（Source of Funds Declaration）是由買家或付款人簽署的正式書面文件，用來向受監管機構說明購屋款項的具體來源管道、合法性，並承諾資金不涉及洗錢或非法活動。',
    detail: `<p class="pd-links"><a class="btn btn-gold" href="/process/aml/">閱讀：澳洲房產 AML 資金來源聲明 <span class="arrow">→</span></a> <a class="btn btn-ghost-light" href="/files/mejia-aml-source-of-funds.pdf" target="_blank" rel="noopener" download>下載 PDF</a></p>` },
  { no: '交付頭期款', sub: '10–20%', title: '交付頭期款（10–20%）', body: '款項存入律師信託帳戶保管，直到交屋才會撥付給開發商。',
    detail: `<ul><li><span class="pd-pct">10%</span> → 律師信託專戶</li><li><span class="pd-pct">90%</span> → 買家信託專戶［買家律師名下］</li><li>律師信託帳戶受到銀行法、律師法、公立第三方機構監管。</li></ul>` },
  { no: '繳納印花稅', sub: 'Stamp Duty', title: '繳納印花稅（Stamp Duty）', body: '印花稅是買房時的一次性費用，金額依房產價值、所在州或領地、買家身分及購屋用途而定。律師會協助你確認金額與繳納期限；海外買家另需繳納附加印花稅，可先用「美家｜海外買家印花稅試算」初算。', link: '/calculator/#cost',
    detail: `<ul><li><strong>維州：</strong>交屋時繳稅；交屋前取得澳洲公民或 PR 身分，可能免海外買家附加稅。</li><li><strong>昆州：</strong>簽約後須依規定申報、繳稅；海外買家身分原則以簽約時認定。</li><li><strong>新州：</strong>通常簽約後 3 個月內繳稅；交屋前身分改變，符合條件可申請附加稅退還。</li></ul><p class="pd-note">以上為一般住宅購買原則，實際依契約、身分條件及各州稅務規定為準。資料更新｜2026 年 12 月</p>` },
  { no: '驗房、交房＆尾款', sub: 'Inspection · Settlement · Balance Payment', title: '驗房、交房與尾款', body: '建案完工前開發商會發出通知，這時開始辦理貸款與驗屋。完成驗屋與貸款撥款，取得鑰匙。未來出租出售事宜，美家管理團隊將為您服務。',
    detail: `<h4>驗屋與瑕疵修繕</h4><ul><li>台灣：原則上先驗屋、完成約定瑕疵修繕，再正式交屋。</li><li>澳洲：交屋前安排驗屋，交屋後仍可依契約及法定保固要求修繕瑕疵。</li><li>一般常見約 3 個月瑕疵擔保責任。</li><li>部分建案設有 3–12 個月瑕疵修繕期，實際依契約及各州法規為準。</li></ul>
<h4>交屋後的代租代管</h4><ul><li>管理費：約租金的 6.6%（含 0.6% GST 消費稅）</li><li>招租服務費：約 2 週租金</li><li>收支明細：每月提供對帳單，列明租金收入及各項支出</li><li>租金撥款：扣除管理費及相關費用後，將剩餘租金匯入屋主指定帳戶</li></ul>` },
];

// 美家的四個服務特色（首頁 Why Mejia 與 /about/ 共用）
export const features = [
  { icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', title: '台澳雙團隊，零時差', text: '台北與昆士蘭同步服務，問題當天回覆，不用熬夜等消息。' },
  { icon: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/>', title: '持牌專業團隊', text: '即時掌握市場第一手資訊，與開發商直接對接。' },
  { icon: '<path d="M4 7h16M4 12h16M4 17h10"/>', title: '貸款、法務、稅務一站整合', text: 'FIRB 申請、律師、貸款經紀、會計師，都由美家協調安排。' },
  { icon: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9z"/>', title: '交屋後代租代管', text: '找房客、收租、維修、報稅，人在台灣也能安心持有。' },
];

// 團隊資料已移到 team.ts
export { team } from './team';

export const news = {
  feature: {
    tag: '澳洲買家指南', img: '/img/news-1.webp',
    title: '雪梨內西區學區房 200 萬以下完整購屋指南',
    excerpt: '從學區劃分、通勤動線到各區行情，一篇整理內西區值得關注的選擇。',
  },
  list: [
    { tag: '建案動態', img: '/img/news-2.webp', title: 'The Queensbridge Building 正式封頂，澳洲回流置業新里程碑' },
    { tag: '市場觀點', img: '/img/news-3.webp', title: '昆士蘭 70% 專家力推！錯過 2025 黃金期再等何時' },
    { tag: '海外置業', img: '/img/news-4.webp', title: '澳洲高淨值華人安全資產保障房地產：財富保護的新里程碑' },
  ],
};

export const chatAnswers: { q: string; key: string; a: string }[] = [
  { key: 'flow', q: '買房流程怎麼走？', a: '澳洲買新成屋大致是八個步驟：\n1. 簽意向書（EOI）\n2. 開發商寄出合同\n3. 簽訂買賣合同\n4. 申請 FIRB\n5. AML 資金來源聲明\n6. 付頭期款 10–20%\n7. 繳納印花稅（Stamp Duty）\n8. 驗房、交房與尾款\n\n每一步美家都會有專人帶你完成。' },
  { key: 'city', q: '你們服務哪些城市？', a: `我們服務${cityList}${cityCountZh}座城市，台北和昆士蘭都有團隊。` },
  { key: 'pay', q: '頭期款要準備多少？', a: '一般簽約後需準備總價 10–20% 的頭期款，存入律師信託帳戶；交屋時再付其餘 80–90%（可搭配貸款）。\n\n可以用頁面上的「房貸月付試算」先抓個大概。' },
  { key: 'human', q: '我想找真人顧問', a: '沒問題，請在下方表單留下聯絡方式，顧問會在一個工作天內與你聯繫。\n台北辦公室：+886 2 2932 1111' },
];

// 常見問題（/faq/）。內容為初稿，上線前請顧問與律師確認。
export const faqDraft = true;
export const faqs: { group: string; items: { q: string; a: string }[] }[] = [
  {
    group: '購買資格與 FIRB',
    items: [
      { q: '台灣人可以在澳洲買房嗎？', a: '可以。非澳洲公民或永久居民屬於「海外買家」，購買前須向澳洲外國投資審查委員會（FIRB）申請許可。海外買家一般可購買新建成屋與預售屋，美家主推的建案都屬於這一類。' },
      { q: '海外買家可以買中古屋嗎？', a: '澳洲政府自 2025 年 4 月 1 日起暫停外國人士購買中古住宅。依澳洲政府已公布的政策，這項限制擬延長至 2029 年 6 月 30 日，僅有少數例外；請勿將原訂的 2027 年 3 月 31 日視為確定解禁日。個別購買資格及簽約要求，請以澳洲稅務局最新指引為準，並於簽約前向澳洲律師確認。' },
      { q: 'FIRB 申請要多久、費用多少？', a: 'FIRB 申請費依房價級距計算，每年調整；審核時間通常需要數週。美家會在簽約前協助你與律師準備文件並送件，申請費以 FIRB 官網當期公告為準。' },
    ],
  },
  {
    group: '費用與付款',
    items: [
      { q: '頭期款要準備多少？', a: '一般簽約後需支付總價 10–20% 的頭期款，存入律師信託帳戶保管；交屋時再支付其餘 80–90%，可搭配貸款。' },
      { q: '除了房價，還有哪些費用？', a: '主要有印花稅、海外買家附加印花稅、FIRB 申請費、律師費與貸款相關費用。交屋後每年還有地方政府費（Council rates）、水費、管委會費（公寓）與土地稅。可以用「試算工具」頁的交易成本試算先抓個大概。' },
      { q: '海外買家附加印花稅是多少？', a: '依州而定：新州 9%、維州 8%、昆州 8%，以房價計算，加在一般印花稅之外。部分預售或首購優惠不適用海外買家，實際以各州稅務局與律師核算為準。' },
    ],
  },
  {
    group: '貸款',
    items: [
      { q: '人在台灣可以申請澳洲房貸嗎？', a: '部分澳洲銀行與貸款機構接受海外買家申請，但成數通常較低、利率較高，審核也會看海外收入證明。美家會轉介合作的貸款經紀，依你的條件比較方案。' },
      { q: '預售屋什麼時候要辦貸款？', a: '預售屋在簽約時只付頭期款，貸款是在完工前收到驗屋通知時才正式申請。簽約前建議先做一次貸款預評估，確認交屋時有足夠的資金與貸款額度。' },
    ],
  },
  {
    group: '交屋後',
    items: [
      { q: '人不在澳洲，房子要怎麼管理？', a: '美家提供代租代管服務：找房客、簽約、收租、處理維修與每年報表，人在台灣也能安心持有。' },
      { q: '租金收入要在澳洲報稅嗎？', a: '要。澳洲房產的租金收入須向澳洲稅務局申報，可扣除貸款利息、管理費、折舊等支出。美家可轉介熟悉海外屋主的會計師。' },
    ],
  },
];

// 服務頁（/services/...）。內容為初稿，上線前請確認實際服務範圍與收費。
export const services = {
  leasing: {
    title: '代租代管',
    eyebrow: 'Property Management',
    lead: '交屋後的出租與管理交給美家，人在台灣也能安心持有澳洲房產。',
    items: [
      { title: '招租與篩選房客', text: '刊登租屋廣告、安排看房，審核房客的收入、租屋紀錄與推薦人。' },
      { title: '租約與押金', text: '依各州法規簽訂租約，押金存入州政府指定的押金管理機構。' },
      { title: '收租與帳務', text: '按期收租、追蹤欠租，每月提供收支明細，年底提供報稅用年度報表。' },
      { title: '維修與定期檢查', text: '安排合格技師處理維修，定期房屋檢查並附照片回報。' },
      { title: '中文即時溝通', text: '台灣、澳洲二地團隊用中文回報，重要事項先取得你的同意再處理。' },
    ],
  },
  valuation: {
    title: '免費房產估價',
    eyebrow: 'Free Appraisal',
    lead: '想知道手上的澳洲房產現在值多少、可以租多少？留下物件資訊，顧問會提供免費的市場估價與租金評估。',
    items: [
      { title: '出售估價', text: '參考同區近期成交與在售物件，評估合理的售價區間與出售時機。' },
      { title: '租金評估', text: '依同區租金行情與物件條件，建議租金與出租策略。' },
      { title: '持有建議', text: '綜合市場走勢、貸款與稅務，評估繼續持有、出租或出售哪個比較適合你。' },
    ],
  },
};

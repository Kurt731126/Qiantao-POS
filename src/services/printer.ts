/**
 * printer.ts — Star TSP654 WebPRNT 列印服務
 *
 * 透過 HTTP POST 發送 Star WebPRNT XML 格式的列印指令到出單機。
 * 支援：廚房主餐單、飲料冰品單、結帳收據、測試頁、開錢箱。
 */

/* ─── 資料型別 ─────────────────────────────────────── */

export interface PrintItem {
  name: string;
  quantity: number;
  price: number;
  notes?: string;
}

export interface KitchenOrderData {
  title: string;             // 「廚房單」或「飲料冰品單」
  date: string;
  time: string;
  seqNo: string;
  tableInfo: string;         // 桌號 或 "外帶"
  items: PrintItem[];
}

export interface ReceiptData {
  date: string;
  time: string;
  seqNo: string;
  tableInfo: string;
  customerName: string;
  items: PrintItem[];
  totalAmount: number;
  paymentMethod: string;
  receivedAmount?: number;
  changeAmount?: number;
}

/* ─── XML 建構輔助 ──────────────────────────────────── */

const LINE_WIDTH = 32; // TSP654 預設 32 字元（中文約 16 字）

/** 重複字元 */
const repeat = (ch: string, n: number) => ch.repeat(Math.max(0, n));

/** 左右對齊文字 */
const leftRight = (left: string, right: string, width = LINE_WIDTH) => {
  // 中文字佔 2 格，英文/數字佔 1 格
  const leftLen = [...left].reduce((s, c) => s + (c.charCodeAt(0) > 127 ? 2 : 1), 0);
  const rightLen = [...right].reduce((s, c) => s + (c.charCodeAt(0) > 127 ? 2 : 1), 0);
  const gap = Math.max(1, width - leftLen - rightLen);
  return left + repeat(' ', gap) + right;
};

/** 將文字轉為 XML 安全字元 */
const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * 組合 Star WebPRNT XML 封包
 * @param lines - 要列印的內容行
 * @param options - 選項
 */
function buildWebPRNTXml(lines: string[], options?: { cut?: boolean; openDrawer?: boolean }): string {
  const cut = options?.cut ?? true;
  const openDrawer = options?.openDrawer ?? false;

  let body = '';

  // 設定中文編碼（Big5 → code page 950）
  body += '<text lang="zh-Hant" />';

  lines.forEach(line => {
    body += `<text>${escapeXml(line)}&#10;</text>`;
  });

  if (cut) {
    body += '<feed line="4" />';
    body += '<cut type="partial" />';
  }

  if (openDrawer) {
    body += '<drawer channel="1" on="200" off="200" />';
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<StarWebPrint xmlns="http://www.star-m.jp" xmlns:i="http://www.star-m.jp/StarWebPRNT">
<SetRequest>
${body}
</SetRequest>
</StarWebPrint>`;
}

/**
 * 發送 WebPRNT 請求到出單機
 */
async function sendToPrinter(ip: string, xml: string): Promise<boolean> {
  const url = `http://${ip}/StarWebPRNT/SendMessage`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
      body: xml,
      // Star WebPRNT 通常支援 CORS，但保險起見加上 signal timeout
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch (err) {
    console.warn('[Printer] 發送失敗:', err);
    return false;
  }
}

/* ─── 公開 API ──────────────────────────────────────── */

/** 測試連線 */
export async function testConnection(ip: string): Promise<boolean> {
  // 發送一個空請求看看有沒有回應
  const xml = buildWebPRNTXml(['--- 測試連線 ---', `IP: ${ip}`, '連線成功！'], { cut: true });
  return sendToPrinter(ip, xml);
}

/** 列印測試頁 */
export async function printTestPage(ip: string): Promise<boolean> {
  const now = new Date();
  const lines = [
    repeat('=', LINE_WIDTH),
    '     【 作 伙 來 P O S 】',
    '        列印測試頁',
    repeat('=', LINE_WIDTH),
    `日期：${now.toLocaleDateString('zh-TW')}`,
    `時間：${now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}`,
    repeat('-', LINE_WIDTH),
    '✓ 出單機連線正常',
    '✓ 中文列印正常',
    '✓ 切紙功能正常',
    repeat('=', LINE_WIDTH),
  ];
  return sendToPrinter(ip, buildWebPRNTXml(lines, { cut: true }));
}

/** 列印廚房單 / 飲料冰品單 */
export async function printKitchenOrder(ip: string, data: KitchenOrderData): Promise<boolean> {
  const lines: string[] = [
    repeat('=', LINE_WIDTH),
    `     【 ${data.title} 】`,
    repeat('=', LINE_WIDTH),
    leftRight(`日期：${data.date}`, `時間：${data.time}`),
    leftRight(`番號：#${data.seqNo}`, `桌號：${data.tableInfo}`),
    repeat('-', LINE_WIDTH),
    leftRight('品項', '數量'),
    repeat('-', LINE_WIDTH),
  ];

  data.items.forEach(item => {
    lines.push(leftRight(item.name, `x${item.quantity}`));
    if (item.notes) {
      lines.push(`  → ${item.notes}`);
    }
  });

  lines.push(repeat('=', LINE_WIDTH));

  return sendToPrinter(ip, buildWebPRNTXml(lines, { cut: true }));
}

/** 列印結帳收據 */
export async function printReceipt(ip: string, data: ReceiptData): Promise<boolean> {
  const paymentLabels: Record<string, string> = {
    cash: '現金',
    card: '信用卡',
    mobile: '行動支付',
  };

  const lines: string[] = [
    repeat('=', LINE_WIDTH),
    '        作 伙 來',
    '       複合式餐館',
    repeat('=', LINE_WIDTH),
    leftRight(`日期：${data.date}`, `時間：${data.time}`),
    `番號：#${data.seqNo}`,
    `桌號：${data.tableInfo}`,
    `顧客：${data.customerName}`,
    repeat('-', LINE_WIDTH),
    leftRight('品項', '小計'),
    repeat('-', LINE_WIDTH),
  ];

  data.items.forEach(item => {
    lines.push(leftRight(`${item.name} x${item.quantity}`, `$${item.price * item.quantity}`));
    if (item.notes) {
      lines.push(`  → ${item.notes}`);
    }
  });

  lines.push(repeat('-', LINE_WIDTH));
  lines.push(leftRight('合計：', `$${data.totalAmount}`));
  lines.push(`付款方式：${paymentLabels[data.paymentMethod] || data.paymentMethod}`);

  if (data.paymentMethod === 'cash' && data.receivedAmount != null) {
    lines.push(leftRight('實收：', `$${data.receivedAmount}`));
    lines.push(leftRight('找零：', `$${data.changeAmount ?? 0}`));
  }

  lines.push(repeat('=', LINE_WIDTH));
  lines.push('        謝謝光臨！');
  lines.push(repeat('=', LINE_WIDTH));

  return sendToPrinter(ip, buildWebPRNTXml(lines, { cut: true }));
}

/** 開錢箱 */
export async function openCashDrawer(ip: string): Promise<boolean> {
  const xml = buildWebPRNTXml([], { cut: false, openDrawer: true });
  return sendToPrinter(ip, xml);
}

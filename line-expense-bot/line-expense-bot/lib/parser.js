// lib/parser.js
// แปลงข้อความแชทที่ผู้ใช้พิมพ์ ให้เป็นคำสั่ง (command) ที่ระบบเข้าใจ

const { DEFAULT_CATEGORIES } = require('./store');

const MONTH_NAMES_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

function isNumber(token) {
  return /^\d+(\.\d+)?$/.test(token);
}

/**
 * แปลงข้อความเป็น { type: 'add' | 'summary' | 'analyze' | 'undo' | 'categories' | 'help' | 'unknown', ... }
 */
function parseMessage(text) {
  const raw = text.trim();
  const tokens = raw.split(/\s+/);
  const first = tokens[0];

  // คำสั่งสรุป
  if (first === 'สรุป' || first === 'สรุปเดือนนี้') {
    return parseSummaryCommand(tokens);
  }

  // คำสั่งให้ AI วิเคราะห์
  if (first === 'วิเคราะห์' || raw === 'analyze') {
    return { type: 'analyze' };
  }

  // ลบรายการล่าสุด
  if (raw === 'ลบล่าสุด' || raw === 'ลบ') {
    return { type: 'undo' };
  }

  // แสดงหมวดหมู่
  if (raw === 'หมวดหมู่' || raw === 'หมวด') {
    return { type: 'categories' };
  }

  // ช่วยเหลือ
  if (raw === 'ช่วยเหลือ' || raw.toLowerCase() === 'help' || raw === 'เมนู') {
    return { type: 'help' };
  }

  // รับเงิน: "รับ 15000 เงินเดือน" หรือ "+15000 เงินเดือน"
  if (first === 'รับ' || first.startsWith('+')) {
    const amountToken = first.startsWith('+') ? first.slice(1) : tokens[1];
    const noteTokens = first.startsWith('+') ? tokens.slice(1) : tokens.slice(2);
    if (isNumber(amountToken)) {
      return {
        type: 'add',
        entry: {
          type: 'income',
          amount: parseFloat(amountToken),
          category: 'รายรับ',
          note: noteTokens.join(' ')
        }
      };
    }
  }

  // จ่ายเงิน: "จ่าย 150 ค่ากิน ข้าวเที่ยง" หรือ "-150 ค่ากิน"
  if (first === 'จ่าย' || first.startsWith('-')) {
    const amountToken = first.startsWith('-') ? first.slice(1) : tokens[1];
    const rest = first.startsWith('-') ? tokens.slice(1) : tokens.slice(2);
    if (isNumber(amountToken)) {
      const category = rest[0] || 'อื่นๆ';
      const note = rest.slice(1).join(' ');
      return {
        type: 'add',
        entry: { type: 'expense', amount: parseFloat(amountToken), category, note }
      };
    }
  }

  // รูปแบบย่อ: "ค่ากิน 150 ข้าวเที่ยง" (หมวดหมู่ขึ้นก่อน แล้วตามด้วยจำนวนเงิน)
  if (tokens.length >= 2 && isNumber(tokens[1])) {
    const category = tokens[0];
    const note = tokens.slice(2).join(' ');
    return {
      type: 'add',
      entry: { type: 'expense', amount: parseFloat(tokens[1]), category, note }
    };
  }

  return { type: 'unknown' };
}

function parseSummaryCommand(tokens) {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;

  const arg = tokens.slice(1).join(' ').trim();

  if (arg === 'เดือนที่แล้ว') {
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  } else if (/^\d{1,2}\/\d{4}$/.test(arg)) {
    const [m, y] = arg.split('/');
    month = parseInt(m, 10);
    year = parseInt(y, 10);
  }

  return { type: 'summary', year, month };
}

module.exports = { parseMessage, MONTH_NAMES_TH, DEFAULT_CATEGORIES };

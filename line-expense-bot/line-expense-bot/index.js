// index.js
// เซิร์ฟเวอร์หลักของ LINE bot บันทึกรายรับ-รายจ่าย

require('dotenv').config();
const express = require('express');
const line = require('@line/bot-sdk');

const store = require('./lib/store');
const { parseMessage, MONTH_NAMES_TH, DEFAULT_CATEGORIES } = require('./lib/parser');
const { buildSummary, formatBaht } = require('./lib/summary');
const { analyzeSpending } = require('./lib/analyze');

const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET
};

const app = express();
const client = new line.Client(config);

const HELP_TEXT =
  'วิธีใช้งาน 📒\n\n' +
  '➕ บันทึกรายจ่าย:\n' +
  '  จ่าย 150 ค่ากิน ข้าวเที่ยง\n' +
  '  หรือพิมพ์สั้นๆ: ค่ากิน 150 ข้าวเที่ยง\n\n' +
  '➕ บันทึกรายรับ:\n' +
  '  รับ 15000 เงินเดือน\n\n' +
  '📊 ดูสรุป:\n' +
  '  สรุป            (เดือนนี้)\n' +
  '  สรุป เดือนที่แล้ว\n' +
  '  สรุป 7/2026     (เดือน/ปี ค.ศ.)\n\n' +
  '🤖 ให้ AI วิเคราะห์เดือนนี้:\n' +
  '  วิเคราะห์\n\n' +
  '↩️ ลบรายการล่าสุด:\n' +
  '  ลบล่าสุด\n\n' +
  '📁 ดูหมวดหมู่ทั้งหมด:\n' +
  '  หมวดหมู่';

app.get('/', (req, res) => {
  res.send('LINE expense bot กำลังทำงานอยู่ ✅');
});

app.post('/webhook', line.middleware(config), async (req, res) => {
  try {
    const events = req.body.events || [];
    await Promise.all(events.map(handleEvent));
    res.status(200).end();
  } catch (err) {
    console.error(err);
    res.status(500).end();
  }
});

async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') {
    return null;
  }

  const userId = event.source.userId;
  const text = event.message.text;
  const command = parseMessage(text);

  let replyText;

  switch (command.type) {
    case 'add': {
      const record = store.addTransaction(userId, command.entry);
      const label = record.type === 'income' ? 'รายรับ' : 'รายจ่าย';
      replyText =
        `✅ บันทึก${label}แล้ว\n` +
        `จำนวน: ${formatBaht(record.amount)} บาท\n` +
        (record.type === 'expense' ? `หมวด: ${record.category}\n` : '') +
        (record.note ? `หมายเหตุ: ${record.note}` : '');
      break;
    }

    case 'summary': {
      const txs = store.getMonthTransactions(userId, command.year, command.month);
      const { text: summaryText } = buildSummary(txs, command.year, command.month);
      replyText = summaryText;
      break;
    }

    case 'analyze': {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const txs = store.getMonthTransactions(userId, year, month);
      if (txs.length === 0) {
        replyText = 'ยังไม่มีรายการในเดือนนี้ ลองบันทึกรายรับ-รายจ่ายก่อนนะ';
        break;
      }
      const summaryData = buildSummary(txs, year, month);
      replyText = await analyzeSpending(summaryData, MONTH_NAMES_TH[month - 1]);
      break;
    }

    case 'undo': {
      const removed = store.deleteLast(userId);
      replyText = removed
        ? `🗑️ ลบรายการล่าสุดแล้ว (${removed.type === 'income' ? 'รายรับ' : 'รายจ่าย'} ${formatBaht(removed.amount)} บาท)`
        : 'ไม่มีรายการให้ลบ';
      break;
    }

    case 'categories': {
      const cats = store.getAllCategories(userId);
      replyText = `หมวดหมู่ที่มี:\n${cats.map((c) => `• ${c}`).join('\n')}\n\nพิมพ์ชื่อหมวดใหม่ตอนบันทึกรายจ่ายได้เลย ระบบจะจำไว้ให้อัตโนมัติ`;
      break;
    }

    case 'help': {
      replyText = HELP_TEXT;
      break;
    }

    default: {
      replyText =
        'ไม่เข้าใจคำสั่งนี้ 🤔\nพิมพ์ "ช่วยเหลือ" เพื่อดูวิธีใช้งานทั้งหมด';
    }
  }

  return client.replyMessage(event.replyToken, { type: 'text', text: replyText });
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`LINE expense bot listening on port ${PORT}`);
});

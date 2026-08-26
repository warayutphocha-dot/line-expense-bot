// lib/summary.js
// สร้างข้อความสรุปรายรับ-รายจ่ายของเดือนที่เลือก

const { MONTH_NAMES_TH } = require('./parser');

function formatBaht(n) {
  return n.toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function buildSummary(transactions, year, month) {
  const income = transactions.filter((t) => t.type === 'income');
  const expense = transactions.filter((t) => t.type === 'expense');

  const totalIncome = income.reduce((s, t) => s + t.amount, 0);
  const totalExpense = expense.reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const byCategory = {};
  for (const t of expense) {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
  }
  const sortedCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  let text = `สรุปรายรับ-รายจ่าย เดือน${MONTH_NAMES_TH[month - 1]} ${year + 543}\n`;
  text += `------------------------\n`;
  text += `รายรับรวม: ${formatBaht(totalIncome)} บาท\n`;
  text += `รายจ่ายรวม: ${formatBaht(totalExpense)} บาท\n`;
  text += `คงเหลือ: ${formatBaht(balance)} บาท\n`;

  if (sortedCategories.length > 0) {
    text += `\nรายจ่ายแยกตามหมวด:\n`;
    for (const [cat, amt] of sortedCategories) {
      const pct = totalExpense > 0 ? ((amt / totalExpense) * 100).toFixed(0) : 0;
      text += `• ${cat}: ${formatBaht(amt)} บาท (${pct}%)\n`;
    }
  } else {
    text += `\nยังไม่มีรายการรายจ่ายในเดือนนี้`;
  }

  return { text, totalIncome, totalExpense, balance, byCategory: sortedCategories };
}

module.exports = { buildSummary, formatBaht };

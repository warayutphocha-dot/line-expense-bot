// lib/store.js
// เก็บข้อมูลรายรับ-รายจ่ายแยกตามผู้ใช้ (userId ของ LINE) เป็นไฟล์ JSON ต่อคน
// ง่าย ไม่ต้องตั้งฐานข้อมูลเพิ่ม เหมาะกับผู้ใช้จำนวนไม่มาก

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_CATEGORIES = [
  'ค่าเดินทาง',
  'ค่าห้อง',
  'ค่าน้ำ',
  'ค่าไฟ',
  'ค่ากิน',
  'ค่าของใช้',
  'ค่าซื้อของ',
  'ค่าน้ำมัน',
  'ค่ารถ'
];

function fileFor(userId) {
  return path.join(DATA_DIR, `${userId}.json`);
}

function load(userId) {
  const file = fileFor(userId);
  if (!fs.existsSync(file)) {
    return { transactions: [], customCategories: [] };
  }
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('อ่านไฟล์ข้อมูลผิดพลาด', err);
    return { transactions: [], customCategories: [] };
  }
}

function save(userId, data) {
  fs.writeFileSync(fileFor(userId), JSON.stringify(data, null, 2), 'utf8');
}

/**
 * เพิ่มรายการ
 * @param {string} userId
 * @param {{type: 'income'|'expense', amount: number, category: string, note: string}} entry
 */
function addTransaction(userId, entry) {
  const data = load(userId);
  const record = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    type: entry.type,
    amount: entry.amount,
    category: entry.category || (entry.type === 'income' ? 'รายรับ' : 'อื่นๆ'),
    note: entry.note || '',
    date: new Date().toISOString()
  };
  data.transactions.push(record);

  if (
    entry.type === 'expense' &&
    entry.category &&
    !DEFAULT_CATEGORIES.includes(entry.category) &&
    !data.customCategories.includes(entry.category)
  ) {
    data.customCategories.push(entry.category);
  }

  save(userId, data);
  return record;
}

function deleteLast(userId) {
  const data = load(userId);
  if (data.transactions.length === 0) return null;
  const removed = data.transactions.pop();
  save(userId, data);
  return removed;
}

/**
 * ดึงรายการของเดือนที่ระบุ (ค่าเริ่มต้นคือเดือนปัจจุบัน)
 * @param {string} userId
 * @param {number} year  ค.ศ.
 * @param {number} month 1-12
 */
function getMonthTransactions(userId, year, month) {
  const data = load(userId);
  return data.transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getFullYear() === year && d.getMonth() + 1 === month;
  });
}

function getAllCategories(userId) {
  const data = load(userId);
  return [...DEFAULT_CATEGORIES, ...data.customCategories];
}

module.exports = {
  DEFAULT_CATEGORIES,
  addTransaction,
  deleteLast,
  getMonthTransactions,
  getAllCategories
};

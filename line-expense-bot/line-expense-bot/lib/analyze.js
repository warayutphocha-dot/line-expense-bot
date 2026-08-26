// lib/analyze.js
// ส่งข้อมูลสรุปรายรับ-รายจ่ายให้ Claude ช่วยวิเคราะห์และให้คำแนะนำ

async function analyzeSpending(summaryData, monthLabel) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return 'ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY บนเซิร์ฟเวอร์ จึงยังใช้ฟีเจอร์วิเคราะห์ไม่ได้';
  }

  const { totalIncome, totalExpense, balance, byCategory } = summaryData;

  const categoryLines = byCategory
    .map(([cat, amt]) => `- ${cat}: ${amt} บาท`)
    .join('\n');

  const prompt = `คุณคือผู้ช่วยวางแผนการเงินส่วนบุคคล ช่วยวิเคราะห์ข้อมูลรายรับ-รายจ่ายเดือน${monthLabel}ต่อไปนี้ แล้วให้คำแนะนำสั้น กระชับ เข้าใจง่าย เป็นภาษาไทย ไม่เกิน 6-8 บรรทัด เน้นจุดที่ควรระวังและคำแนะนำที่ทำได้จริง:

รายรับรวม: ${totalIncome} บาท
รายจ่ายรวม: ${totalExpense} บาท
คงเหลือ: ${balance} บาท

รายจ่ายแยกตามหมวด:
${categoryLines || 'ไม่มีข้อมูล'}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 600,
      messages: [{ role: 'user', content: prompt }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Anthropic API error:', errText);
    return 'ขออภัย เกิดข้อผิดพลาดตอนเรียกใช้ AI วิเคราะห์ ลองใหม่อีกครั้งภายหลัง';
  }

  const data = await response.json();
  const textBlock = data.content.find((b) => b.type === 'text');
  return textBlock ? textBlock.text : 'ไม่สามารถวิเคราะห์ข้อมูลได้ในขณะนี้';
}

module.exports = { analyzeSpending };

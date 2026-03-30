const fs = require('fs');
const path = require('path');
const { OpenAI } = require('openai');

require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../llm_api_call/.env') });

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function scoreQuality(question, answer) {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-5.4-nano',
      messages: [
        {
          role: 'system',
          content: 'Bạn là một chuyên gia đánh giá dữ liệu huấn luyện AI. Dựa trên câu hỏi và câu trả lời được cung cấp, hãy đánh giá chất lượng của câu trả lời trên thang điểm từ 1 đến 10. Tiêu chí: sự chính xác, tính chuyên môn về chứng khoán, độ rõ ràng. CHỈ TRẢ VỀ MỘT CON SỐ (ví dụ: 8).'
        },
        { role: 'user', content: `Câu hỏi: ${question}\n\nCâu trả lời: ${answer}` }
      ],
      temperature: 0,
      max_completion_tokens: 5
    });

    // Extract the number
    const scoreStr = response.choices[0].message.content.trim();
    const score = parseInt(scoreStr.match(/\d+/)?.[0] || '0');
    return score;
  } catch (error) {
    console.error("Lỗi khi chấm điểm:", error.message);
    return 0; // Return 0 on error to be safe
  }
}

async function cleanData() {
  const inputFile = path.join(__dirname, 'stock_market_data.jsonl');
  const outputFile = path.join(__dirname, 'cleaned_stock_market_data.jsonl');

  if (!fs.existsSync(inputFile)) {
    console.error(`❌ Không tìm thấy file: ${inputFile}`);
    return;
  }

  // 1. Phân tích file JSONL hiện có
  const fileContent = fs.readFileSync(inputFile, 'utf-8');
  const lines = fileContent.split('\n').filter(line => line.trim() !== '');

  const parsedData = [];
  let syntaxErrors = 0;

  console.log(`🔍 Đang đọc ${lines.length} dòng dữ liệu...`);

  lines.forEach(line => {
    try {
      parsedData.push(JSON.parse(line));
    } catch (e) {
      syntaxErrors++;
    }
  });

  console.log(`✅ Bước 1: Parse JSON xong. Lỗi cú pháp: ${syntaxErrors}`);

  // 2. Làm sạch cơ bản: Loại bỏ trùng lặp và câu quá ngắn
  const uniqueQuestions = new Set();
  const cleanedData = [];
  let duplicates = 0;
  let tooShort = 0;

  parsedData.forEach(item => {
    try {
      const messages = item.messages;
      const userMsg = messages.find(m => m.role === 'user')?.content || "";
      const astMsg = messages.find(m => m.role === 'assistant')?.content || "";

      // Kiểm tra trùng lặp
      if (uniqueQuestions.has(userMsg)) {
        duplicates++;
        return;
      }

      // Kiểm tra độ dài (quá ngắn < 50 ký tự cho câu trả lời phân tích là không đạt)
      if (astMsg.length < 50) {
        tooShort++;
        return;
      }

      uniqueQuestions.add(userMsg);
      cleanedData.push(item);
    } catch (err) {
      // Bỏ qua nếu cấu trúc bên trong sai
    }
  });

  console.log(`🧹 Bước 2: Làm sạch xong.`);
  console.log(`   - Xóa trùng lặp: ${duplicates}`);
  console.log(`   - Xóa câu trả lời quá ngắn: ${tooShort}`);
  console.log(`   - Còn lại: ${cleanedData.length} mẫu hợp lệ.`);

  // 3. Chấm điểm LLM as a Judge (Quy trình tốn thời gian API)
  console.log(`\n⚖️ Bước 3: Đang dùng AI để tuyển chọn những câu "Siêu cấp" (Chất lượng >= 9 điểm) từ ${cleanedData.length} mẫu...`);

  const finalDataset = [];
  // Thay vì chạy toàn bộ có thể giới hạn để test nhanh, ở đây chạy hết

  if (fs.existsSync(outputFile)) {
    fs.unlinkSync(outputFile);
  }

  for (let i = 0; i < cleanedData.length; i++) {
    const item = cleanedData[i];
    const userMsg = item.messages.find(m => m.role === 'user').content;
    const astMsg = item.messages.find(m => m.role === 'assistant').content;

    // Ghi log tiến trình
    process.stdout.write(`\rĐang chấm điểm câu ${i + 1}/${cleanedData.length}... `);

    const score = await scoreQuality(userMsg, astMsg);

    if (score >= 7) {
      finalDataset.push(item);
      fs.appendFileSync(outputFile, JSON.stringify(item) + "\n");
    }
  }

  console.log(`\n\n🎉 HOÀN TẤT TUYỂN CHỌN DATA VÀNG!`);
  console.log(`✨ Bạn đã lọc được ${finalDataset.length} mẫu (>= 7 điểm).`);
  console.log(`📁 Dữ liệu Tinh hoa được lưu tại: ${outputFile}`);
}

cleanData();

const fs = require('fs');
const path = require('path');

// Linh hoạt tìm file .env ở thư mục ngoài hoặc thư mục LLM API CALL
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../llm_api_call/.env') });

const { OpenAI } = require('openai');

// Khởi tạo client OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Lời nhắc hệ thống định hình cấu trúc JSON ChatML
const SYSTEM_PROMPT = `
Bạn là một chuyên gia tạo dữ liệu huấn luyện AI (AI Data Generator).
Nhiệm vụ của bạn là tạo ra 10 đoạn hội thoại hỏi-đáp cực kỳ chất lượng, chuyên sâu về chủ đề "Phân tích thị trường chứng khoán Việt Nam" (VN-Index, cổ phiếu, đầu tư, vĩ mô...).
Mỗi đoạn hội thoại mô phỏng một nhà đầu tư hỏi một chuyên gia chứng khoán, và chuyên gia đưa ra lời khuyên khách quan, logic, có kèm lập luận sắc bén.

BẮT BUỘC trả về ĐÚNG chuẩn JSON format, bao gồm 1 key "dataset" chứa mảng 10 object.
Cấu trúc mỗi object (chuẩn ChatML) phải chính xác như sau:
{
  "messages": [
    { "role": "system", "content": "Bạn là chuyên gia phân tích chứng khoán chuyên nghiệp, khách quan và nhạy bén." },
    { "role": "user", "content": "Câu hỏi thực tế của nhà đầu tư..." },
    { "role": "assistant", "content": "Câu trả lời phân tích chuyên sâu..." }
  ]
}
`;

// Hàm gọi API sinh 10 mẫu
async function generateBatch(batchNum) {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-5.4-nano',   // Có thể thay bằng gpt-4o-mini nếu tài khoản bạn có hỗ trợ
      response_format: { type: "json_object" },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Hãy tạo 10 mẫu hội thoại ngẫu nhiên độ khó từ người mới đến chuyên sâu (Lượt ${batchNum}/5). Nhớ trả về định dạng JSON thuần hợp lệ, không bọc markdown code block dư thừa.` }
      ],
      temperature: 0.8, // Tạo sự linh hoạt và sáng tạo trong bộ câu hỏi
    });

    const content = response.choices[0].message.content;
    const data = JSON.parse(content);
    return data.dataset || [];
  } catch (err) {
    console.error(`❌ Lỗi ở lượt sinh thứ ${batchNum}:`, err.message);
    return [];
  }
}

// Luồng chạy chính
async function start() {
  // Vì OpenAI tính token và có giới hạn, nên chia 50 thành 5 lần gọi (mỗi lần 10 mẫu)
  const TOTAL_BATCHES = 9;
  const outputFile = path.join(__dirname, 'stock_market_data.jsonl');

  // Xóa file cũ nếu đã tồn tại để tránh ghi đè lộn xộn
  //if (fs.existsSync(outputFile)) {
  // fs.unlinkSync(outputFile);
  //}

  console.log(`🚀 Đang khởi tạo quá trình tạo 50 mẫu JSONL (Chia làm ${TOTAL_BATCHES} lần gọi API)...`);

  let totalSaved = 0;

  for (let i = 1; i <= TOTAL_BATCHES; i++) {
    console.log(`⏳ Đang gọi API lần ${i}/${TOTAL_BATCHES} (Tạo 10 mẫu)...`);
    const samples = await generateBatch(i);

    if (samples && samples.length > 0) {
      // Ghi từng object vào file theo định dạng JSONL (Mỗi dòng là 1 chuỗi JSON hợp lệ)
      let chunk = "";
      samples.forEach(sample => {
        chunk += JSON.stringify(sample) + "\n";
      });
      fs.appendFileSync(outputFile, chunk);
      totalSaved += samples.length;
      console.log(`✅ Đã lưu ${samples.length} mẫu vào file JSONL.`);
    } else {
      console.log(`⚠️ Lượt ${i} không trả về dữ liệu hợp lệ.`);
    }
  }

  console.log(`\n🎉 HOÀN THÀNH TẠO DATASET!`);
  console.log(`✨ Bạn đã có tổng cộng ${totalSaved} mẫu hội thoại ChatML.`);
  console.log(`📁 File dữ liệu lưu tại: ${outputFile}`);
}

start();

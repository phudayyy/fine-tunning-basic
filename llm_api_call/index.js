require('dotenv').config();
const readline = require('readline');
const { callOpenAI } = require('./services/openai');
const { callGemini } = require('./services/gemini');

// Hàm hỗ trợ nhập liệu từ bàn phím trực tiếp
function askQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise(resolve => rl.question(query, ans => {
    rl.close();
    resolve(ans);
  }));
}

async function runPractice() {
  console.log("🚀 Bắt đầu Script luyện tập LLM API...\n");
  
  // 1. Ưu tiên lấy prompt từ argument khi gọi lệnh (Ví dụ: node index.js "Xin chào bạn")
  const args = process.argv.slice(2);
  let userPrompt = args.join(' ').trim();

  // 2. Nếu không có dòng lệnh argument, hiển thị prompt chờ người dùng gõ phím nhập vào
  if (!userPrompt) {
    userPrompt = await askQuestion("📝 Nhập câu hỏi (Prompt) của bạn: ");
  }

  // Nếu người dùng không nhập gì mà bấm Enter, fallback dùng câu mẫu cũ
  const finalPrompt = userPrompt.trim() || "nghĩa là phải đặt hàng trăm ngàn ví dụ để model học và phân loại? thay vì tôi kêu đặt cho tôi 1 vé thì kêu book tôi 1 vé, thì model có hiểu nghĩa tương tự không hay phải train lại thêm?";
  
  console.log(`\n➡ Đang gửi prompt: "${finalPrompt}"\n`);

  // Kiểm tra xem đã thiết lập API Key trong file .env chưa
  const hasOpenAI = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'YOUR_OPENAI_API_KEY';
  const hasGemini = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY';

  try {
    // 1. Chạy OpenAI
    if (hasOpenAI) {
      console.log("⏳ Đang đợi OpenAI GPT 5.4 trả lời...");
      const gptAnswer = await callOpenAI(finalPrompt);
      console.log("🟢 [GPT]:\n" + gptAnswer + "\n");
    } else {
      console.log("⚠️ Bỏ qua OpenAI: Cần cập nhật OPENAI_API_KEY trong file .env!\n");
    }

    // 2. Chạy Gemini
    if (hasGemini) {
      console.log("⏳ Đang đợi Google (Gemini) trả lời...");
      const geminiAnswer = await callGemini(finalPrompt);
      console.log("🔵 [Gemini]:\n" + geminiAnswer + "\n");
    } else {
      console.log("⚠️ Bỏ qua Gemini: Cần cập nhật GEMINI_API_KEY trong file .env!\n");
    }

    // Nhắc nhở nếu như chưa config key nào
    if (!hasOpenAI && !hasGemini) {
      console.log("💡 Mẹo: Hãy mở file .env và cập nhật các dòng 'YOUR_OPENAI_API_KEY'");
    }

  } catch (err) {
    console.log("\n❌ Có lỗi xảy ra trong quá trình gọi API. Hãy kiểm tra lại kết nối mạng hoặc key của bạn.");
  }
}

// Bắt đầu chạy file
runPractice();

const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Hàm gọi API từ Google Gemini
 * @param {string} prompt - Câu lệnh hỏi LLM
 * @returns {Promise<string>}
 */
async function callGemini(prompt) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("❌ Lỗi khi gọi Gemini API:", error.message);
    throw error;
  }
}

module.exports = { callGemini };




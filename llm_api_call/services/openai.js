const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Hàm gọi API từ OpenAI (Sử dụng model gpt-3.5-turbo để tiết kiệm và nhanh)
 * @param {string} prompt - Câu lệnh hỏi LLM
 * @returns {Promise<string>}
 */
async function callOpenAI(prompt) {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-5.4',
      messages: [{ role: 'user', content: prompt }],
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error("❌ Lỗi khi gọi OpenAI API:", error.message);
    throw error;
  }
}

module.exports = { callOpenAI };

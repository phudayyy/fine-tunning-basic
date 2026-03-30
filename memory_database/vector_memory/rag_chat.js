require("dotenv").config();
const { CloudClient } = require("chromadb");
const { OpenAI } = require("openai");

// 1. Khởi tạo API Clients
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chroma = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});

const COLLECTION_NAME = "gpu_knowledge";

// Hàm nhúng chữ thành Vector
const getEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return response.data[0].embedding;
};

/**
 * Hệ thống RAG: Kết hợp Tìm kiếm dữ liệu + OpenAI trả lời
 */
const askAIWithKnowledge = async (userQuery) => {
  console.log(`\n💬 Người dùng hỏi: "${userQuery}"`);
  console.log("--------------------------------------------------");

  try {
    // BƯỚC 1: TRUY XUẤT (RETRIEVAL)
    // Lấy kiến thức liên quan từ ChromaDB
    const collection = await chroma.getCollection({ name: COLLECTION_NAME });
    const queryVector = await getEmbedding(userQuery);
    
    const searchResults = await collection.query({
      queryEmbeddings: [queryVector],
      nResults: 2, // Lấy 2 kết quả sát nhất làm ngữ cảnh
    });

    const context = searchResults.documents[0].join("\n\n");
    console.log("🔹 Đã tìm được kiến thức hỗ trợ từ Database.");

    // BƯỚC 2: TĂNG CƯỜNG VÀ TẠO (GENERATION)
    // Gửi Prompt kèm ngữ cảnh cho GPT-4o-mini
    console.log("🤖 AI đang phân tích dữ liệu và soạn câu trả lời...");
    
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { 
          role: "system", 
          content: `Bạn là một chuyên gia về phần cứng máy tính. 
          Dưới đây là thông tin kỹ thuật được trích xuất từ database của chúng tôi:
          
          ### KIẾN THỨC BỔ TRỢ:
          ${context}
          
          Hãy dựa VÀO DUY NHẤT các thông tin trên để trả lời câu hỏi của người dùng. 
          Nếu thông tin không có trong máy, hãy nói là bạn không biết rõ. Trả lời bằng tiếng Việt.` 
        },
        { role: "user", content: userQuery }
      ],
      temperature: 0.3, // Để AI trả lời chính xác, tránh "chém gió"
    });

    console.log("\n✨ TRẢ LỜI CỦA AI:");
    console.log(completion.choices[0].message.content);

  } catch (error) {
    console.error("❌ Lỗi hệ thống RAG:", error.message);
  }
};

// --- CHẠY THỬ NGHIỆM ---
// Bạn có thể đổi câu hỏi ở đây để test
const question = "Con card Titan X Pascal 2016 có thông số bộ nhớ thế nào?";
askAIWithKnowledge(question);

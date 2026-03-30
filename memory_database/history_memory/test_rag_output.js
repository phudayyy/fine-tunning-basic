require("dotenv").config();
const OpenAI = require("openai");
const { CloudClient } = require("chromadb");

// 1. Khởi tạo Clients
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chroma = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});
const CHROMA_COLLECTION = "gpu_knowledge_langchain";

// Hàm nhúng (Embedding)
const getEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float",
  });
  return response.data[0].embedding;
};

// Hàm tìm kiếm và trả lời (RAG flow)
const runRAGTest = async (query) => {
    console.log(`\n🚀 ĐANG TEST RAG VỚI CÂU HỎI: "${query}"`);
    console.log("-".repeat(60));

    try {
        // BƯỚC 1: TRUY XUẤT (RETRIEVAL)
        console.log("🔎 Bước 1: Đang tìm kiếm trong ChromaDB Cloud...");
        const collection = await chroma.getCollection({ name: CHROMA_COLLECTION });
        const queryVector = await getEmbedding(query);
        
        const results = await collection.query({
            queryEmbeddings: [queryVector],
            nResults: 2, // Lấy 2 đoạn liên quan nhất
        });

        const context = results.documents[0].join("\n\n");
        console.log("✅ Đã tìm thấy ngữ cảnh phù hợp.");

        // BƯỚC 2: TẠO CÂU TRẢ LỜI (GENERATION)
        console.log("🤖 Bước 2: Đang gửi ngữ cảnh sang OpenAI để trả lời...");
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { 
                    role: "system", 
                    content: `Bạn là trợ lý ảo chuyên về phần cứng. Hãy sử dụng thông tin dưới đây để trả lời câu hỏi:
                    
                    ### NGỮ CẢNH TỪ DATABASE:
                    ${context}
                    
                    Nếu thông tin không có trong ngữ cảnh, hãy nói là bạn không biết rõ.`
                },
                { role: "user", content: query }
            ],
            temperature: 0, // Để kết quả ổn định nhất có thể
        });

        console.log("\n✨ KẾT QUẢ TỪ AI:");
        console.log(completion.choices[0].message.content);
        console.log("-".repeat(60));

    } catch (error) {
        console.error("❌ Lỗi trong quá trình test:", error.message);
    }
};

// --- CHẠY THỬ VỚI 1 CÂU HỎI MẪU ---
const sampleQuestion = "Card Radeon HD 4550 tiêu thụ bao nhiêu điện (Watts)?";
runRAGTest(sampleQuestion);

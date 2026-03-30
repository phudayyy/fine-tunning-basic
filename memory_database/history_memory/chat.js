const readline = require("readline");
require("dotenv").config(); // Gọi dotenv để Load API KEY
const OpenAI = require("openai");
const { CloudClient } = require("chromadb");

const connectDB = require("./db");
const { saveMessage, getHistoryWithLimit } = require("./memoryManager");

// 1. Khởi tạo OpenAI Client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 2. Khởi tạo ChromaDB Client (Vector DB)
const chroma = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});
const CHROMA_COLLECTION = "gpu_knowledge_langchain";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Hàm tạo vector từ câu hỏi của user
const getEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float",
  });
  return response.data[0].embedding;
};

// Hàm tìm kiếm kiến thức từ ChromaDB
const searchKnowledge = async (queryText) => {
    try {
        const collection = await chroma.getCollection({ name: CHROMA_COLLECTION });
        const queryVector = await getEmbedding(queryText);
        
        const results = await collection.query({
            queryEmbeddings: [queryVector],
            nResults: 3, // Lấy 3 tài liệu liên quan nhất
        });

        if (results.documents[0].length > 0) {
            return results.documents[0].join("\n\n");
        }
        return "";
    } catch (error) {
        console.error("⚠️ Không thể kết nối với Vector DB:", error.message);
        return "";
    }
};


// Gọi OpenAI API thật (có ngữ cảnh vác từ Database lên)
const callLLM = async (messages) => {
  console.log("\n[🔧 Hệ thống] Đang gửi bộ Context (Lịch sử + Kiến thức Vector) lên AI...");

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Dùng model nhanh để test
      messages: messages,
      temperature: 0.3, // Giữ AI trả lời chính xác dựa trên tài liệu
    });

    // Trả về câu trả lời thực tế của AI
    return response.choices[0].message.content;
  } catch (error) {
    console.error("❌ Lỗi khi gọi OpenAI API:", error.message);
    return "Xin lỗi, tôi gặp sự cố mất kết nối với bộ não Cloud.";
  }
};

// ID cố định cho buổi test này
const SESSION_ID = "demo_session_1";
const USER_ID = "phu_admin";

const startChat = async () => {
  // Kết nối Database
  await connectDB();
  console.log("\n=== BẮT ĐẦU TRÒ CHUYỆN (Nhập 'exit' để thoát) ===\n");

  const askQuestion = () => {
    rl.question("Bạn: ", async (input) => {
      if (input.toLowerCase() === "exit") {
        console.log("Tạm biệt!");
        rl.close();
        process.exit(0);
      }

      try {
        console.log("...");

        // BƯỚC 1: Lưu lập tức câu hỏi của User vào MongoDB (Lịch sử trò chuyện)
        await saveMessage(SESSION_ID, USER_ID, "user", input);

        // BƯỚC 2: Rút trích Lịch sử (Chỉ lấy 10 câu gần nhất - Sliding Window)
        const contextMessages = await getHistoryWithLimit(SESSION_ID);

        // BƯỚC 3 [RAG]: Truy vấn ChromaDB để lấy kiến thức từ tài liệu (Vector Memory)
        console.log("🔎 Đang tra cứu tài liệu trong Vector Database...");
        const retrievedDocs = await searchKnowledge(input);

        // BƯỚC 4: Kẹp thêm System Prompt vào đầu (Hướng dẫn cho AI)
        let systemPromptContent = `Bạn là chuyên gia về phần cứng máy tính (GPU).
Bạn có hai nguồn thông tin chính để trả lời:
1. Lịch sử cuộc trò chuyện (do hệ thống cung cấp trong các tin nhắn trước).
2. Tài liệu kỹ thuật chi tiết trích xuất từ cơ sở dữ liệu (nếu có).

### TÀI LIỆU KỸ THUẬT TÌM ĐƯỢC MỚI NHẤT DỰA VÀO CÂU HỎI HIỆN TẠI:
${retrievedDocs ? retrievedDocs : "Không tìm thấy tài liệu kỹ thuật nào liên quan đến câu hỏi này."}

Hãy ưu tiên sử dụng thông tin từ TÀI LIỆU KỸ THUẬT. Nếu không có thông tin, hãy nói rõ là bạn không biết hoặc thông tin chưa được cập nhật trong bộ nhớ. Trả lời bằng tiếng Việt.`;

        const systemPrompt = { role: "system", content: systemPromptContent };
        const finalPrompt = [systemPrompt, ...contextMessages];

        // BƯỚC 5: Gọi API LLM với ĐẦY ĐỦ Ngữ Cảnh
        const aiResponse = await callLLM(finalPrompt);
        console.log(`\n🤖 AI: ${aiResponse}\n`);

        // BƯỚC 6: Lưu câu trả lời của AI vào Database để dùng cho vòng lặp sau
        await saveMessage(SESSION_ID, USER_ID, "assistant", aiResponse);

      } catch (error) {
        console.error("❌ Có lỗi xảy ra trong luồng chat:", error);
      }

      // Vòng lặp liên tục
      askQuestion();
    });
  };

  askQuestion();
};

startChat();

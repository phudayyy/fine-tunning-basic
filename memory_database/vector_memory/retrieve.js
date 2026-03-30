require("dotenv").config();
const { CloudClient } = require("chromadb");
const { OpenAI } = require("openai");

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chroma = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});

const COLLECTION_NAME = "gpu_knowledge";

// Chuyển câu hỏi của người dùng thành Vector
const getEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float",
  });
  return response.data[0].embedding;
};

const searchKnowledge = async (queryText) => {
  console.log(`🔍 Câu hỏi: "${queryText}"\n`);
  
  try {
    const collection = await chroma.getCollection({ name: COLLECTION_NAME });
    
    // Nhúng câu hỏi thành vector
    console.log("🧠 Đang nhúng câu hỏi báo cáo thành Vector...");
    const queryVector = await getEmbedding(queryText);
    
    // Tìm 3 đoạn văn bản (Chunks) có vector gần nhất (Semantic Search)
    console.log("🔎 Đang quét kho dữ liệu Vector Cloud...");
    const results = await collection.query({
      queryEmbeddings: [queryVector],
      nResults: 3, // Giới hạn lấy 3 tài liệu sát nghĩa nhất
    });

    console.log("\n📑 KẾT QUẢ TÌM ĐƯỢC TỪ VECTOR DATABASE CHROMA CLOUD:");
    const docs = results.documents[0];
    const distances = results.distances[0];
    
    for (let i = 0; i < docs.length; i++) {
        console.log(`\n[Top ${i+1}] (Độ lệch/Khoảng cách so với câu hỏi: ${distances[i].toFixed(4)})`);
        console.log(`👉 Dữ liệu thô: ${docs[i]}`);
    }

  } catch (error) {
    console.error("❌ Lỗi truy vấn Vector Database:", error.message);
  }
};

// Test với một câu hỏi: "Titan X Pascal bộ nhớ bao nhiêu?"
const testQuery = "How much memory does the Titan X Pascal have?";
searchKnowledge(testQuery);

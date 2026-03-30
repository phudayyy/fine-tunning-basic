require("dotenv").config();
const fs = require("fs");
const csv = require("csv-parser");
const { CloudClient } = require("chromadb");
const { OpenAI } = require("openai");

// Khởi tạo các API Client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chroma = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});

// Cấu hình Pipeline
const CSV_FILE = "Bản sao All_GPUs.csv";
const COLLECTION_NAME = "gpu_knowledge";
const MAX_ROWS = 50; // Giới hạn 50 dòng để test nhanh và tiết kiệm chi phí Token

// Hàm gọi OpenAI để nhúng văn bản thành Vector (Mảng float)
const getEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small", // Model tạo vector rẻ, nhanh và tốt nhất hiện nay
    input: text,
    encoding_format: "float",
  });
  return response.data[0].embedding;
};

const ingestData = async () => {
  console.log(`🚀 Bắt đầu quá trình INGEST file ${CSV_FILE}...`);
  
  // 1. Lấy hoặc tạo mới Collection trên ChromaDB
  console.log(`📦 Đang kết nối tới Collection: ${COLLECTION_NAME}...`);
  const collection = await chroma.getOrCreateCollection({ name: COLLECTION_NAME });
  
  // 2. Đọc dữ liệu từ file CSV
  const results = [];
  console.log("📖 Đang đọc và phân tách dữ liệu CSV...");
  
  fs.createReadStream(CSV_FILE)
    .pipe(csv())
    .on('data', (data) => {
      // Chỉ lấy 50 dòng đầu tiên
      if (results.length < MAX_ROWS) {
        results.push(data);
      }
    })
    .on('end', async () => {
      console.log(`✅ Đã đọc xong ${results.length} dòng dữ liệu.`);
      console.log("🧠 Bắt đầu nhúng (Embedding) và lưu trữ (Vector Store)...");

      const ids = [];
      const documents = [];
      const embeddings = [];
      const metadatas = [];

      for (let i = 0; i < results.length; i++) {
        const row = results[i];
        
        // Chunking: Ghép các cột quan trọng thành 1 đoạn văn bản có nghĩa
        const textChunk = `GPU Name: ${row.Name}. Manufacturer: ${row.Manufacturer}. Architecture: ${row.Architecture}. Memory: ${row.Memory} ${row.Memory_Type}. Core Speed: ${row.Core_Speed}. Release Date: ${row.Release_Date}.`;
        
        console.log(`  🔄 Đang nhúng [${i + 1}/${results.length}]: ${row.Name}`);
        
        try {
          const vector = await getEmbedding(textChunk);

          // Tạo ID duy nhất cho mỗi dòng
          ids.push(`gpu_${i}`);
          documents.push(textChunk);
          embeddings.push(vector);
          metadatas.push({ 
            name: row.Name || "Unknown", 
            manufacturer: row.Manufacturer || "Unknown",
            memory: row.Memory || "Unknown"
          });
        } catch (error) {
          console.error(`  ❌ Lỗi nhúng dòng ${i + 1}: ${error.message}`);
        }
      }

      // 3. Đẩy hàng loạt Vector lên Chroma Cloud
      if (ids.length > 0) {
        console.log(`💾 Đang đẩy ${ids.length} Vectors lên Chroma Cloud...`);
        try {
          // Xoá collection nếu đã tồn tại dữ liệu cũ để test sạch (tuỳ chọn)
          // Xoá thủ công thì dùng: await chroma.deleteCollection({ name: COLLECTION_NAME });
          
          await collection.add({
            ids: ids,
            embeddings: embeddings,
            metadatas: metadatas,
            documents: documents
          });
          console.log("🎉 TẤT CẢ HOÀN TẤT! Dữ liệu đã nằm gọn trong ChromaDB Cloud.");
        } catch (err) {
          console.error("❌ Lỗi khi đẩy lên Chroma Cloud:", err.message);
        }
      } else {
        console.log("⚠️ Không có vector nào để đẩy.");
      }
    });
};

ingestData();

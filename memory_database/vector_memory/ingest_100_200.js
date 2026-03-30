require("dotenv").config({ path: "../lake_memory/.env" }); // Lấy cấu hình cho S3
require("dotenv").config(); // Lấy cấu hình mặc định (VectorDB, OpenAI)

const fs = require("fs");
const csv = require("csv-parser");
const { CloudClient } = require("chromadb");
const { OpenAI } = require("openai");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

// Cấu hình Pipeline
const CSV_FILE = "Bản sao All_GPUs.csv";
const COLLECTION_NAME = "gpu_knowledge";
const START_ROW = 100;
const END_ROW = 200;

// Khởi tạo các API Client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chromaClient = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});
const BUCKET_NAME = process.env.S3_BUCKET_NAME;

// Hàm tạo buffer nội dung CSV từ mảng kết quả
const convertToCsvString = (header, data) => {
  const rows = [header.join(",")];
  for (const row of data) {
    const values = header.map(key => {
      const val = row[key] ? row[key].replace(/"/g, '""') : "";
      return `"${val}"`;
    });
    rows.push(values.join(","));
  }
  return rows.join("\n");
};

// Hàm gọi OpenAI để nhúng văn bản thành Vector (Mảng float)
const getEmbedding = async (text) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float",
  });
  return response.data[0].embedding;
};

const ingestData = async () => {
  console.log(`🚀 Bắt đầu PIPELINE MỚI: Trích xuất -> Đẩy Data Lake -> Đẩy Vector DB (từ dòng ${START_ROW} đến ${END_ROW})...`);
  
  const results = [];
  let header = [];
  let rowIndex = 0;
  
  console.log(`📖 1. Đang đọc và trích xuất dữ liệu từ file gốc CSV...`);
  
  fs.createReadStream(CSV_FILE)
    .pipe(csv())
    .on('headers', (headers) => {
      header = headers;
    })
    .on('data', (data) => {
      rowIndex++;
      // Chỉ lấy các dòng từ 100 đến 200
      if (rowIndex >= START_ROW && rowIndex <= END_ROW) {
        results.push(data);
      }
    })
    .on('end', async () => {
      console.log(`✅ Đã trích xuất xong ${results.length} dòng dữ liệu thô.`);
      
      // =========================================================================
      // GIAI ĐOẠN 2: LƯU TRÊN DATA LAKE TRƯỚC (S3)
      // =========================================================================
      console.log(`🌊 2. Đang đóng gói dữ liệu thô và đẩy lên Data Lake (S3)...`);
      const csvString = convertToCsvString(header, results);
      const s3FileName = `raw-datasets/GPUs_${START_ROW}_${END_ROW}.csv`;
      
      try {
        await s3Client.send(new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: s3FileName,
          Body: csvString,
          ContentType: "text/csv", 
        }));
        console.log(`✅ Upload Data Lake THÀNH CÔNG! File đã lưu tại: s3://${BUCKET_NAME}/${s3FileName}`);
      } catch (err) {
        console.error("❌ Lỗi tải lên S3 Data Lake:", err.message);
        console.log("⚠️ Lưu ý: Vì bạn đang chạy script ở thư mục 'vector_memory', hãy đảm bảo thư mục này có cài module `@aws-sdk/client-s3` (bằng lệnh: npm install @aws-sdk/client-s3)");
      }

      // =========================================================================
      // GIAI ĐOẠN 3: BĂM NHỎ, NHÚNG VÀ LƯU VÀO VECTOR DATABASE (Chroma)
      // =========================================================================
      console.log(`📦 3. Đang kết nối tới Vector DB: ${COLLECTION_NAME}...`);
      const collection = await chromaClient.getOrCreateCollection({ name: COLLECTION_NAME });
      
      console.log("🧠 Bắt đầu băm nhỏ (Chunking), nhúng (Embedding) và lưu trữ...");
      const ids = [];
      const documents = [];
      const embeddings = [];
      const metadatas = [];

      for (let i = 0; i < results.length; i++) {
        const row = results[i];
        // Tính toán lại index dòng gốc
        const originalIndex = START_ROW + i;
        
        // Chunking
        const textChunk = `GPU Name: ${row.Name}. Manufacturer: ${row.Manufacturer}. Architecture: ${row.Architecture}. Memory: ${row.Memory} ${row.Memory_Type}. Core Speed: ${row.Core_Speed}. Release Date: ${row.Release_Date}.`;
        
        console.log(`  🔄 Đang nhúng [${i + 1}/${results.length}] (Dòng gốc: ${originalIndex}): ${row.Name}`);
        
        try {
          const vector = await getEmbedding(textChunk);

          ids.push(`gpu_${originalIndex}`);
          documents.push(textChunk);
          embeddings.push(vector);
          metadatas.push({ 
            name: row.Name || "Unknown", 
            manufacturer: row.Manufacturer || "Unknown",
            memory: row.Memory || "Unknown",
            row_index: originalIndex
          });
        } catch (error) {
          console.error(`  ❌ Lỗi nhúng dòng ${originalIndex}: ${error.message}`);
        }
      }

      // Đẩy hàng loạt Vector
      if (ids.length > 0) {
        console.log(`💾 Đang đẩy ${ids.length} Vectors lên Chroma Cloud...`);
        try {
          await collection.add({
            ids: ids,
            embeddings: embeddings,
            metadatas: metadatas,
            documents: documents
          });
          console.log("🎉 HOÀN TẤT TẤT CẢ PIPELINE! Dữ liệu 100 dòng vừa được lưu tại Data Lake (S3), vừa lưu tại Vector DB (Chroma).");
        } catch (err) {
          console.error("❌ Lỗi khi đẩy lên Chroma Cloud:", err.message);
        }
      } else {
        console.log("⚠️ Không có vector nào để đẩy.");
      }
    });
};

ingestData();

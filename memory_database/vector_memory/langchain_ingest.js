require("dotenv").config({ path: "../lake_memory/.env" }); // Config S3
require("dotenv").config(); // Config OpenAI + Chroma

const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");
const { CloudClient } = require("chromadb");
const { OpenAI } = require("openai");
const csv = require("csv-parser");
const { Readable } = require("stream");

// ===== CẤU HÌNH =====
const S3_FILE_KEY = "raw-datasets/All_GPUs.csv"; // File đã lưu trên Data Lake
const COLLECTION_NAME = "gpu_knowledge_langchain";
const CHUNK_SIZE = 500; // Ký tự tối đa mỗi chunk
const CHUNK_OVERLAP = 50; // Số ký tự chồng lấn giữa các chunk

// ===== KHỞI TẠO CLIENTS =====
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const chromaClient = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE,
});

// ===== HÀM TIỆN ÍCH =====

// 1. Tải file từ S3 và parse CSV thành mảng objects
const downloadAndParseCSV = async () => {
  console.log(`📥 Đang tải file từ S3: ${S3_FILE_KEY}...`);

  const response = await s3Client.send(new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: S3_FILE_KEY,
  }));

  // Chuyển S3 Body stream thành Node.js Readable stream
  const bodyString = await response.Body.transformToString("utf-8");

  return new Promise((resolve, reject) => {
    const results = [];
    const stream = Readable.from(bodyString);

    stream
      .pipe(csv())
      .on("data", (row) => results.push(row))
      .on("end", () => resolve(results))
      .on("error", reject);
  });
};

// 2. Chunking: Biến mỗi dòng GPU thành một đoạn text có nghĩa
const chunkData = (rows) => {
  console.log(`✂️  Đang băm nhỏ ${rows.length} bản ghi thành chunks...`);

  const chunks = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    // Tạo một đoạn text mô tả GPU đầy đủ
    const text = [
      `GPU: ${row.Name || "Unknown"}`,
      `Manufacturer: ${row.Manufacturer || "Unknown"}`,
      `Architecture: ${row.Architecture || "Unknown"}`,
      `Memory: ${row.Memory || "N/A"} ${row.Memory_Type || ""}`.trim(),
      `Memory Bus: ${row.Memory_Bus || "N/A"}`,
      `Memory Bandwidth: ${row.Memory_Bandwidth || "N/A"}`,
      `Core Speed: ${row.Core_Speed || "N/A"}`,
      `Boost Clock: ${row.Boost_Clock || "N/A"}`,
      `Max Power: ${row.Max_Power || "N/A"}`,
      `Release Date: ${row.Release_Date || "N/A"}`,
      `Release Price: ${row.Release_Price || "N/A"}`,
      `DirectX: ${row.Direct_X || "N/A"}`,
      `OpenGL: ${row.Open_GL || "N/A"}`,
      `Resolution: ${row.Best_Resolution || "N/A"}`,
      `Process: ${row.Process || "N/A"}`,
    ].join(". ");

    chunks.push({
      id: `lc_gpu_${i}`,
      text: text,
      metadata: {
        name: row.Name || "Unknown",
        manufacturer: row.Manufacturer || "Unknown",
        memory: row.Memory || "Unknown",
        source: "s3://" + process.env.S3_BUCKET_NAME + "/" + S3_FILE_KEY,
        chunk_index: i,
      },
    });
  }

  return chunks;
};

// 3. Embedding: Gọi OpenAI để tạo vector cho mỗi chunk
const getEmbeddings = async (texts) => {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
    encoding_format: "float",
  });
  return response.data.map((d) => d.embedding);
};

// ===== PIPELINE CHÍNH =====
const runPipeline = async () => {
  console.log("🚀 BẮT ĐẦU LANGCHAIN INGESTION PIPELINE");
  console.log("=".repeat(55));

  try {
    // GIAI ĐOẠN 1: Tải dữ liệu từ S3 Data Lake
    const rows = await downloadAndParseCSV();
    console.log(`✅ Đã tải và parse ${rows.length} bản ghi từ S3.\n`);

    // GIAI ĐOẠN 2: Chunking
    const chunks = chunkData(rows);
    console.log(`✅ Đã tạo ${chunks.length} chunks.\n`);

    // GIAI ĐOẠN 3: Embedding (gửi theo batch để tối ưu tốc độ)
    console.log("🧠 Đang nhúng (Embedding) toàn bộ chunks...");
    const BATCH_SIZE = 20;
    const allEmbeddings = [];

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);
      const batchTexts = batch.map((c) => c.text);
      const embeddings = await getEmbeddings(batchTexts);
      allEmbeddings.push(...embeddings);
      console.log(`  ✔ Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(chunks.length / BATCH_SIZE)} xong (${batch.length} chunks)`);
    }
    console.log(`✅ Đã nhúng xong tất cả ${allEmbeddings.length} vectors.\n`);

    // GIAI ĐOẠN 4: Lưu vào ChromaDB
    console.log(`💾 Đang lưu vào ChromaDB collection: ${COLLECTION_NAME}...`);
    const collection = await chromaClient.getOrCreateCollection({ name: COLLECTION_NAME });

    // Đẩy dữ liệu lên theo batch
    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batchChunks = chunks.slice(i, i + BATCH_SIZE);
      const batchEmbeddings = allEmbeddings.slice(i, i + BATCH_SIZE);

      await collection.add({
        ids: batchChunks.map((c) => c.id),
        documents: batchChunks.map((c) => c.text),
        embeddings: batchEmbeddings,
        metadatas: batchChunks.map((c) => c.metadata),
      });
      console.log(`  ✔ Đã đẩy batch ${Math.floor(i / BATCH_SIZE) + 1} lên Cloud`);
    }

    const count = await collection.count();
    console.log(`\n🎉 PIPELINE HOÀN TẤT!`);
    console.log(`📊 Tổng số vectors trong collection "${COLLECTION_NAME}": ${count}`);
    console.log(`🔗 Nguồn dữ liệu: s3://${process.env.S3_BUCKET_NAME}/${S3_FILE_KEY}`);

  } catch (error) {
    console.error("❌ Lỗi Pipeline:", error.message);
    if (error.message.includes("NoSuchKey")) {
      console.log("💡 Gợi ý: File chưa có trên S3. Hãy chạy `node ingest_100_200.js` trước để upload lên Data Lake.");
    }
  }
};

runPipeline();

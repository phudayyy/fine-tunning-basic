require("dotenv").config();
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const fs = require("fs");
const path = require("path");

// 1. Khởi tạo S3 Client
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME;

// Đường dẫn trỏ tới file tổng hợp Dataset GPU (chúng ta mượn file ở thư mục vector_memory)
const LOCAL_FILE_PATH = path.join(__dirname, "../vector_memory/Bản sao All_GPUs.csv");

// Tên file khi được lưu trên S3 Data Lake
const S3_FILE_KEY = "raw-datasets/All_GPUs.csv";

const uploadToDataLake = async () => {
  console.log(`🚀 Đang chuẩn bị tải file lên Data Lake (AWS S3)...`);

  if (!fs.existsSync(LOCAL_FILE_PATH)) {
    console.error("❌ Không tìm thấy file nguồn. Vui lòng kiểm tra lại đường dẫn.");
    return;
  }

  // Mở luồng đọc file
  const fileStream = fs.createReadStream(LOCAL_FILE_PATH);

  // Tham số đẩy lên S3
  const params = {
    Bucket: BUCKET_NAME,
    Key: S3_FILE_KEY,
    Body: fileStream,
    ContentType: "text/csv", 
  };

  try {
    console.log(`⏳ Đang tải file lên bucket [${BUCKET_NAME}]...`);
    const data = await s3Client.send(new PutObjectCommand(params));
    
    console.log("✅ Tải lên THÀNH CÔNG! Dữ liệu đã an toàn trong Data Lake.");
    console.log(`🔗 Đường dẫn (có tính chất Private): s3://${BUCKET_NAME}/${S3_FILE_KEY}`);
  } catch (err) {
    console.error("❌ Lỗi tải lên S3:", err.message);
  }
};

uploadToDataLake();

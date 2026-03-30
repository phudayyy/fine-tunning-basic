require("dotenv").config();
const { S3Client, ListObjectsV2Command } = require("@aws-sdk/client-s3");

// 1. Khởi tạo S3 Client giống hệt ở bước Upload
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME;

const listDataLakeFiles = async () => {
  console.log(`🔍 Đang quét Data Lake (Bucket: ${BUCKET_NAME})...`);

  // Lệnh này dùng để xin AWS danh sách các Objects trong Bucket
  const params = {
    Bucket: BUCKET_NAME,
  };

  try {
    const data = await s3Client.send(new ListObjectsV2Command(params));

    // data.Contents chứa mảng các file. Nếu rỗng nghĩa là Bucket chưa có gì.
    if (!data.Contents || data.Contents.length === 0) {
      console.log("📭 Data Lake hiện đang trống.");
      return;
    }

    console.log(`\n✅ Đã tìm thấy ${data.Contents.length} file(s) trên mây:\n`);

    // Duyệt qua từng file và in ra thông tin
    data.Contents.forEach((file, index) => {
      // Đổi kích thước từ Byte sang MegaByte cho dễ nhìn
      const sizeInMB = (file.Size / 1024 / 1024).toFixed(2);
      console.log(`${index + 1}. Tên (Key): ${file.Key}`);
      console.log(`   - Kích thước: ${sizeInMB} MB`);
      console.log(`   - Tải lên lúc: ${file.LastModified.toLocaleString()}`);
      console.log("-----------------------------------------");
    });

  } catch (err) {
    console.error("❌ Lỗi khi quét S3:", err.message);
  }
};

listDataLakeFiles();

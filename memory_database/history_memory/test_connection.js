const connectDB = require("./db");
const mongoose = require("mongoose");

const test = async () => {
  console.log("🔍 Đang kiểm tra kết nối tới MongoDB...");
  try {
    await connectDB();
    console.log("🏁 Kết nối thành công! Database đã sẵn sàng.");
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("❌ Kết nối thất bại. Hãy đảm bảo MongoDB đang chạy ở Localhost.");
    process.exit(1);
  }
};

test();

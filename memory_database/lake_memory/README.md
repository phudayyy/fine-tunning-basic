# 🌊 Thiết Kế Dữ Liệu: Data Lake (AWS S3)

## 📌 Giới Thiệu
Nếu **Vector Database (ChromaDB)** là tệp danh mục giúp AI tìm kiếm siêu tốc, thì **Data Lake (Hồ Dữ Liệu)** là nơi  toàn bộ dữ lưu trữ tập trung liệu thô, nguyên bản (CSV, TXT, PDF, File ghi âm, v.v.). 
Chúng ta lựa chọn **AWS S3 (Amazon Simple Storage Service)** vì đây là tiêu chuẩn công nghiệp (Industry Standard) cho việc xây dựng Data Lake nhờ chi phí rẻ, độ bền cao và tính bảo mật tuyệt đối.

## 🎯 Mục Tiêu
- Khởi tạo thư mục `lake_memory` làm hub tương tác với AWS S3.
- Xây dựng các scripts Node.js bằng AWS SDK (v3) để quản lý file trên Cloud.
- Tái sử dụng dữ liệu từ S3 cho các mục đích tương lai (như Fine-tuning lại model Llama-3 hoặc nhúng vào Vector Database một lần nữa).

---

## 🗺️ Kế Hoạch Triển Khai (Roadmap)

### Bước 1: Thiết Lập IAM & Bucket trên AWS
1. Đăng nhập [AWS Console](https://aws.amazon.com/).
2. Tạo một S3 Bucket với tên duy nhất (Ví dụ: `gpu-raw-datalake-xyz`). Khu vực (Region): `ap-southeast-1` (Singapore) cho độ trễ thấp tối đa.
3. Tạo IAM User với quyền hạn `AmazonS3FullAccess`.
4. Lấy cặp chìa khóa: `AWS_ACCESS_KEY_ID` và `AWS_SECRET_ACCESS_KEY`.

### Bước 2: Cấu Hình Môi Trường Cục Bộ (Node.js)
1. Khởi tạo Node project: `npm init -y`
2. Cài đặt các thư viện lõi của AWS S3: `npm install @aws-sdk/client-s3 dotenv`
3. Cấu hình thông tin kết nối an toàn qua file `.env`.

### Bước 3: Phát Triển Các Script Tương Tác Cốt Lõi (CRUD)
Chúng ta sẽ viết các file JS riêng biệt để dễ dàng Debug và tích hợp sau này:
- **`upload_s3.js`**: Tự động tải một file thô từ máy tính (như `All_GPUs.csv`) đẩy thẳng lên Data Lake.
- **`list_s3.js`**: Hiển thị toàn bộ các file mà Data Lake đang nắm giữ.
- **`download_s3.js`**: Kéo một file bất kỳ từ Cloud về để sử dụng lại.

### Bước 4: Tích Hợp Vào AI Pipeline
Đây là cái đích cuối cùng. Quy trình tự động lý tưởng sẽ chạy như sau:
1. Bạn (hoặc người dùng) ném file dữ liệu mới vào AI.
2. AI **lưu nguyên bản file** thẳng lên Data Lake (S3).
3. Đợi S3 báo thành công, AI tự "băm nhỏ" file, "tạo vector" và lưu vào RAG (ChromaDB).

---

## 🤔 Tại Sao Không Lưu Thằng Vào RAG?
Luôn luôn lưu dữ liệu thô vào Data Lake để **tránh tổn thất (Data Loss)**. Khi nhúng dữ liệu vào Vector DB, mọi thứ đã bị làm nhỏ đi và mã hóa thành các số thập phân. Rất khó lấy lại file CSV gốc từ Vector Data. S3 đảm bảo bạn luôn có "vật liệu" nguyên vẹn để đào tạo lại AI mỗi khi cần thiết. 

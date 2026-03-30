# Lộ Trình Học Kỹ Năng Fine-Tune Mô Hình AI (LLM)

Chào mừng bạn đến với dự án học tập Fine-Tuning! Bạn đã hoàn thành xuất sắc bước đầu tiên là hiểu cơ chế giao tiếp cơ bản với các mô hình thông qua API. 

Dưới đây là lộ trình từ Zero đến Hero để bạn có thể tự tay "dạy" lại bất kỳ mô hình AI mã nguồn mở nào (như Llama, Mistral, Qwen...) mang phong cách hoặc kiến thức riêng của bạn.

---

## 📍 Mức 1: Nền tảng & Giao tiếp (✅ Đã hoàn thành)
**1. Kỹ năng Gọi API & Prompt Engineering**
- Gọi các API của OpenAI, Gemini bằng Node.js.
- Biết cách thiết lập cấu trúc prompt (`system`, `user`, `assistant`).
- Nắm cách thiết lập `.env` bảo mật.

---

## 📍 Mức 2: Chuẩn bị Dữ liệu (✅ Đã hoàn thành)
**2. Thu thập và Xử lý Dữ liệu (Data Preparation & Formatting)**
- Hiểu các định dạng dữ liệu chuẩn được yêu cầu để huấn luyện:
  - **Alpaca Format:** Định dạng câu lệnh (Instruction / Input / Output).
  - **ChatML / ShareGPT:** Định dạng cho cuộc hội thoại nhiều lượt.
- Học cách viết script để chuyển đổi file văn bản thô, `.csv` sang định dạng `.jsonl`.
- Kỹ năng làm sạch (Clean data): Lọc các câu rác, bỏ định dạng lỗi, đảm bảo output luôn ở chất lượng cao nhất (Model sẽ học y hệt những gì bạn đưa).

---

## 📍 Mức 3: Lý thuyết Fine-Tuning Hiện Đại (✅ Đã hoàn thành)
**3. Hiểu về Kỹ Thuật Huấn Luyện (Training Techniques)**
- Phân biệt **Full Fine-Tuning** (cần siêu máy tính) và **PEFT / LoRA** (cần máy tính/GPU rẻ, phổ thông).
- Khái niệm về **QLoRA**: Kỹ thuật giải nén và thu gọn model xuống 4-bit/8-bit để train ngay trên một bo mạch đồ họa bình thường.
- Khái niệm về **MLX / Apple Silicon**: Huấn luyện AI chuyên biệt cho máy Mac.
- Các chỉ số cấu hình (Hyper-parameters): `learning_rate` (tốc độ học), `batch_size` (cỡ khối), `epochs` (số vòng lặp qua dữ liệu).

---

## 📍 Mức 4: Thực hành Kỹ thuật (✅ Đã hoàn thành)
*(Lưu ý: Chúng ta đã sử dụng Python và Framework MLX để tối ưu cho chip M1)*

**4. Cài đặt Môi trường Hugging Face & MLX**
- Làm quen với nền tảng Hugging Face và tải mô hình gốc.
- Cài đặt hệ sinh thái MLX của Apple (`mlx`, `mlx_lm`).

**5. Viết Code Huấn Luyện (Supervised Fine-Tuning với MLX Lora)**
- Tải mô hình `Llama-3.1-8B-Instruct-4bit` được tối ưu.
- Xử lý chia tách dữ liệu `train.jsonl` và `valid.jsonl`.
- Thiết lập và khởi động quá trình máy học (100 Iterations).
- Giám sát biểu đồ Loss và quản lý RAM/Swap hợp lý.

---

## 📍 Mức 5: Triển khai & Kiểm thử (✅ Đã hoàn thành)
**6. Ghép Trọng số & Suy luận (Inference)**
- Đã tạo thành công file Adapter (kỹ năng chứng khoán).
- Viết script Python (`mlx_test.py`) để chat với model do chính bạn vừa tạo ra và tận hưởng thành quả.

---

## 📍 Mức 6: Kiến trúc Trí nhớ và Dữ liệu AI (✅ Đã hoàn thành)
Hệ thống AI thực tế cần một Hệ sinh thái lưu trữ để mở rộng bài toán ra môi trường Production:

**7. Memory & Context Window (Trí nhớ ngắn hạn)**
- Đã tích hợp MongoDB lưu trữ Session Chat.
- Duy trì Sliding Window Context cho các hội thoại liên tục.

**8. Retrieval-Augmented Generation (RAG - Đọc tài liệu)**
- Đã ứng dụng ChromaDB làm Vector Database.
- Đã tích hợp LangChain để Chunking & Embedding tài liệu.
- Xây dựng thành công RAG Context Injection vào Llama/GPT.

**9. DataLake & Training Archive (Trí nhớ dài hạn)**
- Đã thiết lập Data Lake trên AWS S3.
- Cấu hình luồng Zero-touch pipeline: Kéo thẳng dữ liệu từ S3 -> LangChain -> Vector DB.

---

## 📍 Mức 7: Xây dựng Backend Thực Tế (API Router) 🚀 [Kế hoạch tiếp theo]
Mô hình AI và Trí nhớ đã có, nhưng chúng đang chạy qua Command Line (Terminal). Để người dùng mang lên Web hoặc App Mobile, chúng ta cần một máy chủ API (Backend Server).

**10. Xây dựng Core API System (Express.js / FastAPI)**
- Thiết lập Router để nhận Request (ví dụ: POST `/api/v1/chat`).
- Tổ chức kiến trúc MVC (Model - View - Controller) cho Node.js/Python server.

**11. Kết nối Backend với Hệ sinh thái AI**
- Gom RAG (Chroma), Database (Mongo), và LLM (OpenAI/Local) vào nằm sau một Endpoints.
- Truyền nhận Session ID qua API thay vì biến Hardcode.

**12. Rate Limiting & Bảo mật API**
- Quản lý Traffic, chặn Spam User.
- Sinh JWT Token hoặc API Keys phân quyền gọi Model.

# Vector Memory & RAG (Retrieval-Augmented Generation)

Thư mục này chứa hệ thống "Trí nhớ dài hạn" sử dụng **ChromaDB**. Mục tiêu là cho phép AI tra cứu dữ liệu từ hàng ngàn file tài liệu (PDF, Word, CSV) mà không làm tốn quá nhiều Token.

## 🎯 Mục Tiêu (Phase 6 - Part 2)
1. **Trích xuất (Ingestion)**: Đọc nội dung từ các file tài liệu người dùng tải lên.
2. **Băm nhỏ (Chunking)**: Chia nhỏ văn bản thành các đoạn (ví dụ: mỗi đoạn 500 từ) để AI dễ tiêu hóa.
3. **Nhúng (Embedding)**: Biến văn bản thành các dãy số (Vector) đại diện cho ý nghĩa của nó.
4. **Lưu trữ (Vector Store)**: Lưu các Vector vào **ChromaDB**.
5. **Truy xuất (Retrieval)**: Khi user hỏi, AI sẽ tìm các đoạn văn bản có ý nghĩa "gần giống" nhất để trả lời.

## 🏗️ Kiến trúc Hệ thống (Architecture)

### 1. Công nghệ sử dụng
- **ChromaDB**: Cơ sở dữ liệu Vector mã nguồn mở, chạy cực nhanh trên máy Local hoặc Server.
- **Embedding Model**: Sử dụng `text-embedding-3-small` (OpenAI) hoặc `mxbai-embed-large` (Local).
- **LangChain / LlamaIndex**: Thư viện điều phối việc đọc file và tìm kiếm.

### 2. Quy trình RAG (Flow)
1. **User hỏi**: "Giá cổ phiếu FPT năm 2023 biến động thế nào?"
2. **Tìm kiếm**: Hệ thống tìm trong ChromaDB các đoạn văn bản nói về "FPT", "giá", "2023".
3. **Kèm ngữ cảnh**: Lấy 3 đoạn văn bản liên quan nhất kẹp vào Prompt.
4. **Trả lời**: AI đọc 3 đoạn đó và trả lời chính xác dựa trên tài liệu.

## 🚀 Lộ trình Thực hiện (Roadmap)

- [ ] **Bước 1: Cài đặt ChromaDB**
  - Chạy `npm install chromadb openai langchain` (nếu dùng Node.js) hoặc bản Python.
  - Khởi tạo client kết nối tới ChromaDB.

- [ ] **Bước 2: Hệ thống nhúng (Embedding Pipeline)**
  - Viết script `ingest.js` để đọc thư mục `documents/`.
  - Thực hiện Chunking và đẩy dữ liệu lên ChromaDB.

- [x] **Bước 3: Tích hợp Chat với RAG**
  - Cập nhật file `chat.js` để trước khi hỏi OpenAI, nó sẽ ghé qua ChromaDB để lấy thêm tài liệu tham khảo.

---

## 🛠️ Trải nghiệm LangChain Pipeline (MỚI)

Để chứng minh sức mạnh thực sự của hệ thống RAG quy mô lớn, chúng ta đã xây dựng một Pipeline tự động hoàn toàn (Zero-touch) bằng cách sử dụng sức mạnh kết hợp của `LangChain`, `AWS S3`, và `ChromaDB Cloud`.

### Kiến trúc "Dòng chảy dữ liệu" (Data Flow) trong `langchain_ingest.js`

File **`langchain_ingest.js`** mô phỏng một quy trình chuẩn mực cấp doanh nghiệp (Enterprise-grade Pipeline):

```mermaid
graph TD;
    A[S3 Data Lake] -->|1. Stream Download| B(LangChain CSV Parser)
    B -->|2. Trích xuất Text| C{Chunking System}
    C -->|3. Chia nhỏ + Ghép Metadatas| D[OpenAI Embeddings]
    D -->|4. Batch Processing 20 items/lần| E[(ChromaDB Cloud)]
    
    style A fill:#ff9900,stroke:#333,stroke-width:2px
    style D fill:#10a37f,stroke:#333,stroke-width:2px
    style E fill:#fc5200,stroke:#333,stroke-width:2px
```

### Tại sao chúng ta lại xây dựng Pipeline này?

Thay vì đọc file CSV cục bộ, kịch bản này chứng minh hệ thống của bạn đã sẵn sàng cho Cloud:
1. **Đọc từ nguồn thật (Source of Truth):** Kéo trực tiếp bộ dữ liệu `GPUs_100_200.csv` đang nằm an toàn trên AWS S3 Data Lake.
2. **Chunking thông minh:** Thay vì chỉ nhét thô từng cột data vào AI, chúng ta dùng code để ghép các trường (Name, Memory, Clock...) thành những câu văn dài chuẩn ngữ nghĩa (Semantic Text). Điều này giúp Vector của OpenAI hiểu chính xác *ý nghĩa* của từng con GPU.
3. **Batching (Xử lý hàng loạt):** Gọi API OpenAI và bắn lên Chroma Cloud theo từng cụm 20 bản ghi một lúc. Giúp script không bị "sặc" (Rate Limit) và chạy cực kỳ mượt mà.

### Cách chạy thử Pipeline

Bạn hãy chạy lệnh sau:
```bash
node langchain_ingest.js
```

Sau khi chạy xong, dữ liệu Vector sẽ nằm gọn trong Collection name: **`gpu_knowledge_langchain`**. Bộ não kiến thức này luôn sẵn sàng cho bước tiếp theo: Cắm vào `chat.js`!

---
*Ghi chú: Khác với MongoDB lưu lịch sử chat, ChromaDB sẽ lưu trữ kiến thức chuyên sâu từ tài liệu.*

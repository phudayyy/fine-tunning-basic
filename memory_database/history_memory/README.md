# Memory Database & Context Window Manager

Thư mục này chứa mã nguồn và kế hoạch xây dựng hệ thống "Trí nhớ ngắn hạn" cho mô hình AI. Mục tiêu là giúp AI nhớ được ngữ cảnh của cuộc trò chuyện trước đó (Context Window) thay vì chỉ trả lời từng câu đơn lẻ.

## 🎯 Mục Tiêu Khóa Học (Phase 6 - Part 1)
1. **Lưu trữ Lịch sử**: Ghi lại mọi tin nhắn (User và AI) vào cơ sở dữ liệu.
2. **Quản lý Phiên (Session Management)**: Tách biệt lịch sử chat dựa trên `session_id` để AI phân biệt được các cuộc hội thoại khác nhau.
3. **Tiêm Ngữ cảnh (Context Injection)**: Trước khi gửi câu hỏi mới lên API, tự động truy xuất `N` tin nhắn gần nhất và ghép vào Prompt.

## 🏗️ Kiến trúc Hệ thống (Architecture Plan)

### 1. Lựa chọn Cơ sở dữ liệu
Chúng ta sẽ bắt đầu với **MongoDB** (hoặc SQLite/Local JSON nếu cấu hình đơn giản). MongoDB rất phù hợp để lưu trữ cấu trúc dạng văn bản JSON của các Prompt (`role`, `content`).

### 2. Thiết kế Cấu trúc Dữ liệu (Schema Design)
Mỗi Session sẽ chứa một mảng các tin nhắn. Cấu trúc dự kiến:
```json
{
  "session_id": "chat_stock_123",
  "user_id": "phu_admin",
  "created_at": "2026-03-30T10:00:00Z",
  "messages": [
    {
      "role": "user",
      "content": "Phân tích mã FPT hôm nay",
      "timestamp": "2026-03-30T10:01:00Z"
    },
    {
      "role": "assistant",
      "content": "Giá FPT hiện tại đang...",
      "timestamp": "2026-03-30T10:01:30Z"
    }
  ]
}
```

### 3. Quy trình Xử lý (Flow)
Khi người dùng chat tin nhắn mới:
1. **Lấy Lịch sử**: Hệ thống truy vấn Database bằng `session_id` để lấy 10 tin nhắn gần nhất.
2. **Tạo Cửa sổ Ngữ cảnh (Sliding Window)**: Ghép 10 tin nhắn cũ với tin nhắn mới thành một mảng `messages` chuẩn của LLM.
3. **Gửi API**: Đẩy toàn bộ mảng `messages` đó lên Llama/Gemini API.
4. **Lưu lại**: Nhận kết quả từ AI, lưu cả câu hỏi mới của User và câu trả lời của AI vào Database để dùng cho lần sau.

## 🚀 Lộ trình Thực hiện (Implementation Steps)

- [ ] **Bước 1: Khởi tạo Project & DB**
  - Chạy `npm init -y` trong thư mục này.
  - Cài đặt thư viện: `npm install mongoose dotenv` (nếu dùng MongoDB).
  - Setup kết nối Database (`db.js`).

- [ ] **Bước 2: Xây dựng Model & Hàm xử lý**
  - Tạo file `models/ChatHistory.js` định nghĩa Schema.
  - Viết các hàm: `saveMessage(session, role, content)` và `getHistory(session)`.

- [ ] **Bước 3: Tích hợp API (Context Injector)**
  - Viết file `chat.js` mô phỏng một vòng lặp chat qua Terminal.
  - Mỗi khi Gõ enter -> Lưu DB -> Ghép Context -> Gọi LLM -> In kết quả -> Lưu DB.

- [ ] **Bước 4: Tối ưu Token Limit**
  - Cắt bớt lịch sử lưu trong Context nếu mảng `messages` vượt quá số lượng 512 Tokens (giới hạn của máy Mac hiện tại).

---
*Tiếp theo, hãy bắt đầu thực hiện **Bước 1** bằng cách cung cấp thông tin Database bạn muốn dùng (Ví dụ MongoDB Atlas hay MongoDB cài trên máy).*

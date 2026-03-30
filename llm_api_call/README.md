# Kế hoạch Tích hợp LLM API (OpenAI & Gemini) bằng Node.js

Dưới đây là kế hoạch chi tiết từng bước để xây dựng một bộ module bằng **Node.js** giúp gọi API tới OpenAI (GPT) và Google (Gemini). Mã nguồn được thiết kế tách biệt theo từng model (model-specific) trong thư mục `services`.

---

## Cấu trúc thư mục dự án
```text
.
├── .env                  # Chứa các biến môi trường bảo mật (API keys)
├── .gitignore            # Khai báo các thư mục/file (như .env) không đưa lên Git
├── package.json          # File cấu hình và quản lý thư viện Node.js
├── index.js              # File chạy chính (Entry point), chứa kịch bản kiểm thử
└── services/
    ├── openai.js         # Phân giải gọi API của riêng OpenAI
    └── gemini.js         # Phân giải gọi API của riêng Google Gemini
```

## Bước 1: Khởi tạo dự án & Môi trường Node.js
1. Khởi tạo một dự án Node.js mới và tạo file cấu hình: `npm init -y`.
2. Cài đặt các thư viện lõi (dependencies):
   - `dotenv`: Sử dụng để đọc các thiết lập bảo mật (API keys) từ file `.env`.
   - `openai`: SDK thư viện chính thức của OpenAI.
   - `@google/generative-ai`: SDK thư viện chính thức của Google Gemini.
   *Lệnh cài đặt: `npm install dotenv openai @google/generative-ai`*

## Bước 2: Thiết lập API Keys (.env)
1. **Lấy Key:** 
   - Lấy OpenAI API Key từ [platform.openai.com](https://platform.openai.com/).
   - Lấy Gemini API Key từ [Google AI Studio](https://aistudio.google.com/).
2. **Cấu hình file `.env`:** Tại thư mục gốc của dự án, mở file có tên là `.env` và nhập vào:
   ```env
   OPENAI_API_KEY="sk-thay_bang_key_openai_cua_ban"
   GEMINI_API_KEY="ai-thay_bang_key_gemini_cua_ban"
   ```

## Bước 3: Viết mã nguồn Services
Mỗi API của các nhà cung cấp sẽ nằm ở một file riêng trong thư mục `services/` để chia để trị (Separation of Concerns).
1. **`services/openai.js`**: Khởi tạo cấu hình OpenAI Client với SDK `openai` và viết hàm bất đồng bộ thực hiện kết nối. Cung cấp hàm export: `module.exports = { callOpenAI }`.
2. **`services/gemini.js`**: Tương tự, sử dụng SDK `@google/generative-ai` với từ khóa `model.generateContent()` để trả về văn bản. Cung cấp hàm export: `module.exports = { callGemini }`.

## Bước 4: Kiểm thử thông qua App Entry (`index.js`)
Import định tuyến cả hai hàm `callOpenAI` và `callGemini` vào file `index.js`. Viết một kịch bản gọi tự động cả 2 API lần lượt để biểu diễn kết quả ra màn hình.

*Với mã code mà tôi đã tạo trong project, bạn chỉ cần nhập KEY vào `.env` rồi chạy thử: `node index.js`.*

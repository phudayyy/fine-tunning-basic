# Hướng Dẫn Kỹ Năng 2: Data Preparation (Chuẩn bị dữ liệu cho LLM)

Kỹ thuật Fine-tuning (cụ thể là **Supervised Fine-Tuning - SFT**) yêu cầu bộ dữ liệu tuân thủ một cấu trúc rất nghiêm ngặt. Khi được đưa đúng dạng, mô hình sẽ học được cách liên kết giữa "Câu hỏi từ người dùng" và "Câu trả lời mẫu".

Ở bước này, chúng ta sẽ tìm hiểu 2 dạng dữ liệu JSONL (JSON Lines) tiêu chuẩn và phổ biến nhất thế giới hiện nay, đồng thời lên kế hoạch tự động hóa việc tạo tổ hợp dữ liệu này.

---

## 1. Các định dạng dữ liệu (Data Formats) tiêu chuẩn

### A. Định dạng Alpaca (Alpaca Format)
Đây là cấu trúc cổ điển và dễ hiểu nhất, khởi xướng bởi Standford Alpaca. Nó chia rõ ràng các cấu phần của một lệnh điều khiển. Hiện tại nó thường được dùng khi Fine-tune các mô hình làm toán, lập trình hoặc hỏi-đáp (Q&A) đơn lượt.

**Cấu trúc 1 dòng dữ liệu huấn luyện:**
```json
{
  "instruction": "Bạn là một chuyên gia về sức khỏe. Hãy trả lời câu hỏi định bệnh dưới đây.",
  "input": "Tôi bị đau đầu kèm sổ mũi lúc sáng sớm thì bị gì?",
  "output": "Dựa trên triệu chứng, có thể bạn đang bị viêm xoang hoặc cảm lạnh. Bạn nên giữ ấm vùng cổ và..."
}
```
* **instruction**: Chỉ dẫn hệ thống (System Prompt) phân phó vai trò cho AI.
* **input**: Đầu vào dữ liệu hoặc câu hỏi người dùng nhập (có thể để trống `""` nếu instruction đã kiêm luôn câu hỏi).
* **output**: Câu trả lời xuất sắc (Ground Truth) mà bạn muốn AI học thuộc.

### B. Định dạng ChatML / OpenAI Format (Được khuyên dùng nhất)
Định dạng này hiện đang là **Tiêu chuẩn vàng (Golden Standard)** cho hầu hết các model hiện đại (như Llama 3, Qwen, Mistral). Cấu trúc của nó y hệt như những dữ liệu bạn đẩy đi qua API hồi nãy. Tính năng đáng giá nhất của nó là hỗ trợ **hội thoại nhiều lượt (Multi-turn)** vô cùng dễ dàng.

**Cấu trúc 1 dòng dữ liệu huấn luyện:**
```json
{
  "messages": [
    { "role": "system", "content": "Bạn là trợ lý AI chuyên về Coder." },
    { "role": "user", "content": "Khai báo biến trong JS thế nào?" },
    { "role": "assistant", "content": "Bạn có thể dùng `let`, `const`, hoặc `var`." },
    { "role": "user", "content": "Cái nào thì không cho phép thay đổi giá trị?" },
    { "role": "assistant", "content": "Đó chính là `const`. Khi khai báo bằng `const`, bạn không thể gán lại giá trị mới cho nó." }
  ]
}
```

---

## 2. So sánh chuyên sâu: Nên chọn Alpaca hay ChatML để Train?

Đây là câu hỏi quan trọng nhất khi bắt đầu chuẩn bị dữ liệu. Sự khác biệt nằm ở "Tư duy" mà bạn muốn mô hình học được:

| Đặc điểm | Định dạng Alpaca | Định dạng ChatML |
| :--- | :--- | :--- |
| **Mục tiêu chính** | Học thuộc lòng tác vụ (Task-oriented) | Học hành vi hội thoại (Behavior-oriented) |
| **Khả năng ghi nhớ** | Kém. Mỗi dòng là một yêu cầu độc lập. | Tốt. Học cách xử lý ngữ cảnh từ các câu trước. |
| **Độ linh hoạt** | Thấp. Khó xử lý nếu người dùng hỏi dồn dập. | Cao. Chuẩn hóa cho các Chatbot hiện đại. |
| **Độ khó chuẩn bị** | Dễ. Chỉ cần cặp Câu hỏi - Câu trả lời. | Phức tạp hơn chút. Cần cấu trúc mảng lồng nhau. |

### Lời khuyên cho bạn:
- **Nên dùng Alpaca khi:** Bạn chỉ muốn AI làm đúng một việc duy nhất (ví dụ: Chuyên tóm tắt, Chuyên dịch thuật, Chuyên viết code). Bạn đẩy 1 văn bản vào, nó trả ra 1 kết quả rồi kết thúc.
- **Nên dùng ChatML khi:** Bạn muốn tạo một **AI Agent** thực thụ. Một con bot có thể chào hỏi, nhớ được người dùng vừa nói gì ở câu trước, và giữ được một "tính cách" (Persona) xuyên suốt cuộc trò chuyện.

**Kết luận:** Vì mục tiêu của bạn là học Fine-tuning để tạo các ứng dụng thông minh, tôi khuyên bạn nên bắt đầu ngay với **ChatML**. Đây là xu hướng của tất cả các mô hình mã nguồn mở mạnh nhất hiện nay (Llama 3, Qwen 2, ...). Khi bạn train bằng ChatML, mô hình sẽ không chỉ học kiến thức mà còn học được cách "đối đáp" mượt mà.

---

## 3. Kế hoạch của chúng ta: Dùng Automation để sinh Dữ Liệu

Việc bạn tự ngồi gõ tay hàng trăm câu hỏi và đáp án mẫu (JSON) là điều tốn vô vàn thời gian. Vì vậy, chúng ta sẽ **tận dụng chính Kỹ năng 1 (Gọi LLM API)** bạn vừa học để giải bài toán này!

### Lộ trình 3 bước giải quyết Data:
- **Bước 1 (Lên ý tưởng):** Bạn chỉ cần quyết định xem mình muốn dạy cho AI "kỹ năng/ngành nghề" gì. (Ví dụ: *AI chuyên trả lời review khách hàng Shopee, AI chuyên tư vấn luật doanh nghiệp, AI chuyên phân tích tin tức chứng khoán...*)
- **Bước 2 (Viết Script tự động bằng Node.js):** Chúng ta sẽ viết tiếp một script Node.js. Script này sẽ dùng API của GPT (hoặc Gemini) chạy 1 vòng lặp (loop), tự động "đẻ" ra cho bạn khoảng 50-100 bộ hỏi đáp xuất sắc theo đúng format ChatML dựa trên chủ đề của bạn.
- **Bước 3 (Ghi file `.jsonl`):** Code chạy xong sẽ lưu toàn bộ 100 câu hội thoại này ra một tệp có đuôi `.jsonl` (cứ mỗi dòng là 1 object JSON). Tệp `.jsonl` này chính là **món ăn hoàn hảo nhất** để vứt vào lò đào tạo mô hình.

---
👉 **Hành động tiếp theo:** Nếu bạn đã nắm được lý thuyết 2 định dạng trên, hãy chọn ra 1 "Vai trò" mà bạn muốn AI của bạn học được. Chúng ta sẽ dùng Node.js viết công cụ sinh dữ liệu ngay lập tức!

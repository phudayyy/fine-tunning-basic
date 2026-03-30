# Hướng Dẫn Kỹ Năng 3: Lý Thuyết & Kế Hoạch Huấn Luyện (Fine-Tuning) bằng LoRA/QLoRA

Chào mừng bạn đến với trái tim của toàn bộ khóa học này: **Làm sao để nhồi dữ liệu (Data Vàng) vào một mô hình AI khổng lồ (Base Model) có sẵn?**

Trước đây, để huấn luyện lại một mô hình hàng tỷ tham số (Full Fine-Tuning), bạn cần cả một dàn siêu máy tính (clusters of GPUs) trị giá hàng chục tỷ đồng. Tuy nhiên, giới khoa học đã phát minh ra **PEFT (Parameter-Efficient Fine-Tuning)** – một hệ tư tưởng cho phép bạn làm điều đó chỉ với 1 Card Đồ Họa (GPU) bình thường.

Và "ngôi sao sáng nhất" trong họ PEFT chính là **LoRA** và phiên bản nâng cấp **QLoRA**.

---

## 1. LoRA (Low-Rank Adaptation) là gì?

Thay vì đập đi xây lại hoặc tinh chỉnh toàn bộ Hàng Tỷ Nơ-ron (tham số) của mô hình gốc, **LoRA sử dụng một "Mẹo": Khóa cứng (Freeze) mô hình gốc lại, và chỉ huấn luyện một Lớp mặt nạ nhỏ (Adapter) dán đè lên.**

**Ví dụ thực tế:** 
Khối lượng kiến thức của mô hình gốc (Base Model như Llama-3) giống như một cuốn Bách Khoa Toàn Thư dày 10.000 trang đã được in cố định (Bạn không thể tẩy xóa hay sửa nội dung trong đó được nữa).
- Nếu dùng phương pháp cũ (Full Fine-tuning), mỗi lần muốn nó học thêm về "Chứng khoán Việt Nam", bạn phải in lại toàn bộ 10.000 trang cũ kèm 10 trang mới. Cực kỳ tốn kém!
- **Dùng LoRA:** Bạn chỉ cần in thêm 1 cuốn sổ tay mỏng 10 trang (Adapter) chuyên viết về Chứng Khoán Việt Nam. Khi người dùng hỏi đáp, AI sẽ cầm cuốn Bách khoa (Base) bằng tay trái, nhẩm kèm kiến thức trong Sổ tay Chứng Khoán (LoRA Adapter) bằng tay phải.

**Lợi ích:** 
- Nhanh gấp 10 lần.
- Dung lượng Adapter cực nhẹ (thường chỉ vài trăm MB thay vì hàng chục GB).
- Hoàn toàn KHÔNG làm AI quên đi kiến thức cũ (Catastrophic Forgetting).

---

## 2. QLoRA (Quantized LoRA) là gì?

**Q (Quantization - Lượng Tử Hóa)** là nghệ thuật "Ép Cân" mô hình.

Mô hình gốc Llama-3 8B nặng tới 16GB RAM. Nếu máy tính của bạn chỉ có card màn hình (VRAM) 8GB thì sao mà chứa đủ?
==> **QLoRA** sẽ dùng thuật toán toán học nén các con số (từ độ phân giải cao 16-bit xuống còn độ phân giải thấp 4-bit). Nhờ vậy, mô hình 16GB bị ép nhỏ lại chỉ còn 5GB, vừa vặn chui lọt vào Card màn hình của máy tính cá nhân để bắt đầu việc Huấn luyện LoRA.

👉 **Tóm lại, Combo QLoRA = Ép nhỏ mô hình gốc (Q) + Gắn sổ tay học lệnh (LoRA).**

---

## 3. Kế hoạch Code: Nhồi Data vào Model như thế nào?

Để nhồi 129 câu dữ liệu `cleaned_stock_market_data.jsonl` vào bộ não AI, đoạn code Python của chúng ta sắp viết ở Bài 4 sẽ đi qua đúng **4 Bước Lắp Ráp**:

### Bước 1: Chuẩn bị Cỗ máy (Load Model + Tokenizer)
Chúng ta sẽ tải mô hình Llama-3 (hoặc Qwen, Mistral) từ HuggingFace xuống. Áp dụng ngay thuật toán lượng tử hóa (bitsandbytes 4-bit) để ép cân mô hình cho vừa RAM.

### Bước 2: Bơm Dữ Liệu (Load Dataset)
Chúng ta sẽ viết lệnh đọc file `.jsonl` kia, và dùng Tokenizer để chặt từng chữ (Token) trong câu hỏi, biến chúng thành các con số toán học (Ma trận) mà AI có thể hiểu.

### Bước 3: Định dạng LoRA (Config Adapter)
Cấu hình "Cuốn sổ tay" LoRA: Quy định kích thước cuốn sổ (Rank - r), tốc độ học (Learning Rate), và gắn cuốn sổ đó vào các vị trí Nơ-ron trọng yếu (thường là lớp Attention).

### Bước 4: Khởi động Động cơ (SFTTrainer)
Sử dụng thư viện cực mạnh có tên là `SFTTrainer` (Supervised Fine-Tuning Trainer) của Hugging Face.
Chúng ta sẽ khai báo: `Trainer(model, dataset, lora_config)`. 
Sau đó bấm hàm `.train()` và ngồi xem AI đọc đi đọc lại 129 mẫu dữ liệu của bạn hàng ngàn lần (Epochs) cho đến khi thuộc lòng cách nói như một chuyên gia chứng khoán!

---
🎯 **Hành động tiếp theo:** Bước 4 (Coding Python thực thụ) đang chờ đón bạn. Bạn cần cài đặt ngôn ngữ Python và các thư viện Machine Learning trên máy của mình. Bạn đã sẵn sàng cài đặt hệ sinh thái Hugging Face chưa?

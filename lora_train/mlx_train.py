import os
import json

# 1. Chuẩn bị thư mục dữ liệu cho MLX
# MLX yêu cầu dữ liệu nằm trong một folder với tên train.jsonl và valid.jsonl
data_dir = "data"
if not os.path.exists(data_dir):
    os.makedirs(data_dir)

source_file = "../data_preparation/cleaned_stock_market_data.jsonl"
print(f"📂 Đang chuẩn bị dữ liệu từ {source_file}...")

if os.path.exists(source_file):
    with open(source_file, "r", encoding="utf-8") as f:
        lines = f.readlines()
    
    # Chia dữ liệu: 110 câu để huấn luyện, số còn lại để kiểm thử (validation)
    train_lines = lines[:110]
    valid_lines = lines[110:]
    
    with open(os.path.join(data_dir, "train.jsonl"), "w", encoding="utf-8") as f:
        f.writelines(train_lines)
    with open(os.path.join(data_dir, "valid.jsonl"), "w", encoding="utf-8") as f:
        f.writelines(valid_lines)
    
    print("✅ Đã tạo thư mục lora_train/data/ phục vụ MLX.")
else:
    print("❌ Không tìm thấy file dữ liệu gốc!")

# 2. Hướng dẫn chạy huấn luyện
print("\n" + "="*50)
print("🚀 HƯỚNG DẪN HUẤN LUYỆN TRẠM (8GB RAM)")
print("="*50)
print("Vì máy của bạn là Mac M1 8GB, chúng ta sẽ dùng cấu hình 'siêu nhẹ' sau:")
print("Bạn copy toàn bộ dòng lệnh (1 dòng duy nhất) dưới đây dán vào Terminal và nhấn Enter:\n")
print("python -m mlx_lm.lora --model meta-llama/Llama-3.1-8B-Instruct --data ./data --train --iters 100 --batch-size 1 --num-layers 4 --max-seq-length 512 --val-batches 2 --learning-rate 1e-5\n")
print("(Giải thích: Giảm xuống 4 lớp và 512 tokens để tránh bị đứng máy do hết RAM)")
print("="*50)


import os
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from trl import SFTTrainer, SFTConfig
from datasets import load_dataset

# 1. Cấu hình
model_id = "meta-llama/Llama-3.1-8B-Instruct"  # Cần được Meta cấp quyền trên Hugging Face
dataset_path = "../data_preparation/cleaned_stock_market_data.jsonl"
output_dir = "./llama3-stock-analyst-lora"

# Kiểm tra thiết bị (Apple Silicon vs NVIDIA vs CPU)
device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
print(f"🚀 Đang sử dụng thiết bị: {device.upper()}")

# 2. Tải Tokenizer
print("⏳ Đang tải Tokenizer...")
tokenizer = AutoTokenizer.from_pretrained(model_id)
# Llama-3 thường dùng <|end_of_text|> làm pad token nếu không có sẵn
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token

# 3. Tải Mô Hình với QLoRA (4-bit)
# Lưu ý: bitsandbytes 4-bit hiện hỗ trợ tốt nhất trên NVIDIA GPU.
# Trên Mac (Apple Silicon), AutoModel sẽ cố gắng load nhưng có thể gặp giới hạn.
print("⏳ Đang tải Mô Hình (4-bit quantization)...")
bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.bfloat16,
    bnb_4bit_use_double_quant=True,
)

# Nếu máy không có GPU NVIDIA, ta nên bỏ bitsandbytes hoặc load ở 8-bit/float16 tùy RAM.
# Ở đây ta giữ cấu hình chuẩn QLoRA để học tập.
model = AutoModelForCausalLM.from_pretrained(
    model_id,
    quantization_config=bnb_config,
    device_map="auto",
    trust_remote_code=True
)

# 4. Cấu hình LoRA (LoRA Adapters)
print("⏳ Cấu hình LoRA Adapters...")
lora_config = LoraConfig(
    r=16,           # Rank: độ rộng của ma trận cộng thêm
    lora_alpha=32,  # Độ mạnh của adapter
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM",
)

# Chuẩn bị mô hình cho k-bit training
model = prepare_model_for_kbit_training(model)
model = get_peft_model(model, lora_config)
model.print_trainable_parameters()

# 5. Tải Dữ Liệu
print(f"⏳ Đang tải dữ liệu từ {dataset_path}...")
dataset = load_dataset("json", data_files=dataset_path, split="train")

# 6. Thiết lập tham số huấn luyện (SFTConfig)
training_args = SFTConfig(
    output_dir=output_dir,
    dataset_text_field="messages",  # TRL sẽ tự động parse chat format từ file jsonl
    max_steps=100,                  # Chỉ chạy 100 bước để thử nghiệm
    per_device_train_batch_size=1,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,             # Tốc độ học chuẩn cho LoRA
    logging_steps=10,
    save_strategy="steps",
    save_steps=50,
    bf16=True if torch.cuda.is_available() else False, # bf16 tốt nhất cho Llama-3 (nếu có CUDA)
    fp16=False,
    max_seq_length=512,
    packing=False,
)

# 7. Khởi tạo Trainer
trainer = SFTTrainer(
    model=model,
    train_dataset=dataset,
    args=training_args,
    tokenizer=tokenizer,
)

# 8. Bắt đầu Huấn Luyện
print("🔥 Đang bắt đầu huấn luyện...")
trainer.train()

# 9. Lưu kết quả (Chỉ lưu Adapter - siêu nhẹ)
trainer.save_model(output_dir)
print(f"✅ Hoàn tất! LoRA Adapter đã được lưu tại: {output_dir}")

import mlx_lm
import argparse

def test_inference(prompt, adapter_path="adapters"):
    model_id = "mlx-community/Llama-3.1-8B-Instruct-4bit"
    
    print(f"\n--- 🤖 ĐANG NẠP MÔ HÌNH VÀ ADAPTER ({adapter_path}) ---")
    
    # Load model and tokenizer
    model, tokenizer = mlx_lm.load(model_id, adapter_path=adapter_path)
    
    # Format message for Llama 3
    messages = [
        {"role": "system", "content": "Bạn là chuyên gia phân tích thị trường chứng khoán Việt Nam tài ba."},
        {"role": "user", "content": prompt}
    ]
    
    # Convert messages to a formatted prompt string for Llama 3
    formatted_prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    
    print(f"\n--- 📝 ĐANG PHÂN TÍCH: {prompt} ---\n")
    
    # Generate text
    response = mlx_lm.generate(
        model=model,
        tokenizer=tokenizer,
        prompt=formatted_prompt,
        max_tokens=500,
        verbose=True
    )
    
    return response

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompt", type=str, default="Phân tích mã cổ phiếu FPT dựa trên các chỉ số tài chính gần đây.", help="Câu hỏi kiểm tra AI")
    args = parser.parse_args()
    
    test_inference(args.prompt)

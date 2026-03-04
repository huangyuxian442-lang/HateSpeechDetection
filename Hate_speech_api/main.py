import re
import pickle
import sys
from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # ဒါက အကုန်ခွင့်ပြုတာမို့ စမ်းသပ်စဉ်မှာ အကောင်းဆုံးပါ
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ၁။ Tokenizer ကို အပေါ်ဆုံးမှာ အရင်သတ်မှတ်ပါ (Pickle က ဒါကို အရင်မြင်ဖို့ လိုပါတယ်)
def myanmar_tokenizer(text):
    pattern = r"(?:[ေ-ဲ][\u1000-\u1021]|(?:(?![ေ-ဲ])[\u1000-\u1021]))[\u102C-\u103E]*"
    return re.findall(pattern, str(text))

# ၂။ Pickle က 'myanmar_tokenizer' ကို __main__ module ထဲမှာ ရှာနိုင်အောင် ချိတ်ပေးခြင်း
import __main__
__main__.myanmar_tokenizer = myanmar_tokenizer

# ၃။ ပြီးမှ Model နဲ့ Vectorizer ကို Load လုပ်ပါ
try:
    # ဖိုင်လမ်းကြောင်း မှန်ကန်ကြောင်း သေချာပါစေ
    model = pickle.load(open('hate_speech_model.pkl', 'rb'))
    vectorizer = pickle.load(open('vectorizer.pkl', 'rb'))
    print("Model and Vectorizer Loaded Successfully! ✅")
except Exception as e:
    print(f"Error loading model: {e}")

class ChatInput(BaseModel):
    message: str

ျ

@app.get("/")
def home():
    return {"status": "API is running!"}

@app.post("/predict")
async def predict_speech(data: ChatInput):
    try:
        vec = vectorizer.transform([data.message])
        result = model.predict(vec)[0]
        
        # Percentage တွက်ချက်ခြင်း
        prob = model.predict_proba(vec)[0]
        confidence_value = max(prob) * 100 
        
        label = "Hate Speech" if result == 1 else "Normal"
        
        # 'confidence' ဆိုတဲ့ နာမည်နဲ့ ပို့ပေးပါ
        return {
    "reply": label, 
    "confidence": f"{confidence_value:.2f}%",  # ဒီ key နာမည်ကို React က ဖတ်မှာပါ
    "input": data.message
}
    except Exception as e:
        return {"error": str(e)}
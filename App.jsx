import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Send, ShieldAlert, CheckCircle, Plus, 
  Settings, LogOut, Globe, 
  AlertCircle, Info, Trash2, Cpu, Loader2
} from 'lucide-react';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState("");
  const [input, setInput] = useState("");
  const [lang, setLang] = useState("EN"); 
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Content Dictionary for Localization
  const content = {
    EN: {
      title: "Hate Speech Detector",
      newChat: "NEW ANALYSIS",
      history: "SESSIONS",
      settings: "SETTINGS",
      logout: "LOGOUT",
      placeholder: "Type text here...",
      systemReady: "System initialized. Please input text.",
      warningTitle: "Analysis Warning",
      warningDesc: "The engine is monitoring your keystrokes for high-risk patterns.",
      detected: "Hate Pattern Detected",
      safe: "Input looks clean",
      idLabel: "Researcher ID",
      passLabel: "Access Token",
      loginBtn: "Authorize Session",
      modelLabel: "Detection Engine",
      wipeData: "WIPE LOCAL STORAGE",
      analyzing: "Analyzing...",
      error: "Server connection failed."
    },
    MM: {
      title: "အမုန်းစကား စစ်ဆေးရန်",
      newChat: "အသစ်စစ်ဆေးမည်",
      history: "မှတ်တမ်းများ",
      settings: "ပြင်ဆင်ချက်",
      logout: "ထွက်ရန်",
      placeholder: "စာသားရိုက်ထည့်ပါ...",
      systemReady: "စနစ် အဆင်သင့်ဖြစ်ပါပြီ။ စစ်ဆေးလိုသည်များကို ရိုက်ထည့်ပါ။",
      warningTitle: "စစ်ဆေးမှု သတိပေးချက်",
      warningDesc: "စနစ်မှ သင်ရိုက်နှိပ်နေသော စာသားများကို အချိန်နှင့်တပြေးညီ စောင့်ကြည့်နေပါသည်။",
      detected: "အမုန်းစကား တွေ့ရှိသည်",
      safe: "ပုံမှန်စာသား ဖြစ်ပါသည်",
      idLabel: "အသုံးပြုသူ အမည်",
      passLabel: "လျှို့ဝှက်နံပါတ်",
      loginBtn: "စနစ်ထဲသို့ဝင်မည်",
      modelLabel: "စစ်ဆေးသည့် အင်ဂျင်",
      wipeData: "မှတ်တမ်းအားလုံးဖျက်ရန်",
      analyzing: "စစ်ဆေးနေသည်...",
      error: "ဆာဗာချိတ်ဆက်မှု မအောင်မြင်ပါ။"
    }
  };

  const t = content[lang];

  // Local Storage Logic
  const [allChats, setAllChats] = useState(() => {
    const saved = localStorage.getItem('hsd_v4_uni');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [currentChatId, setCurrentChatId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('hsd_v4_uni', JSON.stringify(allChats));
  }, [allChats]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [allChats, isLoggedIn]);

  const userChats = allChats.filter(chat => chat.owner === currentUser);
  const activeChat = userChats.find(chat => chat.id === currentChatId) || userChats[0];

  const isInputRisky = input.includes("မုန်း") || input.includes("ဆဲ") || input.includes("hate");

  const handleLogin = (e) => {
    e.preventDefault();
    const user = new FormData(e.target).get("username").trim();
    if (user) {
      setCurrentUser(user);
      setIsLoggedIn(true);
      const existing = allChats.filter(c => c.owner === user);
      if (existing.length > 0) setCurrentChatId(existing[0].id);
      else createNewChat(user);
    }
  };

  const createNewChat = (userOwner = currentUser) => {
    const newId = Date.now();
    const newChat = {
      id: newId,
      owner: userOwner,
      title: lang === "EN" ? "New Analysis" : "စစ်ဆေးမှုအသစ်",
      messages: [{ text: t.systemReady, sender: "bot" }]
    };
    setAllChats(prev => [newChat, ...prev]);
    setCurrentChatId(newId);
  };

  // --- REFINED API & STATE LOGIC ---
  const handleSend = async () => {
    if (!input.trim() || !currentChatId || isLoading) return;

    const textToAnalyze = input;
    const userMsg = { text: textToAnalyze, sender: "user" };
    
    // 1. Update UI immediately with user message and set title
    setAllChats(prev => prev.map(chat => 
      chat.id === currentChatId 
      ? { 
          ...chat, 
          title: textToAnalyze.substring(0, 15), 
          messages: [...chat.messages, userMsg] 
        } 
      : chat
    ));
    
    setInput("");
    setIsLoading(true);

    try {
      const response = await axios.post('http://192.168.100.55:8000/predict', {
        message: textToAnalyze
      });

      const apiLabel = response.data.reply; 
      const apiConfidence = response.data.confidence; 
      const isHate = apiLabel === "Hate Speech";

      // 2. Build result text based on language and confidence
      const resultText = isHate 
        ? (lang === "EN" ? `Hate speech detected (${apiConfidence}).` : `အမုန်းစကား ဖြစ်နိုင်ခြေရှိပါသည် (${apiConfidence})။`) 
        : (lang === "EN" ? `Compliant text (${apiConfidence}).` : `စည်းကမ်းနှင့် ညီညွတ်ပါသည် (${apiConfidence})။`);

      const botMsg = {
        text: resultText,
        sender: "bot",
        status: isHate ? "danger" : "safe"
      };

      // 3. Update the specific chat by appending botMsg to the previous message array
      setAllChats(prev => prev.map(chat => 
        chat.id === currentChatId 
        ? { ...chat, messages: [...chat.messages, botMsg] } 
        : chat
      ));

    } catch (error) {
      console.error("API Error:", error);
      const errorMsg = { text: t.error, sender: "bot", status: "danger" };
      setAllChats(prev => prev.map(chat => 
        chat.id === currentChatId 
        ? { ...chat, messages: [...chat.messages, errorMsg] } 
        : chat
      ));
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="h-screen w-full bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[2rem] shadow-2xl border border-slate-100 p-10 text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-100">
            <ShieldAlert className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">{t.title}</h1>
          <p className="text-slate-400 text-sm mb-8 italic">University Research Access</p>
          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">{t.idLabel}</label>
            <input name="username" type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 outline-none focus:ring-2 focus:ring-blue-500" required />
            <label className="text-[10px] font-bold text-slate-400 uppercase ml-2">{t.passLabel}</label>
            <input name="password" type="password" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 outline-none focus:ring-2 focus:ring-blue-500" required />
            <button className="w-full bg-slate-900 text-white p-4 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg mt-4">{t.loginBtn}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white text-slate-900 font-sans overflow-hidden">
      
      {/* SIDEBAR */}
      <aside className="w-72 bg-slate-50 border-r border-slate-200 flex flex-col">
        <div className="p-8 flex flex-col gap-1">
          <h1 className="text-lg font-black tracking-tighter text-blue-600 uppercase">{t.title}</h1>
          <div className="h-1 w-10 bg-blue-600 rounded-full"></div>
        </div>

        <div className="p-4 flex-1">
          <button onClick={() => createNewChat()} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white p-4 rounded-2xl text-xs font-bold transition-all mb-8 shadow-lg shadow-blue-100 hover:bg-blue-700">
            <Plus size={16}/> {t.newChat}
          </button>
          
          <div className="space-y-2 overflow-y-auto max-h-[60vh]">
            <p className="text-[10px] font-black text-slate-400 uppercase px-2 tracking-widest">{t.history}</p>
            {userChats.map(chat => (
              <button key={chat.id} onClick={() => setCurrentChatId(chat.id)} className={`w-full text-left p-4 rounded-xl text-xs font-bold truncate transition-all ${chat.id === currentChatId ? 'bg-white shadow-sm border border-slate-200 text-blue-600' : 'text-slate-400 hover:bg-slate-100'}`}>
                {chat.title}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-100/50 space-y-2">
          <button onClick={() => setIsSettingsOpen(true)} className="w-full flex items-center gap-3 p-3 text-slate-500 hover:text-slate-900 text-xs font-bold transition-all">
            <Settings size={16}/> {t.settings}
          </button>
          <button onClick={() => setIsLoggedIn(false)} className="w-full flex items-center gap-3 p-3 text-red-400 hover:text-red-600 text-xs font-bold transition-all">
            <LogOut size={16}/> {t.logout}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 bg-white relative">
        <header className="h-20 border-b border-slate-100 flex items-center justify-between px-10">
          <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em]">
            <Cpu size={14}/> NLP Engine v4.0
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-bold text-slate-900">{currentUser}</p>
              <p className="text-[10px] text-green-500 font-bold uppercase tracking-widest">Active Session</p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white font-bold text-sm uppercase">{currentUser[0]}</div>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-y-auto p-10">
            <div className="max-w-2xl mx-auto space-y-8">
              {activeChat?.messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-5 rounded-3xl text-sm font-medium leading-relaxed shadow-sm border ${msg.sender === 'user' ? 'bg-blue-600 text-white border-blue-500 shadow-blue-50' : 'bg-slate-50 text-slate-700 border-slate-100'}`}>
                    {msg.text}
                    {msg.status && (
                      <div className={`mt-4 text-[10px] font-bold uppercase px-3 py-1.5 rounded-full inline-flex items-center gap-2 ${msg.status === 'danger' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
                        {msg.status === 'danger' ? <ShieldAlert size={12}/> : <CheckCircle size={12}/>}
                        {msg.status === 'danger' ? t.detected : t.safe}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-slate-50 text-slate-400 p-4 rounded-2xl flex items-center gap-2 text-xs font-bold">
                    <Loader2 size={14} className="animate-spin" /> {t.analyzing}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <aside className="w-80 border-l border-slate-100 p-8 flex flex-col gap-8 bg-slate-50/30">
            <div>
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Globe size={14}/> Language Interface
              </h3>
              <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
                <button onClick={() => setLang("EN")} className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${lang === 'EN' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400'}`}>ENGLISH</button>
                <button onClick={() => setLang("MM")} className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${lang === 'MM' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400'}`}>မြန်မာ</button>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <AlertCircle size={14}/> {t.warningTitle}
              </h3>
              <div className={`p-6 rounded-3xl border-2 transition-all duration-500 ${isInputRisky ? 'bg-red-50 border-red-200 shadow-lg shadow-red-50' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div className="flex items-start gap-3">
                   <AlertCircle size={20} className={isInputRisky ? "text-red-500 animate-pulse" : "text-slate-300"}/>
                   <div className="space-y-2">
                      <p className={`text-xs font-bold ${isInputRisky ? 'text-red-700' : 'text-slate-600'}`}>
                        {isInputRisky ? t.detected : t.warningTitle}
                      </p>
                      <p className="text-[10px] font-medium leading-relaxed text-slate-400">
                        {t.warningDesc}
                      </p>
                   </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* INPUT DOCK */}
        <div className="p-8 border-t border-slate-100 bg-white">
          <div className="max-w-3xl mx-auto flex items-center gap-4 bg-slate-50 rounded-3xl p-3 border border-slate-200 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-50 transition-all">
            <textarea 
              rows="1" 
              className="flex-1 bg-transparent p-3 outline-none text-sm font-medium resize-none disabled:opacity-50" 
              placeholder={t.placeholder} 
              value={input} 
              disabled={isLoading}
              onChange={(e) => setInput(e.target.value)} 
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            />
            <button 
              onClick={handleSend} 
              disabled={!input.trim() || isLoading} 
              className={`p-4 rounded-2xl transition-all ${input.trim() && !isLoading ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-slate-200 text-slate-400'}`}
            >
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20}/>}
            </button>
          </div>
        </div>
      </main>

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center">
              <h2 className="font-black text-sm tracking-widest text-slate-400 uppercase">{t.settings}</h2>
              <button onClick={() => setIsSettingsOpen(false)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center hover:bg-slate-100 transition-all">✕</button>
            </div>
            <div className="p-10 space-y-8">
               <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-tighter">{t.modelLabel}</span>
                  <div className="px-4 py-2 bg-slate-50 rounded-xl text-[10px] font-black border border-slate-100">BERT-V4-MM</div>
               </div>
               <button onClick={() => {localStorage.clear(); window.location.reload();}} className="w-full p-5 bg-red-50 text-red-600 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:bg-red-100 transition-all">
                  <Trash2 size={16}/> {t.wipeData}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
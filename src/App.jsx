import React, { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";

// Sample product catalogue (in-memory)
const PRODUCTS = [
  { id: "P100", name: "Wireless Earbuds", price: 1999 },
  { id: "P101", name: "Bluetooth Speaker", price: 2999 },
  { id: "P102", name: "Smart Watch", price: 4999 },
  { id: "P103", name: "USB-C Cable", price: 299 },
  { id: "P104", name: "Portable Charger", price: 1499 },
];

// Small fuzzy helpers
function normalizeText(s) {
  return (s || "").toString().trim().toLowerCase();
}

// Very small fuzzy number parser: turns fuzzy words into numbers ("foar"->4)
function fuzzyNumberParse(text) {
  if (!text) return null;
  const t = normalizeText(text).replace(/[^a-z0-9 ]/g, " ");
  const words = t.split(/\s+/).filter(Boolean);
  // direct numeric
  for (const w of words) {
    const v = parseInt(w, 10);
    if (!Number.isNaN(v)) return v;
  }
  // map common words
  const map = {
    zero: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    dozen: 12,
    couple: 2,
    too: 2,
  };
  // tolerant matching
  for (const w of words) {
    if (map[w] !== undefined) return map[w];
    // try tiny fuzzy: edit distance <=2
    for (const key of Object.keys(map)) {
      if (levenshtein(w, key) <= 2) return map[key];
    }
  }
  return null;
}

// Simple Levenshtein distance for fuzzy matching
function levenshtein(a, b) {
  if (!a) return b ? b.length : 0;
  if (!b) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) matrix[i][j] = matrix[i - 1][j - 1];
      else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function fuzzyFindProductByIdOrName(query) {
  if (!query) return null;
  const q = normalizeText(query);
  // try exact id match
  let found = PRODUCTS.find((p) => normalizeText(p.id) === q);
  if (found) return found;
  // fuzzy by id
  found = PRODUCTS.find((p) => levenshtein(normalizeText(p.id), q) <= 2);
  if (found) return found;
  // by name fuzzy
  found = PRODUCTS.find((p) => normalizeText(p.name).includes(q));
  if (found) return found;
  found = PRODUCTS.find((p) => levenshtein(normalizeText(p.name), q) <= 4);
  return found || null;
}

// Speech recognition wrapper
function getSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  if (!SpeechRecognition) return null;
  return new SpeechRecognition();
}

export default function App() {
  const [page, setPage] = useState("product"); // product | checkout | success
  const [language] = useState("en-US"); // Fixed to English only

  // Form fields
  const [userName, setUserName] = useState("");
  const [productIdOrQuery, setProductIdOrQuery] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [price, setPrice] = useState(0);

  // Checkout fields
  const [address, setAddress] = useState({ name: "", street: "", city: "", state: "", pincode: "", phone: "" });
  const [paymentMethod, setPaymentMethod] = useState("COD"); // COD | ONLINE

  // Voice state
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [transcriptLog, setTranscriptLog] = useState([]);

  // UI helpers
  useEffect(() => {
    // recalc price when product or qty changes
    if (selectedProduct) setPrice(selectedProduct.price * (quantity || 1));
    else setPrice(0);
  }, [selectedProduct, quantity]);

  useEffect(() => {
    // prepare recognition instance
    const rec = getSpeechRecognition();
    if (!rec) {
      recognitionRef.current = null;
      return;
    }
    rec.continuous = true; // Changed to continuous
    rec.interimResults = false;
    rec.lang = language;

    rec.onresult = (e) => {
      const txt = Array.from(e.results)
        .slice(e.resultIndex)
        .map((r) => r[0].transcript)
        .join(" ")
        .trim();
      
      if (txt) {
        setTranscriptLog((s) => [...s, txt]);
        // handle interpretation in the app flow
        handleVoiceInput(txt);
      }
    };
    
    rec.onerror = (ev) => {
      console.error("Speech recognition error", ev);
      if (ev.error !== 'no-speech') {
        setListening(false);
      }
    };
    
    rec.onend = () => {
      // Auto-restart if we're supposed to be listening
      if (voiceFlowRef.current.step && listening) {
        setTimeout(() => {
          if (voiceFlowRef.current.step && listening) {
            startListening();
          }
        }, 100);
      } else {
        setListening(false);
      }
    };
    
    recognitionRef.current = rec;
  }, [language, listening]);

  // Top-level voice workflow state machine
  const voiceFlowRef = useRef({ step: null, addressIdx: 0 });

  function startVoiceFlow() {
    // Skip language selection, start directly with greeting
    if (!voiceFlowRef.current.step) {
      voiceFlowRef.current = { step: "askName", addressIdx: 0 };
      speak("Hello, welcome to our store! Please tell me your name to get started.");
      setTimeout(() => {
        startListening();
      }, 2500);
    } else {
      // Continue from where we left off
      continueFromCurrentStep();
    }
  }

  function continueFromCurrentStep() {
    const step = voiceFlowRef.current.step;
    
    switch(step) {
      case "askName":
        speak("Please tell me your name");
        break;
      case "askProduct":
        speak("What product would you like to buy? Please say product ID or name.");
        break;
      case "askQuantity":
        speak("What quantity do you need?");
        break;
      case "askConfirmBuy":
        speak("Do you want to buy now?");
        break;
      case "collectAddress":
        const seq = ["name", "street", "city", "state", "pincode", "phone"];
        const currentField = seq[voiceFlowRef.current.addressIdx || 0];
        speak(`Please tell me your ${currentField}`);
        break;
      case "askPayment":
        speak("Do you want to pay online or cash on delivery?");
        break;
      case "finalConfirm":
        speak("Do you want to proceed with the purchase?");
        break;
      case "askReceipt":
        speak("Do you want to generate a receipt?");
        break;
      case "askWhatsApp":
        speak("Do you want the receipt on WhatsApp?");
        break;
      case "collectWhatsApp":
        speak("Please tell me the WhatsApp number with country code");
        break;
      default:
        speak("How can I help you?");
    }
    startListening();
  }

  function startListening() {
    const rec = recognitionRef.current;
    if (!rec) {
      speak("Voice recognition is not supported in this browser.");
      return;
    }
    try {
      if (!listening) {
        rec.lang = language;
        rec.start();
        setListening(true);
      }
    } catch (e) {
      console.error("Error starting recognition:", e);
    }
  }

  function stopListening() {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch (e) {
        console.error("Error stopping recognition:", e);
      }
    }
    setListening(false);
  }

  // Convert text to number for quantity using fuzzy parser
  function interpretQuantity(text) {
    const q = fuzzyNumberParse(text);
    if (q !== null) return q;
    // try to extract trailing numeric tokens
    const m = (text || "").match(/(\d+)/);
    if (m) return parseInt(m[1], 10);
    return null;
  }

  // main voice input handler
 async function handleVoiceInput(text) {
  const step = voiceFlowRef.current.step;
  const lower = normalizeText(text);

  console.log("Voice input:", text, "Current step:", step);

  // Exit early if no valid step
  if (!step) {
    speak("No active step. Please start the voice flow.");
    stopListening();
    return;
  }

  if (step === "askName") {
    setUserName(text);
    speak(`Thanks ${text}. What product would you like to buy? Please say product ID or name.`);
    voiceFlowRef.current.step = "askProduct";
    startListening();
    return;
  }

  if (step === "askProduct") {
    const found = fuzzyFindProductByIdOrName(text);
    if (!found) {
      speak("Sorry, I couldn't find that product. Please try again with a product name or ID.");
      startListening();
      return;
    }
    setSelectedProduct(found);
    setProductIdOrQuery(found.id);
    speak(`You selected ${found.name}. What quantity do you need?`);
    voiceFlowRef.current.step = "askQuantity";
    startListening();
    return;
  }

  if (step === "askQuantity") {
    const q = interpretQuantity(text) || 1;
    setQuantity(q);
    const total = (selectedProduct?.price || 0) * q;
    speak(`You have selected ${selectedProduct?.name}, quantity ${q}, total price ${total} rupees. Do you want to buy now?`);
    voiceFlowRef.current.step = "askConfirmBuy";
    startListening();
    return;
  }

  if (step === "askConfirmBuy") {
    if (lower.includes("yes") || lower.includes("yup") || lower.includes("sure") || lower.includes("ok") || lower.includes("buy")) {
      speak("Great! Moving to checkout. I'll need your address details. First, please tell me your full name for delivery.");
      voiceFlowRef.current.step = "collectAddress";
      voiceFlowRef.current.addressIdx = 0;
      setPage("checkout");
      startListening();
      return;
    } else if (lower.includes("no") || lower.includes("cancel")) {
      speak("Okay, let's start over. What product would you like?");
      voiceFlowRef.current.step = "askProduct";
      setPage("product");
      startListening();
      return;
    } else {
      speak("Please say yes to buy or no to cancel");
      startListening();
      return;
    }
  }

  if (step === "collectAddress") {
    const seq = ["name", "street", "city", "state", "pincode", "phone"];
    const fieldLabels = ["full name", "street address", "city", "state", "pincode", "phone number"];
    const currentFieldIndex = voiceFlowRef.current.addressIdx || 0;
    const field = seq[currentFieldIndex];

    console.log("Collecting address field:", field, "Value:", text, "Index:", currentFieldIndex);

    // Store the input
    setAddress((prev) => {
      const updated = { ...prev, [field]: text };
      console.log("Updated address:", updated);
      return updated;
    });

    // Move to next field
    voiceFlowRef.current.addressIdx = currentFieldIndex + 1;

    // Ensure state is updated before proceeding
    if (voiceFlowRef.current.addressIdx < seq.length) {
      const nextField = fieldLabels[voiceFlowRef.current.addressIdx];
      speak(`Thank you. Now please tell me your ${nextField}`);
      setTimeout(() => {
        if (voiceFlowRef.current.step === "collectAddress" && listening) {
          startListening();
        }
      }, 1000); // Delay to ensure speech synthesis completes
    } else {
      speak("Perfect! I have all your address details. Do you want to pay online or cash on delivery?");
      voiceFlowRef.current.step = "askPayment";
      setTimeout(() => {
        if (voiceFlowRef.current.step === "askPayment" && listening) {
          startListening();
        }
      }, 1000); // Delay to ensure speech synthesis completes
    }
    return; // Explicitly exit to prevent fallback
  }

  if (step === "askPayment") {
    if (lower.includes("online")) {
      setPaymentMethod("ONLINE");
      speak("You selected online payment. Please fill the payment details manually on screen, then say proceed when ready.");
      voiceFlowRef.current.step = "finalConfirm";
      startListening();
      return;
    }
    if (lower.includes("cash") || lower.includes("cod") || lower.includes("delivery")) {
      setPaymentMethod("COD");
      speak("Cash on Delivery selected. Ready to proceed with your order?");
      voiceFlowRef.current.step = "finalConfirm";
      startListening();
      return;
    }
    speak("Please say 'online' for online payment or 'cash on delivery'");
    startListening();
    return;
  }

  if (step === "finalConfirm") {
    if (lower.includes("yes") || lower.includes("proceed") || lower.includes("confirm") || lower.includes("buy")) {
      speak("Excellent! Your order has been placed successfully. Would you like to generate a receipt?");
      voiceFlowRef.current.step = "askReceipt";
      setPage("success");
      startListening();
      return;
    } else if (lower.includes("no") || lower.includes("cancel")) {
      speak("Order cancelled. Going back to product selection.");
      voiceFlowRef.current.step = "askProduct";
      setPage("product");
      startListening();
      return;
    } else {
      speak("Please say yes to proceed or no to cancel");
      startListening();
      return;
    }
  }

  if (step === "askReceipt") {
    if (lower.includes("yes") || lower.includes("receipt")) {
      speak("Great! Generating your PDF receipt. Would you like me to send it via WhatsApp?");
      voiceFlowRef.current.step = "askWhatsApp";
      setTimeout(() => {
        onGeneratePDF();
      }, 1000);
      startListening();
      return;
    } else {
      speak("No problem. You can generate it later from the screen. Thank you for shopping with us!");
      voiceFlowRef.current.step = null;
      stopListening();
      return;
    }
  }

  if (step === "askWhatsApp") {
    if (lower.includes("yes") || lower.includes("whatsapp")) {
      speak("Please tell me the WhatsApp number with country code");
      voiceFlowRef.current.step = "collectWhatsApp";
      startListening();
      return;
    } else {
      speak("Alright! Your receipt is ready for download. Thank you for shopping with us!");
      voiceFlowRef.current.step = null;
      stopListening();
      return;
    }
  }

  if (step === "collectWhatsApp") {
    const number = text.replace(/[^0-9+]/g, "").slice(-15);
    speak(`Thank you! I'm simulating sending the receipt to ${number}. Receipt sent successfully! Thank you for shopping with us.`);
    voiceFlowRef.current.step = null;
    stopListening();
    return;
  }

  // Fallback: only reached if no step matches
  speak("I didn't quite understand that. Could you please repeat?");
  startListening();
}

  // Small TTS helper (uses speechSynthesis)
  function speak(text) {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language;
    u.rate = 0.9; // Slightly slower for better understanding
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  function onMicClick() {
    if (listening) {
      stopListening();
      voiceFlowRef.current.step = null;
    } else {
      if (transcriptLog.length === 0) {
        setTranscriptLog([]); // Clear only on fresh start
      }
      startVoiceFlow();
    }
  }

  function onGeneratePDF() {
    const doc = new jsPDF({ unit: "pt" });
    doc.setFontSize(14);
    doc.text("Receipt", 40, 40);
    doc.setFontSize(11);
    doc.text(`Name: ${userName || address.name}`, 40, 70);
    doc.text(`Product: ${selectedProduct?.name || "-"} (${selectedProduct?.id || "-"})`, 40, 90);
    doc.text(`Quantity: ${quantity}`, 40, 110);
    doc.text(`Total: Rs ${price}`, 40, 130);
    doc.text(`Payment Method: ${paymentMethod}`, 40, 150);
    doc.text("Address:", 40, 180);
    doc.text(`${address.name}`, 60, 200);
    doc.text(`${address.street}`, 60, 220);
    doc.text(`${address.city} - ${address.pincode}`, 60, 240);
    // download
    doc.save(`receipt_${Date.now()}.pdf`);
  }

  // simple accessible input component
  function Field({ label, value, onChange, type = "text", readOnly = false, id }) {
    return (
      <label className="block w-full">
        <span className="text-sm font-medium">{label}</span>
        <input
          id={id}
          className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-2 focus:ring-offset-0 focus:ring-indigo-400 p-3"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          type={type}
          readOnly={readOnly}
        />
      </label>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 md:p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-md p-4 sm:p-6">
        <header className="flex items-center justify-between mb-4">
          <h1 className="text-xl sm:text-2xl font-semibold">Voice-Enabled Shop</h1>
          <div className="flex items-center gap-4">
            {voiceFlowRef.current.step && (
              <span className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-full">
                Step: {voiceFlowRef.current.step}
              </span>
            )}
            <button
              aria-pressed={listening}
              onClick={onMicClick}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 transition-colors ${listening ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}>
              {listening ? 'Stop Voice' : (voiceFlowRef.current.step ? 'Resume Voice' : 'Start Voice')}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </header>

        {page === "product" && (
          <main>
            <section className="mb-6 ">
              <h2 className="text-lg font-medium mb-2">Product Selection</h2>
              <div className="grid grid-cols-1 gap-4">
                <Field label="Your Name" id="user-name" value={userName} onChange={setUserName} />
                <Field label="Product ID or Name" id="product-query" value={productIdOrQuery} onChange={(v) => {
                  setProductIdOrQuery(v);
                  const f = fuzzyFindProductByIdOrName(v);
                  if (f) setSelectedProduct(f);
                }} />
                <Field label="Quantity" id="quantity" type="number" value={quantity} onChange={(v) => setQuantity(Number(v) || 1)} />
                <Field label="Price (auto)" id="price" value={price} readOnly />
                <div className="flex gap-3 pt-2">
                  <button
                    className="flex-1 bg-green-600 text-white rounded-lg py-3 font-medium"
                    onClick={() => {
                      if (!selectedProduct) return alert('Please choose a product');
                      setPage('checkout');
                    }}>
                    Buy Now
                  </button>
                  <button
                    className="bg-gray-200 rounded-lg py-3 px-4"
                    onClick={() => {
                      // quick fill with sample product
                      setSelectedProduct(PRODUCTS[0]);
                      setProductIdOrQuery(PRODUCTS[0].id);
                      setQuantity(1);
                    }}>
                    Quick fill
                  </button>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Available Products</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PRODUCTS.map((p) => (
                    <button key={p.id} onClick={() => { setSelectedProduct(p); setProductIdOrQuery(p.id); }} className={`text-left p-3 rounded-lg border ${selectedProduct?.id === p.id ? 'border-indigo-500' : 'border-gray-200'}`}>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-sm text-gray-600">{p.id} • Rs {p.price}</div>
                    </button>
                  ))}
                </div>
              </div>

            </section>
          </main>
        )}

        {page === "checkout" && (
          <main>
            <section className="mb-4">
              <h2 className="text-lg font-medium mb-2">Checkout</h2>
              <div className="p-4 rounded-lg border border-gray-100 shadow-sm">
                <div className="mb-3">
                  <div className="font-semibold">Product</div>
                  <div className="text-sm">{selectedProduct?.name} ({selectedProduct?.id})</div>
                </div>
                <div className="mb-3">
                  <div className="font-semibold">Quantity</div>
                  <div className="text-sm">{quantity}</div>
                </div>
                <div className="mb-3">
                  <div className="font-semibold">Total</div>
                  <div className="text-sm">Rs {price}</div>
                </div>
              </div>

              <div className="mt-4">
                <h3 className="font-medium">Address</h3>
                <div className="grid grid-cols-1 gap-3 mt-2">
                  <Field label="Full name" value={address.name} onChange={(v)=> setAddress(prev=>({...prev, name: v}))} />
                  <Field label="Street" value={address.street} onChange={(v)=> setAddress(prev=>({...prev, street: v}))} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="City" value={address.city} onChange={(v)=> setAddress(prev=>({...prev, city: v}))} />
                    <Field label="State" value={address.state} onChange={(v)=> setAddress(prev=>({...prev, state: v}))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Pincode" value={address.pincode} onChange={(v)=> setAddress(prev=>({...prev, pincode: v}))} />
                    <Field label="Phone" value={address.phone} onChange={(v)=> setAddress(prev=>({...prev, phone: v}))} />
                  </div>
                </div>

                <div className="mt-4">
                  <h3 className="font-medium">Payment Method</h3>
                  <div className="flex gap-3 mt-2">
                    <button onClick={()=> setPaymentMethod('COD')} className={`px-3 py-2 rounded-lg ${paymentMethod==='COD' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>Cash on Delivery</button>
                    <button onClick={()=> setPaymentMethod('ONLINE')} className={`px-3 py-2 rounded-lg ${paymentMethod==='ONLINE' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>Online</button>
                  </div>
                  {paymentMethod === 'ONLINE' && (
                    <div className="mt-3">
                      <div className="text-sm text-gray-600">Enter payment details manually (not stored)</div>
                      <div className="grid grid-cols-1 gap-2 mt-2">
                        <input className="p-2 rounded-lg border" placeholder="Card number" />
                        <input className="p-2 rounded-lg border" placeholder="MM/YY" />
                        <input className="p-2 rounded-lg border" placeholder="CVV" />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 mt-4">
                    <button onClick={()=>{
                      // validate required
                      if(!address.name || !address.phone){ alert('Please fill name and phone'); return; }
                      // proceed
                      setPage('success');
                    }} className="flex-1 bg-green-600 text-white py-3 rounded-lg">Proceed</button>
                    <button onClick={()=> setPage('product')} className="bg-gray-200 rounded-lg py-3 px-4">Back</button>
                  </div>

                </div>

              </div>

            </section>
          </main>
        )}

        {page === "success" && (
          <main>
            <section>
              <h2 className="text-lg font-medium mb-2">Order Complete</h2>
              <div className="p-4 rounded-lg border border-gray-100">
                <div className="font-semibold">Thank you{userName ? `, ${userName}` : ''}!</div>
                <div className="text-sm mt-2">Your order for {selectedProduct?.name} ({selectedProduct?.id}) x {quantity} has been placed.</div>
                <div className="mt-3">Total: Rs {price}</div>
              </div>

              <div className="mt-4 flex gap-3">
                <button onClick={onGeneratePDF} className="bg-indigo-600 text-white px-4 py-3 rounded-lg">Generate Receipt (PDF)</button>
                <button onClick={()=>{ const num = prompt('Enter WhatsApp number (simulated):'); if(num){ alert('Simulated send to '+num); } }} className="bg-gray-200 px-4 py-3 rounded-lg">Send to WhatsApp (Simulated)</button>
                <button onClick={()=>{ setPage('product'); setSelectedProduct(null); setQuantity(1); setAddress({name:'',street:'',city:'',state:'',pincode:'',phone:''}); setPaymentMethod('COD'); voiceFlowRef.current = { step: null, addressIdx: 0 }; }} className="bg-white border px-4 py-3 rounded-lg">Start Over</button>
              </div>
            </section>
          </main>
        )}

        <footer className="mt-6 text-xs text-gray-500">Built with accessibility and privacy in mind. No payment data is stored.</footer>

       

      </div>
    </div>
  );
}
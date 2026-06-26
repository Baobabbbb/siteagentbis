/* chat.js — the THELXIE demo conversation: state-driven render,
   simulated agent reply with a per-character typing effect. */
import { $, REDUCE } from "../core/utils.js";
import { store } from "../core/store.js";

export function buildChat() {
  store.chat = {
    sending: false,
    msgId: 2,
    messages: [{ id: 1, role: "agent", text: "Bonjour. Je suis THELXIE. Confiez-moi une intention — je perçois déjà le courant.", typed: null, speaking: false }],
    responses: [
      "Je perçois le courant de votre demande. Je plonge… et je remonte avec l'essentiel.",
      "Compris. J'anticipe trois directions possibles — je prépare déjà la première.",
      "Votre intention est limpide comme une eau profonde. J'agis maintenant.",
      "Laissez le courant nous porter. Je m'occupe de chaque détail, jusqu'au bout.",
      "Je vous écoute au-delà des mots. Voici ce que je propose, sans attendre."
    ]
  };

  const form = $("[data-chatform]");
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("[data-chatinput]");
    const text = (inp ? inp.value : "").trim();
    if (text && !store.chat.sending) { sendMessage(text); if (inp) inp.value = ""; }
  });
  renderChat();
}

function renderChat() {
  const log = $("[data-chatlog]"); if (!log) return;
  log.innerHTML = "";
  store.chat.messages.forEach((m) => {
    const display = (m.typed == null) ? m.text : m.text.slice(0, m.typed);
    if (m.role === "user") {
      const row = document.createElement("div"); row.className = "msg msg--user";
      const b = document.createElement("div"); b.className = "bubble-c"; b.textContent = display;
      row.appendChild(b); log.appendChild(row);
    } else {
      const arow = document.createElement("div"); arow.className = "msg msg--agent";
      const av = document.createElement("span"); av.className = "msg__avatar";
      const bub = document.createElement("div"); bub.className = "bubble-c";
      const txt = document.createElement("span"); txt.textContent = display; bub.appendChild(txt);
      if (m.speaking) {
        const w = document.createElement("span"); w.className = "typing";
        w.innerHTML = "<span></span><span></span><span></span><span></span>";
        bub.appendChild(w);
      }
      arow.appendChild(av); arow.appendChild(bub); log.appendChild(arow);
    }
  });
  log.scrollTop = log.scrollHeight;
}

function setSending(v) {
  store.chat.sending = v;
  const btn = $("[data-chatsend]");
  if (btn) btn.disabled = v;
}

function sendMessage(text) {
  store.chat.messages.push({ id: store.chat.msgId++, role: "user", text, typed: null });
  setSending(true);
  renderChat();
  const resp = store.chat.responses[Math.floor(Math.random() * store.chat.responses.length)];
  const id = store.chat.msgId++;
  setTimeout(() => {
    store.chat.messages.push({ id, role: "agent", text: resp, typed: 0, speaking: true });
    renderChat();
    typeMessage(id, resp);
  }, 440);
}

function typeMessage(id, full) {
  const find = () => store.chat.messages.find((m) => m.id === id) || null;
  if (REDUCE) { const m0 = find(); if (m0) { m0.typed = full.length; m0.speaking = false; } setSending(false); renderChat(); return; }
  let i = 0;
  if (store._typeTimer) clearInterval(store._typeTimer);
  store._typeTimer = setInterval(() => {
    i++;
    const m = find(); if (!m) { clearInterval(store._typeTimer); return; }
    m.typed = i;
    if (i >= full.length) { clearInterval(store._typeTimer); store._typeTimer = null; m.speaking = false; setSending(false); }
    renderChat();
  }, 24);
}

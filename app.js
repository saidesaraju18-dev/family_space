import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// =========================================================
// 1. KEEP YOUR EXISTING FIREBASE CONFIG KEYS HERE:
// =========================================================
const firebaseConfig = {
  apiKey: "AIzaSyDSHDEB4qNx5T8O8sUH7jYEAtIjOjFe6LE",
  authDomain: "family-website-c002e.firebaseapp.com",
  projectId: "family-website-c002e",
  storageBucket: "family-website-c002e.firebasestorage.app",
  messagingSenderId: "289808641323",
  appId: "1:289808641323:web:61c99f262f5ea260b7696e"
};

// =========================================================
// 2. KEEP YOUR EXISTING CLOUDINARY CLOUD NAME HERE:
// =========================================================
const CLOUDINARY_CLOUD_NAME = "lyimvg7r";
const CLOUDINARY_UPLOAD_PRESET = "family_web";
// 3. EMAILJS CONFIG (Replace with your EmailJS keys for instant email alerts)
const EMAILJS_PUBLIC_KEY = "cmBP0YUp18lvLROBf";   // <-- Line 29: Ikkada Public Key paste cheyyandi
const EMAILJS_SERVICE_ID = "service_tf9z2pv";   // <-- Line 30: Ikkada Service ID paste cheyyandi
const EMAILJS_TEMPLATE_ID = "template_hzul3al"; // <-- Line 31: Ikkada Template ID paste cheyyandi

// Navigation Tab Switcher
window.switchTab = function (tabName) {
  document.querySelectorAll(".tab-section").forEach((sec) => sec.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));

  const targetSec = document.getElementById(`tab-${tabName}`);
  const targetBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);

  if (targetSec) targetSec.classList.add("active");
  if (targetBtn) targetBtn.classList.add("active");
};

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => window.switchTab(btn.dataset.tab));
});

// Lightbox Functions for Photos
window.openLightbox = function (url, caption) {
  document.getElementById("lightbox-img").src = url;
  document.getElementById("lightbox-caption").textContent = caption;
  document.getElementById("lightbox").classList.remove("hidden");
};

window.closeLightbox = function () {
  document.getElementById("lightbox").classList.add("hidden");
};
// Real-Time Round Analog Clock & Calendar Date (e.g., "5th Dec")
function updateLiveDateTime() {
  const now = new Date();

  // Analog Clock Hand Angles
  const seconds = now.getSeconds();
  const minutes = now.getMinutes();
  const hours = now.getHours() % 12;

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = hours * 30 + minutes * 0.5;

  const hourEl = document.getElementById("hour-hand");
  const minEl = document.getElementById("minute-hand");
  const secEl = document.getElementById("second-hand");

  if (hourEl) hourEl.style.transform = `rotate(${hourDeg}deg)`;
  if (minEl) minEl.style.transform = `rotate(${minDeg}deg)`;
  if (secEl) secEl.style.transform = `rotate(${secDeg}deg)`;

  // Format Large Date: "5th Dec"
  const day = now.getDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? "st" :
    day % 10 === 2 && day !== 12 ? "nd" :
    day % 10 === 3 && day !== 13 ? "rd" : "th";
  const month = now.toLocaleString("en-US", { month: "short" });
  const dateEl = document.getElementById("live-date");
  if (dateEl) dateEl.textContent = `${day}${suffix} ${month}`;
}

updateLiveDateTime();
setInterval(updateLiveDateTime, 1000);
// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM References
const connectionStatus = document.getElementById("connection-status");
const senderNameInput = document.getElementById("sender-name");
const uploadSenderInput = document.getElementById("upload-sender-name");
const chatMessagesDiv = document.getElementById("chat-messages");
const chatFeedback = document.getElementById("chat-feedback");
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const chatFileInput = document.getElementById("chat-file-input");
const sendBtn = document.getElementById("send-btn");
const mediaGalleryGrid = document.getElementById("media-gallery-grid");

// Sync Saved Name
const savedName = localStorage.getItem("family_member_name") || "";
senderNameInput.value = savedName;
uploadSenderInput.value = savedName;

senderNameInput.addEventListener("input", () => {
  localStorage.setItem("family_member_name", senderNameInput.value.trim());
  uploadSenderInput.value = senderNameInput.value.trim();
});

// Show Selected File Name on Upload Tab
const dedicatedFileInput = document.getElementById("dedicated-file-input");
dedicatedFileInput.addEventListener("change", () => {
  const file = dedicatedFileInput.files[0];
  document.getElementById("selected-file-name").textContent = file
    ? `✅ Selected: ${file.name}`
    : "Click here to choose a Photo or Video";
});

// Chat File Preview
chatFileInput.addEventListener("change", () => {
  const file = chatFileInput.files[0];
  if (file) {
    showChatAlert(`📎 Ready to send: ${file.name}`);
  } else {
    chatFeedback.classList.add("hidden");
  }
});

function showChatAlert(msg, isError = false) {
  chatFeedback.textContent = msg;
  chatFeedback.style.background = isError ? "#fee2e2" : "#fef3c7";
  chatFeedback.style.color = isError ? "#991b1b" : "#92400e";
  chatFeedback.classList.remove("hidden");
}

// Cloudinary Upload Helper
async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`, {
    method: "POST",
    body: formData
  });
  if (!res.ok) throw new Error("Upload failed. Check Cloudinary preset 'family_web' is Unsigned.");
  const data = await res.json();
  return data.secure_url;
}

// Send Message Function (Used by Form + Quick Emoji Chips)
async function sendFamilyMessage(customText = null) {
  const sender = senderNameInput.value.trim() || "Family Member";
  const text = customText !== null ? customText : messageInput.value.trim();
  const file = customText === null ? chatFileInput.files[0] : null;

  if (!text && !file) return;

  if (customText === null) messageInput.value = "";
  sendBtn.disabled = true;

  try {
    let mediaUrl = "";
    let mediaType = "";

    if (file) {
      showChatAlert("⏳ Uploading photo/video...");
      mediaUrl = await uploadToCloudinary(file);
      mediaType = file.type.startsWith("video/") ? "video" : "image";
    }

    await addDoc(collection(db, "family_messages"), {
      sender,
      text,
      mediaUrl,
      mediaType,
      createdAt: serverTimestamp()
    });

    if (customText === null) {
      chatFileInput.value = "";
      chatFeedback.classList.add("hidden");
    }
  } catch (err) {
    showChatAlert(`❌ ${err.message}`, true);
  } finally {
    sendBtn.disabled = false;
  }
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendFamilyMessage();
});

// Quick Emoji Reaction Chips
document.querySelectorAll(".emoji-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    sendFamilyMessage(chip.dataset.emoji);
  });
});

// Dedicated Upload Form Handler
const dedicatedForm = document.getElementById("dedicated-upload-form");
const dedicatedStatus = document.getElementById("dedicated-upload-status");
const dedicatedBtn = document.getElementById("dedicated-upload-btn");

dedicatedForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const sender = uploadSenderInput.value.trim() || "Family Member";
  const text = document.getElementById("upload-caption").value.trim();
  const file = dedicatedFileInput.files[0];

  if (!file) return;

  localStorage.setItem("family_member_name", sender);
  senderNameInput.value = sender;

  dedicatedBtn.disabled = true;
  dedicatedStatus.textContent = "⏳ Uploading to family cloud...";

  try {
    const mediaUrl = await uploadToCloudinary(file);
    const mediaType = file.type.startsWith("video/") ? "video" : "image";

    await addDoc(collection(db, "family_messages"), {
      sender,
      text,
      mediaUrl,
      mediaType,
      createdAt: serverTimestamp()
    });

    dedicatedForm.reset();
    uploadSenderInput.value = sender;
    document.getElementById("selected-file-name").textContent = "Click here to choose a Photo or Video";
    dedicatedStatus.textContent = "✅ Uploaded! Opening gallery...";
    setTimeout(() => {
      dedicatedStatus.textContent = "";
      window.switchTab("media");
    }, 900);
  } catch (err) {
    dedicatedStatus.textContent = `❌ ${err.message}`;
  } finally {
    dedicatedBtn.disabled = false;
  }
});

// Gallery Filter Buttons (All / Photos / Videos)
let currentFilter = "all";
let allMediaItems = [];

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderGallery();
  });
});

function renderGallery() {
  mediaGalleryGrid.innerHTML = "";
  const filtered = allMediaItems.filter((item) =>
    currentFilter === "all" ? true : item.mediaType === currentFilter
  );

  if (filtered.length === 0) {
    mediaGalleryGrid.innerHTML = `<p class="empty-state">No items in this category yet.</p>`;
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement("div");
    card.className = "media-card";
    const safeCaption = `${item.sender}${item.text ? `: ${item.text}` : ""}`;

    card.innerHTML = `
      ${
        item.mediaType === "video"
          ? `<video src="${item.mediaUrl}" controls></video>`
          : `<img src="${item.mediaUrl}" alt="Family Memory" onclick="openLightbox('${item.mediaUrl}', '${escapeHtml(safeCaption)}')" />`
      }
      <div class="media-meta">
        <strong>${escapeHtml(item.sender)}</strong>${item.text ? `: ${escapeHtml(item.text)}` : ""}
      </div>
    `;
    mediaGalleryGrid.prepend(card);
  });
}

// Real-Time Firestore Listener
const messagesQuery = query(collection(db, "family_messages"), orderBy("createdAt", "asc"));

onSnapshot(
  messagesQuery,
  (snapshot) => {
    connectionStatus.textContent = "● Live Connected";
    connectionStatus.style.color = "#16a34a";

    chatMessagesDiv.innerHTML = "";
    allMediaItems = [];

    let msgCount = 0;
    let photoCount = 0;
    let videoCount = 0;
    const currentUser = senderNameInput.value.trim();

    if (snapshot.empty) {
      chatMessagesDiv.innerHTML = `<p class="empty-state">No messages yet. Tap an emoji or type below!</p>`;
    }

    snapshot.forEach((doc) => {
      const data = doc.data();
      msgCount++;
      const timeStr = data.createdAt
        ? data.createdAt.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "Just now";

      const bubble = document.createElement("div");
      bubble.className = `msg-bubble ${currentUser && data.sender === currentUser ? "mine" : ""}`;

      let mediaHtml = "";
      if (data.mediaUrl) {
        mediaHtml =
          data.mediaType === "video"
            ? `<video src="${data.mediaUrl}" controls class="msg-media"></video>`
            : `<img src="${data.mediaUrl}" alt="Photo" class="msg-media" onclick="openLightbox('${data.mediaUrl}', '${escapeHtml(data.sender)}')" />`;

        allMediaItems.push(data);
        if (data.mediaType === "video") videoCount++;
        else photoCount++;
      }

      bubble.innerHTML = `
        <div class="msg-sender">${escapeHtml(data.sender)}</div>
        ${data.text ? `<div class="msg-text">${escapeHtml(data.text)}</div>` : ""}
        ${mediaHtml}
        <div class="msg-time">${timeStr}</div>
      `;
      chatMessagesDiv.appendChild(bubble);
    });

// Update Filter Counters
    const homeMsgEl = document.getElementById("home-msg-count");
    const homePhotoEl = document.getElementById("home-photo-count");
    const homeVideoEl = document.getElementById("home-video-count");
    if (homeMsgEl) homeMsgEl.textContent = msgCount;
    if (homePhotoEl) homePhotoEl.textContent = photoCount;
    if (homeVideoEl) homeVideoEl.textContent = videoCount;

    document.getElementById("count-all").textContent = photoCount + videoCount;
    document.getElementById("count-photos").textContent = photoCount;
    document.getElementById("count-videos").textContent = videoCount;

    renderGallery();
    chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
  },
  (err) => {
    connectionStatus.textContent = "● Offline / Error";
    connectionStatus.style.color = "#dc2626";
    showChatAlert(`Firebase Error: ${err.message}`, true);
  }
);

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

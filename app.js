import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDSHDEB4qNx5T8O8sUH7jYEAtIjOjFe6LE",
  authDomain: "family-website-c002e.firebaseapp.com",
  projectId: "family-website-c002e",
  storageBucket: "family-website-c002e.firebasestorage.app",
  messagingSenderId: "289808641323",
  appId: "1:289808641323:web:61c99f262f5ea260b7696e"
};

const CLOUDINARY_CLOUD_NAME = "lyimvg7r";
const CLOUDINARY_UPLOAD_PRESET = "family_web";
const EMAILJS_PUBLIC_KEY = "cmBP0YUp181vLROBf";
const EMAILJS_SERVICE_ID = "service_tf9z2pv";
const EMAILJS_TEMPLATE_ID = "template_hzul3al";

try {
  if (window.emailjs) emailjs.init(EMAILJS_PUBLIC_KEY);
} catch (e) {}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Tab Switcher (Always works)
window.switchTab = function (tabName) {
  document.querySelectorAll(".tab-section").forEach((sec) => sec.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));

  const targetSec = document.getElementById(`tab-${tabName}`);
  const targetBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);

  if (targetSec) targetSec.classList.add("active");
  if (targetBtn) targetBtn.classList.add("active");

  if (tabName === "home") {
    document.body.classList.add("home-locked");
  } else {
    document.body.classList.remove("home-locked");
  }
};

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => window.switchTab(btn.dataset.tab));
});

// Clock & Date
function updateLiveDateTime() {
  const now = new Date();
  const s = now.getSeconds();
  const m = now.getMinutes();
  const h = now.getHours() % 12;

  const hEl = document.getElementById("hour-hand");
  const mEl = document.getElementById("minute-hand");
  const sEl = document.getElementById("second-hand");
  if (hEl) hEl.style.transform = `rotate(${h * 30 + m * 0.5}deg)`;
  if (mEl) mEl.style.transform = `rotate(${m * 6 + s * 0.1}deg)`;
  if (sEl) sEl.style.transform = `rotate(${s * 6}deg)`;

  const d = now.getDate();
  const suf = d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th";
  const mon = now.toLocaleString("en-US", { month: "short" });
  const dateEl = document.getElementById("live-date");
  if (dateEl) dateEl.textContent = `${d}${suf} ${mon}`;
}
updateLiveDateTime();
setInterval(updateLiveDateTime, 1000);

// Lightbox
window.openLightbox = function (url, caption) {
  document.getElementById("lightbox-img").src = url;
  document.getElementById("lightbox-caption").textContent = caption;
  document.getElementById("lightbox").classList.remove("hidden");
};
window.closeLightbox = function () {
  document.getElementById("lightbox").classList.add("hidden");
};

// Access Gate & Admin Logic
const ADMIN_NAMES = ["santosh", "sai santosh", "sai santosh desaraju"];
let currentMemberName = localStorage.getItem("family_approved_name") || "";
let currentMemberId = localStorage.getItem("family_member_id") || "";

const accessGate = document.getElementById("access-gate");
const gateForm = document.getElementById("access-form");
const gateInput = document.getElementById("gate-name-input");
const gateStatus = document.getElementById("gate-status");

function unlockWebsiteForUser(name) {
  currentMemberName = name;
  localStorage.setItem("family_approved_name", name);
  if (accessGate) accessGate.classList.add("hidden");
  const mainWrapper = document.getElementById("main-app-wrapper");
  if (mainWrapper) mainWrapper.classList.remove("hidden");

  document.getElementById("active-user-display").textContent = name;
  document.getElementById("upload-user-display").textContent = name;

  if (ADMIN_NAMES.includes(name.toLowerCase().trim())) {
    document.getElementById("admin-nav-btn").classList.remove("hidden");
  }
}

if (currentMemberName) {
  unlockWebsiteForUser(currentMemberName);
} else if (currentMemberId) {
  gateStatus.textContent = "⏳ Waiting for Santosh to approve your name...";
  gateStatus.classList.remove("hidden");
}

if (currentMemberId) {
  onSnapshot(doc(db, "family_members", currentMemberId), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    if (data.status === "approved") unlockWebsiteForUser(data.name);
    if (data.status === "rejected") {
      localStorage.removeItem("family_member_id");
      localStorage.removeItem("family_approved_name");
      accessGate.classList.remove("hidden");
      gateStatus.textContent = "❌ Your access request was rejected.";
      gateStatus.classList.remove("hidden");
    }
  });
}

window.submitFamilyRequest = async function (enteredName) {
  const memberId = "member_" + Date.now();
  localStorage.setItem("family_member_id", memberId);
  currentMemberId = memberId;

  gateStatus.textContent = "📨 Request sent to Santosh! Waiting for approval...";
  gateStatus.classList.remove("hidden");

  await setDoc(doc(db, "family_members", memberId), {
    name: enteredName,
    status: "pending",
    requestedAt: serverTimestamp()
  });

  if (window.emailjs) {
    emailjs.init("cmBP0YUp181vLROBf");
    emailjs.send("service_tf9z2pv", "template_hzul3al", {
      from_name: enteredName,
      name: enteredName,
      message: `${enteredName} is requesting access to FamilySpace. Open your site Approvals tab to Accept.`,
      to_email: "saidesaraju18@gmail.com"
    }).then(() => {
      console.log("Email sent!");
    }).catch((err) => {
      console.error("Email error:", err);
    });
  }

  onSnapshot(doc(db, "family_members", memberId), (snap) => {
    if (snap.exists() && snap.data().status === "approved") {
      unlockWebsiteForUser(snap.data().name);
    }
  });
};

// Admin Approvals List
const requestsList = document.getElementById("requests-list");
const pendingCountEl = document.getElementById("pending-count");

onSnapshot(collection(db, "family_members"), (snapshot) => {
  requestsList.innerHTML = "";
  let pendingCount = 0;

  if (snapshot.empty) {
    requestsList.innerHTML = `<p class="empty-state">No member requests yet.</p>`;
    pendingCountEl.textContent = "0";
    return;
  }

  snapshot.forEach((memberDoc) => {
    const m = memberDoc.data();
    if (m.status === "pending") pendingCount++;

    const item = document.createElement("div");
    item.className = "request-item";
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(m.name)}</strong>
        <div style="font-size:0.8rem; color:#64748b;">Status: <b>${(m.status || "pending").toUpperCase()}</b></div>
      </div>
      <div class="req-actions">
        ${m.status !== "approved" ? `<button type="button" class="btn-accept" data-id="${memberDoc.id}">✅ Accept</button>` : ""}
        <button type="button" class="btn-reject" data-id="${memberDoc.id}">❌ Reject</button>
      </div>
    `;
    requestsList.appendChild(item);
  });

  pendingCountEl.textContent = pendingCount;

  requestsList.querySelectorAll(".btn-accept").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await updateDoc(doc(db, "family_members", btn.dataset.id), { status: "approved" });
    });
  });

  requestsList.querySelectorAll(".btn-reject").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await updateDoc(doc(db, "family_members", btn.dataset.id), { status: "rejected" });
    });
  });
});

// Cloudinary Helper
async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`, {
    method: "POST",
    body: formData
  });
  if (!res.ok) throw new Error("Upload failed.");
  const data = await res.json();
  return data.secure_url;
}

// Chatbox
const connectionStatus = document.getElementById("connection-status");
const chatMessagesDiv = document.getElementById("chat-messages");
const chatFeedback = document.getElementById("chat-feedback");
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const chatFileInput = document.getElementById("chat-file-input");
const sendBtn = document.getElementById("send-btn");
const mediaGalleryGrid = document.getElementById("media-gallery-grid");

chatFileInput.addEventListener("change", () => {
  const file = chatFileInput.files[0];
  if (file) {
    chatFeedback.textContent = `📎 Ready: ${file.name}`;
    chatFeedback.classList.remove("hidden");
  } else {
    chatFeedback.classList.add("hidden");
  }
});

async function sendFamilyMessage(customText = null) {
  const sender = currentMemberName || "Family Member";
  const text = customText !== null ? customText : messageInput.value.trim();
  const file = customText === null ? chatFileInput.files[0] : null;
  if (!text && !file) return;

  if (customText === null) messageInput.value = "";
  sendBtn.disabled = true;

  try {
    let mediaUrl = "";
    let mediaType = "";
    if (file) {
      chatFeedback.textContent = "⏳ Uploading...";
      chatFeedback.classList.remove("hidden");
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
    chatFileInput.value = "";
    chatFeedback.classList.add("hidden");
  } catch (err) {
    chatFeedback.textContent = `❌ ${err.message}`;
    chatFeedback.classList.remove("hidden");
  } finally {
    sendBtn.disabled = false;
  }
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendFamilyMessage();
});

document.querySelectorAll(".emoji-chip").forEach((chip) => {
  chip.addEventListener("click", () => sendFamilyMessage(chip.dataset.emoji));
});

// Upload Tab (Saves ONLY to Gallery - Does NOT clutter Chatbox)
const dedicatedFileInput = document.getElementById("dedicated-file-input");
dedicatedFileInput.addEventListener("change", () => {
  const file = dedicatedFileInput.files[0];
  document.getElementById("selected-file-name").textContent = file
    ? `✅ Selected: ${file.name}`
    : "Click here to choose a Photo or Video";
});

document.getElementById("dedicated-upload-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const sender = currentMemberName || "Family Member";
  const text = document.getElementById("upload-caption").value.trim();
  const file = dedicatedFileInput.files[0];
  if (!file) return;

  const statusEl = document.getElementById("dedicated-upload-status");
  const btn = document.getElementById("dedicated-upload-btn");
  btn.disabled = true;
  statusEl.textContent = "⏳ Uploading to Gallery...";

  try {
    const mediaUrl = await uploadToCloudinary(file);
    const mediaType = file.type.startsWith("video/") ? "video" : "image";

    await addDoc(collection(db, "family_gallery"), {
      sender,
      text,
      mediaUrl,
      mediaType,
      createdAt: serverTimestamp()
    });

    e.target.reset();
    document.getElementById("selected-file-name").textContent = "Click here to choose a Photo or Video";
    statusEl.textContent = "✅ Uploaded to Gallery!";
    setTimeout(() => {
      statusEl.textContent = "";
      window.switchTab("media");
    }, 800);
  } catch (err) {
    statusEl.textContent = `❌ ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});

// Imp Docs / PDFs
const docFileInput = document.getElementById("doc-file-input");
docFileInput.addEventListener("change", () => {
  const file = docFileInput.files[0];
  document.getElementById("selected-doc-name").textContent = file ? `✅ ${file.name}` : "Choose PDF, Document, or Image";
});

document.getElementById("doc-upload-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("doc-title").value.trim();
  const file = docFileInput.files[0];
  if (!title || !file) return;

  const statusEl = document.getElementById("doc-upload-status");
  const btn = document.getElementById("doc-upload-btn");
  btn.disabled = true;
  statusEl.textContent = "⏳ Saving document...";

  try {
    const fileUrl = await uploadToCloudinary(file);
    await addDoc(collection(db, "family_documents"), {
      title,
      fileName: file.name,
      fileUrl,
      uploadedBy: currentMemberName || "Family Member",
      createdAt: serverTimestamp()
    });
    e.target.reset();
    document.getElementById("selected-doc-name").textContent = "Choose PDF, Document, or Image";
    statusEl.textContent = "✅ Document saved!";
    setTimeout(() => (statusEl.textContent = ""), 1500);
  } catch (err) {
    statusEl.textContent = `❌ ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});

const docsGrid = document.getElementById("docs-grid");
onSnapshot(collection(db, "family_documents"), (snapshot) => {
  docsGrid.innerHTML = "";
  if (snapshot.empty) {
    docsGrid.innerHTML = `<p class="empty-state">No important documents saved yet.</p>`;
    return;
  }
  snapshot.forEach((docSnap) => {
    const d = docSnap.data();
    const isPdf = d.fileName?.toLowerCase().endsWith(".pdf");
    const card = document.createElement("div");
    card.className = "doc-card";
    card.innerHTML = `
      <div class="doc-card-top">
        <div class="doc-file-icon">${isPdf ? "📕" : "📄"}</div>
        <div class="doc-info">
          <h4>${escapeHtml(d.title)}</h4>
          <small>Added by ${escapeHtml(d.uploadedBy)}</small>
        </div>
      </div>
      <a href="${d.fileUrl}" target="_blank" rel="noopener" class="doc-download-btn">📥 View / Download</a>
    `;
    docsGrid.appendChild(card);
  });
});

// Gallery & Messages (Combines Dedicated Gallery Uploads + Chat Media)
let currentFilter = "all";
let chatMediaItems = [];
let galleryOnlyItems = [];

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderGallery();
  });
});

function renderGallery() {
  const allMediaItems = [...chatMediaItems, ...galleryOnlyItems];
  const photoCount = allMediaItems.filter((i) => i.mediaType === "image").length;
  const videoCount = allMediaItems.filter((i) => i.mediaType === "video").length;

  document.getElementById("count-all").textContent = allMediaItems.length;
  document.getElementById("count-photos").textContent = photoCount;
  document.getElementById("count-videos").textContent = videoCount;

  mediaGalleryGrid.innerHTML = "";
  const filtered = allMediaItems.filter((item) => (currentFilter === "all" ? true : item.mediaType === currentFilter));
  if (filtered.length === 0) {
    mediaGalleryGrid.innerHTML = `<p class="empty-state">No items here yet.</p>`;
    return;
  }
  filtered.forEach((item) => {
    const card = document.createElement("div");
    card.className = "media-card";
    const safeCaption = `${item.sender}${item.text ? `: ${item.text}` : ""}`;
    card.innerHTML = `
      ${item.mediaType === "video"
        ? `<video src="${item.mediaUrl}" controls></video>`
        : `<img src="${item.mediaUrl}" alt="Memory" onclick="openLightbox('${item.mediaUrl}', '${escapeHtml(safeCaption)}')" />`}
      <div class="media-meta"><strong>${escapeHtml(item.sender)}</strong>${item.text ? `: ${escapeHtml(item.text)}` : ""}</div>
    `;
    mediaGalleryGrid.prepend(card);
  });
}

onSnapshot(query(collection(db, "family_gallery"), orderBy("createdAt", "asc")), (snapshot) => {
  galleryOnlyItems = [];
  snapshot.forEach((docSnap) => {
    galleryOnlyItems.push(docSnap.data());
  });
  renderGallery();
});

onSnapshot(query(collection(db, "family_messages"), orderBy("createdAt", "asc")), (snapshot) => {
  connectionStatus.textContent = "● Live Connected";
  chatMessagesDiv.innerHTML = "";
  chatMediaItems = [];

  if (snapshot.empty) {
    chatMessagesDiv.innerHTML = `<p class="empty-state">No messages yet. Say hello!</p>`;
  }

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const timeStr = data.createdAt ? data.createdAt.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now";
    const bubble = document.createElement("div");
    bubble.className = `msg-bubble ${currentMemberName && data.sender === currentMemberName ? "mine" : ""}`;

    let mediaHtml = "";
    if (data.mediaUrl) {
      mediaHtml = data.mediaType === "video"
        ? `<video src="${data.mediaUrl}" controls class="msg-media"></video>`
        : `<img src="${data.mediaUrl}" alt="Photo" class="msg-media" onclick="openLightbox('${data.mediaUrl}', '${escapeHtml(data.sender)}')" />`;
      chatMediaItems.push(data);
    }

    bubble.innerHTML = `
      <div class="msg-sender">${escapeHtml(data.sender)}</div>
      ${data.text ? `<div class="msg-text">${escapeHtml(data.text)}</div>` : ""}
      ${mediaHtml}
      <div class="msg-time">${timeStr}</div>
    `;
    chatMessagesDiv.appendChild(bubble);
  });

  renderGallery();
  chatMessagesDiv.scrollTop = chatMessagesDiv.scrollHeight;
});

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

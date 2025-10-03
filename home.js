// homepage.js (module) - requires home.css present
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  arrayUnion,
  arrayRemove,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// ---------- Firebase config (use your config) ----------
const firebaseConfig = {
  apiKey: "AIzaSyAfd6rh0eArYPFrdX3DpQKFHfqpFhuXsy8",
  authDomain: "ict-101-de297.firebaseapp.com",
  projectId: "ict-101-de297",
  storageBucket: "ict-101-de297.appspot.com",
  messagingSenderId: "302732827933",
  appId: "1:302732827933:web:20d78d56e47658cd6f15f4",
  measurementId: "G-33VFVPDCMZ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ---------- DOM ----------
const postBtn = document.getElementById("postBtn");
const postText = document.getElementById("postText");
const postsContainer = document.getElementById("posts");

const usernameDisplay = document.getElementById("usernameDisplay");
const logoutBtn = document.getElementById("logoutBtn");
const profileTrigger = document.getElementById("profileTrigger");
const profileMenu = document.querySelector(".profile-menu .dropdown");

const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");

const friendRequestsContainer = document.getElementById("friendRequests");
const friendsListContainer = document.getElementById("friends-list");
const notificationsList = document.getElementById("notificationsList");
const notificationCount = document.getElementById("notificationCount");
const notificationsLink = document.getElementById("notificationsLink");

// ---------- state ----------
let currentUser = null;
let allUsersCache = []; // small cache for search UI
let friendsIds = [];

// ---------- UI helpers ----------
function el(tag, attrs = {}, html = "") {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") e.className = v;
    else if (k === "onclick") e.setAttribute("onclick", v);
    else e.setAttribute(k, v);
  });
  if (html) e.innerHTML = html;
  return e;
}

function showPlaceholder(container, text) {
  container.innerHTML = `<p class="placeholder">${text}</p>`;
}

// ---------- auth ----------
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    // not signed in -> go to login
    window.location.href = "login.html";
    return;
  }

  currentUser = user;
  // username logic: prefer displayName, else email prefix
  usernameDisplay.textContent = user.displayName || user.email.split("@")[0];

  // initialize realtime listeners and data
  startRealtimeListeners();
  await loadAllUsers(); // populate search cache
});

// logout
logoutBtn?.addEventListener("click", async (e) => {
  e.preventDefault();
  try {
    await signOut(auth);
    window.location.href = "login.html";
  } catch (err) {
    console.error("Signout error:", err);
  }
});

// profile dropdown toggle
profileTrigger?.addEventListener("click", (e) => {
  e.stopPropagation();
  profileMenu.classList.toggle("active");
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".profile-menu")) {
    profileMenu.classList.remove("active");
  }
});

// ---------- posting ----------
postBtn?.addEventListener("click", async () => {
  if (!currentUser) return;
  const text = (postText.value || "").trim();
  if (!text) return;
  try {
    await addDoc(collection(db, "posts"), {
      text,
      userId: currentUser.uid,
      username: currentUser.displayName || currentUser.email,
      likes: [],
      createdAt: serverTimestamp()
    });
    postText.value = "";
  } catch (err) {
    console.error("Error creating post:", err);
  }
});

// ---------- load posts (real-time) ----------
function startRealtimeListeners() {
  // posts
  const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"));
  onSnapshot(postsQuery, (snap) => {
    postsContainer.innerHTML = "";
    if (snap.empty) {
      showPlaceholder(postsContainer, "No posts yet. Be the first to post!");
      return;
    }
    snap.forEach(docSnap => {
      const postData = { id: docSnap.id, ...docSnap.data() };
      const postEl = createPostElement(postData);
      postsContainer.appendChild(postEl);
    });
  }, (err) => {
    console.error("Posts snapshot error:", err);
    showPlaceholder(postsContainer, "Error loading posts");
  });

  // friend requests (incoming)
  const frQuery = query(collection(db, "friendRequests"), where("to", "==", currentUser.uid), where("status", "==", "pending"), orderBy("createdAt", "desc"));
  onSnapshot(frQuery, async (snap) => {
    friendRequestsContainer.innerHTML = "";
    if (snap.empty) {
      showPlaceholder(friendRequestsContainer, "No pending requests");
    } else {
      friendRequestsContainer.innerHTML = "";
      for (const docSnap of snap.docs) {
        const req = { id: docSnap.id, ...docSnap.data() };
        // fetch sender info
        const senderDoc = await getDoc(doc(db, "users", req.from));
        const sender = senderDoc.exists() ? senderDoc.data() : { displayName: req.fromName || req.from, email: "" };
        const reqEl = renderFriendRequest(req, sender);
        friendRequestsContainer.appendChild(reqEl);
      }
    }
  });

  // friends list (read from users/{uid} doc)
  const userDocRef = doc(db, "users", currentUser.uid);
  onSnapshot(userDocRef, async (snap) => {
    if (!snap.exists()) {
      friendsListContainer.innerHTML = "<p class='placeholder'>No friends yet</p>";
      friendsIds = [];
      return;
    }
    const data = snap.data();
    friendsIds = data.friends || [];
    await renderFriendsList();
  });

  // notifications for current user
  const notifQuery = query(collection(db, "notifications"), where("userId", "==", currentUser.uid), orderBy("timestamp", "desc"));
  onSnapshot(notifQuery, (snap) => {
    notificationsList.innerHTML = "";
    let unread = 0;
    if (snap.empty) {
      showPlaceholder(notificationsList, "No notifications");
      notificationCount.textContent = "0";
      return;
    }
    snap.forEach(docSnap => {
      const n = docSnap.data();
      const el = el = document.createElement("div");
      el.className = "friend";
      el.innerHTML = `
        <div class="friend-info">
          <div>${n.message}</div>
        </div>
        ${!n.read ? `<button class="friend-btn" onclick="markNotificationAsRead('${docSnap.id}')"><i class="fas fa-check"></i></button>` : ''}
      `;
      notificationsList.appendChild(el);
      if (!n.read) unread++;
    });
    notificationCount.textContent = String(unread);
  });
}

// ---------- UI render helpers ----------
function createPostElement(post) {
  const wrapper = el("div", { class: "post" });
  // time
  let timeString = "";
  if (post.createdAt && post.createdAt.toDate) {
    timeString = post.createdAt.toDate().toLocaleString();
  }
  // check author
  const isAuthor = currentUser && post.userId === currentUser.uid;

  wrapper.innerHTML = `
    <div class="post-header">
      <div class="author">${escapeHtml(post.username || post.userId)}</div>
      <div class="timestamp">${timeString}</div>
      ${isAuthor ? `<div class="post-options"><button class="delete-post-btn">Delete</button></div>` : ""}
    </div>
    <div class="content">${escapeHtml(post.text || "")}</div>
    <div class="post-actions">
      <button class="like-btn">${(post.likes || []).includes(currentUser.uid) ? "Unlike" : "Like"} (${(post.likes || []).length})</button>
      <button class="comment-toggle">Comment</button>
    </div>
    <div class="comments-section" style="display:none">
      <div class="existing-comments"></div>
      <div class="add-comment">
        <input type="text" class="comment-input" placeholder="Write a comment..." />
        <button class="comment-submit">Comment</button>
      </div>
    </div>
  `;

  // delete if owner
  if (isAuthor) {
    const delBtn = wrapper.querySelector(".delete-post-btn");
    delBtn?.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "posts", post.id), { deleted: true });
        // or you can delete the doc: await deleteDoc(doc(db, "posts", post.id))
      } catch (err) {
        console.error("delete post error", err);
      }
    });
  }

  // like btn - simple implementation (no transaction)
  const likeBtn = wrapper.querySelector(".like-btn");
  likeBtn?.addEventListener("click", async () => {
    try {
      const postRef = doc(db, "posts", post.id);
      const postSnap = await getDoc(postRef);
      if (!postSnap.exists()) return;
      const p = postSnap.data();
      const likes = p.likes || [];
      if (!likes.includes(currentUser.uid)) {
        await updateDoc(postRef, { likes: arrayUnion(currentUser.uid) });
        if (p.userId !== currentUser.uid) {
          await addDoc(collection(db, "notifications"), {
            userId: p.userId,
            message: `${currentUser.displayName || currentUser.email} liked your post`,
            read: false,
            timestamp: serverTimestamp()
          });
        }
      } else {
        await updateDoc(postRef, { likes: arrayRemove(currentUser.uid) });
      }
    } catch (err) {
      console.error("like error", err);
    }
  });

  // comment toggle / submit + load comments
  const commentToggle = wrapper.querySelector(".comment-toggle");
  const commentsSection = wrapper.querySelector(".comments-section");
  const existingComments = wrapper.querySelector(".existing-comments");
  const commentInput = wrapper.querySelector(".comment-input");
  const commentSubmit = wrapper.querySelector(".comment-submit");

  commentToggle?.addEventListener("click", () => {
    commentsSection.style.display = commentsSection.style.display === "none" ? "block" : "none";
  });

  commentSubmit?.addEventListener("click", async () => {
    const txt = (commentInput.value || "").trim();
    if (!txt) return;
    try {
      await addDoc(collection(db, "posts", post.id, "comments"), {
        text: txt,
        userId: currentUser.uid,
        username: currentUser.displayName || currentUser.email,
        createdAt: serverTimestamp()
      });
      commentInput.value = "";
      // create notification for post author
      if (post.userId !== currentUser.uid) {
        await addDoc(collection(db, "notifications"), {
          userId: post.userId,
          message: `${currentUser.displayName || currentUser.email} commented on your post`,
          read: false,
          timestamp: serverTimestamp()
        });
      }
    } catch (err) {
      console.error("add comment error", err);
    }
  });

  // Realtime comments for this post
  const commentsQuery = query(collection(db, "posts", post.id, "comments"), orderBy("createdAt", "asc"));
  onSnapshot(commentsQuery, (snap) => {
    existingComments.innerHTML = "";
    if (snap.empty) {
      existingComments.innerHTML = "<p class='placeholder'>No comments yet</p>";
      return;
    }
    snap.forEach(cDoc => {
      const c = cDoc.data();
      const div = el("div", { class: "comment" });
      div.innerHTML = `<div class="comment-avatar">${escapeHtml((c.username || c.userId || "").charAt(0).toUpperCase())}</div>
        <div class="comment-content">
          <div class="comment-author">${escapeHtml(c.username || "User")}</div>
          <div class="comment-text">${escapeHtml(c.text || "")}</div>
        </div>`;
      existingComments.appendChild(div);
    });
  });

  return wrapper;
}

// ---------- friend requests rendering ----------
function renderFriendRequest(req, sender) {
  const container = el("div", { class: "friend-request" });
  container.innerHTML = `
    <div class="friend-info">
      <div class="comment-avatar">${escapeHtml((sender.displayName || sender.email || "").charAt(0).toUpperCase())}</div>
      <div class="friend-details">
        <div class="friend-name">${escapeHtml(sender.displayName || sender.email || req.from)}</div>
        <div class="friend-email">${escapeHtml(sender.email || "")}</div>
      </div>
    </div>
    <div class="friend-actions">
      <button class="friend-btn accept">Accept</button>
      <button class="friend-btn reject">Reject</button>
    </div>
  `;
  const acceptBtn = container.querySelector(".friend-btn.accept");
  const rejectBtn = container.querySelector(".friend-btn.reject");

  acceptBtn.addEventListener("click", () => respondToFriendRequest(req.id, "accepted"));
  rejectBtn.addEventListener("click", () => respondToFriendRequest(req.id, "rejected"));

  return container;
}

// ---------- accept / reject friend request ----------
async function respondToFriendRequest(requestId, action) {
  try {
    const reqRef = doc(db, "friendRequests", requestId);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) return;
    const req = reqSnap.data();

    if (action === "accepted") {
      // set status accepted
      await updateDoc(reqRef, { status: "accepted" });

      // add each other as friends (arrayUnion)
      const meRef = doc(db, "users", currentUser.uid);
      const otherRef = doc(db, "users", req.from);

      await updateDoc(meRef, { friends: arrayUnion(req.from) }).catch(async (err) => {
        // if users doc doesn't exist, create minimal
        await setDoc(meRef, { friends: [req.from], username: currentUser.displayName || "", email: currentUser.email }, { merge: true });
      });

      await updateDoc(otherRef, { friends: arrayUnion(currentUser.uid) }).catch(async () => {
        await setDoc(otherRef, { friends: [currentUser.uid] }, { merge: true });
      });

      // create notification for sender
      await addDoc(collection(db, "notifications"), {
        userId: req.from,
        message: `${currentUser.displayName || currentUser.email} accepted your friend request`,
        read: false,
        timestamp: serverTimestamp()
      });
    } else {
      // rejected
      await updateDoc(reqRef, { status: "rejected" });
      // optionally you can delete the request doc instead
    }
  } catch (err) {
    console.error("respondToFriendRequest error:", err);
  }
}
window.respondToFriendRequest = respondToFriendRequest; // needed for inline calls (if any)

// ---------- render friends list ----------
async function renderFriendsList() {
  friendsListContainer.innerHTML = "";
  if (!friendsIds || friendsIds.length === 0) {
    showPlaceholder(friendsListContainer, "No friends yet");
    return;
  }
  for (const fid of friendsIds) {
    try {
      const fDoc = await getDoc(doc(db, "users", fid));
      const f = fDoc.exists() ? fDoc.data() : { username: fid, email: "" };
      const fEl = el("div", { class: "friend" });
      fEl.innerHTML = `
        <div class="friend-info">
          <span class="friend-status"></span>
          <div class="comment-avatar">${escapeHtml((f.username || f.email || "U").charAt(0).toUpperCase())}</div>
          <div>${escapeHtml(f.username || f.email || "Unknown")}</div>
        </div>
      `;
      friendsListContainer.appendChild(fEl);
    } catch (err) {
      console.error("render friend error", err);
    }
  }
}

// ---------- search (uses username_lower if exists, otherwise username) ----------
searchInput?.addEventListener("input", (e) => {
  const term = (e.target.value || "").trim().toLowerCase();
  if (!term || term.length < 2) {
    searchResults.style.display = "none";
    searchResults.innerHTML = "";
    return;
  }
  // show client-side cache matches first
  const clientMatches = allUsersCache.filter(u => {
    const uname = (u.username || u.displayName || "").toLowerCase();
    const email = (u.email || "").toLowerCase();
    return uname.includes(term) || email.includes(term);
  }).slice(0, 10);

  renderSearchResults(clientMatches);

  // also query server for accurate results if username_lower exists in DB
  searchUsersFirestore(term).catch(err => {
    console.error("searchUsersFirestore err", err);
  });
});

function renderSearchResults(results) {
  searchResults.style.display = "block";
  searchResults.innerHTML = "";
  if (!results || results.length === 0) {
    searchResults.innerHTML = `<div class="search-result-item">No users found</div>`;
    return;
  }
  for (const u of results) {
    if (currentUser && u.uid === currentUser.uid) continue;
    const item = el("div", { class: "search-result-item" });
    item.innerHTML = `
      <div class="search-result-info">
        <div class="comment-avatar">${escapeHtml((u.username || u.displayName || u.email || "U").charAt(0).toUpperCase())}</div>
        <div class="search-result-text">${escapeHtml(u.username || u.displayName || u.email)}</div>
      </div>
      <div class="search-result-actions">
        <button class="friend-btn add" data-uid="${u.uid}">Add</button>
      </div>
    `;
    const addBtn = item.querySelector("button.friend-btn.add");
    addBtn.addEventListener("click", () => sendFriendRequest(u.uid, u.username || u.displayName || u.email));
    searchResults.appendChild(item);
  }
}

async function searchUsersFirestore(term) {
  // try username_lower search
  try {
    const q = query(collection(db, "users"), where("username_lower", ">=", term), where("username_lower", "<=", term + '\uf8ff'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const results = [];
      snap.forEach(s => results.push({ uid: s.id, ...s.data() }));
      renderSearchResults(results);
      return;
    }
  } catch (err) {
    // ignore if username_lower doesn't exist
  }

  // fallback: simple where('username','==', term) exact match
  try {
    const q2 = query(collection(db, "users"), where("username", "==", term));
    const snap2 = await getDocs(q2);
    if (!snap2.empty) {
      const results = [];
      snap2.forEach(s => results.push({ uid: s.id, ...s.data() }));
      renderSearchResults(results);
      return;
    }
  } catch (err) {
    console.error("fallback search error", err);
  }
}

// ---------- send friend request ----------
async function sendFriendRequest(recipientId, recipientName = "") {
  if (!currentUser) return;
  try {
    // Optionally check if existing request or already friends
    await addDoc(collection(db, "friendRequests"), {
      from: currentUser.uid,
      fromName: currentUser.displayName || currentUser.email,
      to: recipientId,
      toName: recipientName,
      status: "pending",
      createdAt: serverTimestamp()
    });
    // hide search results
    searchResults.style.display = "none";
    searchResults.innerHTML = "";
    // push notification
    await addDoc(collection(db, "notifications"), {
      userId: recipientId,
      message: `${currentUser.displayName || currentUser.email} sent you a friend request`,
      read: false,
      timestamp: serverTimestamp()
    });
  } catch (err) {
    console.error("sendFriendRequest error", err);
  }
}
window.sendFriendRequest = sendFriendRequest;

// ---------- load all users (cache) ----------
async function loadAllUsers() {
  try {
    const snap = await getDocs(collection(db, "users"));
    allUsersCache = [];
    snap.forEach(d => {
      allUsersCache.push({ uid: d.id, ...d.data() });
    });
  } catch (err) {
    console.error("loadAllUsers err", err);
  }
}

// ---------- notifications helper ----------
window.markNotificationAsRead = async function(notificationId) {
  try {
    await updateDoc(doc(db, "notifications", notificationId), { read: true });
  } catch (err) {
    console.error("markNotificationAsRead err", err);
  }
};

// ---------- small util ----------
function escapeHtml(s) {
  if (!s && s !== 0) return "";
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
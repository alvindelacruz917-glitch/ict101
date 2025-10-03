// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAfd6rh0eArYPFrdX3DpQKFHfqpFhuXsy8",
  authDomain: "ict-101-de297.firebaseapp.com",
  projectId: "ict-101-de297",
  storageBucket: "ict-101-de297.appspot.com",
  messagingSenderId: "302732827933",
  appId: "1:302732827933:web:20d78d56e47658cd6f15f4",
  measurementId: "G-33VFVPDCMZ"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// DOM Elements
const usernameDisplay = document.getElementById("usernameDisplay");
const logoutBtn = document.getElementById("logoutBtn");
const backButton = document.getElementById("backButton");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");

// Profile dropdown toggle
const profileMenu = document.querySelector(".profile-menu");
const profileTrigger = document.querySelector(".profile-trigger");

let currentUser = null;
let friends = [];
let friendRequests = [];
let searchTimeout = null;

// Profile dropdown toggle
profileTrigger.addEventListener("click", () => {
  profileMenu.classList.toggle("active");
});

// Close dropdown if click outside
document.addEventListener("click", (e) => {
  if (!profileMenu.contains(e.target)) {
    profileMenu.classList.remove("active");
  }
});

// Check authentication state
auth.onAuthStateChanged(user => {
  if (user) {
    currentUser = user;
    usernameDisplay.textContent = user.displayName || user.email;
    loadFriends();
    loadFriendRequests();
  } else {
    window.location.href = "login.html";
  }
});

// Logout
logoutBtn.addEventListener("click", () => {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  }).catch(console.error);
});

// Back button
backButton.addEventListener("click", () => {
  window.location.href = "home.html";
});

// Load friends
function loadFriends() {
  db.collection("users").doc(currentUser.uid).onSnapshot(doc => {
    if (doc.exists) {
      friends = doc.data().friends || [];
    }
  });
}

// Load friend requests
function loadFriendRequests() {
  db.collection("friendRequests")
    .where("from", "==", currentUser.uid)
    .where("status", "==", "pending")
    .onSnapshot(snapshot => {
      friendRequests = [];
      snapshot.forEach(doc => {
        friendRequests.push(doc.data().to);
      });
    });
}

// Search input
searchInput.addEventListener("input", (e) => {
  const searchTerm = e.target.value.trim().toLowerCase();

  if (searchTimeout) clearTimeout(searchTimeout);

  if (searchTerm.length > 1) {
    searchTimeout = setTimeout(() => {
      searchUsers(searchTerm);
    }, 500);
  } else {
    displayNoResults();
  }
});

// Search users
function searchUsers(searchTerm) {
  searchResults.innerHTML = "<div class='no-results'><i class='fas fa-spinner fa-spin'></i><p>Searching users...</p></div>";

  db.collection("users")
    .where("username_lower", ">=", searchTerm)
    .where("username_lower", "<=", searchTerm + '\uf8ff')
    .get()
    .then(snapshot => {
      if (snapshot.empty) {
        displayNoResults("No users found with that username");
        return;
      }

      searchResults.innerHTML = "";
      snapshot.forEach(doc => {
        const user = { uid: doc.id, ...doc.data() };
        if (user.uid === currentUser.uid) return; // skip self
        displayUserResult(user);
      });
    })
    .catch(error => {
      console.error("Error searching users:", error);
      displayNoResults("Error searching users");
    });
}

// Display single user
function displayUserResult(user) {
  const resultItem = document.createElement("div");
  resultItem.classList.add("result-item");

  const isFriend = friends.includes(user.uid);
  const isPending = friendRequests.includes(user.uid);

  resultItem.innerHTML = `
    <div class="user-info">
      <div class="user-avatar">${user.username ? user.username.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}</div>
      <div class="user-details">
        <div class="username">${user.username || "No username"}</div>
        <div class="user-email">${user.email}</div>
      </div>
    </div>
    <div class="user-actions">
      ${isFriend ? `
        <button class="action-btn friend-btn"><i class="fas fa-check"></i> Friends</button>
        <button class="action-btn message-btn" onclick="startChat('${user.uid}', '${user.username || user.email}')"><i class="fas fa-comment"></i> Message</button>
      ` : isPending ? `
        <button class="action-btn pending-btn"><i class="fas fa-clock"></i> Request Sent</button>
      ` : `
        <button class="action-btn add-btn" onclick="sendFriendRequest('${user.uid}')"><i class="fas fa-user-plus"></i> Add Friend</button>
      `}
    </div>
  `;

  searchResults.appendChild(resultItem);
}

// Display no results
function displayNoResults(message = "Search for users by entering a username above") {
  searchResults.innerHTML = `<div class="no-results"><i class="fas fa-search"></i><p>${message}</p></div>`;
}

// Send friend request
window.sendFriendRequest = function(recipientId) {
  db.collection("friendRequests").add({
    from: currentUser.uid,
    to: recipientId,
    status: "pending",
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  }).then(() => {
    friendRequests.push(recipientId);
    const btns = document.querySelectorAll(`.action-btn.add-btn`);
    btns.forEach(btn => {
      if (btn.onclick && btn.onclick.toString().includes(recipientId)) {
        btn.outerHTML = `<button class="action-btn pending-btn"><i class="fas fa-clock"></i> Request Sent</button>`;
      }
    });
    createNotification(recipientId, `${currentUser.displayName || currentUser.email} sent you a friend request!`);
  }).catch(error => {
    console.error(error);
    alert("Error sending friend request");
  });
};

// Start chat
window.startChat = function(userId, username) {
  db.collection("conversations")
    .where("participants", "array-contains", currentUser.uid)
    .get()
    .then(snapshot => {
      let conversationExists = false;
      let conversationId = null;

      snapshot.forEach(doc => {
        const convo = doc.data();
        if (convo.participants.includes(userId)) {
          conversationExists = true;
          conversationId = doc.id;
        }
      });

      if (conversationExists) {
        window.location.href = `chat.html?conversation=${conversationId}`;
      } else {
        db.collection("conversations").add({
          participants: [currentUser.uid, userId],
          lastUpdated: firebase.firestore.FieldValue.serverTimestamp(),
          lastMessage: null
        }).then(docRef => {
          window.location.href = `chat.html?conversation=${docRef.id}`;
        }).catch(console.error);
      }
    }).catch(console.error);
};

// Create notification
function createNotification(userId, message) {
  db.collection("notifications").add({
    userId,
    message,
    read: false,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  });
}
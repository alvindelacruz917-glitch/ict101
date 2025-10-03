// signup.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, updateProfile } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import { getFirestore, doc, setDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAfd6rh0eArYPFrdX3DpQKFHfqpFhuXsy8",
  authDomain: "ict-101-de297.firebaseapp.com",
  projectId: "ict-101-de297",
  storageBucket: "ict-101-de297.firebasestorage.app",
  messagingSenderId: "302732827933",
  appId: "1:302732827933:web:20d78d56e47658cd6f15f4",
  measurementId: "G-33VFVPDCMZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Form inputs
const signupForm = document.getElementById("signupForm");
const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

// Error spans
const usernameError = document.getElementById("usernameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");

if (usernameInput) {
  usernameInput.addEventListener("input", () => {
    showError(usernameError, "");
  });
}
if (emailInput) {
  emailInput.addEventListener("input", () => {
    showError(emailError, "");
  });
}
if (passwordInput) {
  passwordInput.addEventListener("input", () => {
    showError(passwordError, "");
  });
}
if (confirmPasswordInput) {
  confirmPasswordInput.addEventListener("input", () => {
    showError(confirmPasswordError, "");
  });
}

// Success message
const successMessage = document.getElementById("successMessage");

// Password toggle
const passwordToggle = document.getElementById("passwordToggle");
passwordToggle.addEventListener("click", () => {
  passwordInput.type = passwordInput.type === "password" ? "text" : "password";
});

// Helper function para ipakita errors
function showError(element, message) {
  element.textContent = message;
  if (message) element.classList.add("show");
  else element.classList.remove("show");
}

// Signup submit event
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Clear previous
  showError(usernameError, "");
  showError(emailError, "");
  showError(passwordError, "");
  showError(confirmPasswordError, "");

  let valid = true;

  if (!usernameInput.value.trim()) {
    showError(usernameError, "Username is required.");
    valid = false;
  }

  if (!emailInput.value.trim()) {
    showError(emailError, "Email is required.");
    valid = false;
  }

  if (!passwordInput.value.trim()) {
    showError(passwordError, "Password is required.");
    valid = false;
  }

  if (passwordInput.value !== confirmPasswordInput.value) {
    showError(confirmPasswordError, "Passwords do not match.");
    valid = false;
  }

  if (!valid) return;

  try {
    // Check if username already exists
    const usernameQuery = query(collection(db, "users"), where("username", "==", usernameInput.value));
    const usernameSnapshot = await getDocs(usernameQuery);
    if (!usernameSnapshot.empty) {
      showError(usernameError, "Username already taken.");
      return;
    }

    // Create Firebase user
    const userCredential = await createUserWithEmailAndPassword(auth, emailInput.value, passwordInput.value);
    const user = userCredential.user;

    // Update profile displayName
    await updateProfile(user, { displayName: usernameInput.value });
// Save user info to Firestore
await setDoc(doc(db, "users", user.uid), {
  uid: user.uid,
  username: usernameInput.value,
  username_lower: usernameInput.value.trim().toLowerCase(), // <-- ADD THIS
  email: emailInput.value
});

    // Success UI
    signupForm.style.display = "none";
    successMessage.classList.add("show");

    setTimeout(() => {
      window.location.href = "home.html";
    }, 2000);

  } catch (error) {
    const errorCode = error.code;

    if (errorCode.includes("email-already-in-use")) {
      showError(emailError, "Email already in use.");
    } else if (errorCode.includes("invalid-email")) {
      showError(emailError, "Invalid email address.");
    } else if (errorCode.includes("weak-password")) {
      showError(passwordError, "Password should be at least 6 characters.");
    } else {
      alert(error.message);
    }
  }
});

// USERNAME SEARCH (can be used in home.js as well)
export async function searchUserByUsername(searchTerm) {
  if (!searchTerm) return [];
  const q = query(collection(db, "users"), where("username", "==", searchTerm));
  const snapshot = await getDocs(q);
  let results = [];
  snapshot.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
  return results;
}
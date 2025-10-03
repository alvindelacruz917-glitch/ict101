// login.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

// Firebase config (pareho sa signup mo)
const firebaseConfig = {
  apiKey: "AIzaSyAfd6rh0eArYPFrdX3DpQKFHfqpFhuXsy8",
  authDomain: "ict-101-de297.firebaseapp.com",
  projectId: "ict-101-de297",
  storageBucket: "ict-101-de297.appspot.com",
  messagingSenderId: "302732827933",
  appId: "1:302732827933:web:20d78d56e47658cd6f15f4",
  measurementId: "G-33VFVPDCMZ"
};

// Init Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Elements
const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const passwordToggle = document.getElementById("passwordToggle");

// ...existing code...

// Error spans
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

// Hide error on input or focus
if (passwordInput) {
  passwordInput.addEventListener("focus", () => {
    showError(passwordError, "");
  });
  passwordInput.addEventListener("input", () => {
    showError(passwordError, "");
  });
}
if (emailInput) {
  emailInput.addEventListener("focus", () => {
    showError(emailError, "");
  });
  emailInput.addEventListener("input", () => {
    showError(emailError, "");
  });
}
// Success message
const successMessage = document.getElementById("successMessage");

// Password toggle
if (passwordToggle) {
  passwordToggle.addEventListener("click", () => {
    passwordInput.type = passwordInput.type === "password" ? "text" : "password";
  });
}

// Helper function to show errors
function showError(element, message) {
  element.textContent = message;
  if (message) {
    element.classList.add("show");  // visible
  } else {
    element.classList.remove("show"); // hide again
  }
}

// Submit event
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    // Clear previous errors
    showError(emailError, "");
    showError(passwordError, "");

    let valid = true;

    if (!emailInput.value.trim()) {
      showError(emailError, "Email is required.");
      valid = false;
    }

    if (!passwordInput.value.trim()) {
      showError(passwordError, "Password is required.");
      valid = false;
    }

    if (!valid) return;

    // Firebase sign in
    signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value)
      .then(() => {
        // Hide form, show success
        loginForm.style.display = "none";
        successMessage.classList.add("show");

        setTimeout(() => {
          window.location.href = "home.html"; // redirect
        }, 2000);
      })
      .catch((error) => {
        console.error(error.code);

        if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
          showError(passwordError, "Incorrect email or password.");
        } else if (error.code === "auth/user-not-found") {
          showError(emailError, "No account found with this email.");
        } else if (error.code === "auth/invalid-email") {
          showError(emailError, "Invalid email format.");
        } else {
          showError(passwordError, "Login failed. Please try again.");
        }
      });
  });
}
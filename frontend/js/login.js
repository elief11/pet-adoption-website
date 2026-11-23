const LOGIN_URL = "http://localhost:5000/api/auth/login";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Page to open after login when another page sent the user here, e.g. login.html?redirect=pets.html.
// Only plain page names of this site are accepted, so the link cannot send users to another website.
function getRedirectPage() {
  const page = new URLSearchParams(window.location.search).get("redirect");
  if (!page || !/^[a-z0-9_-]+\.html$/i.test(page)) return null;
  if (["login.html", "register.html"].includes(page.toLowerCase())) return null;
  return page;
}

function dashboardFor(role) {
  return role === "shelter" ? "shelter-dashboard.html" : "adopter-dashboard.html";
}

// Message under one field (empty message = no error)
function setFieldError(input, errorEl, message) {
  errorEl.textContent = message || "";
  if (message) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
}

// Message box above the Login button: type is "error" or "info"
function showMessage(box, text, type) {
  box.className = text ? `form-message ${type}` : "form-message";
  box.textContent = text || "";
}

// Message to show for an error answer from the server.
// The server answers { success: false, code, message }; the code decides the text shown here.
function loginErrorMessage(status, data) {
  switch (data.code) {
    case "INVALID_CREDENTIALS":
      return "Invalid email or password. Please check them and try again.";
    case "MISSING_FIELDS":
      return "Please enter your email and password.";
    case "INVALID_JSON":
      return "The login request could not be read. Please reload the page and try again.";
  }
  if (status === 401) return "Invalid email or password. Please check them and try again.";
  if (status === 429) return data.message || "Too many login attempts. Please wait a moment and try again.";
  if (status >= 500) return "Something went wrong on the server. Please try again later.";
  return data.message || "Login failed. Please try again.";
}

// Returns the message to show for each field, or "" when the field is fine
function validateLogin(email, password) {
  let emailError = "";
  if (!email) emailError = "Please enter your email.";
  else if (!EMAIL_PATTERN.test(email)) emailError = "Please enter a valid email address.";

  const passwordError = password ? "" : "Please enter your password.";
  return { emailError, passwordError };
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const emailError = document.getElementById("emailError");
  const passwordError = document.getElementById("passwordError");
  const messageBox = document.getElementById("loginMessage");
  const loginButton = document.getElementById("loginButton");
  const toggleButton = document.getElementById("togglePassword");

  // Sent here by another page (e.g. "Adopt Me" while not logged in)
  if (getRedirectPage()) {
    showMessage(messageBox, "Please log in to continue.", "info");
  }

  // Show / hide the password
  toggleButton.addEventListener("click", () => {
    const show = passwordInput.type === "password";
    passwordInput.type = show ? "text" : "password";
    toggleButton.textContent = show ? "Hide" : "Show";
    toggleButton.setAttribute("aria-pressed", String(show));
    toggleButton.setAttribute("aria-label", show ? "Hide password" : "Show password");
    passwordInput.focus();
  });

  // Remove an error as soon as the user corrects the field
  const clearServerError = () => {
    if (messageBox.classList.contains("error")) showMessage(messageBox, "", "");
  };
  emailInput.addEventListener("input", () => {
    setFieldError(emailInput, emailError, "");
    clearServerError();
  });
  passwordInput.addEventListener("input", () => {
    setFieldError(passwordInput, passwordError, "");
    clearServerError();
  });

  let isSubmitting = false;   // true while a login request is on its way

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;   // ignore a second submit (double click, Enter key) while waiting

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();   // same as the register page

    // 1. Check the fields before sending anything
    const errors = validateLogin(email, password);
    setFieldError(emailInput, emailError, errors.emailError);
    setFieldError(passwordInput, passwordError, errors.passwordError);
    if (errors.emailError || errors.passwordError) {
      (errors.emailError ? emailInput : passwordInput).focus();
      return;
    }

    // 2. Send the login request (button disabled so it cannot be sent twice)
    showMessage(messageBox, "", "");
    isSubmitting = true;
    loginButton.disabled = true;
    loginButton.textContent = "Logging in…";
    let leavingPage = false;

    try {
      const response = await fetch(LOGIN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      let data = {};
      try {
        data = await response.json();
      } catch (parseError) {
        data = {};
      }

      if (response.ok && data.token && data.user) {
        // 3. Save the session and open the right page
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.user.role);
        localStorage.setItem("user", JSON.stringify(data.user));

        leavingPage = true;
        window.location.href = getRedirectPage() || dashboardFor(data.user.role);
      } else {
        // 4. Show what went wrong
        showMessage(messageBox, loginErrorMessage(response.status, data), "error");

        const wrongCredentials = data.code === "INVALID_CREDENTIALS" || response.status === 401;
        if (wrongCredentials) {
          // Outline both fields in red, keep the email, clear the password so it can be typed again
          setFieldError(emailInput, emailError, "");
          setFieldError(passwordInput, passwordError, "");
          emailInput.setAttribute("aria-invalid", "true");
          passwordInput.setAttribute("aria-invalid", "true");
          passwordInput.value = "";
          passwordInput.focus();
        }
      }
    } catch (error) {
      // fetch() itself failed: the backend is not running or there is no connection
      console.error("Login request failed:", error);
      showMessage(messageBox, "Cannot connect to the server. Please check your connection and try again.", "error");
    } finally {
      if (!leavingPage) {
        isSubmitting = false;
        loginButton.disabled = false;
        loginButton.textContent = "Login";
      }
    }
  });
});

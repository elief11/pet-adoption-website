document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const confirmPassword = document.getElementById("confirmPassword").value.trim();

    // Validate fields (same rules as the server: backend/middleware/validateRegistration.js)
    if (!name || !email || !password || !confirmPassword) {
      alert("Please fill in all fields.");
      return;
    }

    if (name.length > 100) {
      alert("Name must be at most 100 characters.");
      return;
    }

    if (/[<>]/.test(name)) {
      alert("Name cannot contain < or > characters.");
      return;
    }

    if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert("Please enter a valid email address.");
      return;
    }

    // check password strength
    if (password.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      alert("Password must be at most 72 characters long.");
      return;
    }

    // Check password match
    if (password !== confirmPassword) {
      alert("Passwords do not match. Please try again.");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }) // role removed
      });

      const data = await response.json();

      if (response.ok) {
        alert("Registration successful! You can now log in.");
        window.location.href = "login.html";
      } else if (response.status === 409) {
        // 409 Conflict = this email already has an account
        alert("This email is already registered. Please login instead.");
        window.location.href = "login.html";
      } else {
        // 400 = invalid input (the server explains what is wrong)
        alert(data.message || "Registration failed. Try again.");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Server error. Please try again later.");
    }
  });
});

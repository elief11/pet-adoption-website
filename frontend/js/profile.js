// Edit profile page (profile.html): change name, email and/or password of the logged-in user.
const PROFILE_URL = "http://localhost:5000/api/users/me";

// Message box above the Save button: type is "error", "info" or "success"
function showProfileMessage(box, text, type) {
  box.className = text ? `form-message ${type}` : "form-message";
  box.textContent = text || "";
}

document.addEventListener("DOMContentLoaded", () => {
  // js/auth.js (in the <head>) already checked who is logged in and sent everyone else away
  if (!window.PetAuth || !PetAuth.allowed) return;
  const user = PetAuth.user;

  const form = document.getElementById("profileForm");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const confirmInput = document.getElementById("confirmPassword");
  const messageBox = document.getElementById("profileMessage");
  const saveButton = document.getElementById("saveButton");
  const toggleButton = document.getElementById("togglePassword");

  // Links back to the user's own dashboard
  const dashboard = PetAuth.dashboardFor(user.role);
  document.getElementById("navDashboard").href = dashboard;
  document.getElementById("dashboardLink").href = dashboard;

  // Pre-fill the form with the saved login
  nameInput.value = user.name || "";
  emailInput.value = user.email || "";

  // Show / hide both password fields
  toggleButton.addEventListener("click", () => {
    const show = passwordInput.type === "password";
    passwordInput.type = confirmInput.type = show ? "text" : "password";
    toggleButton.textContent = show ? "Hide" : "Show";
    toggleButton.setAttribute("aria-pressed", String(show));
    toggleButton.setAttribute("aria-label", show ? "Hide passwords" : "Show passwords");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const changes = { name: nameInput.value.trim(), email: emailInput.value.trim() };
    if (passwordInput.value) changes.password = passwordInput.value;

    saveButton.disabled = true;
    try {
      const response = await PetAuth.apiFetch(PROFILE_URL, { method: "PUT", body: JSON.stringify(changes) });
      const data = await response.json();

      if (response.ok && data.success) {
        showProfileMessage(messageBox, data.message || "Profile updated successfully.", "success");
        passwordInput.value = confirmInput.value = "";
      } else {
        showProfileMessage(messageBox, data.message || "The profile could not be updated.", "error");
      }
    } catch (err) {
      console.error("Profile update failed:", err);
      showProfileMessage(messageBox, "Cannot connect to the server. Please try again.", "error");
    } finally {
      saveButton.disabled = false;
    }
  });
});

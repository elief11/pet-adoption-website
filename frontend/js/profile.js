// Edit profile page (profile.html): change name, email and/or password of the logged-in user.
const PROFILE_URL = "http://localhost:5000/api/users/me";

const ROLE_NAMES = { adopter: "Adopter", shelter: "Shelter" };

// "Adopter account · member since 29 Nov 2026"
function describeAccount(user) {
  let text = `${ROLE_NAMES[user.role] || "User"} account`;
  const since = user.createdAt ? new Date(user.createdAt) : null;
  if (since && !isNaN(since)) {
    text += ` · member since ${since.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
  }
  return text;
}

// Keep the saved login in step with the server (name and email are shown on other pages)
function rememberUser(user) {
  const saved = JSON.parse(localStorage.getItem("user") || "{}");
  localStorage.setItem("user", JSON.stringify({ ...saved, id: user.id, name: user.name, email: user.email, role: user.role }));
}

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

  // Show the current information: the saved login at once, then the details stored on the server
  function fillForm(profile) {
    nameInput.value = profile.name || "";
    emailInput.value = profile.email || "";
  }
  fillForm(user);

  async function loadProfile() {
    const fields = [nameInput, emailInput, passwordInput, confirmInput, saveButton];
    fields.forEach((field) => (field.disabled = true));
    showProfileMessage(messageBox, "Loading your profile…", "info");
    try {
      const response = await PetAuth.apiFetch(PROFILE_URL);
      const data = await response.json();
      if (!response.ok || !data.user) throw new Error(data.message || `HTTP ${response.status}`);

      fillForm(data.user);
      rememberUser(data.user);
      document.getElementById("accountInfo").textContent = describeAccount(data.user);
      showProfileMessage(messageBox, "", "");
    } catch (err) {
      console.error("Could not load the profile:", err);
      showProfileMessage(messageBox, "Your current details could not be loaded from the server, so the form shows the ones saved at login.", "error");
    } finally {
      fields.forEach((field) => (field.disabled = false));
    }
  }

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
        if (data.user) {
          fillForm(data.user);
          rememberUser(data.user);
        }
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

  loadProfile();
});

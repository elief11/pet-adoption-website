document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("addPetForm");
  // js/auth.js (in the <head>) already checked who is logged in and sent everyone else away
  if (!window.PetAuth || !PetAuth.allowed) return;
  const token = PetAuth.token;
  const user = PetAuth.user;

  // Logout: clear the saved session (the link alone did not log the user out)
  const logoutLink = document.querySelector(".btn-logout");
  if (logoutLink) {
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("role");
      window.location.href = "login.html";
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // The form's fields (js/pet-form.js): name, species, breed, age, gender, status, photo
    const values = PetForm.readValues(form);
    const formData = new FormData();
    ["name", "species", "breed", "age", "gender", "status"].forEach((field) => formData.append(field, values[field]));
    if (values.photo) {
      formData.append("photo", values.photo);
    }

    try {
      const response = await PetAuth.apiFetch("http://localhost:5000/api/pets", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
         
        },
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        alert("Pet added successfully!");
        form.reset();
        window.location.href = "shelter-dashboard.html";
      } else {
        alert("Failed to add pet: " + (data.message || "Unknown error"));
      }
    } catch (err) {
      console.error("Error adding pet:", err);
      alert("Server error. Please try again.");
    }
  });
});

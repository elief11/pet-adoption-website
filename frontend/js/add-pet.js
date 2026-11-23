document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("addPetForm");
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  // Only shelters can add pets
  if (!token || !user || user.role !== "shelter") {
    alert("You must be logged in as a shelter to add a pet.");
    window.location.href = "login.html?redirect=add-pet.html";   // come back here after login
    return;
  }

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

    const formData = new FormData();
    formData.append("name", form.name.value.trim());
    formData.append("species", form.species.value.trim());
    formData.append("breed", form.breed.value.trim());
    formData.append("age", form.age.value);
    formData.append("gender", form.gender.value);
    formData.append("status", form.status.value);

    const photoFile = form.photo.files[0];
    if (photoFile) {
      formData.append("photo", photoFile);
    }

    try {
      const response = await fetch("http://localhost:5000/api/pets", {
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

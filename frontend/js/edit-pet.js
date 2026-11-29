// Edit Pet page (edit-pet.html?id=<pet id>): a shelter changes the details or the photo of one of
// its pets. js/auth.js (in the <head>) lets only shelters open this page; js/pet-form.js has the
// rules, the photo preview and the messages shared with the Add Pet page.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("editPetForm");
  if (!window.PetAuth || !PetAuth.allowed) return;

  const messageBox = document.getElementById("formMessage");
  const submitButton = document.getElementById("submitButton");
  const preview = document.getElementById("photoPreview");

  // Which pet: ?id= in the address (My Pets opens edit-pet.html?id=25), or the one My Pets
  // saved before. The id must be a positive whole number.
  const fromUrl = new URLSearchParams(window.location.search).get("id");
  const rawId = fromUrl || localStorage.getItem("selectedPetId") || "";
  const petId = /^[1-9]\d*$/.test(rawId) ? rawId : null;
  const PET_URL = petId ? `http://localhost:5000/api/pets/${petId}` : null;

  // Logout: clear the saved session
  const logoutLink = document.querySelector(".btn-logout");
  if (logoutLink) {
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      PetAuth.logout();
    });
  }

  function disableForm(disabled) {
    Array.from(form.elements).forEach((element) => (element.disabled = disabled));
  }

  if (!petId) {
    disableForm(true);
    PetForm.showMessage(messageBox, "No pet was chosen. Open My Pets and click Edit on the pet you want to change.", "error");
    return;
  }

  // Selects take the option whose value matches, ignoring letter case ("Male" → male)
  function selectValue(select, value) {
    const wanted = String(value || "").trim().toLowerCase();
    const match = Array.from(select.options).find((option) => option.value.toLowerCase() === wanted);
    if (match) select.value = match.value;
  }

  // Fill the form with the pet's saved details
  function fillForm(pet) {
    form.elements.name.value = pet.name || "";
    form.elements.species.value = pet.species || "";
    form.elements.breed.value = pet.breed || "";
    form.elements.age.value = pet.age === null || pet.age === undefined ? "" : pet.age;
    selectValue(form.elements.gender, pet.gender);
    selectValue(form.elements.status, pet.status);
    if (pet.photo_url) {
      preview.src = window.PetCard ? PetCard.photoSrc(pet.photo_url) : pet.photo_url;
    }
  }

  async function loadPet() {
    try {
      const response = await PetAuth.apiFetch(PET_URL);
      const data = await response.json();
      if (!response.ok || !data.success) {
        disableForm(true);
        PetForm.showMessage(messageBox, data.message || "This pet could not be loaded.", "error");
        return;
      }
      fillForm(data.data);
    } catch (err) {
      console.error("Error fetching pet:", err);
      disableForm(true);
      PetForm.showMessage(messageBox, "Cannot connect to the server. Please try again later.", "error");
    }
  }

  // Send the form
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const values = PetForm.readValues(form);
    const formData = new FormData();
    ["name", "species", "breed", "age", "gender", "status"].forEach((field) => formData.append(field, values[field]));
    if (values.photo) formData.append("photo", values.photo);

    try {
      const response = await PetAuth.apiFetch(PET_URL, { method: "PUT", body: formData });
      const data = await response.json();
      if (data.success) {
        alert("Pet updated successfully!");
        localStorage.removeItem("selectedPetId");
        window.location.href = "shelter-pets.html";
      } else {
        alert("Failed to update pet: " + data.message);
      }
    } catch (err) {
      console.error("Error updating pet:", err);
      alert("Server error. Please try again.");
    }
  });

  loadPet();
});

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

  // The pet as last loaded from (or saved to) the server: the page sends only real changes
  let current = null;

  // Fill the form with the pet's saved details and show its current photo
  function fillForm(pet) {
    current = {
      name: pet.name || "",
      species: pet.species || "",
      breed: pet.breed || "",
      age: pet.age === null || pet.age === undefined ? "" : String(pet.age),
      gender: String(pet.gender || "").toLowerCase(),
      status: String(pet.status || "").toLowerCase()
    };
    form.elements.name.value = current.name;
    form.elements.species.value = current.species;
    form.elements.breed.value = current.breed;
    form.elements.age.value = current.age;
    selectValue(form.elements.gender, current.gender);
    selectValue(form.elements.status, current.status);

    const photo = window.PetCard ? PetCard.photoSrc(pet.photo_url) : pet.photo_url || "images/pet-placeholder.svg";
    preview.src = photo;
    preview.dataset.current = photo;   // shown again if a chosen file is refused
    preview.alt = "Current photo of " + (pet.name || "the pet");
    document.getElementById("petSummary").textContent =
      `You are editing ${pet.name || "this pet"}` + (pet.shelter_name ? `, listed by ${pet.shelter_name}.` : ".");
  }

  // Load the pet's current information from the server (GET /api/pets/:id)
  async function loadPet() {
    disableForm(true);
    PetForm.showMessage(messageBox, "Loading the pet's information…", "info");
    try {
      const response = await PetAuth.apiFetch(PET_URL);
      let data = {};
      try {
        data = await response.json();
      } catch (parseError) {
        data = {};
      }

      if (response.status === 404) {
        PetForm.showMessage(messageBox, "This pet does not exist any more (it may have been deleted). Go back to My Pets.", "error");
        return;
      }
      if (!response.ok || !data.success || !data.data) {
        PetForm.showMessage(messageBox, data.message || "The pet's information could not be loaded. Please try again later.", "error");
        return;
      }

      const pet = data.data;
      // Only the shelter that owns the pet may change it (the server checks it too)
      if (Number(pet.user_id) !== Number(PetAuth.user.id)) {
        fillForm(pet);
        PetForm.showMessage(messageBox, "This pet belongs to another shelter, so you cannot change it.", "error");
        return;
      }

      fillForm(pet);
      disableForm(false);
      PetForm.showMessage(messageBox, "", "");
    } catch (err) {
      console.error("Error fetching pet:", err);
      PetForm.showMessage(messageBox, "Cannot connect to the server. Please check your connection and try again.", "error");
    }
  }

  // Photo: choosing a file shows it in place of the current photo (or a message under the field if
  // it is not a JPG/PNG/GIF/WEBP image of at most 5 MB, and the current photo stays shown).
  // "Keep the current photo" cancels the choice; without a new file the pet keeps its photo.
  const keepPhotoButton = document.getElementById("keepPhoto");
  PetForm.setupPhotoInput(form, preview, (file, message) => {
    keepPhotoButton.hidden = !file;
    if (file && !message) preview.alt = "New photo (not saved yet)";
  });
  keepPhotoButton.addEventListener("click", () => {
    form.elements.photo.value = "";
    form.elements.photo.dispatchEvent(new Event("change"));
    preview.alt = "Current photo of the pet";
  });

  // The fields that differ from the saved pet (text compared after trimming, any letter case for
  // gender and status); a new photo always counts as a change
  function changedFields(values) {
    const changes = {};
    ["name", "species", "breed", "age", "gender", "status"].forEach((field) => {
      if (String(values[field]) !== String(current[field])) changes[field] = values[field];
    });
    return changes;
  }

  // Send only what changed
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!current) return;

    const values = PetForm.readValues(form);
    const photoProblem = PetForm.checkPhoto(values.photo);
    if (photoProblem) {
      PetForm.setFieldError(form, "photo", photoProblem);
      form.elements.photo.focus();
      return;
    }
    const changes = changedFields(values);
    if (Object.keys(changes).length === 0 && !values.photo) {
      PetForm.showMessage(messageBox, "No changes to save.", "info");
      return;
    }

    const formData = new FormData();
    Object.entries(changes).forEach(([field, value]) => formData.append(field, value));
    if (values.photo) formData.append("photo", values.photo);

    try {
      const response = await PetAuth.apiFetch(PET_URL, { method: "PUT", body: formData });
      const data = await response.json();
      if (response.ok && data.success) {
        if (data.pet) fillForm(data.pet);
        form.elements.photo.value = "";
        keepPhotoButton.hidden = true;
        localStorage.removeItem("selectedPetId");
        PetForm.showMessage(messageBox, "Pet updated successfully. Taking you back to My Pets…", "success");
        setTimeout(() => (window.location.href = "shelter-pets.html"), 1500);
      } else {
        PetForm.showMessage(messageBox, data.message || "The pet could not be updated.", "error");
      }
    } catch (err) {
      console.error("Error updating pet:", err);
      PetForm.showMessage(messageBox, "Cannot connect to the server. Please check your connection and try again.", "error");
    }
  });

  loadPet();
});

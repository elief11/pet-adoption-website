// The card of one pet, shared by the Pets page (pets.html) and My Pets (shelter-pets.html).
//
// The card is built with DOM methods and every value typed by a shelter (name, species, breed...)
// is set with textContent, so it is always shown as text and never run as HTML or script
// (Bug #423: a pet named <img src=x onerror=...> used to run its code in every visitor's browser).
// The photo is only taken from our own uploads or an http(s) address; a missing or broken photo
// shows a local placeholder instead of a broken image.
(function () {
  const API_ORIGIN = "http://localhost:5000";
  const PLACEHOLDER = "images/pet-placeholder.svg";

  // A value to show on the card ("N/A" when it is empty)
  function show(value) {
    return value === null || value === undefined || String(value).trim() === "" ? "N/A" : String(value);
  }

  // Where to load the photo from
  function photoSrc(url) {
    if (!url) return PLACEHOLDER;
    const value = String(url).trim();
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith("/uploads/")) return API_ORIGIN + value;
    return PLACEHOLDER;
  }

  // <p><strong>Label:</strong> value</p>
  function detailLine(label, value) {
    const line = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = label + ": ";
    line.append(strong, document.createTextNode(value));
    return line;
  }

  // The card without buttons: each page adds its own (Adopt Me, Edit, Delete...)
  function createPetCard(pet) {
    const card = document.createElement("div");
    card.className = "pet-card";
    if (pet.pet_id !== undefined) card.dataset.petId = String(pet.pet_id);

    const photo = document.createElement("img");
    photo.src = photoSrc(pet.photo_url);
    photo.alt = "Photo of " + show(pet.name);
    photo.loading = "lazy";
    photo.addEventListener("error", () => {
      if (!photo.src.endsWith(PLACEHOLDER)) photo.src = PLACEHOLDER;
    });

    const name = document.createElement("h3");
    name.textContent = show(pet.name);

    card.append(
      photo,
      name,
      detailLine("Species", show(pet.species)),
      detailLine("Breed", show(pet.breed)),
      detailLine("Age", show(pet.age)),
      detailLine("Status", show(pet.status))
    );
    return card;
  }

  // A button for a card, with its label set as text
  function createButton(label, className, data) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    Object.entries(data || {}).forEach(([key, value]) => (button.dataset[key] = String(value)));
    return button;
  }

  window.PetCard = { createPetCard, createButton, photoSrc, show, PLACEHOLDER };
})();

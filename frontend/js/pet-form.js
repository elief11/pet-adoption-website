// Shared by the Add Pet (add-pet.html) and Edit Pet (edit-pet.html) forms.
// The rules are the same as the server's (backend/utils/petRules.js), so the shelter sees the
// same message on the page before sending as the server would answer.
(function () {
  const RULES = {
    MAX_NAME: 100,
    MAX_SPECIES: 50,
    MAX_BREED: 50,
    MAX_AGE: 30,
    GENDERS: ["male", "female"],
    STATUSES: ["available", "reserved", "adopted"],
    FORBIDDEN_CHARS: /[<>]/
  };

  const FIELDS = ["name", "species", "breed", "age", "gender", "status", "photo"];

  // The values typed in the form (text trimmed, single spaces; gender and status in lower case)
  function readValues(form) {
    const text = (id) => String((form.elements[id] && form.elements[id].value) || "").trim().replace(/\s+/g, " ");
    return {
      name: text("name"),
      species: text("species"),
      breed: text("breed"),
      age: text("age"),
      gender: text("gender").toLowerCase(),
      status: text("status").toLowerCase(),
      photo: form.elements.photo && form.elements.photo.files ? form.elements.photo.files[0] || null : null
    };
  }

  // Message box above the button: type is "error", "info" or "success" ("" text hides it)
  function showMessage(box, text, type) {
    if (!box) return;
    box.className = text ? "form-message " + type : "form-message";
    box.textContent = text || "";
  }

  // Message under one field (<small id="<field>Error">), and the field marked as wrong
  function setFieldError(form, field, message) {
    const box = document.getElementById(field + "Error");
    if (box) box.textContent = message || "";
    const input = form.elements[field];
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function clearFieldErrors(form) {
    FIELDS.forEach((field) => setFieldError(form, field, ""));
  }

  window.PetForm = { RULES, FIELDS, readValues, showMessage, setFieldError, clearFieldErrors };
})();

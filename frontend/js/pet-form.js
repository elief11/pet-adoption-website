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
    FORBIDDEN_CHARS: /[<>]/,
    // Photo: same as backend/middleware/uploadPetPhoto.js
    PHOTO_TYPES: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/gif": [".gif"],
      "image/webp": [".webp"]
    },
    MAX_PHOTO_BYTES: 5 * 1024 * 1024
  };

  const PHOTO_MESSAGES = {
    TYPE: "Please choose an image file (JPG, PNG, GIF or WEBP).",
    SIZE: "The photo must be at most 5 MB.",
    MISSING: "Please choose a photo of the pet."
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

  // "" when the file can be used as the pet photo, otherwise the message to show
  function checkPhoto(file) {
    if (!file) return "";
    const extensions = RULES.PHOTO_TYPES[file.type];
    const name = String(file.name || "").toLowerCase();
    if (!extensions || !extensions.some((ext) => name.endsWith(ext))) return PHOTO_MESSAGES.TYPE;
    if (file.size > RULES.MAX_PHOTO_BYTES) return PHOTO_MESSAGES.SIZE;
    return "";
  }

  // Photo field: shows a preview of the chosen image at once, or the message under the field
  // (and no preview) when the file cannot be used. onChange(file, message) is called each time.
  function setupPhotoInput(form, preview, onChange) {
    const input = form.elements.photo;
    let previewUrl = null;
    const original = preview ? preview.getAttribute("src") : null;

    input.addEventListener("change", () => {
      const file = input.files[0] || null;
      const message = checkPhoto(file);
      setFieldError(form, "photo", message);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      if (preview) {
        if (file && !message) {
          previewUrl = URL.createObjectURL(file);
          preview.src = previewUrl;
          preview.hidden = false;
        } else if (preview.dataset.current) {
          preview.src = preview.dataset.current;   // the photo the pet already has (edit page)
          preview.hidden = false;
        } else {
          if (original) preview.src = original;
          preview.hidden = true;
        }
      }
      if (onChange) onChange(file, message);
    });
  }

  window.PetForm = { RULES, FIELDS, PHOTO_MESSAGES, readValues, showMessage, setFieldError, clearFieldErrors, checkPhoto, setupPhotoInput };
})();

const petModel = require('../models/petModel');
const { photoUrl, removeFile } = require('../middleware/uploadPetPhoto');

// Get all pets (public): GET /api/pets with the optional filters of petModel.getAllPets
// (for example ?status=available). The model ignores unknown or invalid values.
const getAllPets = async (req, res) => {
  try {
    const pets = await petModel.getAllPets(req.query || {});
    res.status(200).json({ success: true, data: pets });
  } catch (err) {
    console.error('Error loading pets:', err);
    res.status(500).json({ success: false, code: 'SERVER_ERROR', message: 'The pets could not be loaded. Please try again later.' });
  }
};



// Get a single pet by ID
const getPetById = async (req, res) => {
  const { id } = req.params;
  try {
    const pet = await petModel.getPetById(id);
    if (!pet) {
      return res.status(404).json({ success: false, message: 'Pet not found' });
    }
    res.status(200).json({ success: true, data: pet });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get all pets for specific user
const getPetsByUser = async (req, res) => {
  try {
    const userId = req.user.id; // logged-in shelter
    const pets = await petModel.getPetsByUser(userId);

    // Always return success, even if no pets
    res.status(200).json({ success: true, data: pets });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};


// const getPetsByAdopter = async (req, res) => {
//   try {
//     const adopterId = req.user.id; // From JWT
//     const pets = await petModel.getPetsByAdopter(adopterId);
//     res.status(200).json({ success: true, data: pets });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ success: false, message: 'Server error' });
//   }
// };

// Add a new pet: POST /api/pets (shelters only).
// req.body was checked and cleaned by middleware/validatePet.js (validateNewPet), so it only holds
// valid name, species, breed, age, gender and (optional) status. The pet always belongs to the
// logged-in shelter (req.user.id from the token), never to an id sent by the browser.
const addPet = async (req, res) => {
  const shelterUserId = req.user.id; // logged-in shelter ID
  const petData = { ...req.body };

  try {
    if (req.file) {
      petData.photo_url = photoUrl(req, req.file);
    }

    const newPetId = await petModel.addPet(petData, shelterUserId);
    // Answer the pet as it was saved (same fields as GET /api/pets/:id), so the page can show it
    const pet = await petModel.getPetById(newPetId);
    res.status(201).json({ success: true, message: 'Pet added successfully', petId: newPetId, pet: pet || null });
  } catch (err) {
    // The database message (table and column names) is logged, never sent to the browser
    console.error('Error adding pet:', err);
    if (req.file) removeFile(req.file.path);   // no pet, so no photo to keep
    res.status(500).json({ success: false, code: 'SERVER_ERROR', message: 'The pet could not be saved. Please try again later.' });
  }
};

// Update pet info (handles FormData with optional file)
const updatePet = async (req, res) => {
  const petId = req.params.id;
  const shelterUserId = req.user.id; // logged-in shelter
  const petData = { ...req.body }; // contains fields from FormData

  try {
    // If a new photo is uploaded, set photo_url
    if (req.file) {
      petData.photo_url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }

    // Update pet in DB
    const affectedRows = await petModel.updatePet(petId, petData, shelterUserId);

    if (affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Pet not found or not owned by you" });
    }

    res.json({ success: true, message: "Pet updated successfully" });
  } catch (err) {
    console.error("Error updating pet:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// Delete a pet
const deletePet = async (req, res) => {
  const { id } = req.params;
  try {
    const affectedRows = await petModel.deletePet(id);
    if (affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pet not found' });
    }
    res.status(200).json({ success: true, message: 'Pet deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getAllPets,
  getPetById,
  getPetsByUser,
  addPet,
  updatePet,
  deletePet
};

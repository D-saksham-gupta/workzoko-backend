const express = require("express");
const router = express.Router();
const User = require("../models/User");
const upload = require("../middleware/upload");
const { protect, authorize } = require("../middleware/auth");

// PUT /api/users/profile — update profile (jobseeker or recruiter)
router.put("/profile", protect, upload.single("resume"), async (req, res) => {
  try {
    const {
      name,
      bio,
      skills,
      experience,
      location,
      companyName,
      companyWebsite,
      companyDescription,
    } = req.body;

    const updateData = { name };

    if (req.user.role === "jobseeker") {
      updateData.bio = bio;
      updateData.skills = skills ? skills.split(",").map((s) => s.trim()) : [];
      updateData.experience = experience;
      updateData.location = location;
      if (req.file) updateData.resume = `uploads/${req.file.filename}`;
    }

    if (req.user.role === "recruiter") {
      updateData.companyName = companyName;
      updateData.companyWebsite = companyWebsite;
      updateData.companyDescription = companyDescription;
      updateData.location = location;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updateData, {
      new: true,
    }).select("-password");
    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET /api/users/:id — View any user's public profile
router.get("/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      "-password -isBlocked",
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;

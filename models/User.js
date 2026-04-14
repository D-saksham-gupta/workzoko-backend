const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["jobseeker", "recruiter", "admin"],
      default: "jobseeker",
    },

    // --- Jobseeker fields ---
    bio: { type: String, default: "" },
    skills: [{ type: String }],
    experience: { type: String, default: "" },
    resume: { type: String, default: "" }, // file path or URL
    location: { type: String, default: "" },

    // --- Recruiter/Company fields ---
    companyName: { type: String, default: "" },
    companyWebsite: { type: String, default: "" },
    companyDescription: { type: String, default: "" },
    companyLogo: { type: String, default: "" },

    // --- Admin controls ---
    isBlocked: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);

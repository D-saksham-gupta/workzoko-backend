const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    keySkills: [{ type: String }],
    location: { type: String, required: true },
    jobType: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Internship", "Remote"],
      default: "Full-time",
    },
    experienceMin: { type: Number, default: 0 }, // in years
    experienceMax: { type: Number, default: 5 },
    salaryMin: { type: Number, default: 0 }, // CTC in LPA or per month
    salaryMax: { type: Number, default: 0 },
    numberOfPositions: { type: Number, default: 1 },
    lastDateToApply: { type: Date },

    // who posted it
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // admin approval
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Job", jobSchema);

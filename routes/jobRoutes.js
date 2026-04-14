const express = require("express");
const router = express.Router();
const {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  getMyPostedJobs,
  updateJobStatus,
  getAllJobsAdmin,
} = require("../controllers/jobController");
const { protect, authorize } = require("../middleware/auth");

// Public
router.get("/", getJobs);
router.get("/:id", getJobById);

// Recruiter only
router.post("/", protect, authorize("recruiter"), createJob);
router.put("/:id", protect, authorize("recruiter"), updateJob);
router.delete("/:id", protect, authorize("recruiter"), deleteJob);
router.get("/my/posted", protect, authorize("recruiter"), getMyPostedJobs);

// Admin only
router.put("/:id/status", protect, authorize("admin"), updateJobStatus);
router.get("/admin/all", protect, authorize("admin"), getAllJobsAdmin);

module.exports = router;

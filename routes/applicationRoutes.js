const express = require("express");
const router = express.Router();
const {
  applyToJob,
  getMyApplications,
  getApplicantsForJob,
  getApplicationById,
  updateApplicationStatus,
  withdrawApplication,
  getAllApplicationsForRecruiter,
} = require("../controllers/applicationController");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

// Jobseeker
router.post(
  "/:jobId",
  protect,
  authorize("jobseeker"),
  upload.single("resume"),
  applyToJob,
);
router.get("/my", protect, authorize("jobseeker"), getMyApplications);
router.delete("/:id", protect, authorize("jobseeker"), withdrawApplication);

// Recruiter
router.get("/job/:jobId", protect, authorize("recruiter"), getApplicantsForJob);
router.get(
  "/recruiter/all",
  protect,
  authorize("recruiter"),
  getAllApplicationsForRecruiter,
);
router.put(
  "/:id/status",
  protect,
  authorize("recruiter"),
  updateApplicationStatus,
);

// Shared (applicant or recruiter or admin)
router.get("/:id", protect, getApplicationById);

module.exports = router;

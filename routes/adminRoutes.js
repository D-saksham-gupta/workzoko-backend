const express = require("express");
const router = express.Router();
const {
  getDashboardStats,
  getAllJobseekers,
  getAllRecruiters,
  blockUser,
  unblockUser,
  deleteUser,
  getUserDetail,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/auth");

// All routes here are admin only
router.use(protect, authorize("admin"));

router.get("/dashboard", getDashboardStats);
router.get("/jobseekers", getAllJobseekers);
router.get("/recruiters", getAllRecruiters);
router.get("/users/:id", getUserDetail);
router.put("/users/:id/block", blockUser);
router.put("/users/:id/unblock", unblockUser);
router.delete("/users/:id", deleteUser);

module.exports = router;

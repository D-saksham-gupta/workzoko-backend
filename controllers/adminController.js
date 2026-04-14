const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");

// GET /api/admin/dashboard — overall stats
const getDashboardStats = async (req, res) => {
  try {
    const totalJobseekers = await User.countDocuments({ role: "jobseeker" });
    const totalRecruiters = await User.countDocuments({ role: "recruiter" });
    const totalJobs = await Job.countDocuments();
    const pendingJobs = await Job.countDocuments({ status: "pending" });
    const approvedJobs = await Job.countDocuments({ status: "approved" });
    const rejectedJobs = await Job.countDocuments({ status: "rejected" });
    const totalApplications = await Application.countDocuments();
    const blockedUsers = await User.countDocuments({ isBlocked: true });

    res.json({
      totalJobseekers,
      totalRecruiters,
      totalJobs,
      pendingJobs,
      approvedJobs,
      rejectedJobs,
      totalApplications,
      blockedUsers,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/admin/jobseekers — list all jobseekers
const getAllJobseekers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const query = { role: "jobseeker" };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(query);

    const jobseekers = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      jobseekers,
      totalJobseekers: total,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/admin/recruiters — list all recruiters/companies
const getAllRecruiters = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const query = { role: "recruiter" };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { companyName: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(query);

    const recruiters = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      recruiters,
      totalRecruiters: total,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// PUT /api/admin/users/:id/block — block a user
const blockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin")
      return res.status(400).json({ message: "Cannot block an admin" });

    user.isBlocked = true;
    await user.save();

    res.json({ message: `User ${user.name} has been blocked` });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// PUT /api/admin/users/:id/unblock — unblock a user
const unblockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "User not found" });

    user.isBlocked = false;
    await user.save();

    res.json({ message: `User ${user.name} has been unblocked` });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// DELETE /api/admin/users/:id — permanently delete a user
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin")
      return res.status(400).json({ message: "Cannot delete an admin" });

    // also clean up their jobs and applications
    if (user.role === "recruiter") {
      const jobs = await Job.find({ postedBy: user._id }).select("_id");
      const jobIds = jobs.map((j) => j._id);
      await Application.deleteMany({ job: { $in: jobIds } });
      await Job.deleteMany({ postedBy: user._id });
    }

    if (user.role === "jobseeker") {
      await Application.deleteMany({ applicant: user._id });
    }

    await user.deleteOne();
    res.json({ message: `User ${user.name} and all related data deleted` });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/admin/users/:id — view full profile of any user
const getUserDetail = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    let extra = {};

    if (user.role === "recruiter") {
      const jobsPosted = await Job.countDocuments({ postedBy: user._id });
      extra = { jobsPosted };
    }

    if (user.role === "jobseeker") {
      const applicationsCount = await Application.countDocuments({
        applicant: user._id,
      });
      extra = { applicationsCount };
    }

    res.json({ user, ...extra });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = {
  getDashboardStats,
  getAllJobseekers,
  getAllRecruiters,
  blockUser,
  unblockUser,
  deleteUser,
  getUserDetail,
};

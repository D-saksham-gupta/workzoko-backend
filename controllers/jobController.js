const Job = require("../models/Job");

// POST /api/jobs — Recruiter posts a job
const createJob = async (req, res) => {
  try {
    const {
      title,
      description,
      keySkills,
      location,
      jobType,
      experienceMin,
      experienceMax,
      salaryMin,
      salaryMax,
      numberOfPositions,
      lastDateToApply,
    } = req.body;

    if (!title || !description || !location) {
      return res
        .status(400)
        .json({ message: "Title, description and location are required" });
    }

    const job = await Job.create({
      title,
      description,
      keySkills: keySkills || [],
      location,
      jobType: jobType || "Full-time",
      experienceMin: experienceMin || 0,
      experienceMax: experienceMax || 5,
      salaryMin: salaryMin || 0,
      salaryMax: salaryMax || 0,
      numberOfPositions: numberOfPositions || 1,
      lastDateToApply: lastDateToApply || null,
      postedBy: req.user._id,
      status: "pending", // needs admin approval before visible
    });

    res
      .status(201)
      .json({
        message: "Job posted successfully, awaiting admin approval",
        job,
      });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/jobs — Anyone can browse approved jobs (with search + filter)
const getJobs = async (req, res) => {
  try {
    const {
      keyword,
      location,
      jobType,
      experienceMin,
      experienceMax,
      page = 1,
      limit = 10,
    } = req.query;

    const query = { status: "approved", isActive: true };

    // keyword searches in title, description and skills
    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: "i" } },
        { description: { $regex: keyword, $options: "i" } },
        { keySkills: { $regex: keyword, $options: "i" } },
      ];
    }

    if (location) {
      query.location = { $regex: location, $options: "i" };
    }

    if (jobType) {
      query.jobType = jobType;
    }

    if (experienceMin !== undefined) {
      query.experienceMin = { $gte: Number(experienceMin) };
    }

    if (experienceMax !== undefined) {
      query.experienceMax = { $lte: Number(experienceMax) };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Job.countDocuments(query);

    const jobs = await Job.find(query)
      .populate("postedBy", "name companyName companyLogo")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      jobs,
      currentPage: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      totalJobs: total,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/jobs/:id — Get single job detail
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      "postedBy",
      "name companyName companyWebsite companyLogo companyDescription",
    );

    if (!job) return res.status(404).json({ message: "Job not found" });

    res.json(job);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// PUT /api/jobs/:id — Recruiter updates their own job
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) return res.status(404).json({ message: "Job not found" });

    // only the recruiter who posted it can update
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this job" });
    }

    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      { ...req.body, status: "pending" }, // goes back to pending after edit
      { new: true },
    );

    res.json({ message: "Job updated, awaiting re-approval", job: updatedJob });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// DELETE /api/jobs/:id — Recruiter deletes their own job
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) return res.status(404).json({ message: "Job not found" });

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this job" });
    }

    await job.deleteOne();
    res.json({ message: "Job deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/jobs/my/posted — Recruiter sees their own posted jobs
const getMyPostedJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// PUT /api/jobs/:id/status — Admin approves or rejects a job
const updateJobStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res
        .status(400)
        .json({ message: "Status must be approved or rejected" });
    }

    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    );

    if (!job) return res.status(404).json({ message: "Job not found" });

    res.json({ message: `Job ${status} successfully`, job });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/jobs/admin/all — Admin sees all jobs (any status)
const getAllJobsAdmin = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Job.countDocuments(query);

    const jobs = await Job.find(query)
      .populate("postedBy", "name email companyName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      jobs,
      totalJobs: total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  getMyPostedJobs,
  updateJobStatus,
  getAllJobsAdmin,
};

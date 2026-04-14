const Application = require("../models/Application");
const Job = require("../models/Job");
const User = require("../models/User");

// POST /api/applications/:jobId — Jobseeker applies to a job
const applyToJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.status !== "approved") {
      return res
        .status(400)
        .json({ message: "This job is not accepting applications" });
    }

    if (job.lastDateToApply && new Date() > new Date(job.lastDateToApply)) {
      return res
        .status(400)
        .json({ message: "Application deadline has passed" });
    }

    // check if already applied
    const alreadyApplied = await Application.findOne({
      job: req.params.jobId,
      applicant: req.user._id,
    });

    if (alreadyApplied) {
      return res
        .status(400)
        .json({ message: "You have already applied to this job" });
    }

    // use uploaded resume or resume saved in profile
    const resumePath = req.file
      ? `uploads/${req.file.filename}`
      : req.user.resume;

    if (!resumePath) {
      return res
        .status(400)
        .json({ message: "Please upload a resume or add one to your profile" });
    }

    const application = await Application.create({
      job: req.params.jobId,
      applicant: req.user._id,
      resume: resumePath,
      coverLetter: req.body.coverLetter || "",
    });

    res
      .status(201)
      .json({ message: "Application submitted successfully", application });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: "You have already applied to this job" });
    }
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/applications/my — Jobseeker sees all their applied jobs
const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user._id })
      .populate({
        path: "job",
        select: "title location jobType salaryMin salaryMax status",
        populate: {
          path: "postedBy",
          select: "companyName companyLogo",
        },
      })
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/applications/job/:jobId — Recruiter sees all applicants for a job
const getApplicantsForJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) return res.status(404).json({ message: "Job not found" });

    // only the recruiter who posted this job can see applicants
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to view these applications" });
    }

    const applications = await Application.find({ job: req.params.jobId })
      .populate("applicant", "name email location skills experience bio resume")
      .sort({ createdAt: -1 });

    res.json({ totalApplicants: applications.length, applications });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/applications/:id — Get single application detail
const getApplicationById = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate(
        "applicant",
        "name email location skills experience bio resume companyName",
      )
      .populate("job", "title location jobType salaryMin salaryMax");

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // only the applicant or the recruiter who owns the job can view
    const job = await Job.findById(application.job);
    const isApplicant =
      application.applicant._id.toString() === req.user._id.toString();
    const isRecruiter = job.postedBy.toString() === req.user._id.toString();

    if (!isApplicant && !isRecruiter && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    res.json(application);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// PUT /api/applications/:id/status — Recruiter updates application status
const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = [
      "applied",
      "viewed",
      "shortlisted",
      "rejected",
      "hired",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const application = await Application.findById(req.params.id);
    if (!application)
      return res.status(404).json({ message: "Application not found" });

    // verify the recruiter owns the job
    const job = await Job.findById(application.job);
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this application" });
    }

    application.status = status;
    await application.save();

    res.json({ message: "Application status updated", application });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// DELETE /api/applications/:id — Jobseeker withdraws their application
const withdrawApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application)
      return res.status(404).json({ message: "Application not found" });

    if (application.applicant.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "Not authorized to withdraw this application" });
    }

    if (application.status !== "applied") {
      return res
        .status(400)
        .json({
          message: "Cannot withdraw — application is already being processed",
        });
    }

    await application.deleteOne();
    res.json({ message: "Application withdrawn successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// GET /api/applications/recruiter/all — Recruiter sees all applications across all their jobs
const getAllApplicationsForRecruiter = async (req, res) => {
  try {
    // find all jobs posted by this recruiter
    const jobs = await Job.find({ postedBy: req.user._id }).select("_id title");
    const jobIds = jobs.map((j) => j._id);

    const applications = await Application.find({ job: { $in: jobIds } })
      .populate("applicant", "name email location skills experience")
      .populate("job", "title location jobType")
      .sort({ createdAt: -1 });

    res.json({ totalApplications: applications.length, applications });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = {
  applyToJob,
  getMyApplications,
  getApplicantsForJob,
  getApplicationById,
  updateApplicationStatus,
  withdrawApplication,
  getAllApplicationsForRecruiter,
};

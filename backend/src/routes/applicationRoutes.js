import { Router } from "express";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.post("/:jobId", allowRoles("student"), async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job || job.status !== "open" || new Date(job.deadline) < new Date()) {
      return res.status(400).json({ message: "This job is no longer accepting applications." });
    }
    if (req.user.cgpa == null || req.user.cgpa < job.minCgpa) {
      return res.status(400).json({ message: `Your profile CGPA does not meet the minimum requirement (${job.minCgpa}).` });
    }
    if (job.eligibleDepartments.length && !job.eligibleDepartments.includes(req.user.department)) {
      return res.status(400).json({ message: "Your department is not eligible for this job." });
    }
    if (job.graduationYear && Number(req.user.graduationYear) !== Number(job.graduationYear)) {
      return res.status(400).json({ message: "Your graduation year does not match this job's eligibility." });
    }
    if (!req.user.resumePath) return res.status(400).json({ message: "Upload your resume before applying." });
    const application = await Application.create({ student: req.user._id, job: job._id });
    res.status(201).json({ application });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "You have already applied for this job." });
    next(err);
  }
});

router.get("/mine", allowRoles("student"), async (req, res, next) => {
  try {
    const applications = await Application.find({ student: req.user._id })
      .populate("job").sort({ createdAt: -1 });
    res.json({ applications });
  } catch (err) { next(err); }
});

router.get("/managed", allowRoles("recruiter", "admin"), async (req, res, next) => {
  try {
    const jobs = req.user.role === "admin"
      ? await Job.find().select("_id")
      : await Job.find({ postedBy: req.user._id }).select("_id");
    const applications = await Application.find({ job: { $in: jobs.map(j => j._id) } })
      .populate("student", "name email phone department cgpa graduationYear resumePath")
      .populate("job", "title company")
      .sort({ createdAt: -1 });
    res.json({ applications });
  } catch (err) { next(err); }
});

router.patch("/:id/status", allowRoles("recruiter", "admin"), async (req, res, next) => {
  try {
    const allowed = ["Applied", "Under Review", "Shortlisted", "Interview", "Selected", "Rejected"];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid application status." });
    const application = await Application.findById(req.params.id).populate("job");
    if (!application) return res.status(404).json({ message: "Application not found." });
    if (req.user.role !== "admin" && String(application.job.postedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: "You cannot update this application." });
    }
    application.status = req.body.status;
    application.recruiterNote = String(req.body.recruiterNote || "").slice(0, 1000);
    await application.save();
    res.json({ application });
  } catch (err) { next(err); }
});

export default router;

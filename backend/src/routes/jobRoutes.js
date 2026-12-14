import { Router } from "express";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status !== "all") filter.status = "open";
    if (req.query.search) {
      const term = String(req.query.search).slice(0, 80);
      filter.$or = [{ title: new RegExp(term, "i") }, { company: new RegExp(term, "i") }, { location: new RegExp(term, "i") }];
    }
    const jobs = await Job.find(filter).populate("postedBy", "name company").sort({ createdAt: -1 });
    res.json({ jobs });
  } catch (err) { next(err); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).populate("postedBy", "name company");
    if (!job) return res.status(404).json({ message: "Job not found." });
    res.json({ job });
  } catch (err) { next(err); }
});

router.post("/", protect, allowRoles("recruiter", "admin"), async (req, res, next) => {
  try {
    const fields = ["title", "company", "location", "description", "requirements", "eligibleDepartments", "minCgpa", "graduationYear", "packageLpa", "employmentType", "deadline"];
    const payload = {};
    for (const key of fields) if (req.body[key] !== undefined) payload[key] = req.body[key];
    const job = await Job.create({ ...payload, postedBy: req.user._id });
    res.status(201).json({ job });
  } catch (err) { next(err); }
});

router.put("/:id", protect, allowRoles("recruiter", "admin"), async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found." });
    if (req.user.role !== "admin" && String(job.postedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own job posts." });
    }
    const fields = ["title", "company", "location", "description", "requirements", "eligibleDepartments", "minCgpa", "graduationYear", "packageLpa", "employmentType", "deadline", "status"];
    for (const key of fields) if (req.body[key] !== undefined) job[key] = req.body[key];
    await job.save();
    res.json({ job });
  } catch (err) { next(err); }
});

router.delete("/:id", protect, allowRoles("recruiter", "admin"), async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found." });
    if (req.user.role !== "admin" && String(job.postedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only delete your own job posts." });
    }
    await Application.deleteMany({ job: job._id });
    await job.deleteOne();
    res.json({ message: "Job and related applications deleted." });
  } catch (err) { next(err); }
});

export default router;

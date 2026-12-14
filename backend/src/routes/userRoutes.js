import { Router } from "express";
import path from "path";
import fs from "fs";
import User from "../models/User.js";
import Application from "../models/Application.js";
import { protect, allowRoles } from "../middleware/auth.js";
import { resumeUpload } from "../middleware/upload.js";
import { sanitizeUser } from "../utils/sanitizeUser.js";

const router = Router();
router.use(protect);

router.get("/profile", (req, res) => res.json({ user: sanitizeUser(req.user) }));

router.get("/resume/:filename", async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename);
    const ownerId = filename.split("-")[0];
    let allowed = req.user.role === "admin" || String(req.user._id) === ownerId;

    if (!allowed && req.user.role === "recruiter") {
      const student = await User.findById(ownerId).select("_id");
      if (student) {
        const applications = await Application.find({ student: student._id }).populate("job", "postedBy");
        allowed = applications.some(app => app.job && String(app.job.postedBy) === String(req.user._id));
      }
    }

    if (!allowed) return res.status(403).json({ message: "You are not authorized to access this resume." });
    const filePath = path.resolve("uploads", filename);
    if (!filePath.startsWith(path.resolve("uploads") + path.sep) || !fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Resume file not found." });
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.download(filePath);
  } catch (err) { next(err); }
});

router.put("/profile", async (req, res, next) => {
  try {
    const allowed = ["name", "phone", "department", "graduationYear", "cgpa", "skills", "company"];
    for (const key of allowed) {
      if (req.body[key] !== undefined) req.user[key] = req.body[key];
    }
    await req.user.save();
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) { next(err); }
});

router.post("/resume", allowRoles("student"), resumeUpload.single("resume"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Choose a resume file." });
    req.user.resumePath = `/uploads/${req.file.filename}`;
    await req.user.save();
    res.json({ message: "Resume uploaded successfully.", resumePath: req.user.resumePath });
  } catch (err) { next(err); }
});

router.get("/", allowRoles("admin"), async (_req, res, next) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) { next(err); }
});

router.post("/recruiter", allowRoles("admin"), async (req, res, next) => {
  try {
    const { name, email, password, company } = req.body;
    if (!name || !email || !password || !company) return res.status(400).json({ message: "Name, email, password, and company are required." });
    if (password.length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters." });
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: "Email already exists." });
    const bcrypt = await import("bcryptjs");
    const user = await User.create({
      name, email, company, role: "recruiter",
      password: await bcrypt.default.hash(password, 12)
    });
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) { next(err); }
});

export default router;

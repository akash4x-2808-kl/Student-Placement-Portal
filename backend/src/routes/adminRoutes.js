import { Router } from "express";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(protect, allowRoles("admin"));

router.get("/stats", async (_req, res, next) => {
  try {
    const [students, recruiters, jobs, applications, selected] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "recruiter" }),
      Job.countDocuments(),
      Application.countDocuments(),
      Application.countDocuments({ status: "Selected" })
    ]);
    res.json({ stats: { students, recruiters, jobs, applications, selected } });
  } catch (err) { next(err); }
});

router.patch("/users/:id/role", async (req, res, next) => {
  try {
    if (!["student", "recruiter", "admin"].includes(req.body.role)) return res.status(400).json({ message: "Invalid role." });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    if (String(user._id) === String(req.user._id) && req.body.role !== "admin") {
      return res.status(400).json({ message: "You cannot remove your own admin role." });
    }
    user.role = req.body.role;
    await user.save();
    res.json({ message: "User role updated." });
  } catch (err) { next(err); }
});

export default router;

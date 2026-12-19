import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export default async function protectRoute(req, res, next) {
    try {
        const { userId } = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET);
        req.user = await User.findById(userId).select("-password");
        if (!req.user) return res.status(401).json({ error: "Session expired" });
        next();
    } catch (err) {
        if (err instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({ error: "Sign in to continue" });
        }
        next(err);
    }
}

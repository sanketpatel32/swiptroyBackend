import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import generateTokenAndSetCookie from "../utils/generateToken.js";

function profile({ _id, username, profilePic, likes, stories, bookmarks }) {
    return { _id, username, profilePic, likes, stories, bookmarks };
}

export async function register(req, res, next) {
    const { username, password } = req.body;
    if (typeof username !== "string" || !username.trim() || typeof password !== "string"
        || password.length < 6 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: "Enter a username and a password of at least 6 characters (72 bytes maximum)." });
    }
    try {
        const user = await User.create({
            username,
            password: await bcrypt.hash(password, 10),
            profilePic: `https://avatar.iran.liara.run/username?username=${encodeURIComponent(username)}`,
        });
        generateTokenAndSetCookie(user._id, res);
        res.status(201).json(profile(user));
    } catch (err) {
        if (err.code === 11000) return res.status(400).json({ error: "Username already exists" });
        next(err);
    }
}

export async function login(req, res, next) {
    const { username, password } = req.body;
    try {
        const user = typeof username === "string" && await User.findOne({ username });
        if (!user || typeof password !== "string" || !await bcrypt.compare(password, user.password)) {
            return res.status(400).json({ error: "Invalid username or password" });
        }
        generateTokenAndSetCookie(user._id, res);
        res.json(profile(user));
    } catch (err) {
        next(err);
    }
}

export function logout(req, res) {
    res.clearCookie("jwt", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV !== "development" });
    res.json({ message: "Logged out successfully" });
}

export function loadUser(req, res) {
    if (req.params.username && req.params.username !== req.user.username) {
        return res.status(403).json({ error: "This profile is private" });
    }
    res.set("Cache-Control", "no-store").json(profile(req.user));
}

import express from "express";

import protectRoute from "../middlewares/protectRoute.js";
import {
    createStory,
    getStories,
    getStoryById,
    updateStory
} from "../controllers/story.controllers.js";
import { bookmarkStory, getAllBookmarks, likeStory } from "../controllers/reactions.js";

const router = express.Router();

// routes
router.post("/create", protectRoute, createStory);
router.get("/getAll", getStories);
router.get('/mybookmark', protectRoute, getAllBookmarks);
router.get("/getById/:storyId", (req, res, next) => {
    if (req.query.userId !== undefined) return protectRoute(req, res, next);
    next();
}, getStoryById);
router.put("/update/:id",protectRoute , updateStory);
router.put("/like/:id",  protectRoute, likeStory);
router.put('/bookmark/:id', protectRoute, bookmarkStory);

export default router;
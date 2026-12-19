import User from "../models/user.model.js";
import Story from "../models/stories.model.js";

// Both writes are repeatable if a request stops after the first update.
function addReaction(field) {
    return async (req, res, next) => {
        try {
            const story = await Story.findByIdAndUpdate(req.params.id,
                { $addToSet: { [field]: req.user._id } }, { new: true });
            if (!story) return res.status(404).json({ error: "Story not found" });

            const user = await User.findByIdAndUpdate(req.user._id,
                { $addToSet: { [field]: story._id } }, { new: true });
            if (!user) return res.status(401).json({ error: "Session expired" });

            if (field === "likes") {
                res.json({ story, liked: true, totalLikes: story.likes.length });
            } else {
                res.json({ story, bookmarked: true, bookmarks: user.bookmarks });
            }
        } catch (err) {
            next(err);
        }
    };
}

export const likeStory = addReaction("likes");
export const bookmarkStory = addReaction("bookmarks");

export async function getAllBookmarks(req, res, next) {
    try {
        const bookmarks = await Story.find({ _id: { $in: req.user.bookmarks } }).sort({ createdAt: -1 });
        res.set("Cache-Control", "no-store").json({ bookmarks });
    } catch (err) {
        next(err);
    }
}

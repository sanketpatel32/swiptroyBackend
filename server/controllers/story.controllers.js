import Story from "../models/stories.model.js";

const categories = ["food", "health and fitness", "travel", "movie", "education"];

function validSlides(slides) {
    return Array.isArray(slides) && slides.length >= 3 && slides.length <= 6 &&
        slides.every(slide => categories.includes(slide?.category) &&
            ["heading", "description", "imageUrl"].every(key =>
                typeof slide[key] === "string" && slide[key].trim()));
}

export async function createStory(req, res, next) {
    const { slides } = req.body;
    if (!validSlides(slides)) return res.status(400).json({ error: "Provide 3 to 6 complete slides" });
    try {
        const story = await Story.create({ slides, addedBy: req.user.id });
        res.status(201).json({ success: true, story });
    } catch (err) {
        next(err);
    }
}

export async function updateStory(req, res, next) {
    const { slides } = req.body;
    if (!validSlides(slides)) return res.status(400).json({ error: "Provide 3 to 6 complete slides" });
    try {
        const story = await Story.findById(req.params.id);
        if (!story) return res.status(404).json({ error: "Story not found" });
        if (story.addedBy !== req.user.id) return res.status(403).json({ error: "Only the author can edit this story" });
        story.slides = slides;
        await story.save();
        res.json({ success: true, story });
    } catch (err) {
        next(err);
    }
}

function positiveInt(value) {
    return typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

export async function getStories(req, res, next) {
    const { userId, category = "all", catLimit = "4", cat, page = "1" } = req.query;
    if (!positiveInt(page) || !positiveInt(catLimit) || typeof category !== "string" ||
        (userId !== undefined && (typeof userId !== "string" || !/^[a-f\d]{24}$/i.test(userId)))) {
        return res.status(400).json({ error: "Invalid feed parameters" });
    }
    const limit = Math.min(100, 4 * Number(page));
    const feed = (filter, size) => Story.find(filter).sort({ createdAt: -1, _id: -1 }).limit(size);
    try {
        let stories;
        if (userId) {
            stories = await feed({ addedBy: userId }, limit);
        } else if (category.toLowerCase() === "all") {
            stories = {};
            for (const name of categories) {
                stories[name] = await feed({ "slides.category": name }, cat === name ? Math.min(100, Number(catLimit)) : 4);
            }
        } else {
            stories = await feed({ "slides.category": category }, limit);
        }
        res.json({ success: true, stories, page: Number(page) });
    } catch (err) {
        next(err);
    }
}

export async function getStoryById(req, res, next) {
    try {
        const story = await Story.findById(req.params.storyId);
        if (!story) return res.status(404).json({ error: "Story not found" });
        const result = { success: true, story, totalLikes: story.likes.length };
        if (req.user) {
            result.liked = req.user.likes.includes(story.id);
            result.bookmarked = req.user.bookmarks.includes(story.id);
        }
        res.json(result);
    } catch (err) {
        next(err);
    }
}

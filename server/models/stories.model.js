import mongoose from "mongoose";

const storySchema = new mongoose.Schema(
    {
        slides: [
            {
                heading: {
                    type: String,
                    required: true,
                },
                description: {
                    type: String,
                    required: true,
                },
                imageUrl: {
                    type: String,
                    required: true,
                },
                category: {
                    type: String,
                    required: true,
                },
            },
        ],
        likes: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "users",
                username: String,
            },
        ],
        bookmarks: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "users",
                username: String,
            },
        ],

        totalLikes: {
            type: Number,
            default: 0,
        },

        addedBy: {
            type: String,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(doc, result) {
                result.totalLikes = result.likes.length;
                delete result.likes;
                delete result.bookmarks;
                return result;
            },
        },
    }
);

const Story = mongoose.model("Story", storySchema);

export default Story;

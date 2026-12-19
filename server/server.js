import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";

if (!process.env.MONGO_DB_URI || !process.env.JWT_SECRET?.trim()) {
    console.error("Set MONGO_DB_URI and JWT_SECRET before starting the server.");
    process.exitCode = 1;
} else {
    const port = Number(process.env.PORT || 8000);
    try {
        await mongoose.connect(process.env.MONGO_DB_URI);
        app.listen(port, () => console.log(`Listening on port ${port}`));
    } catch {
        console.error("Could not connect to MongoDB. Check MONGO_DB_URI and database access.");
        process.exitCode = 1;
    }
}


const mongoose = require("mongoose");

const noticeSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    date: {
        type: Date,
        required: true
    },

    category: {
        type: String,
        enum: ["Important", "Event", "General"],
        default: "General",
        required: true
    },

    description: {
        type: String,
        required: true,
        trim: true
    },

    fullMessage: {
        type: String,
        required: true
    },

    isPublished: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

module.exports = mongoose.model("Notice", noticeSchema);

const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema({
    predictionId: {
        type: String,
        required: true,
        unique: true
    },
    dataId: {
        type: String,
        required: true
    },
    source: {
        type: String,
        required: true
    },
    correlationId: {
        type: String,
        required: true
    },
    prediction: {
        type: Number,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model(
    "Prediction",
    predictionSchema,
    "predictions"
);
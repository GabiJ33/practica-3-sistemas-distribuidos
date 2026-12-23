const predictionService = require("../services/prediction.service");
const Prediction = require("../models/prediction.model");
const { randomUUID } = require("crypto");
const { performance } = require("perf_hooks");

// Consultar estado del servicio
function health(req, res) {
    res.json({
        status: "ok",
        service: "prediction-service"
    });
}

// Comprobar si el modelo está preparado
function ready(req, res) {
    if (predictionService.isReady()) {
        return res.status(200).json({
            ready: true,
            modelVersion: "v1.0"
        });
    }

    return res.status(503).json({
        ready: false,
        modelVersion: "v1.0",
        message: "Model is not ready"
    });
}

// Consultar características
function getFeatures(req, res) {
    res.json({
        features: predictionService.getFeatures()
    });
}

// Procesar petición de predicción
async function predict(req, res) {
    try {
        const { features, meta } = req.body || {};

        const { dataId, source, correlationId } = meta || {};

        if (!dataId || !source || !correlationId) {
            return res.status(400).json({
                error: "Faltan metadatos obligatorios"
            });
        }

        const inicio = performance.now();

        const prediccion =
            await predictionService.predict(features);

        const latencyMs = Number(
            (performance.now() - inicio).toFixed(2)
        );

        const predictionId = randomUUID();

        // Guardar predicción en MongoDB
        await Prediction.create({
            predictionId,
            dataId,
            source,
            correlationId,
            prediction: prediccion,
            timestamp: new Date()
        });

        console.log("Predicción recibida:", {
            dataId,
            source,
            correlationId,
            predictionId
        });

        res.status(201).json({
            dataId,
            predictionId,
            prediction: prediccion,
            timestamp: new Date().toISOString(),
            latencyMs
        });

    } catch (error) {
        console.error(error);

        res.status(error.status || 500).json({
            error: error.status === 400
                ? error.message
                : "Error al ejecutar la predicción"
        });
    }
}

module.exports = {
    health,
    ready,
    getFeatures,
    predict
};
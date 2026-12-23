const axios = require('axios');

async function ejecutarPrediccion() {

    // 1. Solicitar una muestra al Acquisition Service
    const acquisitionResponse = await axios.post(
        process.env.ACQUISITION_URL
    );

    const { dataId, features } = acquisitionResponse.data;

    // 2. Enviar las características al Prediction Service
    const predictionResponse = await axios.post(
        process.env.PREDICTION_URL,
        {
            features,
            meta: {
                dataId,
                source: 'orchestrator',
                correlationId: require('crypto').randomUUID()
            }
        }
    );

    const {
        dataId: predictionDataId,
        predictionId,
        prediction,
        timestamp
    } = predictionResponse.data;
    
    if (dataId !== predictionDataId) {
        throw new Error('El dataId recibido de Prediction no coincide');
    }

    // 3. Devolver los resultados
    return {
        dataId,
        predictionId,
        prediction,
        timestamp
    };
}

module.exports = {
    ejecutarPrediccion
};
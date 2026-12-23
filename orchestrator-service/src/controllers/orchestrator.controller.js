function health(req, res) {

    res.status(200).json({
        status: 'ok',
        service: 'orchestrator-service'
    });
}

const { ejecutarPrediccion } = require('../services/orchestrator.service');

async function execution(req, res) {

    try {
        const resultado = await ejecutarPrediccion();

        res.status(200).json(resultado);

    } catch (error) {
        console.error('Error al ejecutar la predicción:', error.message);

        res.status(500).json({
            error: 'Error al ejecutar la predicción'
        });
    }
}

module.exports = {
    health,
    execution
};
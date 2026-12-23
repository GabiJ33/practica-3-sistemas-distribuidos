function getTimeRange() {
    const now = new Date();

    // Determinar la fecha objetivo
    const predictionDate = new Date(now);

    if (now.getHours() >= 23) {
        predictionDate.setDate(predictionDate.getDate() + 1);
    }

    // Calcular el intervalo de consulta
    const timeEnd = new Date(predictionDate);
    timeEnd.setDate(timeEnd.getDate() - 1);
    timeEnd.setHours(0, 0, 0, 0);

    const timeStart = new Date(timeEnd);
    timeStart.setDate(timeStart.getDate() - 3);

    return {
        predictionDate,
        start: timeStart,
        end: timeEnd
    };
}

function processMeasurements(data) {

    // Extraer los registros de la respuesta
    const records = data?.data?.records;

    if (!Array.isArray(records)) {
        throw new Error("KUNNA_INVALID_RESULT");
    }

    // Transformar los registros
    const measurements = records.map(record => ({
        timestamp: new Date(record.timestamp),
        consumption: record.value
    }));

    // Validar los datos
    if (measurements.some(m =>
        isNaN(m.timestamp.getTime()) ||
        !Number.isFinite(m.consumption)
    )) {
        throw new Error("KUNNA_INVALID_MEASUREMENTS");
    }

    // Ordenar de más reciente a más antiguo
    measurements.sort((a, b) =>
        b.timestamp - a.timestamp
    );

    // Validar que tenemos los tres días necesarios
    if (measurements.length !== 3) {
        throw new Error("KUNNA_INSUFFICIENT_MEASUREMENTS");
    }

    // Comprobar que las fechas son consecutivas
    for (let i = 0; i < measurements.length - 1; i++) {

        const diferencia =
            measurements[i].timestamp - measurements[i + 1].timestamp;

        const unDia = 24 * 60 * 60 * 1000;

        if (diferencia !== unDia) {
            throw new Error("KUNNA_INVALID_DATES");
        }
    }

    // Devolver las medidas procesadas
    return measurements;
}

function buildFeatures(measurements, predictionDate) {

    // Obtener los tres consumos
    const consumo_t = measurements[0].consumption;
    const consumo_t_1 = measurements[1].consumption;
    const consumo_t_2 = measurements[2].consumption;

    // Obtener los datos de la fecha objetivo
    const hora = predictionDate.getHours();
    const dia_semana = predictionDate.getDay();
    const mes = predictionDate.getMonth();
    const dia_mes = predictionDate.getDate();

    // Construir el vector de características
    const features = [
        consumo_t,
        consumo_t_1,
        consumo_t_2,
        hora,
        dia_semana,
        mes,
        dia_mes
    ];

    // Devolver el vector
    return features;
}

async function acquireSample() {

    // TODO 1: Obtener los datos desde KUNNA.

    const timeRange = getTimeRange();

    const url = process.env.KUNNA_URL;

    const headers = {
        "Content-Type": "application/json",
        "x-token-open-api": process.env.TOKEN
    };

    const body = {
        time_range: {
            start: timeRange.start.toISOString(),
            end: timeRange.end.toISOString()
        },
        aggregation: {
            operations: "sum",
            interval_minutes: 1440,
            group_by: "device_id"
        },
        filters: [
            { field: "magnitude", values: ["electricityfacility"] },
            { field: "device_id", values: [process.env.KUNNA_ALIAS] }
        ],
        export_format: "json"
    };

    const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`KUNNA_BAD_STATUS:${response.status}`);
    }

    const data = await response.json();

    // TODO 2: Procesar los datos recibidos.

    const measurements = processMeasurements(data);

    // TODO 3: Construir el vector de siete features.

    const features = buildFeatures(
        measurements,
        timeRange.predictionDate
    );

    // TODO 4: Devolver la muestra completa.

    return {
        source: "KUNNA",
        deviceId: process.env.KUNNA_ALIAS,
        magnitude: "electricityfacility",
        metric: "kWh",
        timeStart: timeRange.start,
        timeEnd: timeRange.end,
        predictionDate: timeRange.predictionDate,
        measurements: measurements,
        features: features,
        featureCount: features.length
    };
}

module.exports = {
    acquireSample
};
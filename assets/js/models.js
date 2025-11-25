// models.js — manejo de datos en localStorage optimizado
const STORAGE_KEY = 'clinica_data_v1';

// Definición de estructura de datos de muestra
// SE HAN AGREGADO LAS FECHAS DE EJEMPLO (occupiedDates)
const SampleData = {
    professionals: [
        { 
            id: 'p-1', 
            name: 'Dra. Ana López', 
            role: 'Medicina General', 
            phone: '+1123456789', 
            email: 'ana.lopez@clinica.com', 
            services: [ 
                { id: 's-1', title: 'Consulta general', description: 'Evaluación clínica inicial y recomendaciones.' }, 
                { id: 's-2', title: 'Chequeo anual', description: 'Examen completo de salud anual.' } 
            ],
            // Fechas ocupadas de ejemplo (Formato YYYY-MM-DD)
            occupiedDates: ['2024-11-20', '2024-11-22', '2024-11-25', '2024-12-05', '2024-12-10'] 
        },
        { 
            id: 'p-2', 
            name: 'Dr. José Pérez', 
            role: 'Fisioterapia', 
            phone: '+1123456790', 
            email: 'jose.perez@clinica.com', 
            services: [ 
                { id: 's-3', title: 'Terapia física', description: 'Sesiones para recuperación motora.' }, 
                { id: 's-4', title: 'Rehabilitación', description: 'Programa de rehabilitación personalizado.' } 
            ],
            // Fechas ocupadas de ejemplo
            occupiedDates: ['2024-11-15', '2024-11-18', '2024-11-28', '2024-12-01', '2024-12-02'] 
        }
    ],
    appointments: []
};

// --- CORE UTILITIES ---

/**
 * Carga los datos del localStorage o inicializa con SampleData si no existen o son inválidos.
 * @returns {Object} Los datos de la aplicación.
 */
function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        saveData(SampleData);
        return JSON.parse(JSON.stringify(SampleData));
    }
    try { 
        const data = JSON.parse(raw);
        // Asegurar que la estructura básica está presente
        if (!data.professionals || !Array.isArray(data.professionals)) {
             throw new Error('Estructura de datos incompleta');
        }
        return data; 
    } catch (e) { 
        console.error('Error al parsear datos, restaurando muestra.', e);
        saveData(SampleData); 
        return JSON.parse(JSON.stringify(SampleData)); 
    }
}

/**
 * Guarda los datos en el localStorage.
 * @param {Object} data - Los datos a guardar.
 */
function saveData(data) { 
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); 
}

// --- DATA MANAGEMENT (IMPORT/EXPORT/RESET) ---

/**
 * Restaura los datos de muestra.
 * @returns {Object} Los datos de muestra restaurados.
 */
function resetSample() { 
    saveData(SampleData); 
    return JSON.parse(JSON.stringify(SampleData)); 
}

/**
 * Exporta los datos actuales como una cadena JSON.
 * @returns {string} Datos JSON.
 */
function exportJSON() { 
    return localStorage.getItem(STORAGE_KEY) || JSON.stringify(SampleData); 
}

/**
 * Importa datos desde una cadena JSON, validando la estructura básica.
 * @param {string} jsonStr - Cadena JSON a importar.
 * @returns {Object} Los datos importados.
 */
function importJSON(jsonStr) { 
    try { 
        const parsed = JSON.parse(jsonStr); 
        if (parsed && Array.isArray(parsed.professionals)) { 
            saveData(parsed); 
            return parsed; 
        }
        throw new Error('Estructura JSON inválida o incompleta (falta professionals)'); 
    } catch (e) {
        if (e.message.includes('JSON inválida')) throw e;
        throw new Error(`JSON inválido: ${e.message}`); 
    }
}

// --- PROFESSIONAL (CRUD) ---

/**
 * Añade un nuevo profesional.
 * @param {Object} pro - Datos del profesional.
 * @returns {Object} Nuevos datos guardados.
 */
function addProfessional(pro) { 
    const data = loadData(); 
    // Asegurar que tenga el array de fechas ocupadas si no viene
    if (!pro.occupiedDates) pro.occupiedDates = [];
    
    data.professionals = [...data.professionals, pro]; 
    saveData(data); 
    return data; 
}

/**
 * Actualiza parcialmente un profesional existente.
 * @param {string} id - ID del profesional.
 * @param {Object} patch - Objeto con las propiedades a modificar.
 * @returns {Object} Nuevos datos guardados.
 */
function updateProfessional(id, patch) { 
    const data = loadData(); 
    const idx = data.professionals.findIndex(p => p.id === id); 
    if (idx === -1) throw new Error(`Profesional con ID ${id} no encontrado.`); 
    
    // Crear una nueva lista de profesionales con el profesional actualizado
    const updatedProfessionals = data.professionals.map((p, index) => {
        if (index === idx) {
            return { ...p, ...patch }; // Combinar con el patch
        }
        return p;
    });

    data.professionals = updatedProfessionals;
    saveData(data); 
    return data; 
}

/**
 * Elimina un profesional.
 * @param {string} id - ID del profesional.
 * @returns {Object} Nuevos datos guardados.
 */
function deleteProfessional(id) { 
    const data = loadData(); 
    data.professionals = data.professionals.filter(p => p.id !== id); 
    saveData(data); 
    return data; 
}

// --- SERVICE (CRUD) ---

/**
 * Añade un servicio a un profesional.
 * @param {string} proId - ID del profesional.
 * @param {Object} service - Datos del servicio.
 * @returns {Object} Nuevos datos guardados.
 */
function addService(proId, service) { 
    const data = loadData(); 
    const professional = data.professionals.find(x => x.id === proId); 
    if (!professional) throw new Error(`Profesional con ID ${proId} no encontrado.`); 
    
    data.professionals = data.professionals.map(p => {
        if (p.id === proId) {
            const services = p.services || [];
            return { ...p, services: [...services, service] };
        }
        return p;
    });

    saveData(data); 
    return data; 
}

/**
 * Localiza y actualiza un servicio.
 * @param {string} proId - ID del profesional dueño.
 * @param {string} serviceId - ID del servicio.
 * @param {Object} patch - Propiedades a modificar.
 * @returns {Object} Nuevos datos guardados.
 */
function updateService(proId, serviceId, patch) { 
    const data = loadData(); 
    let serviceFound = false;

    data.professionals = data.professionals.map(p => {
        if (p.id === proId) {
            const services = p.services || [];
            const idx = services.findIndex(s => (typeof s !== 'string' && s.id === serviceId));
            
            if (idx !== -1) {
                serviceFound = true;
                const updatedServices = [...services];
                updatedServices[idx] = { ...services[idx], ...patch };
                return { ...p, services: updatedServices };
            }
        }
        return p;
    });

    if (!serviceFound) throw new Error(`Servicio con ID ${serviceId} no encontrado para el profesional ${proId}.`);
    
    saveData(data); 
    return data; 
}

/**
 * Localiza y elimina un servicio.
 * @param {string} proId - ID del profesional dueño.
 * @param {string} serviceId - ID del servicio.
 * @returns {Object} Nuevos datos guardados.
 */
function deleteService(proId, serviceId) { 
    const data = loadData(); 
    let serviceFound = false;

    data.professionals = data.professionals.map(p => {
        if (p.id === proId) {
            const services = p.services || [];
            const newServices = services.filter(s => {
                const match = (typeof s !== 'string' && s.id === serviceId) || s === serviceId;
                if (match) {
                    serviceFound = true;
                }
                return !match;
            });
            return { ...p, services: newServices };
        }
        return p;
    });

    if (!serviceFound) throw new Error(`Servicio con ID ${serviceId} no encontrado para el profesional ${proId}.`);
    
    saveData(data); 
    return data; 
}

// --- APPOINTMENT (CRUD) ---

/**
 * Añade una nueva cita/reserva.
 * @param {Object} appt - Datos de la cita.
 * @returns {Object} Nuevos datos guardados.
 */
function addAppointment(appt) { 
    const data = loadData(); 
    data.appointments = [...(data.appointments || []), appt]; 
    
    // Opcional: Al crear una cita, podrías agregar automáticamente la fecha
    // a la lista de 'occupiedDates' del profesional para que se refleje en el calendario.
    // Por ahora lo mantenemos simple.
    
    saveData(data); 
    return data; 
}

/**
 * Obtiene la lista actual de citas.
 * @returns {Array} Lista de citas.
 */
function getAppointments() { 
    const data = loadData(); 
    return data.appointments || []; 
}

/**
 * Elimina una cita por su ID.
 * @param {string} id - ID de la cita.
 * @returns {Object} Nuevos datos guardados.
 */
function deleteAppointment(id) {
    const data = loadData();
    const initialLength = (data.appointments || []).length;
    data.appointments = (data.appointments || []).filter(a => a.id !== id);
    
    if (data.appointments.length === initialLength) {
        throw new Error(`Cita con ID ${id} no encontrada.`);
    }

    saveData(data);
    return data;
}

export { 
    loadData, 
    saveData, 
    resetSample, 
    exportJSON, 
    importJSON, 
    addProfessional, 
    updateProfessional, 
    deleteProfessional, 
    addService, 
    updateService, 
    deleteService, 
    addAppointment, 
    getAppointments,
    deleteAppointment, 
    SampleData 
}
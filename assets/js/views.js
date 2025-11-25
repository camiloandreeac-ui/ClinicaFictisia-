// views.js — funciones para renderizar UI
import { loadData } from './models.js'

// --- UTILIDAD: CREACIÓN DE ELEMENTOS ---

/**
 * Función helper para crear elementos DOM.
 * Utiliza 'className' para clases CSS y maneja event listeners.
 * @param {string} tag - Nombre de la etiqueta HTML.
 * @param {Object} props - Propiedades y atributos.
 * @param {...(Node|string)} children - Nodos hijos.
 * @returns {HTMLElement} El elemento DOM creado.
 */
function el(tag, props = {}, ...children) {
    const n = document.createElement(tag);
    for (const k in props) {
        if (k.startsWith('on') && typeof props[k] === 'function') {
            // Manejo de eventos: onCLick, onMouseOver, etc.
            n.addEventListener(k.slice(2).toLowerCase(), props[k]);
        } else if (k === 'html') {
            // Establecer innerHTML
            n.innerHTML = props[k];
        } else if (k === 'className') {
            // Uso de className en lugar de class
            n.className = props[k];
        } else if (k === 'style' && typeof props[k] === 'object') {
            // Manejo de estilos como objeto (aunque se prefieren clases CSS)
            Object.assign(n.style, props[k]);
        }
        else {
            // Establecer cualquier otro atributo (data-*, id, type, etc.)
            n.setAttribute(k, props[k]);
        }
    }
    
    // Añadir hijos
    children.flat().forEach(c => {
        if (typeof c === 'string') {
            n.appendChild(document.createTextNode(c));
        } else if (c) {
            n.appendChild(c);
        }
    });
    return n;
}

/**
 * Normaliza un servicio (que puede ser string o objeto) a un objeto completo.
 * @param {string|Object} sRaw - Servicio crudo.
 * @returns {Object} Servicio normalizado.
 */
function normalizeService(sRaw) {
    if (typeof sRaw === 'string') {
        return { 
            id: `s-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, 
            title: sRaw, 
            description: '',
            isNormalized: true // Marca para saber que fue generado dinámicamente
        };
    }
    // Asegurar que title y description existan
    return { 
        id: sRaw.id, 
        title: sRaw.title || 'Servicio sin título', 
        description: sRaw.description || '' 
    };
}


// --- RENDERING COMPONENTS ---

/**
 * Renderiza una tarjeta de servicio para la vista pública.
 * @param {Object} service - Servicio normalizado.
 * @param {Object} professional - Profesional asociado.
 * @returns {HTMLElement} La tarjeta de servicio.
 */
function renderServiceCard(service, professional) {
    const { id, title, description } = service;
    const proId = professional.id;
    const proName = professional.name;
    
    return el('div', { className: 'card service-card' },
        el('h4', {}, title),
        el('p', { className: 'service-description' }, description),
        el('p', { className: 'professional-name' }, `Profesional: ${proName}`),
        el('div', { className: 'card-actions' }, 
            el('button', {
                className: 'btn', 
                onclick: () => { 
                    if(window.app && window.app.openReserve) {
                        window.app.openReserve(proId, id, title);
                    }
                }
            }, 'Reservar')
        )
    );
}

/**
 * Renderiza una fila de profesional para la lista de administración.
 * @param {Object} professional - Profesional a renderizar.
 * @returns {HTMLElement} La fila del profesional.
 */
function renderProfessionalRow(professional) {
    const { id, name, role } = professional;
    
    return el('div', { className: 'person-row' },
        el('div', { className: 'person-info' }, `${name} — ${role}`),
        el('div', { className: 'person-actions' },
            el('button', { 
                className: 'btn small', 
                onclick: () => { if(window.app && window.app.editProfessional) window.app.editProfessional(id); } 
            }, 'Editar'),
            el('button', { 
                className: 'btn small alt', 
                onclick: () => { if(window.app && window.app.deleteProfessional) window.app.deleteProfessional(id); } 
            }, 'Eliminar')
        )
    );
}

/**
 * Renderiza una fila de servicio detallada para la lista de administración de servicios.
 * @param {Object} service - Servicio normalizado.
 * @param {Object} professional - Profesional asociado.
 * @returns {HTMLElement} La fila del servicio.
 */
function renderAdminServiceRow(service, professional) {
    const { id, title, description } = service;
    const proId = professional.id;
    
    // Nota: El manejo de eventos se delega al controlador (handleAdminListAction)
    return el('div', { className: 'admin-service-row' }, 
        el('div', { className: 'service-details' }, 
            el('div', { className: 'service-title' }, title), 
            el('div', { className: 'service-desc muted' }, description)
        ), 
        el('div', { className: 'service-actions' }, 
            el('button', {
                'data-action': 'edit-service',
                'data-pro': proId,
                'data-svc': id,
                className: 'btn small'
            }, 'Editar'), 
            ' ', // Espacio simple
            el('button', {
                'data-action': 'del-service',
                'data-pro': proId,
                'data-svc': id,
                className: 'btn small alt'
            }, 'Eliminar') 
        ) 
    );
}

/**
 * Renderiza una fila de cita para la lista de administración de citas.
 * @param {Object} appointment - La cita.
 * @param {string} proName - Nombre del profesional (o 'Desconocido').
 * @returns {HTMLElement} La fila de la cita.
 */
function renderAppointmentRow(appointment, proName) {
    const { id, serviceTitle, name, phone, when } = appointment;
    
    // Nota: El manejo de eventos se delega al controlador (handleAdminListAction)
    return el('div', { className: 'card appointment-card' },
        el('div', { className: 'appointment-info' },
            el('strong', { className: 'service-title' }, serviceTitle || 'Servicio sin título'),
            el('div', { className: 'appointment-meta muted' }, 
                `Profesional: ${proName} · Paciente: ${name}`
            ),
            el('div', { className: 'appointment-meta' }, 
                `Tel: ${phone} · Fecha/Hora: ${when}`
            )
        ),
        el('div', { className: 'appointment-actions' },
            el('button', {
                className: 'btn small alt', 
                'data-action': 'del-appointment',
                'data-id': id
            }, 'Eliminar')
        )
    );
}

// --- COMPONENTES NUEVOS PARA EQUIPO.HTML ---

/**
 * Renderiza una tarjeta de perfil de médico para la página de Equipo.
 * @param {Object} professional - Objeto del profesional.
 * @returns {HTMLElement} La tarjeta del equipo.
 */
function renderTeamCard(professional) {
    const { id, name, role } = professional;
    
    // Usamos una imagen placeholder genérica si no hay una URL de imagen en los datos
    // (En un sistema real, 'professional.img' vendría de la base de datos)
    const imgSrc = professional.img || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&size=200`; 
    const bio = professional.bio || 'Especialista certificado con amplia experiencia y dedicación al paciente.';

    return el('div', { className: 'team-card', 'data-id': id },
        el('div', { className: 'team-img-wrapper' },
            el('img', { src: imgSrc, alt: name })
        ),
        el('div', { className: 'team-info' },
            el('span', { className: 'team-role' }, role),
            el('h3', { className: 'team-name' }, name),
            el('p', { className: 'team-bio' }, bio)
        ),
        el('div', { className: 'team-actions' },
            el('button', {
                className: 'btn alt view-calendar-btn',
                // Al hacer clic, llamamos a la función del controlador para abrir el calendario
                onclick: () => { 
                    if(window.app && window.app.openCalendar) {
                        window.app.openCalendar(id); 
                    } else {
                        console.error("Función openCalendar no encontrada en window.app");
                    }
                } 
            }, 'Ver Disponibilidad')
        )
    );
}


// --- MAIN RENDERING FUNCTIONS ---

/**
 * Renderiza la grilla completa de profesionales en la página de Equipo.
 * @param {HTMLElement} container - Contenedor #team-grid-container.
 */
function renderTeamGrid(container) {
    if (!container) return;
    const data = loadData();
    container.innerHTML = '';
    
    if (data.professionals.length === 0) {
        container.innerHTML = '<p class="note">No hay profesionales disponibles en este momento.</p>';
        return;
    }

    data.professionals.forEach(p => {
        container.appendChild(renderTeamCard(p));
    });
}

/**
 * Renderiza los botones de pestañas de profesionales (usado en la página de inicio).
 * @param {HTMLElement} container - Contenedor de las pestañas.
 */
function renderTabs(container) { 
    const data = loadData(); 
    container.innerHTML = ''; 
    
    data.professionals.forEach(p => {
        const t = el('button', {
            className: 'tab', 
            'data-id': p.id,
            onclick: () => { selectProfessional(p.id) }
        }, p.name + ' — ' + p.role);
        
        container.appendChild(t);
    });
    
    // Seleccionar la primera pestaña por defecto si existe
    if (data.professionals.length > 0) {
        selectProfessional(data.professionals[0].id);
    }
}

/**
 * Renderiza todas las tarjetas de servicio disponibles (vista pública general).
 * @param {HTMLElement} container - Contenedor de servicios.
 */
function renderServices(container) { 
    const data = loadData(); 
    container.innerHTML = ''; 
    
    data.professionals.forEach(p => {
        const services = p.services || [];
        services.forEach(sRaw => {
            const s = normalizeService(sRaw);
            container.appendChild(renderServiceCard(s, p));
        });
    });
}

/**
 * Renderiza la lista de profesionales para el panel de administración.
 * @param {HTMLElement} container - Contenedor de la lista.
 */
function renderAdminList(container) { 
    const data = loadData(); 
    container.innerHTML = ''; 
    
    if (data.professionals.length === 0) {
        container.innerHTML = '<p class="note">No hay profesionales registrados.</p>';
        return;
    }
    
    data.professionals.forEach(p => {
        container.appendChild(renderProfessionalRow(p));
    });
}

/**
 * Renderiza la lista detallada de servicios agrupados por profesional para el panel de administración.
 * @param {HTMLElement} container - Contenedor de servicios.
 */
function renderAdminServices(container) { 
    const data = loadData(); 
    container.innerHTML = ''; 

    if (data.professionals.length === 0) {
        container.innerHTML = '<p class="note">No hay profesionales registrados para mostrar servicios.</p>';
        return;
    }
    
    data.professionals.forEach(p => { 
        const services = p.services || [];
        
        if (services.length === 0) return; // Opcional: Ocultar profesionales sin servicios
        
        const listContainer = el('div', { className: 'service-list-group' });
        
        services.forEach(sRaw => { 
            const s = normalizeService(sRaw);
            listContainer.appendChild(renderAdminServiceRow(s, p));
        });

        const box = el('div', { className: 'card admin-service-box' }, 
            el('strong', { className: 'professional-header' }, `${p.name} — ${p.role}`),
            listContainer
        );
        container.appendChild(box);
    });
}

/**
 * Renderiza la lista de citas para el panel de administración.
 * @param {HTMLElement} container - Contenedor de citas.
 */
function renderAppointments(container) { 
    const data = loadData(); 
    container.innerHTML = ''; 
    const appts = data.appointments || []; 
    
    if (!appts.length) { 
        container.innerHTML = '<p class="note">No hay citas registradas.</p>'; 
        return; 
    } 
    
    appts.forEach(a => { 
        const p = data.professionals.find(x => x.id === a.proId); 
        const proName = p ? p.name : 'Desconocido'; 
        container.appendChild(renderAppointmentRow(a, proName)); 
    }); 
}

/**
 * Selecciona una pestaña de profesional y filtra los servicios.
 * @param {string} id - ID del profesional a seleccionar.
 */
function selectProfessional(id) { 
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(t => t.classList.toggle('active', t.dataset.id === id)); 
    
    const data = loadData(); 
    const p = data.professionals.find(x => x.id === id); 
    if (!p) return; 
    
    const servicesList = document.getElementById('services-list'); 
    if (!servicesList) return; 
    
    servicesList.innerHTML = ''; 
    
    (p.services || []).forEach(sRaw => { 
        const s = normalizeService(sRaw);
        servicesList.appendChild(renderServiceCard(s, p));
    });
}

// Exportamos la nueva función de utilidad 'el' y 'renderTeamGrid'
export { 
    el,
    renderTabs, 
    renderServices, 
    renderAdminList, 
    renderAdminServices, 
    renderAppointments, 
    renderTeamGrid, // <--- NUEVA EXPORTACIÓN
    selectProfessional 
}
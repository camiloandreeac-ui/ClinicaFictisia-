// controllers.js — enlaza eventos y acciones
import { 
    loadData, addProfessional, updateProfessional, deleteProfessional, 
    exportJSON, importJSON, resetSample, addService, updateService, 
    deleteService, addAppointment, getAppointments, saveData 
} from './models.js'

import { 
    renderTabs, renderServices, renderAdminList, 
    renderAdminServices, renderAppointments, 
    renderTeamGrid, // IMPORTANTE: Para renderizar la grilla de médicos
    el // IMPORTANTE: Para crear los elementos del calendario
} from './views.js'

// ============================================================
// --- ESTADO GLOBAL DEL MODULO ---
// ============================================================
let currentProId = null; // Almacena el ID del médico actualmente visible en el modal del calendario.
let currentUser = null; // Almacena el objeto del usuario autenticado
let currentRole = null; // Almacena el rol del usuario ('client', 'doctor', 'admin')

// ============================================================
// --- FUNCIONES DE AUTENTICACIÓN Y ROLES ---
// ============================================================

/**
 * Intenta autenticar al usuario buscando en profesionales, administradores y clientes.
 */
function login(username, password) {
    const data = loadData();
    const allUsers = [
        ...data.professionals.map(p => ({ ...p, role: 'doctor' })),
        ...(data.adminUsers || []).map(a => ({ ...a, role: 'admin' })),
        // Buscar en el array de clientes
        ...(data.clients || []).map(c => ({ ...c, role: 'client' })) 
    ];

    // Simulación: Compara el nombre de usuario (o email/ID) y la contraseña.
    const user = allUsers.find(u => 
        (u.id === username || u.email === username || u.name === username) && u.password === password
    );

    if (user) {
        currentUser = user;
        currentRole = user.role;
        return true;
    }

    currentUser = null;
    currentRole = null;
    return false;
}

/**
 * Cierra la sesión.
 */
function logout() {
    currentUser = null;
    currentRole = null;
    alert('Sesión cerrada.');
    refreshAll(); // Refresca para volver al estado público/cliente
}

/**
 * Ajusta la visibilidad de elementos de la UI (botones, secciones) según el rol.
 */
function updateUIVisibility() {
    const isAdmin = currentRole === 'admin';
    const isDoctor = currentRole === 'doctor';
    
    // Panel Admin (Solo visible para Admin y Doctor, si hay)
    const adminSection = document.getElementById('admin');
    if (adminSection) {
        // En un entorno real, los doctores tendrían su propio panel, pero aquí usamos el mismo.
        adminSection.classList.toggle('hidden', !isAdmin && !isDoctor); 
    }
    
    // Botón de Login/Logout
    const loginBtn = document.getElementById('login-toggle-btn');
    const logoutBtn = document.getElementById('logout-btn');
    
    if (loginBtn) {
        // Ocultar Login si hay una sesión activa
        loginBtn.classList.toggle('hidden', currentRole !== null);
    }
    if (logoutBtn) {
        // Mostrar Logout si hay una sesión activa
        logoutBtn.classList.toggle('hidden', currentRole === null);
        if (currentRole) {
             // Muestra el nombre del usuario
             logoutBtn.textContent = `Logout (${currentUser.name.split(' ')[0]})`; 
        }
        // Enlazar el evento de logout
        if (!logoutBtn._hasEventListener) {
            logoutBtn.addEventListener('click', logout);
            logoutBtn._hasEventListener = true; 
        }
    }
}

/**
 * Inicializa el formulario de login.
 */
function initLogin() {
    const loginForm = document.getElementById('login-form');
    if (!loginForm) return;

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = e.target.username.value.trim();
        const password = e.target.password.value.trim();
        
        if (login(username, password)) {
            // Cierra el modal de login y refresca la UI
            const modal = document.getElementById('login-modal');
            if (modal) modal.style.display = 'none';
            alert(`✅ Bienvenido, ${currentUser.name} (${currentRole}).`);
            refreshAll(); 
        } else {
            alert('⚠️ Usuario o contraseña incorrectos.');
        }
        loginForm.reset();
    });
}

/**
 * Registra un nuevo cliente en el modelo de datos.
 */
function registerClient(name, email, password) {
    const data = loadData();
    
    // 1. Validar si el email ya existe como cliente
    if ((data.clients || []).some(c => c.email === email)) {
        throw new Error('El email ya está registrado.');
    }
    
    // 2. Crear objeto cliente
    const newClient = {
        id: `c-${Date.now()}`,
        name: name,
        email: email,
        password: password, 
        role: 'client'
    };
    
    // 3. Guardar en el modelo
    if (!data.clients) {
        data.clients = [];
    }
    data.clients.push(newClient);
    saveData(data);
    
    // 4. Iniciar sesión automáticamente
    login(newClient.email, newClient.password); 
    
    return true;
}

/**
 * Inicializa los eventos del formulario de registro de clientes.
 */
function initRegisterForm() {
    const registerForm = document.getElementById('register-client-form');
    if (!registerForm) return;

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const name = form.name.value.trim();
        const email = form.email.value.trim();
        const password = form.password.value.trim();

        try {
            registerClient(name, email, password);
            const modal = document.getElementById('login-modal');
            if (modal) modal.style.display = 'none';
            alert(`✅ ¡Registro exitoso! Bienvenido, ${name}.`);
            form.reset();
        } catch (error) {
            alert('Error en el registro: ' + error.message);
        }
    });
}


// ============================================================
// --- FUNCIONES DE UTILIDAD DE RENDERIZACIÓN ---
// ============================================================

/**
 * Función centralizada para refrescar todas las secciones dinámicas de la UI.
 */
function refreshAll() {
    // Referencias a contenedores
    const tabs = document.getElementById('team-tabs');
    const services = document.getElementById('services-list');
    const adminList = document.getElementById('admin-list');
    const servicesAdmin = document.getElementById('services-admin-list');
    const appointmentsContainer = document.getElementById('appointments-list');
    const teamGrid = document.getElementById('team-grid-container');

    // Renderizar si el elemento existe en la página actual
    if (tabs) renderTabs(tabs);
    if (services) renderServices(services);
    
    // El renderizado de listas de Admin debe filtrar por rol si es necesario.
    if (adminList) renderAdminList(adminList, currentRole === 'admin' ? null : (currentRole === 'doctor' ? currentUser.id : ''));
    if (servicesAdmin) renderAdminServices(servicesAdmin);
    // Filtrar citas si el usuario es un doctor
    if (appointmentsContainer) {
        const proIdFilter = currentRole === 'doctor' ? currentUser.id : null;
        renderAppointments(appointmentsContainer, proIdFilter);
    }
    
    // Dibujar los médicos dinámicamente
    if (teamGrid) renderTeamGrid(teamGrid);

    // AÑADIDO: Ajustar la visibilidad de la UI según el rol
    updateUIVisibility();

    // Refrescar lógica de botones estáticos (por si acaso)
    refreshStaticSections();
}

// ... (El resto de refreshStaticSections, normalizeServicesInput, initPersonForm, etc., se mantiene igual, ya que fueron proporcionadas correctamente) ...
// (Para evitar duplicados masivos, solo incluyo las partes modificadas o nuevas.)

/**
 * Refresca y enlaza botones en las secciones públicas de Equipo y Servicios.
 */
function refreshStaticSections() {
    const data = loadData();
    
    // 1. Adaptador para la sección de Equipo (Estático/Dinámico)
    const teamCards = document.querySelectorAll('.team-card');
    teamCards.forEach(card => {
        const btn = card.querySelector('.team-actions button') || card.querySelector('button');
        if (!btn) return;
        
        const cardId = card.getAttribute('data-id');
        
        // Limpiar listener anterior
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);

        newBtn.addEventListener('click', () => {
            if (cardId) {
                openCalendar(cardId);
            } else {
                const nameEl = card.querySelector('.team-name');
                const name = nameEl ? nameEl.textContent.trim() : '';
                const pro = data.professionals.find(p => p.name === name);
                if (pro) openCalendar(pro.id);
            }
        });
    });

    // 2. Adaptador para Servicios
    const serviciosSection = document.getElementById('servicios');
    if (serviciosSection) {
        const cards = serviciosSection.querySelectorAll('.card');
        cards.forEach(card => {
            const btn = card.querySelector('button');
            if (!btn) return;
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
            
            const title = card.querySelector('h3')?.textContent.trim() || 'Servicio';
            newBtn.addEventListener('click', () => {
                openReserve(null, null, title); // Llama a la versión estándar de openReserve
            });
        });
    }
}


function normalizeServicesInput(servicesString) {
    const data = loadData();
    const servicesField = (servicesString || '').split(',').map(s => s.trim()).filter(Boolean);
    return servicesField.map(title => {
        for (const p of data.professionals) {
            const found = (p.services || []).find(s => (typeof s !== 'string' ? s.title : s) === title);
            if (found) return typeof found === 'string' ? { id: `s-${Date.now()}`, title } : found;
        }
        return { title };
    });
}

function initPersonForm() {
    const personForm = document.getElementById('person-form');
    if (!personForm) return;
    personForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const id = form.id.value || `p-${Date.now()}`;
        const normalizedServices = normalizeServicesInput(form.services.value);
        const obj = { id, name: form.name.value.trim(), role: form.role.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), services: normalizedServices };
        const existing = loadData().professionals.find(p => p.id === id);
        if (existing) { updateProfessional(id, obj); alert('Profesional actualizado.'); } 
        else { addProfessional(obj); alert('Profesional añadido.'); }
        form.reset(); refreshAll();
    });
    const personCancel = document.getElementById('person-cancel');
    if (personCancel) personCancel.addEventListener('click', () => { personForm.reset(); personForm.id.value = ''; });
}

function refreshServiceProOptions(selectElement) {
    const data = loadData();
    selectElement.innerHTML = '';
    const defaultOpt = document.createElement('option'); defaultOpt.value = ''; defaultOpt.textContent = 'Seleccionar Profesional'; defaultOpt.disabled = true; defaultOpt.selected = true; selectElement.appendChild(defaultOpt);
    data.professionals.forEach(p => { const opt = document.createElement('option'); opt.value = p.id; opt.textContent = p.name + ' — ' + p.role; selectElement.appendChild(opt); });
}

function initServiceForm() {
    const serviceForm = document.getElementById('service-form');
    if (!serviceForm) return;
    const proSelect = serviceForm.querySelector('select[name="proId"]');
    if (proSelect) {
        refreshServiceProOptions(proSelect);
        serviceForm.addEventListener('submit', (e) => {
            e.preventDefault(); const f = e.target; const proId = f.proId.value; const title = f.title.value.trim(); const desc = f.description.value.trim();
            if (!title) return alert('Escribe el título del servicio'); if (!proId) return alert('Selecciona un profesional');
            const editingId = f.serviceId && f.serviceId.value ? f.serviceId.value : null;
            try {
                if (editingId) {
                    const data = loadData(); let origProId = null;
                    for(const p of data.professionals){ if((p.services||[]).some(s=> (typeof s==='string' ? s : s.id) === editingId)){ origProId = p.id; break; } }
                    if (origProId && origProId !== proId) { deleteService(origProId, editingId); addService(proId, { id: editingId, title, description: desc }); alert('Servicio movido y actualizado.'); } 
                    else { updateService(proId, editingId, { title, description: desc }); alert('Servicio actualizado.'); }
                } else { const svc = { id: `s-${Date.now()}`, title, description: desc }; addService(proId, svc); alert('Servicio añadido.'); }
                f.reset(); if (f.serviceId) f.serviceId.value = ''; refreshAll(); setAdminTab('servicios');
            } catch (err) { alert('Error: ' + err.message); }
        });
    }
}

function setAdminTab(name) {
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.add('hidden'));
    document.querySelectorAll('.tab-admin').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    const panel = document.getElementById('tab-' + name); if (panel) panel.classList.remove('hidden');
    if (name === 'servicios') { const sf = document.getElementById('service-form'); const sel = sf ? sf.querySelector('select[name="proId"]') : null; if (sel) refreshServiceProOptions(sel); }
}

function initAdminPanel() {
    const adminToggle = document.getElementById('admin-toggle'); const adminSection = document.getElementById('admin');
    if (adminToggle && adminSection) adminToggle.addEventListener('click', () => adminSection.classList.toggle('hidden'));
    const adminTabs = document.querySelectorAll('.tab-admin');
    if (adminTabs.length) { adminTabs.forEach(b => b.addEventListener('click', () => setAdminTab(b.dataset.tab))); setAdminTab('profesionales'); }
    const adminList = document.getElementById('admin-list'); const servicesAdmin = document.getElementById('services-admin-list'); const appointmentsContainer = document.getElementById('appointments-list');
    if (adminList) adminList.addEventListener('click', handleAdminListAction);
    if (servicesAdmin) servicesAdmin.addEventListener('click', handleAdminListAction);
    if (appointmentsContainer) appointmentsContainer.addEventListener('click', handleAdminListAction);
}

function handleAdminListAction(e) {
    const btn = e.target.closest('button[data-action]'); if (!btn) return;
    const { action, pro, svc, id } = btn.dataset;
    
    // Restricción: Solo Admin puede eliminar/editar
    if (currentRole !== 'admin') {
        alert('Acceso denegado. Solo el Administrador puede realizar esta acción.');
        return;
    }

    if (action === 'del-service') { if (!confirm('¿Eliminar servicio?')) return; try { deleteService(pro, svc); refreshAll(); } catch (err) { alert(err.message); } } 
    else if (action === 'edit-service') { populateServiceFormForEditing(pro, svc); } 
    else if (action === 'del-appointment') { if (!confirm('¿Eliminar cita?')) return; const data = loadData(); data.appointments = (data.appointments || []).filter(a => a.id !== id); saveData(data); refreshAll(); }
}

function populateServiceFormForEditing(proId, serviceIdentifier) {
    const sf = document.getElementById('service-form'); if (!sf) return;
    const data = loadData(); const p = data.professionals.find(x => x.id === proId); if (!p) return alert('Profesional no encontrado');
    const servObj = (p.services || []).find(s => (typeof s === 'string' ? s : s.id) === serviceIdentifier || (typeof s === 'string' ? s : s.title) === serviceIdentifier); if (!servObj) return alert('Servicio no encontrado');
    const svcData = typeof servObj === 'string' ? { id: serviceIdentifier, title: serviceIdentifier, description: '' } : { id: servObj.id, title: servObj.title || '', description: servObj.description || '' };
    if (sf.serviceId) sf.serviceId.value = svcData.id; sf.proId.value = proId; sf.title.value = svcData.title; sf.description.value = svcData.description;
    setAdminTab('servicios'); window.scrollTo({ top: sf.offsetTop - 20, behavior: 'smooth' });
}

function editProfessional(id) {
    // Restricción: Solo Admin puede editar profesionales
    if (currentRole !== 'admin') {
        alert('Acceso denegado. Solo el Administrador puede editar profesionales.');
        return;
    }
    const data = loadData().professionals.find(p => p.id === id); if (!data) return;
    const form = document.getElementById('person-form'); if (!form) return;
    form.id.value = data.id; form.name.value = data.name; form.role.value = data.role; form.phone.value = data.phone || ''; form.email.value = data.email || '';
    form.services.value = (data.services || []).map(s => typeof s === 'string' ? s : (s.title || '')).join(', ');
    const adminSection = document.getElementById('admin'); if (adminSection) window.scrollTo({ top: adminSection.offsetTop, behavior: 'smooth' });
}

function deleteProfessionalById(id) { 
    // Restricción: Solo Admin puede eliminar profesionales
    if (currentRole !== 'admin') {
        alert('Acceso denegado. Solo el Administrador puede eliminar profesionales.');
        return;
    }
    if (!confirm('¿Eliminar?')) return; deleteProfessional(id); refreshAll(); 
}

// --- OPEN RESERVE MODIFICADO PARA CALENDARIO Y OCUPACIÓN ---
/**
 * Registra una nueva reserva.
 * @param {string|null} proId ID del profesional.
 * @param {string|null} serviceId ID del servicio.
 * @param {string} serviceTitle Título del servicio.
 * @param {string|null} whoPrompt Nombre del cliente (opcional, si ya se preguntó).
 * @param {string|null} phonePrompt Teléfono del cliente (opcional, si ya se preguntó).
 * @param {string|null} whenPrompt Fecha y hora combinadas (opcional, si ya se preguntó).
 */
function openReserve(proId, serviceId, serviceTitle, whoPrompt, phonePrompt, whenPrompt) {
    // Restricción: Bloquear si está logueado como Doctor o Admin
    if (currentRole && currentRole !== 'client') {
        alert('Solo los clientes o el público pueden agendar citas desde la interfaz pública.');
        return;
    }

    // Si viene de una tarjeta de servicio (no del calendario), pide los prompts
    const who = whoPrompt || prompt(`Reservando ${serviceTitle}\n\nTu nombre:`);
    if (!who) return;

    const phone = phonePrompt || prompt('Teléfono:');
    if (!phone) return;

    const when = whenPrompt || prompt('Fecha y hora:');
    if (!when) return;
    
    // Extraer solo la fecha (YYYY-MM-DD) para marcarla como ocupada
    const datePart = when.split(' ')[0]; 

    // 1. Guardar la cita
    addAppointment({ 
        id: `a-${Date.now()}`, 
        proId, 
        serviceId, 
        serviceTitle, 
        name: who, 
        phone, 
        when, 
        createdAt: new Date().toISOString()
    });
    
    // 2. Marcar el día como ocupado en el profesional para el calendario
    const data = loadData();
    const professional = data.professionals.find(p => p.id === proId);

    if (professional) {
        // Asegurarse de que el array exista
        if (!professional.occupiedDates) {
            professional.occupiedDates = [];
        }
        // Agregar la fecha ocupada
        if (!professional.occupiedDates.includes(datePart)) {
             professional.occupiedDates.push(datePart);
        }
        // Guardar la actualización en el modelo
        updateProfessional(proId, professional); 
    }

    // Mostrar alerta solo si no viene de selectDate (si whoPrompt no existe)
    if (!whoPrompt) alert('Reserva registrada.'); 
    
    // Refrescar toda la UI para que el día se vea en rojo
    refreshAll();
}

function initDataTools() {
    const exportBtn = document.getElementById('export-json'); 
    const importFile = document.getElementById('import-file'); 
    const resetBtn = document.getElementById('reset-data'); 

    // Solo Admin puede usar estas herramientas
    const isVisible = currentRole === 'admin';
    
    if (exportBtn) {
        exportBtn.classList.toggle('hidden', !isVisible);
        exportBtn.onclick = () => { 
            const data=exportJSON(); const blob=new Blob([data],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='clinica.json'; a.click(); URL.revokeObjectURL(url); 
        };
    }
    if (importFile) {
        importFile.classList.toggle('hidden', !isVisible);
        importFile.onchange = (e)=>{ 
            const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ importJSON(r.result); refreshAll(); alert('OK'); }catch(err){ alert(err.message); } }; r.readAsText(f); 
        };
    }
    if (resetBtn) {
        resetBtn.classList.toggle('hidden', !isVisible);
        resetBtn.onclick = ()=>{ 
            if(confirm('¿Restablecer?')) { resetSample(); refreshAll(); alert('Restablecido.'); } 
        };
    }
}

// ============================================================
// --- LÓGICA DEL CALENDARIO ---
// ============================================================

function initCalendarModal() {
    const closeBtn = document.getElementById('close-calendar-btn');
    const modal = document.getElementById('calendar-modal');
    const confirmBtn = document.getElementById('confirm-day-btn');
    
    if (closeBtn && modal) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            if(confirmBtn) confirmBtn.style.display = 'none'; 
            const sel = document.querySelector('.calendar-day.selected');
            if(sel) sel.classList.remove('selected');
            const info = document.getElementById('selected-day-info');
            if(info) info.innerHTML = '<p class="muted">Selecciona una fecha.</p>';
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
}

// --- OPEN CALENDAR MODIFICADO PARA GUARDAR EL ID ACTIVO ---
function openCalendar(proId) {
    // Restricción: Bloquear si está logueado como Doctor o Admin (solo Cliente/Público)
    if (currentRole && currentRole !== 'client') {
        alert('Solo los clientes pueden agendar citas desde el calendario.');
        return;
    }
    
    const data = loadData();
    const professional = data.professionals.find(p => p.id === proId);
    
    if (!professional) {
        console.error('Profesional no encontrado:', proId);
        return;
    }
    
    // GUARDA EL ID ACTIVO
    currentProId = proId;

    const modal = document.getElementById('calendar-modal');
    const nameDisplay = document.getElementById('modal-doctor-name');
    
    if (modal && nameDisplay) {
        nameDisplay.textContent = professional.name;
        modal.style.display = 'block';
        
        // Cargar fechas ocupadas
        const occupiedDates = professional.occupiedDates || [];
        drawCalendar(occupiedDates);
    }
}

function drawCalendar(occupiedDates) {
    const container = document.getElementById('calendar-days-container');
    const monthDisplay = document.getElementById('current-month-display');
    
    if (!container) return;
    container.innerHTML = '';

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth(); 

    if (monthDisplay) {
        const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        monthDisplay.textContent = `${monthNames[month]} ${year}`;
    }

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // 0 = Domingo, 1 = Lunes, etc.
    const firstDayIndex = new Date(year, month, 1).getDay(); 

    const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    weekDays.forEach(day => {
        container.appendChild(el('div', { className: 'calendar-day-name' }, day));
    });

    for (let i = 0; i < firstDayIndex; i++) {
        container.appendChild(el('div', { className: 'calendar-day empty' }));
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        // Lógica de ocupación que verifica el array
        const isOccupied = occupiedDates.includes(dateStr);
        
        const dayClass = isOccupied ? 'calendar-day busy' : 'calendar-day free';
        const dayTitle = isOccupied ? 'Ocupado' : 'Disponible - Clic para seleccionar';

        const dayEl = el('div', { 
            className: dayClass,
            title: dayTitle,
            onclick: isOccupied ? null : () => selectDate(i, dateStr) 
        }, i.toString());

        container.appendChild(dayEl);
    }
}

// --- SELECT DATE MODIFICADO PARA REGISTRAR LA CITA ---
function selectDate(day, dateStr) {
    document.querySelectorAll('.calendar-day.selected').forEach(el => el.classList.remove('selected'));
    
    const days = document.querySelectorAll('.calendar-day.free');
    for (let d of days) {
        if (d.textContent === day.toString()) {
            d.classList.add('selected');
            break;
        }
    }

    const infoDiv = document.getElementById('selected-day-info');
    const confirmBtn = document.getElementById('confirm-day-btn');
    
    if (infoDiv) {
        // Generar el contenido del prompt de reserva
        let reservePromptHTML = `
            <p style="margin:0; color: #166534"><strong>Fecha seleccionada:</strong> ${dateStr}</p>
            <label style="display:block; margin-top:10px; font-size:0.9rem; color:#333;">Horario preferente:</label>
            <select id="time-select" style="width:100%; padding:8px; margin-top:5px; border-radius:6px; border:1px solid #ccc;">
                <option>09:00 AM</option>
                <option>10:30 AM</option>
                <option>03:00 PM</option>
                <option>04:30 PM</option>
            </select>`;
            
        let whoInput = '';
        let phoneInput = '';
        let who = '';
        let phone = '';

        // Si el usuario es un cliente logueado, precargamos sus datos
        if (currentRole === 'client' && currentUser) {
            who = currentUser.name;
            phone = currentUser.phone || ''; 
            // Ocultamos la petición de datos ya que los tenemos
            whoInput = `<input type="hidden" id="client-name" value="${who}">`;
            phoneInput = `<input type="hidden" id="client-phone" value="${phone}">`;
            reservePromptHTML += `<p style="margin-top: 10px; font-size: 0.9em;">Reservando como: <strong>${who}</strong></p>`;
        } else {
            // Si es público, pedimos los datos
            whoInput = `<label style="display:block; margin-top:10px; font-size:0.9rem; color:#333;">Tu Nombre:</label><input type="text" id="client-name" placeholder="Nombre completo" required style="width:100%; padding:8px; margin-top:5px; border-radius:6px; border:1px solid #ccc;">`;
            phoneInput = `<label style="display:block; margin-top:10px; font-size:0.9rem; color:#333;">Tu Teléfono:</label><input type="tel" id="client-phone" placeholder="Teléfono" required style="width:100%; padding:8px; margin-top:5px; border-radius:6px; border:1px solid #ccc;">`;
        }

        infoDiv.innerHTML = `
            <div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border: 1px solid #bbf7d0;">
                ${reservePromptHTML}
                ${whoInput}
                ${phoneInput}
            </div>
        `;
    }

    if (confirmBtn) {
        confirmBtn.style.display = 'block';
        // Clonar para limpiar listener anterior
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
        
        newBtn.addEventListener('click', () => {
            const timeSelect = document.getElementById('time-select');
            const whoInputEl = document.getElementById('client-name');
            const phoneInputEl = document.getElementById('client-phone');

            const time = timeSelect ? timeSelect.value : 'Hora por definir';
            const who = whoInputEl ? whoInputEl.value.trim() : currentUser.name;
            const phone = phoneInputEl ? phoneInputEl.value.trim() : currentUser.phone || '';

            if (!who || !phone) {
                alert('Debes ingresar tu nombre y teléfono para confirmar la cita.');
                return;
            }

            // 2. Usar openReserve para guardar la cita y marcar el día como ocupado
            openReserve(
                currentProId, 
                'calendar-booking', // ID de servicio genérico para citas de calendario
                'Cita con ' + document.getElementById('modal-doctor-name').textContent,
                who, 
                phone, 
                `${dateStr} ${time}` 
            );

            // 3. Cerrar modal y mostrar confirmación
            document.getElementById('calendar-modal').style.display = 'none';
            alert(`✅ ¡Cita Agendada!\n\nProfesional: ${document.getElementById('modal-doctor-name').textContent}\nFecha: ${dateStr}\nHora: ${time}\n\nTe esperamos.`);
        });
    }
}

// --- FUNCIÓN DE INICIALIZACIÓN PRINCIPAL ---

function setupUI() {
    initAdminPanel();
    initPersonForm();
    initServiceForm();
    initDataTools();
    
    // AÑADIDO: Inicializar Login y Registro
    initLogin(); 
    initRegisterForm(); 
    
    // INICIALIZAR EL MODAL DEL CALENDARIO
    initCalendarModal(); 
    
    refreshAll();
}

// Exportar las funciones públicas
export { 
    setupUI, 
    refreshAll, 
    editProfessional, 
    deleteProfessionalById as deleteProfessional, 
    openReserve,
    openCalendar 
}
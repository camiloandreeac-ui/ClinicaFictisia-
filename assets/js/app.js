// assets/js/app.js — Lógica de la página de Planes de Atención (servicios.html)

document.addEventListener('DOMContentLoaded', () => {
    // 1. Obtener referencias a los elementos DOM
    const modal = document.getElementById('membership-modal');
    const closeBtn = document.getElementById('close-modal-btn');
    const planButtons = document.querySelectorAll('.select-plan-btn');
    const selectedPlanName = document.getElementById('selected-plan-name');
    const planInput = document.getElementById('plan-input');
    const membershipForm = document.getElementById('membership-form');

    /**
     * Muestra el modal, establece el nombre del plan y configura el valor del campo oculto.
     * @param {string} planName - El nombre del plan seleccionado.
     */
    function openModal(planName) {
        if (!modal) return;
        selectedPlanName.textContent = planName;
        planInput.value = planName;
        
        // La propiedad 'display: none' o 'visibility: hidden' debe ser manejada 
        // por la clase 'modal-visible' o estilo 'block' si no usas CSS de modal.
        modal.style.display = 'block'; 
        
        // Opcional: enfocar el primer campo para accesibilidad
        document.getElementById('full-name')?.focus(); 
    }

    /**
     * Oculta el modal y reinicia el formulario.
     */
    function closeModal() {
        if (!modal) return;
        modal.style.display = 'none';
        membershipForm.reset();
    }

    // --- 2. Manejo de Eventos ---

    // Manejar clics en todos los botones de "Elegir Plan"
    planButtons.forEach(button => {
        button.addEventListener('click', () => {
            const plan = button.getAttribute('data-plan');
            if (plan) {
                openModal(plan);
            }
        });
    });

    // Manejar el botón de Cancelar/Cerrar
    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }
    
    // Manejar la tecla ESC para cerrar el modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && modal.style.display === 'block') {
            closeModal();
        }
    });

    // Manejar el envío del formulario (simulación de pago)
    if (membershipForm) {
        membershipForm.addEventListener('submit', (e) => {
            e.preventDefault(); // Detiene el envío real del formulario
            
            const selectedPlan = planInput.value;
            const userName = document.getElementById('full-name').value;
            
            alert(`✅ Proceso de adquisición de Plan iniciado.
Plan: ${selectedPlan}
A nombre de: ${userName}

* Aquí se integraría la API de pago real.`);
            
            // Simula la finalización del proceso
            closeModal();
        });
    }
    
    // 3. Ajuste de Estilos Iniciales: Asegurarse de que el modal esté oculto al cargar la página
    if (modal) {
        modal.style.display = 'none';
    }
});

// app.js — Inicialización de la Aplicación
import { 
    setupUI, 
    refreshAll, 
    editProfessional, 
    deleteProfessional, 
    openReserve,
    openCalendar // <--- 1. IMPORTANTE: Importamos la nueva función
} from './controllers.js'

// 2. Exponer funciones globalmente para que el HTML (onclick) pueda verlas
window.app = { 
    editProfessional, 
    deleteProfessional, 
    openReserve,
    openCalendar // <--- 3. IMPORTANTE: La agregamos aquí
}

document.addEventListener('DOMContentLoaded', () => {
    // Configurar la Interfaz y renderizar todo
    setupUI(); 
    
    // --- Lógica para asegurar la selección de la primera pestaña (si existe) ---
    const teamTabsContainer = document.getElementById('team-tabs');
    if (teamTabsContainer) {
        const observer = new MutationObserver((mutationsList, observer) => {
            const firstTab = teamTabsContainer.querySelector('.tab');
            if (firstTab && !firstTab.classList.contains('active')) {
                firstTab.click(); 
                observer.disconnect();
            }
        });
        observer.observe(teamTabsContainer, { childList: true });
    }
});
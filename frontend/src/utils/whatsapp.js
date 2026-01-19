import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// AHORA RECIBE 'businessName' AL FINAL
export const sendWhatsappReminder = (name, phone, platformName, dueDate, businessName = 'Soporte') => {
    // 1. Validación básica
    if (!phone) {
        alert('Este cliente no tiene teléfono registrado.');
        return;
    }

    // 2. Limpiar el teléfono
    const cleanPhone = phone.replace(/\D/g, ''); 
    
    // 3. Formatear la fecha
    let formattedDate = "la fecha acordada";
    if (dueDate) {
        const [year, month, day] = dueDate.substring(0, 10).split('-').map(Number);
        const localDate = new Date(year, month - 1, day);
        formattedDate = format(localDate, "eeee d 'de' MMMM", { locale: es });
    }

    // 4. EL MENSAJE DINÁMICO ✨
    // Aquí usamos el 'businessName' para personalizar el saludo
    const message = `Hola *${name || 'cliente'}* 👋, te saluda *${businessName}*.\n\n` +
                    `Paso a recordarte que tu servicio de *${platformName}* vence el día *${formattedDate}*.\n\n` +
                    `¿Te gustaría renovar? Quedo atento para que no pierdas el acceso. 🚀`;

    // 5. Generar URL de WhatsApp
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    // 6. Abrir en nueva pestaña
    window.open(url, '_blank');
};
# ⚡ GUÍA RÁPIDA - Notificaciones

## 🚀 Inicio Rápido

### Importar en tu componente:
```javascript
import { notifySuccess, notifyError, notifyWarning, notifyInfo } from '../services/notificationService';
```

### Usar en tu código:
```javascript
notifySuccess('¡Éxito!');
notifyError('Hubo un error');
notifyWarning('Cuidado');
notifyInfo('Información');
```

---

## 📋 Referencia Rápida

| Función | Color | Duración | Caso de Uso |
|---------|-------|----------|-----------|
| `notifySuccess()` | Verde | 3s | Operación completada |
| `notifyError()` | Rojo | 4s | Algo falló |
| `notifyWarning()` | Amarillo | 3.5s | Validación/Alerta |
| `notifyInfo()` | Azul | 3s | Información |
| `notifyLoading()` | Gris | ∞ | Proceso en curso |

---

## 💡 Ejemplos Prácticos

### Guardar datos:
```javascript
try {
  await api.post('/datos', payload);
  notifySuccess('Datos guardados correctamente');
} catch (error) {
  notifyError('No se pudieron guardar los datos');
}
```

### Validar entrada:
```javascript
if (!email.includes('@')) {
  return notifyWarning('Email inválido');
}
```

### Operación larga:
```javascript
const toastId = notifyLoading('Procesando...');
// Hacer algo...
dismissNotification(toastId);
notifySuccess('Completado');
```

---

## 🎨 Personalización

Edita `src/services/notificationService.js` para:
- Cambiar colores
- Modificar duraciones
- Ajustar estilos
- Agregar nuevos tipos

---

## ✅ Checklist de Uso

- [ ] Importar las funciones
- [ ] Reemplazar `alert()` por `notify*()`
- [ ] Elegir el tipo correcto (success/error/warning/info)
- [ ] Probar en el navegador
- [ ] ¡Disfrutar! 🎉

---

## 📖 Documentación Completa

Revisa `NOTIFICACIONES.md` para más detalles.

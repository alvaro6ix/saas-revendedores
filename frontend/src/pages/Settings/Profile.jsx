import { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../../services/notificationService.jsx';
import { confirmAsync } from '../../services/confirmService.jsx';
import { Link } from 'react-router-dom';
import { 
    User, Mail, Lock, Camera, Save, Loader2, ShieldCheck, 
    Building, Phone, Eye, EyeOff, ArrowLeft, Trash2
} from 'lucide-react';

export default function Profile() {
  const [loading, setLoading] = useState(false);
  const [resettingData, setResettingData] = useState(false);
  
  // Formulario
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  
  // Visibilidad
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  // Imagen
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    api.get('/me').then(res => {
        const data = res.data;
        setName(data.name || '');
        setBusinessName(data.business_name || '');
        setWhatsapp(data.whatsapp_number || '');
        setEmail(data.email || '');
        setPreviewUrl(data.logo_url);
    }).catch(console.error);
  }, []);

  const handleFileChange = (e) => {
      const file = e.target.files[0];
      if (file) {
          setSelectedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
      }
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      
      if (password && password !== passwordConfirm) {
          return notifyWarning("Las contraseñas no coinciden");
      }

      setLoading(true);
      
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('business_name', businessName || '');
      formData.append('whatsapp_number', whatsapp || '');
      
      if (password) {
          formData.append('password', password);
          formData.append('password_confirmation', passwordConfirm);
      }
      if (selectedFile) {
          formData.append('logo', selectedFile);
      }

      try {
          const res = await api.post('/profile', formData, {
              headers: { 'Content-Type': 'multipart/form-data' }
          });
          notifySuccess('¡Perfil actualizado con éxito!');
          const updatedUser = res.data.user;
          setPreviewUrl(updatedUser.logo_url);
          setPassword('');
          setPasswordConfirm('');
      } catch (error) {
          console.error(error);
          notifyError(error.response?.data?.message || 'Error al actualizar.');
      } finally {
          setLoading(false);
      }
  };

  const handleResetData = async () => {
      const confirmed = await confirmAsync(
          '⚠️ ¿Deseas limpiar TODOS tus datos? Se borrarán plataformas, cuentas, perfiles, clientes y ventas. TU ACCESO Y MÉTODOS DE PAGO PERMANECERÁN INTACTOS.',
          'delete'
      );
      
      if (!confirmed) return;

      setResettingData(true);
      try {
          await api.delete('/account/reset-data');
          notifySuccess('¡Todos tus datos han sido limpiados exitosamente! Tu acceso sigue funcionando.');
          // Recargar página después de 2 segundos
          setTimeout(() => window.location.reload(), 2000);
      } catch (error) {
          console.error(error);
          notifyError(error.response?.data?.message || 'Error al limpiar datos.');
      } finally {
          setResettingData(false);
      }
  };

  return (
    // AQUÍ ESTÁ LA CORRECCIÓN: min-h-screen bg-zinc-950 para forzar fondo oscuro
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      
      {/* Estilo para inputs autocompletados (Chrome pone fondo blanco a veces) */}
      <style>{`
        input:-webkit-autofill,
        input:-webkit-autofill:hover, 
        input:-webkit-autofill:focus, 
        input:-webkit-autofill:active{
            -webkit-box-shadow: 0 0 0 30px #09090b inset !important;
            -webkit-text-fill-color: white !important;
            transition: background-color 5000s ease-in-out 0s;
        }
      `}</style>

      <div className="max-w-4xl mx-auto pb-20">
        {/* BOTÓN REGRESAR */}
        <div className="mb-8">
            <Link to="/dashboard" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-medium hover:bg-zinc-800 px-3 py-2 rounded-lg">
                <ArrowLeft size={18} />
                Volver al Dashboard
            </Link>
        </div>

        <div className="mb-8">
            <h2 className="text-3xl font-bold text-white">Configuración</h2>
            <p className="text-zinc-400">Personaliza tu identidad y seguridad.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* COLUMNA IZQUIERDA: TARJETA DE IDENTIDAD */}
            <div className="md:col-span-1">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden shadow-2xl sticky top-6">
                    <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-green-900/40 to-transparent"></div>
                    
                    <div className="relative mb-4 group">
                        <div className="w-32 h-32 rounded-full bg-black border-4 border-zinc-800 overflow-hidden flex items-center justify-center shadow-2xl relative z-10">
                            {previewUrl ? (
                                <img src={previewUrl} className="w-full h-full object-cover" />
                            ) : (
                                <User size={64} className="text-zinc-600"/>
                            )}
                        </div>
                        <button 
                            onClick={() => fileInputRef.current.click()}
                            className="absolute bottom-0 right-0 z-20 bg-green-600 hover:bg-green-500 text-white p-2 rounded-full shadow-lg transition-transform hover:scale-110"
                            title="Cambiar Logo"
                        >
                            <Camera size={18}/>
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                    </div>

                    <h3 className="text-xl font-bold text-white">{businessName || name}</h3>
                    <p className="text-zinc-500 text-sm">{email}</p>
                    
                    <div className="mt-6 w-full pt-6 border-t border-zinc-800">
                        <div className="flex items-center gap-2 justify-center text-green-400 bg-green-500/10 py-2 rounded-lg text-xs font-bold border border-green-500/20">
                            <ShieldCheck size={14}/> SISTEMA ACTIVO
                        </div>
                    </div>
                </div>
            </div>

            {/* COLUMNA DERECHA: FORMULARIO */}
            <div className="md:col-span-2">
                <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-6 shadow-xl">
                    
                    {/* Sección Marca */}
                    <div>
                        <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-zinc-800 pb-2">
                            <Building className="text-green-500" size={20}/> Datos del Negocio
                        </h4>
                        <div className="grid gap-4">
                            <div>
                                <label className="block text-xs text-zinc-400 mb-1">Nombre del Negocio (Marca)</label>
                                <input type="text" placeholder="Ej: Huayra Mx" className="w-full bg-zinc-950 border border-zinc-700 text-white rounded-xl p-3 focus:border-green-500 outline-none focus:ring-1 focus:ring-green-500 transition-all"
                                    value={businessName} onChange={e => setBusinessName(e.target.value)} />
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-zinc-400 mb-1">Nombre del Encargado</label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-3.5 text-zinc-500" size={18}/>
                                        <input type="text" required className="w-full bg-zinc-950 border border-zinc-700 text-white rounded-xl p-3 pl-10 focus:border-green-500 outline-none focus:ring-1 focus:ring-green-500 transition-all"
                                            value={name} onChange={e => setName(e.target.value)} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs text-zinc-400 mb-1">WhatsApp (Notificaciones)</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-3.5 text-zinc-500" size={18}/>
                                        <input type="text" placeholder="521..." className="w-full bg-zinc-950 border border-zinc-700 text-white rounded-xl p-3 pl-10 focus:border-green-500 outline-none focus:ring-1 focus:ring-green-500 transition-all"
                                            value={whatsapp} onChange={e => setWhatsapp(e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sección Acceso */}
                    <div>
                        <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-zinc-800 pb-2 pt-2">
                            <Lock className="text-green-500" size={20}/> Credenciales de Acceso
                        </h4>
                        
                        <div className="mb-4">
                            <label className="block text-xs text-zinc-400 mb-1">Correo (Login)</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3.5 text-zinc-500" size={18}/>
                                <input type="email" required className="w-full bg-zinc-950 border border-zinc-700 text-white rounded-xl p-3 pl-10 focus:border-green-500 outline-none focus:ring-1 focus:ring-green-500 transition-all"
                                    value={email} onChange={e => setEmail(e.target.value)} />
                            </div>
                        </div>

                        <div className="bg-green-500/5 p-4 rounded-xl border border-green-500/20">
                            <p className="text-xs text-green-400 mb-3 font-bold flex items-center gap-2"><Lock size={12}/> Cambiar Contraseña (Opcional)</p>
                            <div className="grid md:grid-cols-2 gap-4">
                                
                                {/* NUEVA CONTRASEÑA */}
                                <div className="relative">
                                    <label className="block text-xs text-zinc-400 mb-1">Nueva Contraseña</label>
                                    <input 
                                        type={showPassword ? "text" : "password"} 
                                        placeholder="Mínimo 6 caracteres" 
                                        className="w-full bg-black border border-zinc-700 text-white rounded-xl p-3 pr-10 focus:border-green-500 outline-none focus:ring-1 focus:ring-green-500 transition-all"
                                        value={password} 
                                        onChange={e => setPassword(e.target.value)} 
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-9 text-zinc-500 hover:text-white"
                                    >
                                        {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
                                    </button>
                                </div>

                                {/* CONFIRMAR CONTRASEÑA */}
                                <div className="relative">
                                    <label className="block text-xs text-zinc-400 mb-1">Confirmar Contraseña</label>
                                    <input 
                                        type={showConfirm ? "text" : "password"} 
                                        placeholder="Repite la contraseña" 
                                        className="w-full bg-black border border-zinc-700 text-white rounded-xl p-3 pr-10 focus:border-green-500 outline-none focus:ring-1 focus:ring-green-500 transition-all"
                                        value={passwordConfirm} 
                                        onChange={e => setPasswordConfirm(e.target.value)} 
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowConfirm(!showConfirm)}
                                        className="absolute right-3 top-9 text-zinc-500 hover:text-white"
                                    >
                                        {showConfirm ? <EyeOff size={18}/> : <Eye size={18}/>}
                                    </button>
                                </div>

                            </div>
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end gap-4">
                        <button 
                            type="button" 
                            disabled={resettingData} 
                            onClick={handleResetData}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-red-900/20 transition-all active:scale-95 disabled:opacity-50"
                        >
                            {resettingData ? <Loader2 className="animate-spin"/> : <><Trash2 size={20}/> Limpiar Datos</>}
                        </button>
                        <button type="submit" disabled={loading} className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-green-900/20 transition-all active:scale-95 disabled:opacity-50">
                            {loading ? <Loader2 className="animate-spin"/> : <><Save size={20}/> Guardar Cambios</>}
                        </button>
                    </div>

                </form>
            </div>
        </div>
      </div>
    </div>
  );
}
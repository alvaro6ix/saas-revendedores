import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Loader2, Play, Film, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [streamingBars, setStreamingBars] = useState([]);
  const logoRef = useRef(null);
  const cardsRef = useRef([]);

  useEffect(() => {
    // Si ya está autenticado, redirigir al dashboard
    if (isAuthenticated) {
      navigate('/dashboard');
      return;
    }

    // BLINDAJE: Solo limpiar si NO hay sesión activa
    const token = localStorage.getItem('auth_token');
    if (!token) {
      // 1. Limpiar localStorage
      localStorage.clear();
      
      // 2. Limpiar sessionStorage
      sessionStorage.clear();
      
      // 3. Limpiar cookies
      document.cookie.split(";").forEach((c) => {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(/=.*/, `=;expires=${new Date().toUTCString()};path=/`);
      });
      
      // 4. Limpiar IndexedDB
      if (indexedDB) {
        indexedDB.databases().then((dbs) => {
          dbs.forEach((db) => {
            indexedDB.deleteDatabase(db.name);
          });
        });
      }
    }
    
    // 5. RESETEAR COMPLETAMENTE LOS INPUTS
    setEmail('');
    setPassword('');
    
    // 6. Asegurar que los inputs sean readonly (previene autofill del navegador)
    const emailInput = document.getElementById('email_input');
    const passwordInput = document.getElementById('password_input');
    
    if (emailInput) {
      emailInput.setAttribute('readonly', 'readonly');
      emailInput.value = '';
    }
    if (passwordInput) {
      passwordInput.setAttribute('readonly', 'readonly');
      passwordInput.value = '';
    }
    
    // Tus animaciones actuales de barras y logo
    const bars = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      height: Math.random() * 100 + 20,
      delay: Math.random() * 2,
      duration: Math.random() * 1.5 + 1
    }));
    setStreamingBars(bars);

    if (logoRef.current) {
      logoRef.current.style.opacity = '0';
      logoRef.current.style.transform = 'scale(0.8)';
      setTimeout(() => {
        logoRef.current.style.transition = 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)';
        logoRef.current.style.opacity = '1';
        logoRef.current.style.transform = 'scale(1)';
      }, 100);
    }

    cardsRef.current.forEach((card, i) => {
      if (card) {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        setTimeout(() => {
          card.style.transition = 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, 200 + i * 100);
      }
    });

    return () => {
      // Cleanup
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // BLINDAJE: Limpieza básica de espacios en blanco
    const cleanEmail = email.trim();
    const success = await login(cleanEmail, password);
    if (success) {
      setEmail('');
      setPassword('');
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 relative flex items-center justify-center p-4 overflow-hidden">
      
      {/* Fondo y animaciones de streaming (se mantienen igual) */}
      <div className="absolute inset-0 flex items-end justify-center gap-1 opacity-10 px-4">
        {streamingBars.map((bar) => (
          <div key={bar.id} className="bg-gradient-to-t from-primary to-primary-hover rounded-t-full"
            style={{ width: '0.5%', height: `${bar.height}%`, animation: `pulse ${bar.duration}s ease-in-out infinite`, animationDelay: `${bar.delay}s` }}
          ></div>
        ))}
      </div>

      <div className="relative w-full max-w-md z-10">
        <div ref={logoRef} className="text-center mb-8">
            {/* Logo e íconos animados... (se mantienen igual) */}
            <div className="relative w-24 h-24 mx-auto mb-4">
                <div className="absolute inset-0 border-4 border-transparent border-t-primary rounded-full animate-spin" style={{ animationDuration: '2s' }}></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-primary via-primary-hover to-primary rounded-2xl flex items-center justify-center shadow-xl shadow-primary/50">
                        <Film className="w-8 h-8 text-white" />
                    </div>
                </div>
            </div>
          <h1 className="text-4xl font-black mb-2">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400">Code69</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-hover ml-2">Huayra</span>
          </h1>
        </div>

        <div className="relative bg-zinc-900/90 backdrop-blur-xl rounded-3xl border border-zinc-800/50 p-8 shadow-2xl">
          {error && (
            <div ref={(el) => cardsRef.current[0] = el} className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-6">
            {/* TRAMPA: Input hidden para engañar al navegador sobre autocompletado */}
            <input type="hidden" name="nope_username" value="" />
            <input type="hidden" name="nope_email" value="" />
            <input type="hidden" name="nope_password" value="" />
            
            <div ref={(el) => cardsRef.current[1] = el} className="space-y-2">
              <label className="flex items-center gap-2 text-zinc-400 text-sm font-bold uppercase tracking-wider">
                <Mail className="w-4 h-4 text-primary" /> Correo
              </label>
              <input 
                type="email"
                name="correo_login"
                id="email_input"
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                onFocus={(e) => e.target.removeAttribute('readonly')}
                onBlur={(e) => {
                  if (!email) e.target.setAttribute('readonly', 'readonly');
                }}
                required 
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                readOnly
                className="w-full bg-zinc-950/80 border-2 border-zinc-800 text-white rounded-2xl py-4 px-5 focus:outline-none focus:border-primary transition-all shadow-inner cursor-pointer"
                placeholder=""
              />
            </div>

            <div ref={(el) => cardsRef.current[2] = el} className="space-y-2">
              <label className="flex items-center gap-2 text-zinc-400 text-sm font-bold uppercase tracking-wider">
                <Lock className="w-4 h-4 text-primary" /> Contraseña
              </label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"}
                  name="contrasena_login"
                  id="password_input"
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={(e) => e.target.removeAttribute('readonly')}
                  onBlur={(e) => {
                    if (!password) e.target.setAttribute('readonly', 'readonly');
                  }}
                  required 
                  autoComplete="new-password"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  readOnly
                  className="w-full bg-zinc-950/80 border-2 border-zinc-800 text-white rounded-2xl py-4 px-5 pr-12 focus:outline-none focus:border-primary transition-all shadow-inner cursor-pointer"
                  placeholder=""
                />
                {/* BOTÓN OJO PARA VER CONTRASEÑA */}
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-4 text-zinc-600 hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button 
              ref={(el) => cardsRef.current[3] = el}
              type="submit"
              disabled={isLoading} 
              className="relative w-full mt-4 bg-primary hover:bg-primary-hover text-white font-bold py-4 rounded-2xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : <><Play className="w-5 h-5 fill-white" /> Iniciar Sesión</>}
            </button>
          </form>
        </div>
      </div>

      <style jsx>{` @keyframes pulse { 0%, 100% { transform: scaleY(0.5); } 50% { transform: scaleY(1); } } `}</style>
    </div>
  );
}
import toast from 'react-hot-toast';
import { CheckCircle, AlertCircle, Info, AlertTriangle, Loader } from 'lucide-react';

const notificationStyles = {
  success: {
    bg: 'bg-green-50 border-l-4 border-green-500',
    text: 'text-green-800',
    icon: CheckCircle,
    color: '#10b981'
  },
  error: {
    bg: 'bg-red-50 border-l-4 border-red-500',
    text: 'text-red-800',
    icon: AlertCircle,
    color: '#ef4444'
  },
  info: {
    bg: 'bg-blue-50 border-l-4 border-blue-500',
    text: 'text-blue-800',
    icon: Info,
    color: '#3b82f6'
  },
  warning: {
    bg: 'bg-yellow-50 border-l-4 border-yellow-500',
    text: 'text-yellow-800',
    icon: AlertTriangle,
    color: '#f59e0b'
  },
  loading: {
    bg: 'bg-slate-50 border-l-4 border-slate-500',
    text: 'text-slate-800',
    icon: Loader,
    color: '#64748b'
  }
};

const Notification = ({ message, type = 'info', icon: Icon }) => {
  const style = notificationStyles[type] || notificationStyles.info;
  const IconComponent = Icon || style.icon;

  return (
    <div className={`${style.bg} ${style.text} px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 max-w-md font-sans animate-in fade-in slide-in-from-top-2 duration-300`}>
      <div className={`flex-shrink-0 ${type === 'loading' ? 'animate-spin' : ''}`}>
        <IconComponent size={20} />
      </div>
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

export const notifySuccess = (message) => {
  toast.custom((t) => (
    <Notification message={message} type="success" />
  ), {
    duration: 3000,
    position: 'top-center'
  });
};

export const notifyError = (message) => {
  toast.custom((t) => (
    <Notification message={message} type="error" />
  ), {
    duration: 4000,
    position: 'top-center'
  });
};

export const notifyInfo = (message) => {
  toast.custom((t) => (
    <Notification message={message} type="info" />
  ), {
    duration: 3000,
    position: 'top-center'
  });
};

export const notifyWarning = (message) => {
  toast.custom((t) => (
    <Notification message={message} type="warning" />
  ), {
    duration: 3500,
    position: 'top-center'
  });
};

export const notifyLoading = (message) => {
  return toast.custom((t) => (
    <Notification message={message} type="loading" />
  ), {
    duration: Infinity,
    position: 'top-center'
  });
};

export const dismissNotification = (toastId) => {
  if (toastId) toast.dismiss(toastId);
};

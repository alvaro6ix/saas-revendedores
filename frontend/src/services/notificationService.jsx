import toast from 'react-hot-toast';
import { CheckCircle, AlertCircle, Info, AlertTriangle, Loader } from 'lucide-react';

const notificationStyles = {
  success: {
    bg: 'bg-zinc-900 border border-green-500/30',
    text: 'text-green-400',
    icon: CheckCircle,
    color: '#22c55e'
  },
  error: {
    bg: 'bg-zinc-900 border border-red-500/30',
    text: 'text-red-400',
    icon: AlertCircle,
    color: '#ef4444'
  },
  info: {
    bg: 'bg-zinc-900 border border-blue-500/30',
    text: 'text-blue-400',
    icon: Info,
    color: '#3b82f6'
  },
  warning: {
    bg: 'bg-zinc-900 border border-yellow-500/30',
    text: 'text-yellow-400',
    icon: AlertTriangle,
    color: '#f59e0b'
  },
  loading: {
    bg: 'bg-zinc-900 border border-gray-600/30',
    text: 'text-gray-400',
    icon: Loader,
    color: '#9ca3af'
  }
};

const Notification = ({ message, type = 'info', icon: Icon }) => {
  const style = notificationStyles[type] || notificationStyles.info;
  const IconComponent = Icon || style.icon;

  return (
    <div className={`${style.bg} ${style.text} px-5 py-3 rounded-lg shadow-2xl shadow-black/50 flex items-center gap-3 max-w-md font-sans backdrop-blur-sm`}>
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

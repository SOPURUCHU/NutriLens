import { Link, useLocation } from 'react-router-dom';

function BottomNav() {
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path) => currentPath === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 glass-morphism border-t border-primary/10 px-6 py-4 flex justify-between items-center z-50">
      <Link className={`flex flex-col items-center gap-1 ${isActive('/dashboard') ? 'text-primary' : 'text-slate-500'}`} to="/dashboard">
        <span className={`material-symbols-outlined ${isActive('/dashboard') ? 'fill-1' : ''}`}>menu_book</span>
        <span className="text-[10px] font-medium">Diary</span>
      </Link>
      <Link className={`flex flex-col items-center gap-1 ${isActive('/scan') ? 'text-primary' : 'text-slate-500'}`} to="/scan">
        <span className={`material-symbols-outlined ${isActive('/scan') ? 'fill-1' : ''}`}>center_focus_weak</span>
        <span className="text-[10px] font-medium">Scanner</span>
      </Link>
      <Link className={`flex flex-col items-center gap-1 ${isActive('/progress') ? 'text-primary' : 'text-slate-500'}`} to="/progress">
        <span className={`material-symbols-outlined ${isActive('/progress') ? 'fill-1' : ''}`}>insights</span>
        <span className="text-[10px] font-medium">Progress</span>
      </Link>
      <Link className={`flex flex-col items-center gap-1 ${isActive('/profile') ? 'text-primary' : 'text-slate-500'}`} to="/profile">
        <span className={`material-symbols-outlined ${isActive('/profile') ? 'fill-1' : ''}`}>person</span>
        <span className="text-[10px] font-medium">Profile</span>
      </Link>
    </nav>
  );
}

export default BottomNav;

import { NavLink, Outlet } from 'react-router-dom'
import './App.css'

const navLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/attendance', label: 'Attendance' },
  { to: '/employees', label: 'Employees' },
]

function App() {
  const linkClasses = ({ isActive }) => {
    const base =
      'flex-shrink-0 whitespace-nowrap px-4 py-3 rounded-xl text-base font-semibold tracking-wide transition-colors duration-200 border';
    const active = 'bg-amber-400 text-slate-900 border-amber-300 shadow-lg shadow-amber-500/30';
    const idle = 'border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white';
    return `${base} ${isActive ? active : idle}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-8">
        <header className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xl font-semibold tracking-[0.24em] text-amber-300">RAKHI V</span>
            <span className="text-sm font-bold tracking-tight">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>

          <nav className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm shadow-lg shadow-black/30">
            <div className="-mx-1 flex items-center gap-3 overflow-x-auto px-3 py-3 scrollbar-hide md:mx-0 md:overflow-visible">
              {navLinks.map((link) => (
                <NavLink key={link.to} to={link.to} className={linkClasses}>
                  {link.label}
                </NavLink>
              ))}
            </div>
          </nav>
        </header>

        <main className="mt-8">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30">
            <Outlet />
          </section>
        </main>
      </div>
    </div>
  )
}

export default App

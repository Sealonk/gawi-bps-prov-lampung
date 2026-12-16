import React from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation } from 'react-router-dom';

export const SidebarContext = React.createContext({ isCollapsed: false, onToggle: () => {} });

const hasActiveDescendant = (nodes, pathname) =>
  React.Children.toArray(nodes).some((child) => {
    if (!React.isValidElement(child)) return false;
    if (child.props.to && child.props.to === pathname) return true;
    return child.props.children ? hasActiveDescendant(child.props.children, pathname) : false;
  });

/**
 * Komponen tautan utama sidebar (mendukung mode penuh, mode mini/collapsed, dan submenu).
 */
export const SidebarLink = ({ to, icon, label, active, children }) => {
  const location = useLocation();
  const isActive = active || location.pathname === to;
  const [isOpen, setIsOpen] = React.useState(false);
  const { isCollapsed, onToggle } = React.useContext(SidebarContext);

  React.useEffect(() => {
    if (children) {
      setIsOpen(hasActiveDescendant(children, location.pathname));
    }
  }, [location.pathname, children]);

  if (children) {
    const hasActiveChild = hasActiveDescendant(children, location.pathname);

    if (isCollapsed) {
      return (
        <div className="relative group/mini flex justify-center py-0.5">
          <button
            type="button"
            onClick={onToggle}
            className={`flex items-center justify-center size-10 rounded-xl transition-all cursor-pointer ${
              hasActiveChild
                ? 'bg-primary text-white shadow-md shadow-primary/25'
                : 'text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
            title={label}
          >
            <span className="material-symbols-outlined text-xl">{icon}</span>
          </button>

          <div className="absolute left-full top-0 ml-2.5 w-56 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-2xl p-2 hidden group-hover/mini:block z-50 animate-fadeIn">
            <div className="px-3 py-1.5 border-b border-slate-800 mb-1 flex items-center justify-between">
              <span className="text-xs font-bold text-white tracking-wide">{label}</span>
              <span className="material-symbols-outlined text-sm text-primary">{icon}</span>
            </div>
            <div className="flex flex-col space-y-0.5 max-h-80 overflow-y-auto custom-scrollbar">
              {children}
            </div>
          </div>
        </div>
      );
    }

    return (
      <details
        className="group rounded-lg overflow-hidden"
        open={isOpen}
        onToggle={(e) => setIsOpen(e.currentTarget.open)}
      >
        <summary className="sidebar-link flex cursor-pointer items-center justify-between px-3 py-2.5 rounded-lg transition-colors list-none text-slate-300 hover:bg-white/10 hover:text-white">
          <div className="flex items-center gap-3">
            <span className={`material-symbols-outlined transition-colors ${hasActiveChild ? 'text-primary' : 'text-slate-400 group-hover:text-white'}`}>
              {icon}
            </span>
            <span className={`text-sm ${hasActiveChild ? 'text-white font-semibold' : 'font-medium'}`}>
              {label}
            </span>
          </div>
          <span className={`material-symbols-outlined text-lg transition-transform group-open:rotate-180 ${hasActiveChild ? 'text-primary' : 'text-slate-400 group-hover:text-white'}`}>
            expand_more
          </span>
        </summary>
        <div className="flex flex-col pl-10 pr-2 py-1 space-y-1">{children}</div>
      </details>
    );
  }

  if (isCollapsed) {
    return (
      <div className="relative group/mini flex justify-center py-0.5">
        <Link
          to={to}
          title={label}
          className={`flex items-center justify-center size-10 rounded-xl transition-all cursor-pointer ${
            isActive
              ? 'bg-primary text-white shadow-md shadow-primary/25'
              : 'text-slate-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          <span className="material-symbols-outlined text-xl">{icon}</span>
        </Link>
        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-md shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover/mini:opacity-100 transition-opacity z-50">
          {label}
        </div>
      </div>
    );
  }

  return (
    <Link
      to={to}
      className={`sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group ${
        isActive
          ? 'bg-primary text-white font-semibold shadow-md shadow-primary/25'
          : 'text-slate-300 hover:bg-white/10 hover:text-white'
      }`}
    >
      <span className={`material-symbols-outlined transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`}>
        {icon}
      </span>
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
};

export const SubLink = ({ to, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`block px-3 py-2 text-sm rounded-md transition-colors ${
        isActive
          ? 'bg-primary text-white font-semibold shadow-sm shadow-primary/25'
          : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
    >
      {label}
    </Link>
  );
};

export const NestedSubGroup = ({ label, open, children }) => (
  <details className="group/sub" open={open}>
    <summary
      className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm rounded-md transition-colors list-none ${
        open ? 'text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
    >
      <span>{label}</span>
      <span className="material-symbols-outlined text-base transition-transform group-open/sub:rotate-180">
        expand_more
      </span>
    </summary>
    <div className="flex flex-col pl-4 mt-1 border-l-2 border-slate-700/60">{children}</div>
  </details>
);

export const SectionTitle = ({ title }) => {
  const { isCollapsed } = React.useContext(SidebarContext);
  if (isCollapsed) {
    return <div className="my-2.5 mx-3 border-t border-slate-700/60" title={title} />;
  }
  return (
    <div className="mt-6 mb-2 px-3">
      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{title}</p>
    </div>
  );
};

SidebarLink.propTypes = {
  to: PropTypes.string,
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  active: PropTypes.bool,
  children: PropTypes.node
};

SubLink.propTypes = { to: PropTypes.string.isRequired, label: PropTypes.string.isRequired };
NestedSubGroup.propTypes = { label: PropTypes.string.isRequired, open: PropTypes.bool, children: PropTypes.node };
SectionTitle.propTypes = { title: PropTypes.string.isRequired };

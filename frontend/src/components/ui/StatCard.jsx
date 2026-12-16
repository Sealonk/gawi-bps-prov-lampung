import React from 'react';

const VARIANTS = {
  blue: {
    wrapper: 'bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 border-blue-500/40 text-white shadow-md shadow-blue-600/20 hover:shadow-lg hover:shadow-blue-600/30',
    title: 'text-blue-100',
    value: 'text-white',
    subValue: 'text-blue-100/90',
    iconContainer: 'bg-white/15 text-white border border-white/20 backdrop-blur-xs',
    badge: 'bg-white/20 text-white',
    footerBorder: 'border-white/15',
  },
  orange: {
    wrapper: 'bg-gradient-to-br from-amber-500 via-orange-500 to-orange-600 border-amber-400/40 text-white shadow-md shadow-orange-500/20 hover:shadow-lg hover:shadow-orange-500/30',
    title: 'text-amber-50',
    value: 'text-white',
    subValue: 'text-amber-50/90',
    iconContainer: 'bg-white/15 text-white border border-white/20 backdrop-blur-xs',
    badge: 'bg-white/20 text-white',
    footerBorder: 'border-white/15',
  },
  emerald: {
    wrapper: 'bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 border-emerald-500/40 text-white shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30',
    title: 'text-emerald-100',
    value: 'text-white',
    subValue: 'text-emerald-100/90',
    iconContainer: 'bg-white/15 text-white border border-white/20 backdrop-blur-xs',
    badge: 'bg-white/20 text-white',
    footerBorder: 'border-white/15',
  },
  purple: {
    wrapper: 'bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-700 border-purple-500/40 text-white shadow-md shadow-purple-600/20 hover:shadow-lg hover:shadow-purple-600/30',
    title: 'text-purple-100',
    value: 'text-white',
    subValue: 'text-purple-100/90',
    iconContainer: 'bg-white/15 text-white border border-white/20 backdrop-blur-xs',
    badge: 'bg-white/20 text-white',
    footerBorder: 'border-white/15',
  },
  default: {
    wrapper: 'bg-surface-light dark:bg-surface-dark border-border-light dark:border-border-dark hover:border-gray-300 dark:hover:border-gray-600',
    title: 'text-text-muted',
    value: 'text-text-main dark:text-white',
    subValue: 'text-gray-500 dark:text-gray-400',
    iconContainer: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300',
    badge: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    footerBorder: 'border-black/5 dark:border-white/5',
  }
};

const formatDisplayValue = (val) => {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val.toLocaleString('id-ID');
  }
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
    return Number(val.trim()).toLocaleString('id-ID');
  }
  return val;
};

const StatCard = ({ 
  title, 
  value, 
  subValue,
  footer, 
  icon, 
  iconBgClass, 
  iconColorClass, 
  variant = 'default',
  badge,
  className = ''
}) => {
  const currentVariant = VARIANTS[variant] || VARIANTS.default;
  const formattedValue = formatDisplayValue(value);

  return (
    <div 
      className={`relative p-5 rounded-2xl border shadow-xs transition-all duration-200 hover:shadow-md hover:scale-[1.01] overflow-hidden flex flex-col justify-between ${currentVariant.wrapper} ${className}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className={`text-xs font-bold uppercase tracking-wider truncate ${currentVariant.title}`}>
                {title}
              </p>
              {badge && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${currentVariant.badge}`}>
                  {badge}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <h3 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${currentVariant.value}`}>
                {formattedValue}
              </h3>
              {subValue && (
                <span className={`text-xs font-semibold ${currentVariant.subValue}`}>
                  {subValue}
                </span>
              )}
            </div>
          </div>

          <div className={`p-3 rounded-xl shrink-0 transition-transform hover:scale-105 shadow-2xs ${iconBgClass || currentVariant.iconContainer} ${iconColorClass || ''}`}>
            {typeof icon === 'string' ? (
              <span className="material-symbols-outlined">{icon}</span>
            ) : (
              icon
            )}
          </div>
        </div>
      </div>

      {footer && (
        <div className={`pt-2 border-t text-xs font-medium ${currentVariant.footerBorder}`}>
          {footer}
        </div>
      )}
    </div>
  );
};

export default StatCard;

import React from 'react';
import { Link } from 'react-router-dom';

const Breadcrumb = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className="flex">
      <ol className="inline-flex items-center space-x-1 md:space-x-3">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          
          return (
            <li key={index} className="inline-flex items-center">
              {index > 0 && (
                <span className="material-symbols-outlined text-gray-400 text-sm mx-1">chevron_right</span>
              )}
              
              {isLast ? (
                <span className="ml-1 text-sm font-medium text-primary md:ml-2">
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.to}
                  className="inline-flex items-center text-sm font-medium text-text-muted hover:text-primary"
                >
                  {index === 0 && item.icon && (
                    <span className="material-symbols-outlined text-[18px] mr-1">{item.icon}</span>
                  )}
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;

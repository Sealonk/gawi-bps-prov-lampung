import React from 'react';
import PropTypes from 'prop-types';

/**
 * RichContentView Component
 * Render formatted Slate/JSON or text content safely
 */
export const RichContentView = ({ content }) => {
    if (!content) return null;
    try {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
            return (
                <div className="space-y-3 text-gray-800 dark:text-gray-200 text-sm sm:text-base leading-relaxed">
                    {parsed.map((node, i) => {
                        const children = (node.children || []).map((c, ci) => {
                            let text = c.text || '';
                            if (c.bold) text = <strong key={ci} className="font-bold">{text}</strong>;
                            if (c.italic) text = <em key={ci} className="italic">{text}</em>;
                            if (c.underline) text = <u key={ci} className="underline">{text}</u>;
                            return text;
                        });
                        if (node.type === 'heading-one') return <h2 key={i} className="text-xl font-bold text-gray-900 dark:text-white mt-2">{children}</h2>;
                        if (node.type === 'heading-two') return <h3 key={i} className="text-lg font-bold text-gray-900 dark:text-white mt-2">{children}</h3>;
                        if (node.type === 'bulleted-list') return <ul key={i} className="list-disc pl-5 space-y-1">{children}</ul>;
                        if (node.type === 'numbered-list') return <ol key={i} className="list-decimal pl-5 space-y-1">{children}</ol>;
                        if (node.type === 'list-item') return <li key={i}>{children}</li>;
                        return <p key={i} className="leading-relaxed">{children}</p>;
                    })}
                </div>
            );
        }
    } catch {
        // Fallback for plain text
    }
    return (
        <p className="whitespace-pre-wrap leading-relaxed text-gray-800 dark:text-gray-200 text-sm sm:text-base">
            {content}
        </p>
    );
};

RichContentView.propTypes = {
    content: PropTypes.string
};

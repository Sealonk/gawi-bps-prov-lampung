import React, { useCallback, useMemo, useRef, useEffect } from 'react';
import { createEditor, Transforms, Editor, Text, Element as SlateElement } from 'slate';
import { Slate, Editable, withReact, useSlate } from 'slate-react';
import { 
  Bold, Italic, Underline, List, ListOrdered, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify
} from 'lucide-react';

const escapeHtml = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

export const isEditorEmpty = (nodes) => {
  if (!nodes || nodes.length === 0) return true;
  return nodes.every(node => {
    if (node.type === 'paragraph') {
      return !node.children || node.children.length === 0 || 
        (node.children.length === 1 && !node.children[0].text);
    }
    return false;
  });
};

const serializeNode = (node) => {
  if (Text.isText(node)) {
    let string = escapeHtml(node.text);
    if (node.bold) string = `<strong>${string}</strong>`;
    if (node.italic) string = `<em>${string}</em>`;
    if (node.underline) string = `<u>${string}</u>`;
    if (node.code) string = `<code>${string}</code>`;
    return string;
  }

  const children = (node.children || []).map(n => serializeNode(n)).join('');
  const alignStyle = node.align ? ` style="text-align: ${node.align};"` : '';

  switch (node.type) {
    case 'block-quote':
      return `<blockquote${alignStyle}>${children}</blockquote>`;
    case 'bulleted-list':
      return `<ul${alignStyle}>${children}</ul>`;
    case 'numbered-list':
      return `<ol${alignStyle}>${children}</ol>`;
    case 'list-item':
      return `<li${alignStyle}>${children}</li>`;
    case 'link':
      return `<a href="${escapeHtml(node.url || '')}" target="_blank" rel="noopener noreferrer">${children}</a>`;
    default:
      return `<p${alignStyle}>${children}</p>`;
  }
};

export const serializeHtml = (nodes) => {
  if (!Array.isArray(nodes)) return '';
  if (isEditorEmpty(nodes)) return '';
  return nodes.map(node => serializeNode(node)).join('');
};

const deserializeDomNode = (el) => {
  if (el.nodeType === Node.TEXT_NODE) {
    return el.textContent ? { text: el.textContent } : null;
  }
  if (el.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const nodeName = el.nodeName.toLowerCase();
  let children = [];
  for (const child of el.childNodes) {
    const res = deserializeDomNode(child);
    if (res) {
      if (Array.isArray(res)) children.push(...res);
      else children.push(res);
    }
  }
  if (children.length === 0) {
    children = [{ text: '' }];
  }

  const makeTextChildren = (childrenArr) => {
    const textChildren = childrenArr.map(c => {
      if (c.text !== undefined || c.type === 'link') return c;
      if (c.children && Array.isArray(c.children)) return c.children[0] || { text: '' };
      return { text: '' };
    });
    return textChildren.length > 0 ? textChildren : [{ text: '' }];
  };

  const align = el.style?.textAlign;

  switch (nodeName) {
    case 'strong':
    case 'b':
      return children.map(c => (c.text !== undefined ? { ...c, bold: true } : c));
    case 'em':
    case 'i':
      return children.map(c => (c.text !== undefined ? { ...c, italic: true } : c));
    case 'u':
      return children.map(c => (c.text !== undefined ? { ...c, underline: true } : c));
    case 'code':
      return children.map(c => (c.text !== undefined ? { ...c, code: true } : c));
    case 'p':
      return { type: 'paragraph', ...(align ? { align } : {}), children: makeTextChildren(children) };
    case 'blockquote':
      return { type: 'block-quote', ...(align ? { align } : {}), children: makeTextChildren(children) };
    case 'ul':
      return {
        type: 'bulleted-list',
        ...(align ? { align } : {}),
        children: children.map(c => (c.type === 'list-item' ? c : { type: 'list-item', children: makeTextChildren([c]) }))
      };
    case 'ol':
      return {
        type: 'numbered-list',
        ...(align ? { align } : {}),
        children: children.map(c => (c.type === 'list-item' ? c : { type: 'list-item', children: makeTextChildren([c]) }))
      };
    case 'li':
      return { type: 'list-item', ...(align ? { align } : {}), children: makeTextChildren(children) };
    case 'a':
      return { type: 'link', url: el.getAttribute('href') || '', children: makeTextChildren(children) };
    case 'br':
      return { text: '\n' };
    case 'div':
      return { type: 'paragraph', ...(align ? { align } : {}), children: makeTextChildren(children) };
    default:
      return children;
  }
};

const deserializeDomNodes = (childNodes) => {
  const nodes = [];
  for (const node of childNodes) {
    const deserialized = deserializeDomNode(node);
    if (deserialized) {
      if (Array.isArray(deserialized)) {
        nodes.push(...deserialized);
      } else {
        nodes.push(deserialized);
      }
    }
  }

  const normalized = [];
  let inlineBuffer = [];

  const flushBuffer = () => {
    if (inlineBuffer.length > 0) {
      normalized.push({
        type: 'paragraph',
        children: inlineBuffer
      });
      inlineBuffer = [];
    }
  };

  for (const item of nodes) {
    if (item.type && ['paragraph', 'block-quote', 'bulleted-list', 'numbered-list'].includes(item.type)) {
      flushBuffer();
      normalized.push(item);
    } else if (item.type === 'list-item') {
      flushBuffer();
      normalized.push({
        type: 'bulleted-list',
        children: [item]
      });
    } else {
      if (item.text !== undefined || item.type === 'link') {
        inlineBuffer.push(item);
      }
    }
  }
  flushBuffer();

  return normalized.length > 0 ? normalized : [{ type: 'paragraph', children: [{ text: '' }] }];
};

export const deserializeHtml = (html) => {
  if (!html || typeof html !== 'string') {
    return [{ type: 'paragraph', children: [{ text: '' }] }];
  }

  const trimmed = html.trim();
  if (!trimmed) {
    return [{ type: 'paragraph', children: [{ text: '' }] }];
  }

  // Handle Slate JSON string fallback
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].children) {
        return parsed;
      }
    } catch {
      // not JSON
    }
  }

  // In browser environment
  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    if (!/<[a-z][\s\S]*>/i.test(trimmed)) {
      const lines = trimmed.split(/\r?\n/);
      return lines.map(line => ({
        type: 'paragraph',
        children: [{ text: line }]
      }));
    }

    try {
      const doc = new DOMParser().parseFromString(trimmed, 'text/html');
      const nodes = deserializeDomNodes(doc.body.childNodes);
      if (nodes.length > 0) {
        return nodes;
      }
    } catch (e) {
      console.warn('Failed to parse HTML for Slate:', e);
    }
  }

  return [{ type: 'paragraph', children: [{ text: trimmed }] }];
};

const ToolbarButton = ({ icon: Icon, active, onToggle, title }) => (
  <button
    type="button"
    title={title}
    onMouseDown={(event) => {
      event.preventDefault();
      onToggle();
    }}
    className={`p-1.5 rounded transition-colors cursor-pointer ${
      active 
        ? 'bg-primary/10 text-primary dark:bg-primary/25 dark:text-primary-light font-semibold' 
        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
    }`}
  >
    <Icon size={16} />
  </button>
);

const TEXT_ALIGN_TYPES = ['left', 'center', 'right', 'justify'];
const LIST_TYPES = ['numbered-list', 'bulleted-list'];

const isBlockActive = (editor, format, blockType = 'type') => {
  const { selection } = editor;
  if (!selection) return false;

  const [match] = Array.from(
    Editor.nodes(editor, {
      at: Editor.unhangRange(editor, selection),
      match: n => !Editor.isEditor(n) && SlateElement.isElement(n) && n[blockType] === format,
    })
  );

  return !!match;
};

const isMarkActive = (editor, format) => {
  const marks = Editor.marks(editor);
  return marks ? marks[format] === true : false;
};

const toggleBlock = (editor, format) => {
  const isActive = isBlockActive(editor, format, TEXT_ALIGN_TYPES.includes(format) ? 'align' : 'type');
  const isList = LIST_TYPES.includes(format);

  Transforms.unwrapNodes(editor, {
    match: n =>
      !Editor.isEditor(n) &&
      SlateElement.isElement(n) &&
      LIST_TYPES.includes(n.type) &&
      !TEXT_ALIGN_TYPES.includes(format),
    split: true,
  });

  let newProperties;
  if (TEXT_ALIGN_TYPES.includes(format)) {
    newProperties = {
      align: isActive ? undefined : format,
    };
  } else {
    newProperties = {
      type: isActive ? 'paragraph' : isList ? 'list-item' : format,
    };
  }
  
  Transforms.setNodes(editor, newProperties);

  if (!isActive && isList) {
    const block = { type: format, children: [] };
    Transforms.wrapNodes(editor, block);
  }
};

const toggleMark = (editor, format) => {
  const isActive = isMarkActive(editor, format);
  if (isActive) {
    Editor.removeMark(editor, format);
  } else {
    Editor.addMark(editor, format, true);
  }
};

const BlockButton = ({ format, icon, title }) => {
  const editor = useSlate();
  const isActive = isBlockActive(editor, format, TEXT_ALIGN_TYPES.includes(format) ? 'align' : 'type');
  
  return (
    <ToolbarButton
      icon={icon}
      title={title}
      active={isActive}
      onToggle={() => toggleBlock(editor, format)}
    />
  );
};

const MarkButton = ({ format, icon, title }) => {
  const editor = useSlate();
  const isActive = isMarkActive(editor, format);

  return (
    <ToolbarButton
      icon={icon}
      title={title}
      active={isActive}
      onToggle={() => toggleMark(editor, format)}
    />
  );
};

const Element = ({ attributes, children, element }) => {
  const style = { textAlign: element.align };
  switch (element.type) {
    case 'block-quote':
      return <blockquote style={style} className="border-l-4 border-gray-300 dark:border-gray-600 pl-4 italic my-2" {...attributes}>{children}</blockquote>;
    case 'bulleted-list':
      return <ul style={style} className="list-disc pl-5 my-1" {...attributes}>{children}</ul>;
    case 'numbered-list':
      return <ol style={style} className="list-decimal pl-5 my-1" {...attributes}>{children}</ol>;
    case 'list-item':
      return <li style={style} className="my-0.5" {...attributes}>{children}</li>;
    case 'link':
      return (
        <a {...attributes} href={element.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800">
          {children}
        </a>
      );
    default:
      return <p style={style} className="my-1" {...attributes}>{children}</p>;
  }
};

const Leaf = ({ attributes, children, leaf }) => {
  if (leaf.bold) {
    children = <strong>{children}</strong>;
  }
  if (leaf.code) {
    children = <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded text-xs">{children}</code>;
  }
  if (leaf.italic) {
    children = <em>{children}</em>;
  }
  if (leaf.underline) {
    children = <u>{children}</u>;
  }
  return <span {...attributes}>{children}</span>;
};

const RichTextEditor = ({ 
  value, 
  onChange, 
  placeholder, 
  label, 
  required, 
  error,
  minHeight = '140px',
  className = ''
}) => {
  const editor = useMemo(() => withReact(createEditor()), []);
  const lastHtmlRef = useRef(value || '');

  // Synchronize when value changes externally (e.g., reset, modal reopen)
  useEffect(() => {
    const incoming = value || '';
    if (incoming !== lastHtmlRef.current) {
      lastHtmlRef.current = incoming;
      const parsed = deserializeHtml(incoming);
      editor.children = parsed;
      editor.selection = null;
      editor.onChange();
    }
  }, [value, editor]);

  const renderElement = useCallback(props => <Element {...props} />, []);
  const renderLeaf = useCallback(props => <Leaf {...props} />, []);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-300 dark:border-gray-600 overflow-hidden focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent transition-all shadow-xs">
        <Slate 
          editor={editor} 
          initialValue={deserializeHtml(value || '')}
          onChange={newValue => {
            const isAstChange = editor.operations.some(op => 'set_selection' !== op.type);
            if (isAstChange) {
              const html = isEditorEmpty(newValue) ? '' : serializeHtml(newValue);
              lastHtmlRef.current = html;
              if (onChange) onChange(html);
            }
          }}
        >
          <div className="flex flex-wrap items-center gap-1 p-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80">
            <MarkButton format="bold" icon={Bold} title="Tebal (Ctrl+B)" />
            <MarkButton format="italic" icon={Italic} title="Miring (Ctrl+I)" />
            <MarkButton format="underline" icon={Underline} title="Garis Bawah (Ctrl+U)" />
            
            <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />
            
            <BlockButton format="bulleted-list" icon={List} title="Daftar Poin" />
            <BlockButton format="numbered-list" icon={ListOrdered} title="Daftar Nomor" />
            
            <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />
            
            <BlockButton format="left" icon={AlignLeft} title="Rata Kiri" />
            <BlockButton format="center" icon={AlignCenter} title="Rata Tengah" />
            <BlockButton format="right" icon={AlignRight} title="Rata Kanan" />
            <BlockButton format="justify" icon={AlignJustify} title="Rata Kanan-Kiri" />
          </div>
          
          <div className="p-3">
            <Editable
              renderElement={renderElement}
              renderLeaf={renderLeaf}
              placeholder={placeholder || "Mulai mengetik..."}
              className="outline-none text-sm text-gray-900 dark:text-gray-100 max-w-none"
              style={{ minHeight }}
            />
          </div>
        </Slate>
      </div>
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
};

export const RichTextContent = ({ content, className = '' }) => {
  if (!content) return <span className="text-gray-400 italic">—</span>;

  let text = String(content).trim();
  if (!text) return <span className="text-gray-400 italic">—</span>;

  // Check if it's Slate JSON
  let htmlToRender = text;
  if (text.startsWith('[') && text.endsWith(']')) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].children) {
        htmlToRender = serializeHtml(parsed);
      }
    } catch {
      // not JSON
    }
  }

  // If HTML entities are encoded (e.g. &lt;p&gt; or &amp;lt;p&gt;), decode them
  if (typeof DOMParser !== 'undefined') {
    let loops = 0;
    while (/(&lt;|&amp;[a-z0-9#]+;)/i.test(htmlToRender) && loops < 3) {
      try {
        const doc = new DOMParser().parseFromString(htmlToRender, 'text/html');
        const decoded = doc.body.textContent;
        if (!decoded || decoded === htmlToRender) break;
        htmlToRender = decoded;
        loops++;
      } catch {
        break;
      }
    }
  }

  const hasHtml = /<[a-z][\s\S]*>/i.test(htmlToRender);

  if (!hasHtml) {
    return (
      <div className={`whitespace-pre-wrap break-words leading-relaxed text-sm text-gray-900 dark:text-gray-100 ${className}`}>
        {htmlToRender}
      </div>
    );
  }

  return (
    <div
      className={`prose prose-sm dark:prose-invert max-w-none text-sm break-words leading-relaxed text-gray-900 dark:text-gray-100
        [&_p]:my-1 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0
        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1
        [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1
        [&_li]:my-0.5
        [&_strong]:font-semibold
        [&_em]:italic
        [&_u]:underline
        [&_code]:bg-gray-100 [&_code]:dark:bg-gray-700 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded
        [&_blockquote]:border-l-4 [&_blockquote]:border-gray-300 [&_blockquote]:dark:border-gray-600 [&_blockquote]:pl-3 [&_blockquote]:italic
        ${className}`}
      dangerouslySetInnerHTML={{ __html: htmlToRender }}
    />
  );
};

export default RichTextEditor;

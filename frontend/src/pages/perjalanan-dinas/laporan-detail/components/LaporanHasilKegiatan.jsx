import React from 'react';
import PropTypes from 'prop-types';

/**
 * Merender konten rich text (Slate JSON string) menjadi elemen React yang terformat.
 */
const renderRichSummary = (value) => {
  if (!value) return '-';
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    return value;
  }
  const nodes = Array.isArray(parsed) ? parsed : [parsed];

  const renderNode = (node, index) => {
    if (!node) return null;

    if (typeof node.text === 'string') {
      let content = node.text;
      if (!content.trim()) return null;
      if (node.bold) content = <strong>{content}</strong>;
      if (node.italic) content = <em>{content}</em>;
      if (node.underline) content = <u>{content}</u>;
      return <span key={index}>{content}</span>;
    }

    const children = Array.isArray(node.children)
      ? node.children.map((child, idx) => renderNode(child, idx))
      : null;

    if (node.type === 'bulleted-list') {
      return <ul key={index} className="list-disc pl-5 space-y-1">{children}</ul>;
    }
    if (node.type === 'numbered-list') {
      return <ol key={index} className="list-decimal pl-5 space-y-1">{children}</ol>;
    }
    if (node.type === 'list-item') {
      return <li key={index}>{children}</li>;
    }
    return <p key={index} className="mb-1">{children}</p>;
  };

  const rendered = nodes.map((node, index) => renderNode(node, index)).filter(Boolean);
  if (!rendered.length) return '-';
  return <div className="space-y-1">{rendered}</div>;
};

/**
 * Komponen sub-tampilan Uraian Hasil Kegiatan dan Pejabat yang Dikunjungi
 */
const LaporanHasilKegiatan = ({ agenda, pejabatList }) => {
  return (
    <>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Uraian Hasil Kegiatan
        </h3>
        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          <div className="px-4 py-3 text-sm text-gray-900 dark:text-white">
            {renderRichSummary(agenda)}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Daftar Pejabat yang Dikunjungi
        </h3>
        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          {pejabatList.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">
              Belum ada pejabat yang diisi.
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
                <tr>
                  <th className="w-12 px-4 py-2 text-left font-semibold">No</th>
                  <th className="px-4 py-2 text-left font-semibold">Nama Pejabat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {pejabatList.map((item, index) => (
                  <tr key={`${item}-${index}`}>
                    <td className="px-4 py-2 text-sm text-gray-500">{`${index + 1}.`}</td>
                    <td className="px-4 py-2 text-gray-900 dark:text-white">{item}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
};

LaporanHasilKegiatan.propTypes = {
  agenda: PropTypes.string,
  pejabatList: PropTypes.array.isRequired
};

export default LaporanHasilKegiatan;

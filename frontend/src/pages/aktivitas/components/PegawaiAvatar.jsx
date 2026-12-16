import React, { useEffect, useState } from 'react';

const getInitials = (nama = '') =>
    nama
        .replace(/,.*$/, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join('');

/**
 * Avatar foto pegawai dari Wawai dengan fallback ke inisial nama jika gagal dimuat.
 */
const PegawaiAvatar = ({ src, nama, className = '', fallbackClass = '' }) => {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (src && !failed) {
        return (
            <img
                src={src}
                alt={nama}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setFailed(true)}
                className={`shrink-0 bg-gray-100 object-cover object-top ${className}`}
            />
        );
    }

    return (
        <span className={`flex shrink-0 items-center justify-center font-bold ${className} ${fallbackClass}`}>
            {getInitials(nama)}
        </span>
    );
};

export default PegawaiAvatar;

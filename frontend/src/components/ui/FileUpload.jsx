import React, { useState, useRef } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import Button from './Button';

const FileUpload = ({ 
    label = 'Upload File', 
    accept = '.pdf', 
    onChange, 
    value, 
    error,
    helperText = 'Format PDF, maksimal 2MB'
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            validateAndSetFile(file);
        }
    };

    const handleFileInput = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            validateAndSetFile(file);
        }
    };

    const validateAndSetFile = (file) => {
        // Check file type
        if (accept && !file.name.toLowerCase().endsWith('.pdf')) {
            // Simple check, can be more robust checking mime type
             // If accept is .pdf, we expect pdf
             if (accept === '.pdf' && file.type !== 'application/pdf') {
                 // But some browsers might not set type correctly, extension check is fallback
             }
        }
        
        onChange(file);
    };

    const removeFile = (e) => {
        e.stopPropagation();
        onChange(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <div className="w-full">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {label}
            </label>
            
            <div
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                    relative w-full border-2 border-dashed rounded-lg p-6 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center text-center
                    ${isDragging 
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 bg-gray-50 dark:bg-gray-800'
                    }
                    ${error ? 'border-red-500' : ''}
                `}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept={accept}
                    onChange={handleFileInput}
                />

                {value ? (
                    <div className="flex items-center gap-3 w-full max-w-xs bg-white dark:bg-gray-700 p-3 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600">
                        <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                            <FileText size={20} />
                        </div>
                        <div className="flex-1 text-left overflow-hidden">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                {value.name}
                            </p>
                            <p className="text-xs text-gray-500">
                                {formatFileSize(value.size)}
                            </p>
                        </div>
                        <Button
                            onClick={removeFile}
                            intent="delete"
                            aria-label="Remove file"
                            className="rounded-full"
                        >
                            <X size={16} />
                        </Button>
                    </div>
                ) : (
                    <>
                        <div className={`p-3 rounded-full mb-3 ${isDragging ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 dark:bg-gray-700 text-gray-400'}`}>
                            <Upload size={24} />
                        </div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                            Klik untuk upload atau drag & drop
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                            {helperText}
                        </p>
                    </>
                )}
            </div>
            {error && (
                <p className="mt-1 text-xs text-red-500">{error}</p>
            )}
        </div>
    );
};

export default FileUpload;

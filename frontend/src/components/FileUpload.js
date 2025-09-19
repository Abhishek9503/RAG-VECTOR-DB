import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, File, X, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { documentAPI } from '../services/api';
import toast from 'react-hot-toast';

const FileUpload = ({ onUploadComplete }) => {
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const onDrop = useCallback(async (acceptedFiles) => {
        const file = acceptedFiles[0];
        if (!file) return;

        // Validate file type
        if (file.type !== 'application/pdf') {
            toast.error('Only PDF files are allowed');
            return;
        }

        // Validate file size (10MB limit)
        if (file.size > 10 * 1024 * 1024) {
            toast.error('File size must be less than 10MB');
            return;
        }

        setUploading(true);
        setUploadProgress(0);

        try {
            const response = await documentAPI.upload(file, (progress) => {
                setUploadProgress(progress);
            });

            toast.success('Document uploaded successfully!');
            onUploadComplete?.(response.data);
        } catch (error) {
            console.error('Upload error:', error);
            toast.error(
                error.response?.data?.error || 'Failed to upload document'
            );
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    }, [onUploadComplete]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf']
        },
        multiple: false,
        disabled: uploading
    });

    return (
        <div className="w-full max-w-md mx-auto">
            <div
                {...getRootProps()}
                className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
          transition-all duration-300 file-upload-hover
          ${isDragActive
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-300 hover:border-primary-400'
                    }
          ${uploading ? 'cursor-not-allowed opacity-50' : ''}
        `}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center space-y-4">
                    {uploading ? (
                        <Loader className="w-12 h-12 text-primary-500 animate-spin" />
                    ) : (
                        <Upload className="w-12 h-12 text-gray-400" />
                    )}

                    <div>
                        {uploading ? (
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-gray-700">
                                    Uploading... {uploadProgress}%
                                </p>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${uploadProgress}%` }}
                                    ></div>
                                </div>
                            </div>
                        ) : isDragActive ? (
                            <p className="text-sm font-medium text-primary-600">
                                Drop your PDF here...
                            </p>
                        ) : (
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-gray-700">
                                    Drop your PDF here, or click to browse
                                </p>
                                <p className="text-xs text-gray-500">
                                    Maximum file size: 10MB
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const DocumentCard = ({ document, onDelete }) => {
    const [deleting, setDeleting] = useState(false);

    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete this document?')) {
            return;
        }

        setDeleting(true);
        try {
            await documentAPI.delete(document.id);
            toast.success('Document deleted successfully');
            onDelete?.(document.id);
        } catch (error) {
            toast.error('Failed to delete document');
        } finally {
            setDeleting(false);
        }
    };

    const getStatusIcon = () => {
        if (document.processed) {
            return <CheckCircle className="w-5 h-5 text-green-500" />;
        } else {
            return <Loader className="w-5 h-5 text-yellow-500 animate-spin" />;
        }
    };

    const getStatusText = () => {
        if (document.processed) {
            return `Ready (${document.total_chunks} chunks)`;
        } else {
            return 'Processing...';
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-4 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                    <File className="w-8 h-8 text-red-500 flex-shrink-0 mt-1" />
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                            {document.original_name}
                        </h3>
                        <div className="flex items-center space-x-2 mt-1">
                            {getStatusIcon()}
                            <span className="text-xs text-gray-600">
                                {getStatusText()}
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            {(document.file_size / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <p className="text-xs text-gray-500">
                            {new Date(document.uploaded_at).toLocaleDateString()}
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                >
                    {deleting ? (
                        <Loader className="w-4 h-4 animate-spin" />
                    ) : (
                        <X className="w-4 h-4" />
                    )}
                </button>
            </div>
        </div>
    );
};

export { FileUpload, DocumentCard };
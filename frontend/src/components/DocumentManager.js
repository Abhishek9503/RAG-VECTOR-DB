import React, { useState, useEffect } from 'react';
import { FileText, Trash2, Calendar, FileIcon } from 'lucide-react';
import { documentAPI } from '../services/api';
import toast from 'react-hot-toast';

const DocumentManager = ({ onDocumentSelect, selectedDocumentId }) => {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDocuments();
    }, []);

    const loadDocuments = async () => {
        try {
            setLoading(true);
            const response = await documentAPI.getAll();
            if (response.data.success) {
                setDocuments(response.data.documents);
            }
        } catch (error) {
            console.error('Error loading documents:', error);
            toast.error('Failed to load documents');
        } finally {
            setLoading(false);
        }
    };

    const deleteDocument = async (documentId) => {
        if (!window.confirm('Are you sure you want to delete this document?')) {
            return;
        }

        try {
            const response = await documentAPI.delete(documentId);
            if (response.data.success) {
                setDocuments(prev => prev.filter(doc => doc.id !== documentId));
                toast.success('Document deleted successfully');

                // If the deleted document was selected, clear selection
                if (selectedDocumentId === documentId) {
                    onDocumentSelect(null);
                }
            }
        } catch (error) {
            console.error('Error deleting document:', error);
            toast.error('Failed to delete document');
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow-lg p-6">
                <h2 className="text-lg font-semibold mb-4">Document Library</h2>
                <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="animate-pulse">
                            <div className="flex items-center space-x-3 p-3 border rounded-lg">
                                <div className="w-8 h-8 bg-gray-200 rounded"></div>
                                <div className="flex-1">
                                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Document Library</h2>
                <span className="text-sm text-gray-500">
                    {documents.length} document{documents.length !== 1 ? 's' : ''}
                </span>
            </div>

            {documents.length === 0 ? (
                <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-2">No documents uploaded yet</p>
                    <p className="text-sm text-gray-400">Upload your first document to get started</p>
                </div>
            ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {documents.map((doc) => (
                        <div
                            key={doc.id}
                            className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors hover:bg-gray-50 ${selectedDocumentId === doc.id ? 'bg-primary-50 border-primary-200' : 'border-gray-200'
                                }`}
                            onClick={() => onDocumentSelect(doc.id)}
                        >
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                                <div className="flex-shrink-0">
                                    <FileIcon className="w-8 h-8 text-blue-500" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h3 className="font-medium text-gray-900 truncate">
                                        {doc.original_name}
                                    </h3>

                                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                                        <span className="flex items-center">
                                            <Calendar className="w-3 h-3 mr-1" />
                                            {formatDate(doc.upload_date)}
                                        </span>
                                        <span>{formatFileSize(doc.file_size)}</span>
                                        <span>{doc.chunk_count} chunks</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center space-x-2">
                                {selectedDocumentId === doc.id && (
                                    <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded-full">
                                        Selected
                                    </span>
                                )}

                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteDocument(doc.id);
                                    }}
                                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                                    title="Delete document"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DocumentManager;
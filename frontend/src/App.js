import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { FileUpload } from './components/FileUpload';
import DocumentManager from './components/DocumentManager';
import ChatInterface from './components/ChatInterface';
import { chatAPI } from './services/api';
import { MessageCircle, FileText, Upload } from 'lucide-react';

function App() {
    const [activeTab, setActiveTab] = useState('chat');
    const [currentSessionId, setCurrentSessionId] = useState(null);
    const [selectedDocumentId, setSelectedDocumentId] = useState(null);

    // Initialize chat session on component mount
    useEffect(() => {
        initializeChatSession();
    }, []);

    const initializeChatSession = async () => {
        try {
            const response = await chatAPI.createSession();
            if (response.data.success) {
                setCurrentSessionId(response.data.sessionId);
            }
        } catch (error) {
            console.error('Error creating chat session:', error);
        }
    };

    const handleDocumentUpload = () => {
        // Refresh document manager when a new document is uploaded
        // This will be handled by the DocumentManager component
        setActiveTab('documents');
    };

    const handleDocumentSelect = (documentId) => {
        setSelectedDocumentId(documentId);
        if (documentId) {
            setActiveTab('chat'); // Switch to chat when a document is selected
        }
    };

    const TabButton = ({ id, label, icon: Icon, isActive, onClick }) => (
        <button
            onClick={() => onClick(id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${isActive
                ? 'bg-primary-500 text-white'
                : 'text-gray-600 hover:bg-gray-100'
                }`}
        >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
        </button>
    );

    return (
        <div className="min-h-screen bg-gray-50">
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: '#363636',
                        color: '#fff',
                    },
                    success: {
                        duration: 3000,
                        iconTheme: {
                            primary: '#4ade80',
                            secondary: '#fff',
                        },
                    },
                    error: {
                        duration: 5000,
                        iconTheme: {
                            primary: '#ef4444',
                            secondary: '#fff',
                        },
                    },
                }}
            />

            {/* Header */}
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center space-x-3">
                            <div className="flex items-center justify-center w-8 h-8 bg-primary-500 rounded-lg">
                                <MessageCircle className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">RAG Chatbot</h1>
                                <p className="text-sm text-gray-500">Document-based Q&A System</p>
                            </div>
                        </div>

                        {/* Status Indicator */}
                        <div className="flex items-center space-x-4">
                            {selectedDocumentId && (
                                <div className="flex items-center space-x-2 text-sm text-green-600">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    <span>Document loaded</span>
                                </div>
                            )}

                            {currentSessionId && (
                                <div className="flex items-center space-x-2 text-sm text-blue-600">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                    <span>Chat active</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Navigation Tabs */}
                <div className="flex space-x-2 mb-6">
                    <TabButton
                        id="chat"
                        label="Chat"
                        icon={MessageCircle}
                        isActive={activeTab === 'chat'}
                        onClick={setActiveTab}
                    />
                    <TabButton
                        id="documents"
                        label="Documents"
                        icon={FileText}
                        isActive={activeTab === 'documents'}
                        onClick={setActiveTab}
                    />
                    <TabButton
                        id="upload"
                        label="Upload"
                        icon={Upload}
                        isActive={activeTab === 'upload'}
                        onClick={setActiveTab}
                    />
                </div>

                {/* Tab Content */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Panel - Always show document manager in smaller view */}
                    <div className="lg:col-span-1">
                        <DocumentManager
                            onDocumentSelect={handleDocumentSelect}
                            selectedDocumentId={selectedDocumentId}
                        />
                    </div>

                    {/* Right Panel - Tab Content */}
                    <div className="lg:col-span-2">
                        {activeTab === 'chat' && (
                            <div className="h-[calc(100vh-200px)]">
                                <ChatInterface sessionId={currentSessionId} />
                            </div>
                        )}

                        {activeTab === 'documents' && (
                            <div className="bg-white rounded-lg shadow-lg p-6">
                                <h2 className="text-lg font-semibold mb-4">Document Management</h2>
                                <p className="text-gray-600 mb-4">
                                    Manage your uploaded documents. Select a document from the left panel to start chatting about its content.
                                </p>

                                {selectedDocumentId ? (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                        <p className="text-green-700">
                                            ✓ Document selected! You can now ask questions about its content in the Chat tab.
                                        </p>
                                        <button
                                            onClick={() => setActiveTab('chat')}
                                            className="mt-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                        >
                                            Go to Chat
                                        </button>
                                    </div>
                                ) : (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                        <p className="text-yellow-700">
                                            Select a document from the left panel to start chatting.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'upload' && (
                            <div className="bg-white rounded-lg shadow-lg p-6">
                                <h2 className="text-lg font-semibold mb-4">Upload Document</h2>
                                <FileUpload onUploadSuccess={handleDocumentUpload} />
                            </div>
                        )}
                    </div>
                </div>

                {/* Help Section */}
                <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-blue-900 mb-3">How to use RAG Chatbot</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-blue-800">
                        <div className="flex items-start space-x-2">
                            <Upload className="w-4 h-4 mt-1 flex-shrink-0" />
                            <div>
                                <h4 className="font-medium">1. Upload Documents</h4>
                                <p>Upload PDF files that you want to ask questions about.</p>
                            </div>
                        </div>
                        <div className="flex items-start space-x-2">
                            <FileText className="w-4 h-4 mt-1 flex-shrink-0" />
                            <div>
                                <h4 className="font-medium">2. Select Document</h4>
                                <p>Choose a document from your library to enable chat.</p>
                            </div>
                        </div>
                        <div className="flex items-start space-x-2">
                            <MessageCircle className="w-4 h-4 mt-1 flex-shrink-0" />
                            <div>
                                <h4 className="font-medium">3. Ask Questions</h4>
                                <p>Chat with the AI about the content of your selected document.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default App;
import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader } from 'lucide-react';
import { chatAPI } from '../services/api';
import toast from 'react-hot-toast';

const ChatInterface = ({ sessionId }) => {
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Load chat history when sessionId changes
    useEffect(() => {
        if (sessionId) {
            loadChatHistory();
        }
    }, [sessionId]);

    const loadChatHistory = async () => {
        try {
            const response = await chatAPI.getHistory(sessionId);
            if (response.data.success) {
                setMessages(response.data.history);
            }
        } catch (error) {
            console.error('Error loading chat history:', error);
        }
    };

    const sendMessage = async () => {
        if (!inputValue.trim() || isLoading || !sessionId) return;

        const userMessage = {
            message_type: 'user',
            content: inputValue.trim(),
            created_at: new Date().toISOString()
        };

        setMessages(prev => [...prev, userMessage]);
        setInputValue('');
        setIsLoading(true);

        try {
            const response = await chatAPI.sendMessage(userMessage.content, sessionId);

            if (response.data.success) {
                const assistantMessage = {
                    message_type: 'assistant',
                    content: response.data.response,
                    created_at: new Date().toISOString(),
                    context: response.data.context
                };

                setMessages(prev => [...prev, assistantMessage]);
            }
        } catch (error) {
            console.error('Error sending message:', error);
            toast.error('Failed to send message');

            // Add error message
            const errorMessage = {
                message_type: 'assistant',
                content: 'Sorry, I encountered an error processing your message. Please try again.',
                created_at: new Date().toISOString(),
                isError: true
            };

            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const MessageBubble = ({ message }) => {
        const isUser = message.message_type === 'user';
        const isError = message.isError;

        return (
            <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 chat-message`}>
                <div className={`flex max-w-3xl ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Avatar */}
                    <div className={`flex-shrink-0 ${isUser ? 'ml-3' : 'mr-3'}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isUser ? 'bg-primary-500' : isError ? 'bg-red-500' : 'bg-gray-500'
                            }`}>
                            {isUser ? (
                                <User className="w-4 h-4 text-white" />
                            ) : (
                                <Bot className="w-4 h-4 text-white" />
                            )}
                        </div>
                    </div>

                    {/* Message Content */}
                    <div className={`px-4 py-2 rounded-lg ${isUser
                        ? 'bg-primary-500 text-white'
                        : isError
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>

                        <div className="text-xs opacity-70 mt-1">
                            {new Date(message.created_at).toLocaleTimeString()}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-lg">
            {/* Header */}
            <div className="bg-primary-500 text-white p-4 rounded-t-lg">
                <h2 className="text-lg font-semibold">RAG Chatbot</h2>
                <p className="text-sm opacity-90">Ask questions about your uploaded documents</p>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
                {messages.length === 0 ? (
                    <div className="text-center text-gray-500 mt-8">
                        <Bot className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg font-medium">Start a conversation</p>
                        <p className="text-sm">Upload documents and ask questions about them!</p>
                    </div>
                ) : (
                    messages.map((message, index) => (
                        <MessageBubble key={index} message={message} />
                    ))
                )}

                {isLoading && (
                    <div className="flex justify-start mb-4">
                        <div className="flex items-center space-x-2 bg-gray-100 px-4 py-2 rounded-lg">
                            <Loader className="w-4 h-4 animate-spin text-gray-500" />
                            <span className="text-sm text-gray-600">Thinking...</span>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="border-t p-4">
                <div className="flex space-x-3">
                    <textarea
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={sessionId ? "Type your question..." : "Please upload a document first"}
                        disabled={!sessionId || isLoading}
                        className="flex-1 resize-none border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100"
                        rows="2"
                        maxLength={1000}
                    />
                    <button
                        onClick={sendMessage}
                        disabled={!inputValue.trim() || isLoading || !sessionId}
                        className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors btn-hover"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
                <div className="text-xs text-gray-500 mt-2">
                    Press Enter to send • Shift+Enter for new line
                </div>
            </div>
        </div>
    );
};

export default ChatInterface;
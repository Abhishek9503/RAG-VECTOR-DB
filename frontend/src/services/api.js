import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000, // 30 seconds
});

// Request interceptor
api.interceptors.request.use(
    (config) => {
        // Add any auth headers here if needed
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        if (error.response?.status === 401) {
            // Handle unauthorized access
        }
        return Promise.reject(error);
    }
);

export const documentAPI = {
    upload: (file, onProgress) => {
        const formData = new FormData();
        formData.append('document', file);

        return api.post('/documents/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress) {
                    const progress = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    onProgress(progress);
                }
            },
        });
    },

    getAll: () => api.get('/documents'),

    getStatus: (id) => api.get(`/documents/${id}/status`),

    delete: (id) => api.delete(`/documents/${id}`),
};

export const chatAPI = {
    createSession: () => api.post('/chat/session'),

    sendMessage: (message, sessionId) =>
        api.post('/chat/message', { message, sessionId }),

    getHistory: (sessionId, limit = 20) =>
        api.get(`/chat/history/${sessionId}?limit=${limit}`),

    // For streaming responses
    streamMessage: (message, sessionId, onChunk, onComplete, onError) => {
        const eventSource = new EventSource(
            `${API_BASE_URL}/chat/stream`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message, sessionId }),
            }
        );

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                if (data.type === 'chunk') {
                    onChunk(data.content);
                } else if (data.type === 'complete') {
                    onComplete(data);
                    eventSource.close();
                } else if (data.type === 'error') {
                    onError(data.error);
                    eventSource.close();
                }
            } catch (error) {
                onError('Failed to parse response');
                eventSource.close();
            }
        };

        eventSource.onerror = () => {
            onError('Connection error');
            eventSource.close();
        };

        return eventSource;
    },
};

export default api;
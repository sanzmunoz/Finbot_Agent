import React, { useState, useRef, useEffect } from 'react';

export default function FinBotApp() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const detectLanguage = (text) => {
    const spanishWords = ['hola', 'soy', 'quiero', 'puedo', 'cuánto', 'cómo', 'qué', 'dónde', 'cuál', 'por favor', 'gracias', 'ayuda', 'necesito'];
    const englishWords = ['hello', 'hi', 'i', 'what', 'how', 'can', 'help', 'need', 'want', 'please', 'thank'];
    
    let spanishCount = 0;
    let englishCount = 0;
    
    spanishWords.forEach(word => {
      if (text.toLowerCase().includes(word)) spanishCount++;
    });
    
    englishWords.forEach(word => {
      if (text.toLowerCase().includes(word)) englishCount++;
    });
    
    return spanishCount > englishCount ? 'es' : 'en';
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputValue.trim() || !n8nWebhookUrl.trim()) {
      alert(detectLanguage(inputValue) === 'es' 
        ? 'Por favor completa el mensaje y la URL del webhook'
        : 'Please complete the message and webhook URL');
      return;
    }

    const detectedLang = detectLanguage(inputValue);
    const userMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue,
      language: detectedLang,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const webhookUrl = n8nWebhookUrl.trim();
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: sessionId,
          message: inputValue,
          userMessage: inputValue,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: revisa que el workflow de n8n este activo y que la URL sea la de produccion (/webhook/finbot), no la de prueba (/webhook-test/finbot).`);
      }

      const data = await response.json();

      const assistantMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: data.response,
        language: data.detectedLanguage || detectedLang,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      const connectionHint = error.message === 'Failed to fetch'
        ? 'No se pudo alcanzar el webhook. Verifica la URL, que el workflow este activo, que uses https://, y que no estes usando la URL /webhook-test/ fuera del modo test de n8n.'
        : error.message;
      const errorMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'system',
        content: detectedLang === 'es' 
          ? `Error al conectar con FinBot: ${connectionHint}`
          : `Error connecting to FinBot: ${connectionHint}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSetWebhookUrl = (url) => {
    setN8nWebhookUrl(url);
    if (url.trim()) {
      setShowUrlInput(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: 'var(--font-sans), system-ui, -apple-system, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.1)',
        color: 'white',
        padding: '20px 24px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <h1 style={{
              margin: '0 0 4px 0',
              fontSize: '24px',
              fontWeight: '600',
              letterSpacing: '-0.5px',
            }}>
              FinBot
            </h1>
            <p style={{
              margin: 0,
              fontSize: '13px',
              opacity: 0.9,
            }}>
              Asistente financiero bilingüe / Bilingual financial assistant
            </p>
          </div>
          {!showUrlInput && (
            <button
              onClick={() => setShowUrlInput(true)}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                color: 'white',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '8px',
                padding: '8px 16px',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.3)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
            >
              Change Webhook
            </button>
          )}
        </div>
      </div>

      {/* Webhook URL Input Modal */}
      {showUrlInput && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          }}>
            <h2 style={{
              margin: '0 0 12px 0',
              fontSize: '20px',
              fontWeight: '600',
            }}>
              Webhook Configuration
            </h2>
            <p style={{
              margin: '0 0 20px 0',
              fontSize: '14px',
              color: '#666',
              lineHeight: '1.6',
            }}>
              Introduce tu URL del webhook de n8n. Por ejemplo:
              <br />
              https://n8n.example.com/webhook/finbot
            </p>
            <input
              type="text"
              placeholder="https://..."
              value={n8nWebhookUrl}
              onChange={(e) => setN8nWebhookUrl(e.target.value)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #ddd',
                fontSize: '14px',
                marginBottom: '16px',
                boxSizing: 'border-box',
              }}
              onKeyPress={(e) => {
                if (e.key === 'Enter') handleSetWebhookUrl(n8nWebhookUrl);
              }}
            />
            <button
              onClick={() => handleSetWebhookUrl(n8nWebhookUrl)}
              style={{
                width: '100%',
                padding: '12px',
                background: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => e.target.style.background = '#5568d3'}
              onMouseLeave={(e) => e.target.style.background = '#667eea'}
            >
              Connect
            </button>
          </div>
        </div>
      )}

      {/* Messages Container */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '24px',
        maxWidth: '900px',
        width: '100%',
        margin: '0 auto',
      }}>
        {messages.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'rgba(255, 255, 255, 0.7)',
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: '48px',
              marginBottom: '16px',
              opacity: 0.6,
            }}>
              💬
            </div>
            <h2 style={{
              fontSize: '20px',
              fontWeight: '600',
              marginBottom: '8px',
            }}>
              Welcome to FinBot
            </h2>
            <p style={{
              fontSize: '14px',
              opacity: 0.8,
              maxWidth: '300px',
            }}>
              Start typing in Spanish or English. FinBot will respond in your language.
              Comienza escribiendo en español o inglés.
            </p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <div
                key={message.id}
                style={{
                  marginBottom: '16px',
                  display: 'flex',
                  justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
                  animation: `slideIn 0.3s ease-out`,
                }}
              >
                <div
                  style={{
                    maxWidth: '70%',
                    padding: '12px 16px',
                    borderRadius: message.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: message.role === 'user' 
                      ? 'rgba(255, 255, 255, 0.95)'
                      : 'rgba(0, 0, 0, 0.1)',
                    color: message.role === 'user' ? '#333' : 'white',
                    fontSize: '14px',
                    lineHeight: '1.5',
                    wordWrap: 'break-word',
                    backdropFilter: message.role === 'user' ? 'none' : 'blur(10px)',
                    border: message.role === 'system' ? '1px solid rgba(255, 255, 255, 0.2)' : 'none',
                  }}
                >
                  {message.role === 'system' && (
                    <span style={{ opacity: 0.8, fontSize: '12px' }}>
                      System: 
                    </span>
                  )}
                  {message.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{
                display: 'flex',
                justifyContent: 'flex-start',
                marginBottom: '16px',
              }}>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: '16px 16px 16px 4px',
                  background: 'rgba(0, 0, 0, 0.1)',
                  color: 'white',
                  display: 'flex',
                  gap: '8px',
                  backdropFilter: 'blur(10px)',
                }}>
                  <span style={{ animation: 'bounce 1.4s infinite' }}>.</span>
                  <span style={{ animation: 'bounce 1.4s infinite 0.2s' }}>.</span>
                  <span style={{ animation: 'bounce 1.4s infinite 0.4s' }}>.</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.1)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        padding: '20px 24px',
        backdropFilter: 'blur(10px)',
      }}>
        <form
          onSubmit={handleSendMessage}
          style={{
            maxWidth: '900px',
            margin: '0 auto',
            display: 'flex',
            gap: '12px',
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type in Spanish or English / Escribe en español o inglés..."
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: '24px',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              background: 'rgba(255, 255, 255, 0.95)',
              fontSize: '14px',
              outline: 'none',
              transition: 'all 0.2s',
            }}
            onFocus={(e) => {
              e.target.style.background = 'white';
              e.target.style.borderColor = 'rgba(255, 255, 255, 0.5)';
            }}
            onBlur={(e) => {
              e.target.style.background = 'rgba(255, 255, 255, 0.95)';
              e.target.style.borderColor = 'rgba(255, 255, 255, 0.3)';
            }}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !inputValue.trim()}
            style={{
              padding: '12px 24px',
              borderRadius: '24px',
              border: 'none',
              background: loading ? 'rgba(255, 255, 255, 0.3)' : 'white',
              color: '#667eea',
              fontSize: '14px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              opacity: loading ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) e.target.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
            }}
          >
            Send
          </button>
        </form>
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes bounce {
          0%, 80%, 100% {
            opacity: 0.5;
          }
          40% {
            opacity: 1;
          }
        }

        input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        input::-webkit-outer-spin-button,
        input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        ::-webkit-scrollbar {
          width: 8px;
        }

        ::-webkit-scrollbar-track {
          background: transparent;
        }

        ::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import AudioRecorder from './components/AudioRecorder';
import AudioPlayer from './components/AudioPlayer';

export default function FinBotApp() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [audioWebhookUrl, setAudioWebhookUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(true);
  const [inputMode, setInputMode] = useState('text'); // 'text', 'audio', 'file'
  const [audioBuffer, setAudioBuffer] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const detectLanguage = (text) => {
    const spanishWords = ['hola', 'soy', 'quiero', 'puedo', 'cuánto', 'cómo', 'qué', 'dónde', 'cuál'];
    const englishWords = ['hello', 'hi', 'what', 'how', 'can', 'help', 'need'];
    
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

  const handleSendTextMessage = async (e) => {
    e.preventDefault();
    
    if (!inputValue.trim() || !webhookUrl.trim()) {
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
      source: 'text'
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: sessionId,
          message: inputValue,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      const assistantMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: data.response,
        language: data.detectedLanguage || detectedLang,
        timestamp: new Date(),
        source: 'text'
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'system',
        content: detectLanguage(inputValue) === 'es' 
          ? `Error al conectar con FinBot: ${error.message}`
          : `Error connecting to FinBot: ${error.message}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleAudioRecorded = async (audioBlob) => {
    if (!audioWebhookUrl.trim()) {
      alert('Audio webhook URL no configurada');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('sessionId', sessionId);
    formData.append('audioFile', audioBlob, 'audio.webm');

    try {
      const response = await fetch(audioWebhookUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Mostrar transcripción como mensaje del usuario
      const transcriptMessage = {
        id: `msg-${Date.now()}-transcript`,
        role: 'user',
        content: data.transcript,
        language: data.detectedLanguage,
        timestamp: new Date(),
        source: 'audio'
      };

      setMessages(prev => [...prev, transcriptMessage]);

      // Mostrar respuesta del agente
      const assistantMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: data.response,
        language: data.detectedLanguage,
        timestamp: new Date(),
        source: 'audio',
        audio: data.audio,
        audioMimeType: data.audioMimeType
      };

      setMessages(prev => [...prev, assistantMessage]);
      setAudioBuffer(data.audio);
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'system',
        content: `Error procesando audio: ${error.message}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (file.size > 25 * 1024 * 1024) {
      alert('Archivo muy grande. Máximo 25MB');
      return;
    }

    const audioBlob = new Blob([file], { type: file.type });
    await handleAudioRecorded(audioBlob);
  };

  const handleSetWebhooks = (textUrl, audioUrl) => {
    setWebhookUrl(textUrl);
    setAudioWebhookUrl(audioUrl);
    if (textUrl.trim() && audioUrl.trim()) {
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
              Asistente financiero con voz / Voice-enabled financial assistant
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
            >
              Cambiar URLs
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
            maxWidth: '600px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          }}>
            <h2 style={{
              margin: '0 0 12px 0',
              fontSize: '20px',
              fontWeight: '600',
            }}>
              Configuración de Webhooks
            </h2>
            <p style={{
              margin: '0 0 20px 0',
              fontSize: '14px',
              color: '#666',
              lineHeight: '1.6',
            }}>
              Ingresa las URLs de tus webhooks n8n (texto y audio)
            </p>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#333'
              }}>
                Webhook URL (Texto):
              </label>
              <input
                type="text"
                id="text-webhook"
                placeholder="https://n8n.example.com/webhook/finbot"
                defaultValue={webhookUrl}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                  fontSize: '14px',
                  marginBottom: '16px',
                  boxSizing: 'border-box',
                }}
              />
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#333'
              }}>
                Webhook URL (Audio):
              </label>
              <input
                type="text"
                id="audio-webhook"
                placeholder="https://n8n.example.com/webhook/finbot-audio"
                defaultValue={audioWebhookUrl}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                  fontSize: '14px',
                  marginBottom: '16px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            
            <button
              onClick={() => {
                const textUrl = document.getElementById('text-webhook').value;
                const audioUrl = document.getElementById('audio-webhook').value;
                handleSetWebhooks(textUrl, audioUrl);
              }}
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
            >
              Conectar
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
              Bienvenido a FinBot
            </h2>
            <p style={{
              fontSize: '14px',
              opacity: '0.8',
              maxWidth: '300px',
            }}>
              Escribe o graba tu pregunta. FinBot responderá en tu idioma.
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
                  {message.source === 'audio' && message.role === 'user' && (
                    <span style={{
                      fontSize: '11px',
                      opacity: 0.7,
                      marginRight: '8px',
                    }}>
                      🎤
                    </span>
                  )}
                  {message.role === 'system' && (
                    <span style={{ opacity: 0.8, fontSize: '12px' }}>
                      Sistema:
                    </span>
                  )}
                  {message.content}
                  {message.audio && message.role === 'assistant' && (
                    <AudioPlayer audioData={message.audio} mimeType={message.audioMimeType} />
                  )}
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
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
        }}>
          {/* Mode Selector */}
          <div style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '16px',
          }}>
            <button
              onClick={() => setInputMode('text')}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: inputMode === 'text' ? '2px solid white' : '1px solid rgba(255,255,255,0.3)',
                background: inputMode === 'text' ? 'rgba(255,255,255,0.3)' : 'transparent',
                color: 'white',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Texto
            </button>
            <button
              onClick={() => setInputMode('audio')}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: inputMode === 'audio' ? '2px solid white' : '1px solid rgba(255,255,255,0.3)',
                background: inputMode === 'audio' ? 'rgba(255,255,255,0.3)' : 'transparent',
                color: 'white',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Grabar
            </button>
            <button
              onClick={() => setInputMode('file')}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: inputMode === 'file' ? '2px solid white' : '1px solid rgba(255,255,255,0.3)',
                background: inputMode === 'file' ? 'rgba(255,255,255,0.3)' : 'transparent',
                color: 'white',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Archivo
            </button>
          </div>

          {/* Text Input */}
          {inputMode === 'text' && (
            <form
              onSubmit={handleSendTextMessage}
              style={{
                display: 'flex',
                gap: '12px',
              }}
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Escribe tu pregunta / Ask your question..."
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
              >
                Enviar
              </button>
            </form>
          )}

          {/* Audio Recorder */}
          {inputMode === 'audio' && (
            <AudioRecorder onAudioRecorded={handleAudioRecorded} isLoading={loading} />
          )}

          {/* File Upload */}
          {inputMode === 'file' && (
            <div style={{
              display: 'flex',
              gap: '12px',
            }}>
              <input
                type="file"
                accept="audio/mp3,audio/wav,audio/ogg,audio/webm,.mp3,.wav,.ogg,.webm"
                onChange={(e) => {
                  if (e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: '24px',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  background: 'rgba(255, 255, 255, 0.95)',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
                disabled={loading}
              />
            </div>
          )}
        </div>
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

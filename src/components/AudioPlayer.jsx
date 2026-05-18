import React, { useState, useRef, useEffect } from 'react';

export default function AudioPlayer({ audioData, mimeType = 'audio/mpeg' }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        URL.revokeObjectURL(audioRef.current.src);
      }
    };
  }, []);

  const playAudio = () => {
    if (audioData) {
      if (!audioRef.current) {
        const audio = new Audio();
        
        // Convertir base64 a Blob si es necesario
        let audioBlob;
        if (typeof audioData === 'string') {
          const binaryString = atob(audioData);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          audioBlob = new Blob([bytes], { type: mimeType });
        } else {
          audioBlob = new Blob([audioData], { type: mimeType });
        }

        const audioUrl = URL.createObjectURL(audioBlob);
        audio.src = audioUrl;
        audioRef.current = audio;

        audio.onplay = () => setIsPlaying(true);
        audio.onended = () => setIsPlaying(false);
        audio.onerror = (error) => {
          console.error('Error playing audio:', error);
          setIsPlaying(false);
        };
      }

      if (audioRef.current.paused) {
        audioRef.current.play().catch(error => {
          console.error('Error playing audio:', error);
        });
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  return (
    <button
      onClick={playAudio}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        marginLeft: '8px',
        padding: '4px 8px',
        borderRadius: '12px',
        background: 'rgba(255, 255, 255, 0.2)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        color: 'white',
        fontSize: '12px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
      }}
      title="Reproducir audio"
    >
      <span>{isPlaying ? '⏸' : '▶'}</span>
      {isPlaying ? 'Pausar' : 'Escuchar'}
    </button>
  );
}

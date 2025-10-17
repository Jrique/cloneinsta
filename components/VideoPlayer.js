import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Video } from 'expo-av';
import { VideoView, useVideoPlayer } from 'expo-video';

export default function VideoPlayer({
  uri,
  style,
  onLoad,
  onError,
  shouldPlay = true,
  isLooping = false,
  isMuted = false,
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [useExpoAV, setUseExpoAV] = useState(false);
  const [isPlayerReady, setIsPlayerReady] = useState(false);

  const videoRef = useRef(null);
  const playerRef = useRef(null);

  const player = useVideoPlayer(uri, (playerInstance) => {
    if (playerInstance) {
      playerRef.current = playerInstance;
      playerInstance.loop = isLooping;
      playerInstance.muted = isMuted;
      setIsPlayerReady(true);

      setTimeout(() => {
        if (shouldPlay && playerRef.current) {
          try {
            playerRef.current.play().catch((error) => {
              console.error('Erro ao reproduzir vídeo com expo-video:', error);
              setHasError(true);
              setUseExpoAV(true);
              setIsPlayerReady(false);
            });
          } catch (error) {
            console.error('Erro ao chamar play:', error);
            setHasError(true);
            setUseExpoAV(true);
            setIsPlayerReady(false);
          }
        }
      }, 100);
    }
  });

  useEffect(() => {
    if (!useExpoAV && player && isPlayerReady) {
      const playingListener = player.addListener('playingChange', (isPlaying) => {
        if (isPlaying && isLoading) {
          setIsLoading(false);
          setHasError(false);
          if (onLoad) {
            try {
              onLoad();
            } catch (error) {
              console.error('Erro no callback onLoad:', error);
            }
          }
        }
      });

      const statusListener = player.addListener('statusChange', (status) => {
        if (status.error) {
          console.error('expo-video error:', status.error);
          setHasError(true);
          setIsLoading(false);
          setUseExpoAV(true);
          setIsPlayerReady(false);
          if (onError) {
            try {
              onError(status.error);
            } catch (error) {
              console.error('Erro no callback onError:', error);
            }
          }
        }
      });

      return () => {
        try {
          playingListener?.remove();
          statusListener?.remove();
        } catch (error) {
          console.error('Erro ao remover listeners:', error);
        }
      };
    }
  }, [player, isLoading, onError, onLoad, useExpoAV, isPlayerReady]);

  useEffect(() => {
    if (!useExpoAV && player && shouldPlay && isPlayerReady) {
      try {
        if (playerRef.current) {
          playerRef.current.play().catch((error) => {
            console.error('Erro ao reproduzir vídeo (shouldPlay change):', error);
          });
        }
      } catch (error) {
        console.error('Erro ao chamar play (shouldPlay change):', error);
      }
    } else if (!useExpoAV && player && !shouldPlay && isPlayerReady) {
      try {
        if (playerRef.current) {
          playerRef.current.pause().catch((error) => {
            console.error('Erro ao pausar vídeo:', error);
          });
        }
      } catch (error) {
        console.error('Erro ao chamar pause:', error);
      }
    }
  }, [shouldPlay, player, useExpoAV, isPlayerReady]);

  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    setIsPlayerReady(false);
  }, [uri]);

  const handleExpoAVLoad = (status) => {
    if (status.isLoaded) {
      setIsLoading(false);
      setHasError(false);
      if (onLoad) {
        try {
          onLoad();
        } catch (error) {
          console.error('Erro no callback onLoad (expo-av):', error);
        }
      }
    }
  };

  const handleExpoAVError = (error) => {
    console.error('expo-av error:', error);
    setHasError(true);
    setIsLoading(false);
    if (onError) {
      try {
        onError(error);
      } catch (error) {
        console.error('Erro no callback onError (expo-av):', error);
      }
    }
  };

  const handleExpoAVPlaybackStatusUpdate = (status) => {
    if (status.error) {
      handleExpoAVError(status.error);
    }
  };

  const handleRetry = () => {
    setHasError(false);
    setIsLoading(true);
    setIsPlayerReady(false);

    if (useExpoAV && videoRef.current) {
      try {
        videoRef.current.loadAsync({ uri }, {}, false).catch((error) => {
          console.error('Erro ao recarregar vídeo (expo-av):', error);
          setHasError(true);
          setIsLoading(false);
        });
      } catch (error) {
        console.error('Erro ao chamar loadAsync:', error);
        setHasError(true);
        setIsLoading(false);
      }
    } else if (playerRef.current) {
      try {
        playerRef.current.replace(uri);
        setTimeout(() => {
          if (playerRef.current && shouldPlay) {
            playerRef.current.play().catch((error) => {
              console.error('Erro ao reproduzir após retry:', error);
            });
          }
        }, 100);
      } catch (error) {
        console.error('Erro ao fazer retry com expo-video:', error);
        setUseExpoAV(true);
      }
    } else {
      setUseExpoAV(true);
    }
  };

  return (
    <View style={[styles.container, style]}>
      {hasError ? (
        <View style={styles.errorContainer}>
          <Ionicons name="play-circle-outline" size={64} color="rgba(255, 255, 255, 0.5)" />
          <Text style={styles.errorText}>Erro ao carregar vídeo</Text>
          <Text style={styles.errorSubtext}>
            {useExpoAV ? 'Usando expo-av como fallback' : 'Tentando com expo-video'}
          </Text>
          <TouchableOpacity onPress={handleRetry} style={styles.retryButton}>
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : useExpoAV ? (
        <Video
          ref={videoRef}
          style={styles.video}
          source={{ uri }}
          shouldPlay={shouldPlay}
          isLooping={isLooping}
          isMuted={isMuted}
          resizeMode="cover"
          onLoad={handleExpoAVLoad}
          onError={handleExpoAVError}
          onPlaybackStatusUpdate={handleExpoAVPlaybackStatusUpdate}
          useNativeControls={false}
        />
      ) : (
        <VideoView
          style={styles.video}
          player={player}
          allowsFullscreen={false}
          allowsPictureInPicture={false}
          nativeControls={false}
        />
      )}

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Carregando vídeo...</Text>
          <Text style={styles.loadingSubtext}>
            {useExpoAV ? 'Usando expo-av' : 'Usando expo-video'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  video: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingSubtext: {
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 5,
    fontSize: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  errorSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#405de6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 10,
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});


import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useStory } from '../contexts/StoryContext';
import { DateUtils } from '../utils/DateUtils';
import VideoPlayer from '../components/VideoPlayer';

const { width, height } = Dimensions.get('window');
const DEFAULT_STORY_DURATION = 5000;

export default function StoryViewScreen({ navigation, route }) {
  const { userStories = [], currentIndex = 0 } = route.params || {};
  
  const sortedUserStories = useMemo(() => {
    return userStories.map(userStory => ({
      ...userStory,
      stories: [...userStory.stories].sort((a, b) => {
        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return dateA.getTime() - dateB.getTime();
      })
    }));
  }, [userStories]);
  
  const [currentUserIndex, setCurrentUserIndex] = useState(currentIndex);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  
  const { viewStory } = useStory();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const currentUserStories = sortedUserStories[currentUserIndex];
  const currentStory = currentUserStories?.stories[currentStoryIndex];

  const storyDuration = currentStory?.type === 'video' && currentStory?.duration
    ? currentStory.duration
    : DEFAULT_STORY_DURATION;

  const nextStory = useCallback(() => {
    const totalStories = currentUserStories?.stories?.length || 0;
    
    if (currentStoryIndex < totalStories - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
    } else if (currentUserIndex < sortedUserStories.length - 1) {
      setCurrentUserIndex(currentUserIndex + 1);
      setCurrentStoryIndex(0);
    } else {
      navigation.goBack();
    }
  }, [currentStoryIndex, currentUserIndex, currentUserStories, sortedUserStories, navigation]);

  const startProgress = useCallback(() => {
    try {
      progressAnim.setValue(0);
      
      if (!isPaused) {
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: storyDuration,
          useNativeDriver: false,
        }).start(({ finished }) => {
          if (finished && !isPaused) {
            nextStory();
          }
        });
      }
    } catch (error) {
      console.error('Erro ao iniciar progresso:', error);
    }
  }, [isPaused, progressAnim, nextStory, storyDuration]);

  useEffect(() => {
    if (currentStory) {
      try {
        viewStory(currentStory.id);
        setVideoLoaded(false);
        setVideoError(false);
        
        if (currentStory.type === 'image') {
          startProgress();
        }
      } catch (error) {
        console.error('Erro ao visualizar story:', error);
      }
    }

    const localTimer = timerRef.current;

    return () => {
      if (localTimer) {
        clearTimeout(localTimer);
      }
    };
  }, [currentUserIndex, currentStoryIndex, currentStory, viewStory, startProgress]);

  useEffect(() => {
    if (videoLoaded && currentStory?.type === 'video') {
      startProgress();
    }
  }, [videoLoaded, currentStory, startProgress]);

  const pauseProgress = useCallback(() => {
    try {
      setIsPaused(true);
      progressAnim.stopAnimation();
    } catch (error) {
      console.error('Erro ao pausar progresso:', error);
    }
  }, [progressAnim]);

  const resumeProgress = useCallback(() => {
    try {
      setIsPaused(false);
      const currentProgress = progressAnim._value;
      const remainingDuration = storyDuration * (1 - currentProgress);
      
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: remainingDuration,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished && !isPaused) {
          nextStory();
        }
      });
    } catch (error) {
      console.error('Erro ao retomar progresso:', error);
    }
  }, [progressAnim, storyDuration, isPaused, nextStory]);

  const previousStory = useCallback(() => {
    try {
      if (currentStoryIndex > 0) {
        setCurrentStoryIndex(currentStoryIndex - 1);
      } else if (currentUserIndex > 0) {
        const prevUserIndex = currentUserIndex - 1;
        const prevUserStories = sortedUserStories[prevUserIndex];
        if (prevUserStories?.stories?.length > 0) {
          setCurrentUserIndex(prevUserIndex);
          setCurrentStoryIndex(prevUserStories.stories.length - 1);
        }
      }
    } catch (error) {
      console.error('Erro ao ir para story anterior:', error);
    }
  }, [currentStoryIndex, currentUserIndex, sortedUserStories]);

  const handleTapLeft = useCallback(() => {
    console.log('Tapped left');
    previousStory();
  }, [previousStory]);

  const handleTapRight = useCallback(() => {
    console.log('Tapped right');
    nextStory();
  }, [nextStory]);

  const handleClose = useCallback(() => {
    try {
      navigation.goBack();
    } catch (error) {
      console.error('Erro ao fechar:', error);
    }
  }, [navigation]);

  const handlePressIn = useCallback(() => {
    console.log('Press in');
    pauseProgress();
  }, [pauseProgress]);

  const handlePressOut = useCallback(() => {
    console.log('Press out');
    resumeProgress();
  }, [resumeProgress]);

  const handleVideoLoad = useCallback(() => {
    try {
      console.log('Video loaded successfully');
      setVideoLoaded(true);
      setVideoError(false);
    } catch (error) {
      console.error('Erro no callback de carregamento do vídeo:', error);
    }
  }, []);

  const handleVideoError = useCallback((error) => {
    try {
      console.error('Video error:', error);
      setVideoError(true);
      setVideoLoaded(false);
    } catch (err) {
      console.error('Erro no callback de erro do vídeo:', err);
    }
  }, []);

  if (!currentUserStories || !currentStory) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Story não encontrado</Text>
          <TouchableOpacity onPress={handleClose}>
            <Text style={styles.closeText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const renderMedia = () => {
    try {
      if (currentStory.type === 'video' && currentStory.uri) {
        return (
          <VideoPlayer
            uri={currentStory.uri}
            style={styles.media}
            onLoad={handleVideoLoad}
            onError={handleVideoError}
            shouldPlay={!isPaused}
            isLooping={false}
            isMuted={false}
          />
        );
      } else if (currentStory.type === 'image' && currentStory.uri) {
        return (
          <Image 
            source={{ uri: currentStory.uri }} 
            style={styles.media}
            resizeMode="cover"
            onError={(error) => {
              console.error('Erro ao carregar imagem:', error);
            }}
          />
        );
      } else {
        return (
          <View style={styles.errorContainer}>
            <Ionicons name="image-outline" size={64} color="rgba(255, 255, 255, 0.5)" />
            <Text style={styles.errorText}>Mídia inválida ou não encontrada</Text>
          </View>
        );
      }
    } catch (error) {
      console.error('Erro ao renderizar mídia:', error);
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="rgba(255, 255, 255, 0.5)" />
          <Text style={styles.errorText}>Erro ao carregar mídia</Text>
        </View>
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.progressContainer}>
        {currentUserStories.stories.map((story, index) => (
          <View key={story.id} style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground} />
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: index === currentStoryIndex
                    ? progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      })
                    : index < currentStoryIndex ? '100%' : '0%',
                },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Image 
            source={{ uri: currentUserStories.userAvatar || '' }} 
            style={styles.userAvatar}
            onError={(error) => {
              console.error('Erro ao carregar avatar:', error);
            }}
          />
          <View style={styles.userDetails}>
            <Text style={styles.username}>{currentUserStories.username}</Text>
            <Text style={styles.timestamp}>
              {DateUtils.formatTimestamp(currentStory.createdAt)}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.storyContent}>
        {renderMedia()}

        <View style={styles.touchAreas}>
          <TouchableOpacity 
            style={styles.leftTouchArea}
            onPress={handleTapLeft}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            activeOpacity={1}
          />
          <TouchableOpacity 
            style={styles.rightTouchArea}
            onPress={handleTapRight}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            activeOpacity={1}
          />
        </View>
      </View>

      <View style={styles.bottomActions}>
        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.messageInput}>
            <Text style={styles.messageInputText}>Envie uma mensagem</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="heart-outline" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="paper-plane-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 4,
    zIndex: 10,
  },
  progressBarContainer: {
    flex: 1,
    height: 3,
    position: 'relative',
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  progressBarBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 1.5,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 1.5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 15,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  timestamp: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  storyContent: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  touchAreas: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  leftTouchArea: {
    flex: 1,
  },
  rightTouchArea: {
    flex: 1,
  },
  bottomActions: {
    paddingHorizontal: 15,
    paddingVertical: 15,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  messageInputText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
  actionButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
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
    marginBottom: 20,
    textAlign: 'center',
  },
  closeText: {
    fontSize: 16,
    color: '#405de6',
    fontWeight: 'bold',
  },

    closeButton: {
    marginLeft: 20,
  },
});


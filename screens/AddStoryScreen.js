import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Alert,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useStory } from '../contexts/StoryContext';
import { ImageUtils } from '../utils/ImageUtils';
import LoadingSpinner from '../components/LoadingSpinner';

const { width, height } = Dimensions.get('window');

export default function AddStoryScreen({ navigation }) {
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const { createStory } = useStory();

  const handleSelectMedia = async () => {
    try {
      const result = await ImageUtils.pickImageFromGallery({
        aspect: [9, 16],
        quality: 0.8,
      });

      if (result.success) {
        setSelectedMedia({ 
          uri: result.uri, 
          type: result.type || 'image',
          duration: result.duration 
        });
      } else if (result.error !== 'Seleção cancelada') {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao selecionar mídia');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const result = await ImageUtils.takePhoto({
        aspect: [9, 16],
        quality: 0.8,
      });

      if (result.success) {
        setSelectedMedia({ 
          uri: result.uri, 
          type: result.type || 'image',
          duration: result.duration 
        });
      } else if (result.error !== 'Captura cancelada') {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao tirar foto');
    }
  };

  const showMediaOptions = () => {
    Alert.alert(
      'Selecionar mídia',
      'Escolha uma opção',
      [
        { text: 'Galeria', onPress: handleSelectMedia },
        { text: 'Câmera', onPress: handleTakePhoto },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const handleCreateStory = async () => {
    if (!selectedMedia) {
      Alert.alert('Erro', 'Selecione uma imagem ou vídeo para o story');
      return;
    }

    if (!ImageUtils.isValidMediaUri(selectedMedia)) {
      Alert.alert('Erro', 'Mídia selecionada é inválida');
      return;
    }

    setIsLoading(true);
    
    try {
      console.log('Creating story with media:', selectedMedia);
      
      const result = await createStory({
        uri: selectedMedia.uri,
        type: selectedMedia.type,
        duration: selectedMedia.duration,
        text: selectedMedia.text || null,
      });

      console.log('Story creation result:', result);

      if (result.success) {
        Alert.alert(
          'Sucesso',
          'Story criado com sucesso!',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        console.error('Story creation failed:', result.error);
        Alert.alert('Erro', result.error || 'Erro ao criar story');
      }
    } catch (error) {
      console.error('Error creating story:', error);
      Alert.alert('Erro', 'Erro inesperado ao criar story');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (selectedMedia) {
      Alert.alert(
        'Descartar story?',
        'Se você sair agora, suas alterações serão perdidas.',
        [
          { text: 'Descartar', onPress: () => navigation.goBack(), style: 'destructive' },
          { text: 'Cancelar', style: 'cancel' },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Criando story..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Novo story</Text>
        {selectedMedia && (
          <TouchableOpacity 
            onPress={handleCreateStory}
            disabled={isLoading}
          >
            <Text style={styles.shareText}>Compartilhar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {selectedMedia ? (
          <View style={styles.storyPreview}>
            {selectedMedia.type === 'video' ? (
              <VideoView
                style={styles.storyVideo}
                source={{ uri: selectedMedia.uri }}
                useNativeControls
                resizeMode="contain"
                isLooping
                shouldPlay
              />
            ) : (
              <Image source={{ uri: selectedMedia.uri }} style={styles.storyImage} />
            )}
            
            {/* Story Tools */}
            <View style={styles.storyTools}>
              <TouchableOpacity style={styles.toolButton}>
                <Ionicons name="text" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolButton}>
                <Ionicons name="brush" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolButton}>
                <Ionicons name="happy" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolButton}>
                <Ionicons name="location" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Change Media Button */}
            <TouchableOpacity 
              style={styles.changeMediaButton}
              onPress={showMediaOptions}
            >
              <Ionicons name="camera" size={20} color="#fff" />
            </TouchableOpacity>

            {/* Media Type Indicator */}
            {selectedMedia.type === 'video' && (
              <View style={styles.mediaTypeIndicator}>
                <Ionicons name="videocam" size={16} color="#fff" />
                <Text style={styles.mediaTypeText}>Vídeo</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.selectMediaContainer}>
            <TouchableOpacity 
              style={styles.selectMediaButton}
              onPress={showMediaOptions}
            >
              <Ionicons name="camera-outline" size={80} color="#fff" />
              <Text style={styles.selectMediaText}>Toque para adicionar foto ou vídeo</Text>
              <Text style={styles.selectMediaSubtext}>
                Escolha uma foto/vídeo da galeria ou capture novo conteúdo
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bottom Actions */}
      {!selectedMedia && (
        <View style={styles.bottomActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleTakePhoto}
          >
            <Ionicons name="camera" size={32} color="#fff" />
            <Text style={styles.actionText}>Câmera</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleSelectMedia}
          >
            <Ionicons name="images" size={32} color="#fff" />
            <Text style={styles.actionText}>Galeria</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  shareText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#405de6',
  },
  content: {
    flex: 1,
  },
  selectMediaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  selectMediaButton: {
    alignItems: 'center',
    padding: 40,
  },
  selectMediaText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 10,
  },
  selectMediaSubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
  },
  storyPreview: {
    flex: 1,
    position: 'relative',
  },
  storyImage: {
    width: width,
    height: height - 150,
    resizeMode: 'cover',
  },
  storyVideo: {
    width: width,
    height: height - 150,
  },
  storyTools: {
    position: 'absolute',
    top: 20,
    right: 20,
    alignItems: 'center',
  },
  toolButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  changeMediaButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaTypeIndicator: {
    position: 'absolute',
    top: 20,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  mediaTypeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 40,
    paddingVertical: 30,
  },
  actionButton: {
    alignItems: 'center',
    padding: 20,
  },
  actionText: {
    fontSize: 14,
    color: '#fff',
    marginTop: 10,
    fontWeight: '500',
  },
});


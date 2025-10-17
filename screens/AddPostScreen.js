import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePost } from '../contexts/PostContext';
import { useAuth } from '../contexts/AuthContext';
import { ImageUtils } from '../utils/ImageUtils';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AddPostScreen({ navigation }) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [caption, setCaption] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { createPost } = usePost();
  const { user } = useAuth();

  useEffect(() => {
    console.log('AddPostScreen: user state changed', user);
    if (!user || !user.id) {
      console.log('AddPostScreen: User not logged in, redirecting to login');
      Alert.alert(
        'Acesso Negado',
        'Você precisa estar logado para criar um post.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    }
  }, [user, navigation]);
  const handleSelectImage = async () => {
    try {
      const result = await ImageUtils.pickImageFromGallery({
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.success) {
        setSelectedImage(result.uri);
      } else if (result.error !== 'Seleção cancelada') {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao selecionar imagem');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const result = await ImageUtils.takePhoto({
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.success) {
        setSelectedImage(result.uri);
      } else if (result.error !== 'Captura cancelada') {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao tirar foto');
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Selecionar imagem',
      'Escolha uma opção',
      [
        { text: 'Galeria', onPress: handleSelectImage },
        { text: 'Câmera', onPress: handleTakePhoto },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const handlePost = async () => {
    console.log("AddPostScreen: handlePost - Starting post creation...");
    console.log("AddPostScreen: handlePost - Current user:", user);
    
    if (!selectedImage) {
      Alert.alert('Erro', 'Selecione uma imagem para o post');
      return;
    }

    if (!user || !user.id) {
      console.log("AddPostScreen: handlePost - User is null or missing id:", user);
      Alert.alert(
        'Erro',
        'Você precisa estar logado para criar um post. Por favor, faça login novamente.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
      return;
    }

    setIsLoading(true);
    
    try {
      const postData = {
        userId: user.id,
        username: user.username || 'Usuário',
        userAvatar: user.avatar || null,
        image: selectedImage,
        caption: caption.trim(),
      };
      
      console.log("AddPostScreen: handlePost - Post data to be sent:", postData);
      
      const result = await createPost(postData);
      
      console.log("AddPostScreen: handlePost - Create post result:", result);

      if (result.success) {
        Alert.alert(
          'Sucesso',
          'Post criado com sucesso!',
          [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
        );
        
     
        setSelectedImage(null);
        setCaption('');
      } else {
        console.error("AddPostScreen: handlePost - Error creating post:", result.error);
        Alert.alert('Erro', result.error || 'Erro ao criar post');
      }
    } catch (error) {
      console.error("AddPostScreen: handlePost - Unexpected error:", error);
      Alert.alert('Erro', 'Erro inesperado ao criar post');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (selectedImage || caption.trim()) {
      Alert.alert(
        'Descartar post?',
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
    return <LoadingSpinner text="Criando post..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Novo post</Text>
          <TouchableOpacity 
            onPress={handlePost}
            disabled={!selectedImage || isLoading}
            style={[styles.shareButton, (!selectedImage || isLoading) && styles.shareButtonDisabled]}
          >
            <Text style={[styles.shareText, (!selectedImage || isLoading) && styles.shareTextDisabled]}>
              Compartilhar
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.imageContainer}>
            {selectedImage ? (
              <View style={styles.selectedImageContainer}>
                <Image source={{ uri: selectedImage }} style={styles.selectedImage} />
                <TouchableOpacity 
                  style={styles.changeImageButton}
                  onPress={showImageOptions}
                >
                  <Ionicons name="camera" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity 
                style={styles.selectImageButton}
                onPress={showImageOptions}
              >
                <Ionicons name="camera-outline" size={60} color="#999" />
                <Text style={styles.selectImageText}>Selecionar imagem</Text>
                <Text style={styles.selectImageSubtext}>Toque para escolher uma foto da galeria ou tirar uma nova</Text>
              </TouchableOpacity>
            )}
          </View>

          {selectedImage && (
            <View style={styles.captionContainer}>
              <Text style={styles.captionLabel}>Legenda</Text>
              <TextInput
                style={styles.captionInput}
                placeholder="Escreva uma legenda..."
                placeholderTextColor="#999"
                value={caption}
                onChangeText={setCaption}
                multiline
                maxLength={2200}
                textAlignVertical="top"
              />
              <Text style={styles.characterCount}>{caption.length}/2200</Text>
            </View>
          )}

          {selectedImage && (
            <View style={styles.optionsContainer}>
              <TouchableOpacity style={styles.optionItem}>
                <Text style={styles.optionText}>Marcar pessoas</Text>
                <Ionicons name="chevron-forward" size={20} color="#999" />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionItem}>
                <Text style={styles.optionText}>Adicionar local</Text>
                <Ionicons name="chevron-forward" size={20} color="#999" />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionItem}>
                <Text style={styles.optionText}>Também postar no Facebook</Text>
                <View style={styles.toggle}>
                  <View style={styles.toggleInactive} />
                </View>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#dbdbdb',
  },
  cancelText: {
    fontSize: 16,
    color: '#000',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  shareButton: {
    backgroundColor: '#405de6',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  shareButtonDisabled: {
    backgroundColor: '#dbdbdb',
  },
  shareText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  shareTextDisabled: {
    color: '#999',
  },
  content: {
    flex: 1,
  },
  imageContainer: {
    margin: 15,
  },
  selectImageButton: {
    aspectRatio: 1,
    backgroundColor: '#f8f8f8',
    borderWidth: 2,
    borderColor: '#dbdbdb',
    borderStyle: 'dashed',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  selectImageText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 15,
    marginBottom: 5,
  },
  selectImageSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
  selectedImageContainer: {
    position: 'relative',
  },
  selectedImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 10,
  },
  changeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captionContainer: {
    margin: 15,
    marginTop: 0,
  },
  captionLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
  },
  captionInput: {
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    color: '#000',
    minHeight: 100,
    maxHeight: 150,
  },
  characterCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 5,
  },
  optionsContainer: {
    margin: 15,
    marginTop: 0,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  optionText: {
    fontSize: 16,
    color: '#000',
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#dbdbdb',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleInactive: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fff',
  },
});


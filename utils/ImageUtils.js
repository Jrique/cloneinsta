import * as ImagePicker from 'expo-image-picker';

export const ImageUtils = {
  async requestPermissions() {
    try {
      const galleryPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
      
      return {
        gallery: galleryPermission.status === 'granted',
        camera: cameraPermission.status === 'granted',
      };
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return {
        gallery: false,
        camera: false,
      };
    }
  },

  async checkPermissions() {
    try {
      const galleryPermission = await ImagePicker.getMediaLibraryPermissionsAsync();
      const cameraPermission = await ImagePicker.getCameraPermissionsAsync();
      
      return {
        gallery: galleryPermission.status === 'granted',
        camera: cameraPermission.status === 'granted',
      };
    } catch (error) {
      console.error('Error checking permissions:', error);
      return {
        gallery: false,
        camera: false,
      };
    }
  },

  async pickImageFromGallery(options = {}) {
    try {
      const permissions = await this.checkPermissions();
      
      if (!permissions.gallery) {
        const requestResult = await this.requestPermissions();
        if (!requestResult.gallery) {
          return {
            success: false,
            error: 'Permissão para acessar galeria negada'
          };
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: true,
        aspect: options.aspect || [4, 3],
        quality: options.quality || 0.8,
        base64: options.includeBase64 || false,
        videoMaxDuration: 30,
      });

      if (result.canceled) {
        return {
          success: false,
          error: 'Seleção cancelada'
        };
      }

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        return {
          success: true,
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          base64: asset.base64,
          type: asset.type,
          duration: asset.duration, 
        };
      }

      return {
        success: false,
        error: 'Nenhuma imagem selecionada'
      };
    } catch (error) {
      console.error('Error picking image from gallery:', error);
      return {
        success: false,
        error: 'Erro ao selecionar imagem da galeria'
      };
    }
  },

  async takePhoto(options = {}) {
    try {
      const permissions = await this.checkPermissions();
      
      if (!permissions.camera) {
        const requestResult = await this.requestPermissions();
        if (!requestResult.camera) {
          return {
            success: false,
            error: 'Permissão para usar câmera negada'
          };
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: true,
        aspect: options.aspect || [4, 3],
        quality: options.quality || 0.8,
        base64: options.includeBase64 || false,
        videoMaxDuration: 30,
      });

      if (result.canceled) {
        return {
          success: false,
          error: 'Captura cancelada'
        };
      }

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        return {
          success: true,
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          base64: asset.base64,
          type: asset.type,
          duration: asset.duration,
        };
      }

      return {
        success: false,
        error: 'Nenhuma foto capturada'
      };
    } catch (error) {
      console.error('Error taking photo:', error);
      return {
        success: false,
        error: 'Erro ao tirar foto'
      };
    }
  },

  async resizeImage(uri, options = {}) {
    try {
      return {
        success: true,
        uri: uri
      };
    } catch (error) {
      console.error('Error resizing image:', error);
      return {
        success: false,
        error: 'Erro ao redimensionar imagem'
      };
    }
  },

  isValidImageUri(uri) {
    if (!uri || typeof uri !== 'string') {
      return false;
    }

    const validPrefixes = ['file://', 'content://', 'data:', 'http://', 'https://'];
    const hasValidPrefix = validPrefixes.some(prefix => uri.startsWith(prefix));
    
    if (!hasValidPrefix) {
      return false;
    }

    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
    const lowerUri = uri.toLowerCase();
    const hasImageExtension = imageExtensions.some(ext => lowerUri.includes(ext));
    
    return hasImageExtension || uri.startsWith('data:') || uri.startsWith('file://') || uri.startsWith('content://');
  },

  isValidVideoUri(uri) {
    if (!uri || typeof uri !== 'string') {
      return false;
    }

    const validPrefixes = ['file://', 'content://', 'data:', 'http://', 'https://'];
    const hasValidPrefix = validPrefixes.some(prefix => uri.startsWith(prefix));
    
    if (!hasValidPrefix) {
      return false;
    }

    const videoExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v'];
    const lowerUri = uri.toLowerCase();
    const hasVideoExtension = videoExtensions.some(ext => lowerUri.includes(ext));
    
    return hasVideoExtension || uri.startsWith('data:') || uri.startsWith('file://') || uri.startsWith('content://');
  },

  isValidMediaUri(media) {
    if (!media || !media.uri) {
      return false;
    }

    if (media.type === 'video') {
      return this.isValidVideoUri(media.uri);
    } else {
      return this.isValidImageUri(media.uri);
    }
  },
};


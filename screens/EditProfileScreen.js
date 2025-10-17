import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { ValidationUtils } from '../utils/ValidationUtils';
import { ImageUtils } from '../utils/ImageUtils';
import ViaCepService from '../services/ViaCepService';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EditProfileScreen({ navigation }) {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    avatar: '',
    cep: '',
    address: '',
    complement: '',
    number: '',
    city: '',
    state: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  
  const { user, updateProfile } = useAuth();

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        username: user.username || '',
        email: user.email || '',
        avatar: user.avatar || '',
        cep: user.cep || '',
        address: user.address || '',
        complement: user.complement || '',
        number: user.number || '',
        city: user.city || '',
        state: user.state || '',
      });
    }
  }, [user]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
    
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }

    if (field === 'cep') {
      const formattedCep = ViaCepService.formatCep(value);
      setFormData(prev => ({ ...prev, cep: formattedCep }));
    }
  };

  const handleCepBlur = async () => {
    if (!formData.cep || !ViaCepService.validateCep(formData.cep)) {
      return;
    }

    setIsLoadingCep(true);
    
    try {
      const result = await ViaCepService.getAddressByCep(formData.cep);
      
      if (result.success) {
        setFormData(prev => ({
          ...prev,
          address: result.address.street,
          city: result.address.city,
          state: result.address.state,
          complement: result.address.complement,
        }));
        
        setErrors(prev => ({
          ...prev,
          address: '',
          city: '',
          state: '',
        }));
        
        setHasChanges(true);
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao buscar endereço');
    } finally {
      setIsLoadingCep(false);
    }
  };

  const handleSelectAvatar = async () => {
    try {
      const result = await ImageUtils.pickImageFromGallery({
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.success) {
        setFormData(prev => ({ ...prev, avatar: result.uri }));
        setHasChanges(true);
      } else if (result.error !== 'Seleção cancelada') {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao selecionar avatar');
    }
  };

  const validateForm = () => {
    const errors = {};

    const nameValidation = ValidationUtils.validateName(formData.name);
    if (!nameValidation.isValid) {
      errors.name = nameValidation.message;
    }

    const usernameValidation = ValidationUtils.validateUsername(formData.username);
    if (!usernameValidation.isValid) {
      errors.username = usernameValidation.message;
    }

    const emailValidation = ValidationUtils.validateEmail(formData.email);
    if (!emailValidation.isValid) {
      errors.email = emailValidation.message;
    }

    if (formData.cep) {
      const cepValidation = ValidationUtils.validateCep(formData.cep);
      if (!cepValidation.isValid) {
        errors.cep = cepValidation.message;
      }
    }

    if (formData.cep) {
      const requiredAddressFields = ['address', 'number', 'city', 'state'];
      requiredAddressFields.forEach(field => {
        if (!formData[field] || formData[field].trim().length === 0) {
          errors[field] = `${ValidationUtils.getFieldDisplayName(field)} é obrigatório`;
        }
      });
    }

    setErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await updateProfile(formData);
      
      if (result.success) {
        Alert.alert(
          'Sucesso',
          'Perfil atualizado com sucesso!',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        setHasChanges(false);
      } else {
        Alert.alert('Erro', result.error || 'Erro ao atualizar perfil');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro inesperado ao atualizar perfil');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (hasChanges) {
      Alert.alert(
        'Descartar alterações?',
        'Você tem alterações não salvas. Deseja descartá-las?',
        [
          { text: 'Continuar editando', style: 'cancel' },
          { text: 'Descartar', onPress: () => navigation.goBack(), style: 'destructive' },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  if (isLoading) {
    return <LoadingSpinner text="Salvando perfil..." />;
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
          <Text style={styles.headerTitle}>Editar perfil</Text>
          <TouchableOpacity 
            onPress={handleSave}
            disabled={!hasChanges || isLoading}
            style={[styles.saveButton, (!hasChanges || isLoading) && styles.saveButtonDisabled]}
          >
            <Text style={[styles.saveText, (!hasChanges || isLoading) && styles.saveTextDisabled]}>
              Salvar
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={handleSelectAvatar} style={styles.avatarButton}>
              {formData.avatar ? (
                <Image source={{ uri: formData.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={40} color="#999" />
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSelectAvatar}>
              <Text style={styles.changePhotoText}>Alterar foto do perfil</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Nome</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Nome completo"
                  placeholderTextColor="#999"
                  value={formData.name}
                  onChangeText={(value) => handleInputChange('name', value)}
                  autoCapitalize="words"
                  editable={!isLoading}
                />
              </View>
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Nome de usuário</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Nome de usuário"
                  placeholderTextColor="#999"
                  value={formData.username}
                  onChangeText={(value) => handleInputChange('username', value)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>
              {errors.username && <Text style={styles.errorText}>{errors.username}</Text>}
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Email</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor="#999"
                  value={formData.email}
                  onChangeText={(value) => handleInputChange('email', value)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            <Text style={styles.sectionTitle}>Endereço</Text>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>CEP</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="CEP"
                  placeholderTextColor="#999"
                  value={formData.cep}
                  onChangeText={(value) => handleInputChange('cep', value)}
                  onBlur={handleCepBlur}
                  keyboardType="numeric"
                  maxLength={9}
                  editable={!isLoading}
                />
                {isLoadingCep && (
                  <View style={styles.loadingIcon}>
                    <Ionicons name="refresh" size={20} color="#405de6" />
                  </View>
                )}
              </View>
              {errors.cep && <Text style={styles.errorText}>{errors.cep}</Text>}
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Endereço</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Endereço"
                  placeholderTextColor="#999"
                  value={formData.address}
                  onChangeText={(value) => handleInputChange('address', value)}
                  editable={!isLoading}
                />
              </View>
              {errors.address && <Text style={styles.errorText}>{errors.address}</Text>}
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldContainer, styles.halfField]}>
                <Text style={styles.fieldLabel}>Número</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder="Número"
                    placeholderTextColor="#999"
                    value={formData.number}
                    onChangeText={(value) => handleInputChange('number', value)}
                    keyboardType="numeric"
                    editable={!isLoading}
                  />
                </View>
                {errors.number && <Text style={styles.errorText}>{errors.number}</Text>}
              </View>
              
              <View style={[styles.fieldContainer, styles.halfField]}>
                <Text style={styles.fieldLabel}>Complemento</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder="Complemento"
                    placeholderTextColor="#999"
                    value={formData.complement}
                    onChangeText={(value) => handleInputChange('complement', value)}
                    editable={!isLoading}
                  />
                </View>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldContainer, styles.halfField]}>
                <Text style={styles.fieldLabel}>Cidade</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder="Cidade"
                    placeholderTextColor="#999"
                    value={formData.city}
                    onChangeText={(value) => handleInputChange('city', value)}
                    editable={!isLoading}
                  />
                </View>
                {errors.city && <Text style={styles.errorText}>{errors.city}</Text>}
              </View>
              
              <View style={[styles.fieldContainer, styles.halfField]}>
                <Text style={styles.fieldLabel}>Estado</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder="Estado"
                    placeholderTextColor="#999"
                    value={formData.state}
                    onChangeText={(value) => handleInputChange('state', value)}
                    maxLength={2}
                    autoCapitalize="characters"
                    editable={!isLoading}
                  />
                </View>
                {errors.state && <Text style={styles.errorText}>{errors.state}</Text>}
              </View>
            </View>
          </View>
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
  saveButton: {
    backgroundColor: '#405de6',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  saveButtonDisabled: {
    backgroundColor: '#dbdbdb',
  },
  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  saveTextDisabled: {
    color: '#999',
  },
  content: {
    flex: 1,
  },
  avatarContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  avatarButton: {
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#dbdbdb',
  },
  changePhotoText: {
    color: '#405de6',
    fontSize: 16,
    fontWeight: 'bold',
  },
  formContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 30,
    marginBottom: 20,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafafa',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 6,
    paddingHorizontal: 15,
    height: 50,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  loadingIcon: {
    padding: 5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfField: {
    width: '48%',
  },
  errorText: {
    color: '#ff3040',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 5,
  },
});


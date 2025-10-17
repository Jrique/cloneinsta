import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  TextInput,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePost } from '../contexts/PostContext';
import { useAuth } from '../contexts/AuthContext';
import { DateUtils } from '../utils/DateUtils';
import LoadingSpinner from '../components/LoadingSpinner';


export default function CommentsScreen({ navigation, route }) {
  const { postId } = route.params;
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const { getPostComments, addComment } = usePost();
  const { user } = useAuth();

  const loadComments = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getPostComments(postId);
      if (result.success) {
        setComments(result.comments);
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
      Alert.alert('Erro', 'Erro ao carregar comentários.');
    } finally {
      setLoading(false);
    }
  }, [postId, getPostComments]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleAddComment = async () => {
    if (!newComment.trim()) {
      return;
    }

    if (!user || !user.id || !user.username) {
      Alert.alert(
        'Erro',
        'Você precisa estar logado para adicionar um comentário. Por favor, faça login novamente.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
      return;
    }

    try {
      const result = await addComment(postId, newComment.trim());
      if (result.success) {
        const comment = {
          id: result.comment.id,
          text: newComment.trim(),
          userId: user.id,
          username: user.username,
          userAvatar: user.avatar,
          createdAt: new Date().toISOString(),
        };
        setComments(prev => [comment, ...prev]);
        setNewComment('');
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Erro', 'Erro ao adicionar comentário.');
    }
  };

  const handleUserPress = (userId) => {
    if (user && userId === user.id) {
      navigation.navigate('Tabs', { screen: 'Profile' });
    } else {
      navigation.navigate('UserProfile', { userId });
    }
  };

  const renderComment = ({ item }) => (
    <View style={styles.commentContainer}>
      <TouchableOpacity onPress={() => handleUserPress(item.userId)}>
        <Image 
          source={{ uri: item.userAvatar || '' }} 
          style={styles.commentAvatar} 
        />
      </TouchableOpacity>
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <TouchableOpacity onPress={() => handleUserPress(item.userId)}>
            <Text style={styles.commentUsername}>{item.username}</Text>
          </TouchableOpacity>
          <Text style={styles.commentTime}>
            {DateUtils.formatTimestamp(item.createdAt)}
          </Text>
        </View>
        <Text style={styles.commentText}>{item.text}</Text>
      </View>
    </View>
  );

  if (loading) {
    return <LoadingSpinner text="Carregando comentários..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
      
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Comentários</Text>
          <View style={styles.headerRight} />
        </View>

        <FlatList
          data={comments}
          renderItem={renderComment}
          keyExtractor={(item, index) => (item.id ? item.id.toString() : index.toString())}
          style={styles.commentsList}
          contentContainerStyle={styles.commentsListContent}
          inverted
        />

        <View style={styles.commentInputContainer}>
          <Image 
            source={{ uri: user?.avatar || '' }} 
            style={styles.inputAvatar} 
          />
          <TextInput
            style={styles.commentInput}
            placeholder="Adicione um comentário..."
            placeholderTextColor="#999"
            value={newComment}
            onChangeText={setNewComment}
            multiline
            maxLength={500}
          />
          <TouchableOpacity 
            onPress={handleAddComment}
            disabled={!newComment.trim()}
            style={[styles.sendButton, !newComment.trim() && styles.sendButtonDisabled]}
          >
            <Text style={[styles.sendButtonText, !newComment.trim() && styles.sendButtonTextDisabled]}>
              Publicar
            </Text>
          </TouchableOpacity>
        </View>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  headerRight: {
    width: 24,
  },
  commentsList: {
    flex: 1,
    paddingHorizontal: 15,
  },
  commentsListContent: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  commentContainer: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  commentUsername: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#000',
    marginRight: 8,
  },
  commentTime: {
    fontSize: 11,
    color: '#999',
  },
  commentText: {
    fontSize: 13,
    color: '#000',
    lineHeight: 18,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#dbdbdb',
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  commentInput: {
    flex: 1,
    fontSize: 14,
    color: '#000',
    maxHeight: 80,
  },
  sendButton: {
    marginLeft: 10,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#405de6',
  },
  sendButtonTextDisabled: {
    color: '#999',
  },
});



import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  FlatList,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePost } from '../contexts/PostContext';
import { useAuth } from '../contexts/AuthContext';
import { DateUtils } from '../utils/DateUtils';
import LoadingSpinner from '../components/LoadingSpinner';
import CommentsScreen from './CommentsScreen';
const { width } = Dimensions.get('window');

export default function PostDetailScreen({ navigation, route }) {
  const { postId } = route.params;
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [commentsCount, setCommentsCount] = useState(0);
  
  const { getPostById, likePost, addComment, getPostComments } = usePost();
  const { user } = useAuth();

  const loadPostData = useCallback(async () => {
    try {
      setLoading(true);
      
      const postResult = await getPostById(postId, user?.id);
      if (postResult.success) {
        setPost(postResult.post);
        setIsLiked(postResult.post.isLiked);
        setLikesCount(postResult.post.likesCount);
        setCommentsCount(postResult.post.commentsCount);
      } else {
        Alert.alert('Erro', 'Post não encontrado');
        navigation.goBack();
        return;
      }

      const commentsResult = await getPostComments(postId);
      if (commentsResult.success) {
        setComments(commentsResult.comments);
      }
    } catch (error) {
      console.error('Error loading post data:', error);
      Alert.alert('Erro', 'Erro ao carregar post');
    } finally {
      setLoading(false);
    }
  }, [postId, getPostById, getPostComments, navigation, user?.id]);

  useEffect(() => {
    loadPostData();
  }, [loadPostData]);

  const handleLike = async () => {
    try {
      const result = await likePost(postId);
      
      if (result.success) {
        setIsLiked(prev => !prev);
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
      } else {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao curtir post');
    }
  };

  const handleAddComment = async () => {
    console.log("PostDetailScreen: handleAddComment called");
    console.log("PostDetailScreen: Current user state:", user);
    console.log("PostDetailScreen: New comment text:", newComment.trim());
    
    if (!newComment.trim()) {
      console.log("PostDetailScreen: Comment text is empty, returning early.");
      return;
    }

    if (!user || !user.id || !user.username) {
      console.log("PostDetailScreen: User is not logged in or incomplete, showing alert.");
      Alert.alert(
        'Erro',
        'Você precisa estar logado para adicionar um comentário. Por favor, faça login novamente.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
      return;
    }

    console.log("PostDetailScreen: User verified, proceeding with addComment. User ID:", user.id, "Username:", user.username);

    try {
      const result = await addComment(postId, newComment.trim());
      console.log("PostDetailScreen: addComment result:", result);
      
      if (result.success) {
        const comment = {
          id: result.commentId,
          text: newComment.trim(),
          userId: user.id,
          username: user.username,
          userAvatar: user.avatar,
          createdAt: new Date().toISOString(),
        };
        
        console.log("PostDetailScreen: Adding comment to local state:", comment);
        setComments(prev => [comment, ...prev]);
        setCommentsCount(prev => prev + 1);
        setNewComment('');
        console.log("PostDetailScreen: Comment added successfully to local state.");
      } else {
        console.log("PostDetailScreen: addComment failed:", result.error);
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      console.error("PostDetailScreen: Error in handleAddComment:", error);
      Alert.alert('Erro', 'Erro ao adicionar comentário');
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
    return <LoadingSpinner text="Carregando post..." />;
  }

  if (!post) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Post não encontrado</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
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
          <Text style={styles.headerTitle}>Post</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.postHeader}>
            <TouchableOpacity 
              style={styles.userInfo}
              onPress={() => handleUserPress(post.userId)}
            >
              <Image 
                source={{ uri: post.userAvatar || '' }} 
                style={styles.userAvatar} 
              />
              <View style={styles.userDetails}>
                <Text style={styles.username}>{post.username}</Text>
                <Text style={styles.timestamp}>
                  {DateUtils.formatTimestamp(post.createdAt)}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity>
              <Ionicons name="ellipsis-horizontal" size={20} color="#000" />
            </TouchableOpacity>
          </View>

          <Image source={{ uri: post.image }} style={styles.postImage} />

          <View style={styles.postActions}>
            <View style={styles.leftActions}>
              <TouchableOpacity onPress={handleLike} style={styles.actionButton}>
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={24} 
                  color={isLiked ? "#ff3040" : "#000"} 
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate("CommentsScreen", { postId: post.id })}>
                <Ionicons name="chatbubble-outline" size={24} color="#000" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="paper-plane-outline" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity>
              <Ionicons name="bookmark-outline" size={24} color="#000" />
            </TouchableOpacity>
          </View>

          <View style={styles.postStats}>
            {likesCount > 0 && (
              <Text style={styles.likesText}>
                {likesCount} {likesCount === 1 ? 'curtida' : 'curtidas'}
              </Text>
            )}
          </View>

          {post.caption && (
            <View style={styles.captionContainer}>
              <TouchableOpacity onPress={() => handleUserPress(post.userId)}>
                <Text style={styles.captionUsername}>{post.username}</Text>
              </TouchableOpacity>
              <Text style={styles.captionText}> {post.caption}</Text>
            </View>
          )}

          {commentsCount > 0 && (
            <TouchableOpacity style={styles.commentsCount} onPress={() => navigation.navigate('CommentsScreen', { postId: post.id })}>
              <Text style={styles.commentsCountText}>
                Ver todos os {commentsCount} comentários
              </Text>
            </TouchableOpacity>
          )}

          <FlatList
            data={comments}
            renderItem={renderComment}
            keyExtractor={(item, index) => (item.id ? item.id.toString() : index.toString())}            style={styles.commentsList}
            scrollEnabled={false}
          />
        </ScrollView>

  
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
  content: {
    flex: 1,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
    color: '#000',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  postImage: {
    width: width,
    height: width,
    resizeMode: 'cover',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  leftActions: {
    flexDirection: 'row',
  },
  actionButton: {
    marginRight: 15,
  },
  postStats: {
    paddingHorizontal: 15,
    paddingBottom: 8,
  },
  likesText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  captionContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingBottom: 8,
    flexWrap: 'wrap',
  },
  captionUsername: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  captionText: {
    fontSize: 14,
    color: '#000',
    flex: 1,
  },
  commentsCount: {
    paddingHorizontal: 15,
    paddingBottom: 12,
  },
  commentsCountText: {
    fontSize: 14,
    color: '#999',
  },
  commentsList: {
    paddingHorizontal: 15,
  },
  commentContainer: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  commentAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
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
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    marginRight: 8,
  },
  commentTime: {
    fontSize: 10,
    color: '#999',
  },
  commentText: {
    fontSize: 12,
    color: '#000',
    lineHeight: 16,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#dbdbdb',
    backgroundColor: '#fff',
  },
  inputAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 18,
    color: '#000',
    marginBottom: 20,
  },
  backText: {
    fontSize: 16,
    color: '#405de6',
    fontWeight: 'bold',
  },
});




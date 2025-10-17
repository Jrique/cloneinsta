import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  ScrollView,
  Image,
  Dimensions,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePost } from '../contexts/PostContext';
import { useAuth } from '../contexts/AuthContext';
import { useStory } from '../contexts/StoryContext';
import { DateUtils } from '../utils/DateUtils';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const { posts, loading, refreshing, refreshPosts, likePost } = usePost();
  const { stories, refreshStories } = useStory();
  const { user } = useAuth();
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      await Promise.all([refreshPosts(), refreshStories()]);
    } catch (error) {
      setError('Erro ao carregar dados');
    }
  }, [refreshPosts, refreshStories]);

  const handleLike = async (postId) => {
    try {
      const result = await likePost(postId);
      if (!result.success) {
        Alert.alert('Erro', result.error);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao curtir post');
    }
  };

  const handleRefresh = async () => {
    await loadData();
  };

  const renderStoryItem = ({ item, index }) => {
    if (index === 0) {
      if (!user) return null;
      return (
        <TouchableOpacity 
          style={styles.storyItem}
          onPress={() => navigation.navigate("AddStory")}
        >
          <View style={styles.addStoryContainer}>
            <Image 
              source={{ uri: user?.avatar || "" }} 
              style={styles.storyAvatar} 
            />
            <View style={styles.addIcon}>
              <Ionicons name="add" size={16} color="#fff" />
            </View>
          </View>
          <Text style={styles.storyText} numberOfLines={1}>Seu story</Text>
        </TouchableOpacity>
      );
    }

    const userStory = item;
    return (
      <TouchableOpacity 
        style={styles.storyItem}
        onPress={() => navigation.navigate('StoryView', { 
          userStories: stories, 
          currentIndex: index - 1 
        })}
      >
        <View style={[
          styles.storyCircle,
          userStory.hasUnviewed && styles.unviewedStoryCircle
        ]}>
          <LinearGradient
            colors={['#405de6', '#5851db', '#833ab4', '#c13584', '#e1306c', '#fd1d1d']}
            style={styles.gradientBorder}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Image 
              source={{ uri: userStory.userAvatar || '' }} 
              style={styles.storyAvatarWithBorder} 
            />
          </LinearGradient>
        </View>
        <Text style={styles.storyText} numberOfLines={1}>
          {userStory.username}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderPost = ({ item }) => (
    <View style={styles.postContainer}>
      <View style={styles.postHeader}>
        <View style={styles.userInfo}>
          <TouchableOpacity onPress={() => navigation.navigate('UserProfile', { userId: item.userId })}>
            <Image 
              source={{ uri: item.userAvatar || '' }} 
              style={styles.userAvatar} 
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('UserProfile', { userId: item.userId })}>
            <Text style={styles.username}>{item.username}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity>
          <Ionicons name="ellipsis-horizontal" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => navigation.navigate('PostDetail', { postId: item.id })}>
        <Image source={{ uri: item.image }} style={styles.postImage} />
      </TouchableOpacity>

      <View style={styles.actionsContainer}>
        <View style={styles.leftActions}>
          <TouchableOpacity onPress={() => handleLike(item.id)}>
            <Ionicons
              name={item.isLiked ? "heart" : "heart-outline"}
              size={24}
              color={item.isLiked ? "#ff3040" : "#000"}
              style={styles.actionIcon}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate("CommentsScreen", { postId: item.id })}>
            <Ionicons name="chatbubble-outline" size={24} color="#000" style={styles.actionIcon} />
          </TouchableOpacity>
          <TouchableOpacity>
            <Ionicons name="paper-plane-outline" size={24} color="#000" style={styles.actionIcon} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity>
          <Ionicons name="bookmark-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      <Text style={styles.likesText}>
        {item.likesCount === 1 ? '1 curtida' : `${item.likesCount} curtidas`}
      </Text>

      {item.caption && (
        <View style={styles.captionContainer}>
          <Text style={styles.captionText}>
            <TouchableOpacity onPress={() => navigation.navigate('UserProfile', { userId: item.userId })}>
              <Text style={styles.usernameInCaption}>{item.username}</Text>
            </TouchableOpacity> {item.caption}
          </Text>
        </View>
      )}

      {item.comments && item.comments.length > 0 && (
        <TouchableOpacity onPress={() => navigation.navigate("CommentsScreen", { postId: item.id })}>
          <Text style={styles.viewCommentsText}>
            Ver todos os {item.comments.length} comentários
          </Text>
        </TouchableOpacity>
      )}

      <Text style={styles.timestampText}>{DateUtils.formatTimestamp(item.createdAt)}</Text>
    </View>
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="camera-outline" size={60} color="#dbdbdb" />
      <Text style={styles.emptyText}>Nenhum post ainda</Text>
      <Text style={styles.emptySubtext}>Quando você seguir pessoas, verá as fotos e vídeos delas aqui.</Text>
      <TouchableOpacity 
        style={styles.findPeopleButton}
        onPress={() => navigation.navigate('Search')}
      >
        <Text style={styles.findPeopleText}>Encontrar pessoas para seguir</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && posts.length === 0) {
    return <LoadingSpinner text="Carregando feed..." />;
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadData} />;
  }

  const storiesData = [{ isAddButton: true }, ...stories];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <Text style={styles.logo}>Instagram</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="heart-outline" size={24} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="paper-plane-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {storiesData.length >= 1 && (
        <View style={styles.storiesContainer}>
          <FlatList
            data={storiesData}
            renderItem={renderStoryItem}
            keyExtractor={(item, index) => index.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesList}
          />
        </View>
      )}

      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        style={styles.feed}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#405de6']}
            tintColor="#405de6"
          />
        }
        ListEmptyComponent={renderEmptyComponent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#dbdbdb',
  },
  logo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    fontFamily: 'serif',
  },
  headerIcons: {
    flexDirection: 'row',
  },
  iconButton: {
    marginLeft: 15,
  },
  storiesContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#dbdbdb',
    paddingVertical: 10,
  },
  storiesList: {
    paddingHorizontal: 10,
  },
  storyItem: {
    alignItems: 'center',
    marginHorizontal: 5,
    width: 70,
  },
  addStoryContainer: {
    position: 'relative',
    marginBottom: 5,
  },
  storyCircle: {
    marginBottom: 5,
  },
  unviewedStoryCircle: {
    padding: 2,
  },
  gradientBorder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#fff',
  },
  storyAvatarWithBorder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#fff',
  },
  addIcon: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#405de6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  storyText: {
    fontSize: 12,
    color: '#000',
    textAlign: 'center',
    maxWidth: 70,
  },
  feed: {
    flex: 1,
  },
  postContainer: {
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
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
  username: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#000',
  },
  postImage: {
    width: width,
    height: width,
    resizeMode: 'cover',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  leftActions: {
    flexDirection: 'row',
  },
  actionIcon: {
    marginRight: 15,
  },
  likesText: {
    fontWeight: 'bold',
    paddingHorizontal: 15,
    marginBottom: 5,
    fontSize: 14,
  },
  captionContainer: {
    paddingHorizontal: 15,
    marginBottom: 5,
  },
  captionText: {
    fontSize: 14,
    lineHeight: 18,
    color: '#000',
  },
  usernameInCaption: {
    fontWeight: 'bold',
  },
  viewCommentsText: {
    color: '#999',
    paddingHorizontal: 15,
    marginBottom: 5,
    fontSize: 14,
  },
  timestampText: {
    color: '#999',
    fontSize: 12,
    paddingHorizontal: 15,
    paddingBottom: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 20,
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  findPeopleButton: {
    backgroundColor: '#405de6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  findPeopleText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});


import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Dimensions,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { usePost } from '../contexts/PostContext';
import LoadingSpinner from '../components/LoadingSpinner';

const { width } = Dimensions.get('window');
const imageSize = (width - 6) / 3;

export default function ProfileScreen({ navigation, route }) {
  const [userPosts, setUserPosts] = useState([]);
  const [userStats, setUserStats] = useState({ postsCount: 0, totalLikes: 0, totalComments: 0 });
  const [loading, setLoading] = useState(true);
  const [profileUser, setProfileUser] = useState(null);
  
  const { user, logout, getUserById } = useAuth();
  const { getUserPosts, getUserStats } = usePost();
  
  const userId = route?.params?.userId || user?.id;
  const isOwnProfile = userId === user?.id;

  const loadProfileData = useCallback(async () => {
    try {
      setLoading(true);
      
      if (!isOwnProfile) {
        const userResult = await getUserById(userId);
        if (userResult.success) {
          setProfileUser(userResult.user);
        }
      } else {
        setProfileUser(user);
      }

      const postsResult = await getUserPosts(userId);
      if (postsResult.success) {
        setUserPosts(postsResult.posts);
      }

      const statsResult = await getUserStats(userId);
      if (statsResult.success) {
        setUserStats(statsResult.stats);
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
      Alert.alert('Erro', 'Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  }, [userId, isOwnProfile, getUserById, getUserPosts, getUserStats, user]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleLogout = () => {
    Alert.alert(
      'Sair',
      'Tem certeza que deseja sair da sua conta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Sair', 
          style: 'destructive',
          onPress: async () => {
            const result = await logout();
            if (result.success) {
              navigation.navigate("Login");
            }
          }
        },
      ]
    );
  };

  const handleEditProfile = () => {
    navigation.navigate('EditProfile');
  };

  const handlePostPress = (post, index) => {
    navigation.navigate('PostDetail', { postId: post.id });
  };

  const renderPostItem = ({ item, index }) => (
    <TouchableOpacity 
      style={styles.postItem}
      onPress={() => handlePostPress(item, index)}
    >
      <Image source={{ uri: item.image }} style={styles.postImage} />
      {item.likesCount > 0 && (
        <View style={styles.postOverlay}>
          <Ionicons name="heart" size={16} color="#fff" />
          <Text style={styles.postLikes}>{item.likesCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderEmptyPosts = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="camera-outline" size={60} color="#dbdbdb" />
      </View>
      <Text style={styles.emptyTitle}>
        {isOwnProfile ? 'Compartilhe fotos' : 'Nenhuma publicação ainda'}
      </Text>
      <Text style={styles.emptySubtext}>
        {isOwnProfile 
          ? 'Quando você compartilhar fotos, elas aparecerão no seu perfil.'
          : 'Quando esta pessoa compartilhar fotos, você as verá aqui.'
        }
      </Text>
      {isOwnProfile && (
        <TouchableOpacity 
          style={styles.shareButton}
          onPress={() => navigation.navigate('AddPost')}
        >
          <Text style={styles.shareButtonText}>Compartilhar sua primeira foto</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (loading) {
    return <LoadingSpinner text="Carregando perfil..." />;
  }

  if (!profileUser) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Usuário não encontrado</Text>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {!isOwnProfile && (
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
        )}
        <Text style={styles.username}>{profileUser.username}</Text>        <TouchableOpacity onPress={isOwnProfile ? handleLogout : () => navigation.navigate("Tabs", { screen: "Profile" })}>
          <Ionicons name={isOwnProfile ? "log-out-outline" : "person-circle-outline"} size={24} color="#000" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.profileInfo}>
          <View style={styles.profileHeader}>
            <Image 
              source={{ uri: profileUser.avatar || '' }} 
              style={styles.profileAvatar} 
            />
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{userStats.postsCount}</Text>
                <Text style={styles.statLabel}>publicações</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>0</Text>
                <Text style={styles.statLabel}>seguidores</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>0</Text>
                <Text style={styles.statLabel}>seguindo</Text>
              </View>
            </View>
          </View>

          <View style={styles.profileDetails}>
            <Text style={styles.profileName}>{profileUser.name}</Text>
            {profileUser.city && profileUser.state && (
              <Text style={styles.profileLocation}>
                📍 {profileUser.city}, {profileUser.state}
              </Text>
            )}
          </View>

          <View style={styles.actionButtons}>
            {isOwnProfile ? (
              <TouchableOpacity style={styles.editButton} onPress={handleEditProfile}>
                <Text style={styles.editButtonText}>Editar perfil</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity style={styles.followButton}>
                  <Text style={styles.followButtonText}>Seguir</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.messageButton}>
                  <Text style={styles.messageButtonText}>Mensagem</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Posts Grid */}
        <View style={styles.postsSection}>
          <View style={styles.postsTabs}>
            <TouchableOpacity style={[styles.tab, styles.activeTab]}>
              <Ionicons name="grid-outline" size={24} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.tab}>
              <Ionicons name="person-outline" size={24} color="#999" />
            </TouchableOpacity>
          </View>

          {userPosts.length > 0 ? (
            <FlatList
              data={userPosts}
              renderItem={renderPostItem}
              keyExtractor={(item) => item.id.toString()}
              numColumns={3}
              scrollEnabled={false}
              contentContainerStyle={styles.postsGrid}
            />
          ) : (
            renderEmptyPosts()
          )}
        </View>
      </ScrollView>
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
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#dbdbdb',
  },
  username: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  content: {
    flex: 1,
  },
  profileInfo: {
    padding: 15,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  profileAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 20,
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  statLabel: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
  profileDetails: {
    marginBottom: 15,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 5,
  },
  profileLocation: {
    fontSize: 14,
    color: '#999',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  followButton: {
    flex: 1,
    backgroundColor: '#405de6',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  followButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  messageButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  messageButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  postsSection: {
    flex: 1,
  },
  postsTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#dbdbdb',
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#000',
  },
  postsGrid: {
    padding: 1,
  },
  postItem: {
    width: imageSize,
    height: imageSize,
    margin: 1,
    position: 'relative',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  postOverlay: {
    position: 'absolute',
    top: 5,
    right: 5,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  postLikes: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#dbdbdb',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  shareButton: {
    backgroundColor: '#405de6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 20,
  },
  backButton: {
    paddingHorizontal: 5,
    paddingVertical: 10,
    borderRadius: 6,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});




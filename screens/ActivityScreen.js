import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DateUtils } from '../utils/DateUtils';

export default function ActivityScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('following');


  const followingActivities = [
    {
      id: 1,
      type: 'like',
      user: { username: 'joao123', avatar: 'https://labes.inf.ufes.br/wp-content/uploads/sem-foto.jpg' },
      post: { image: '' },
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      type: 'follow',
      user: { username: 'maria_silva', avatar: 'https://labes.inf.ufes.br/wp-content/uploads/sem-foto.jpg' },
      followedUser: { username: 'carlos_dev' },
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 3,
      type: 'comment',
      user: { username: 'ana_costa', avatar: 'https://labes.inf.ufes.br/wp-content/uploads/sem-foto.jpg' },
      post: { image: 'https://static.todamateria.com.br/upload/pa/is/paisagem-natural-og.jpg' },
      comment: 'Que foto incrível! 😍',
      timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const yourActivities = [
    {
      id: 1,
      type: 'like',
      user: { username: 'pedro_santos', avatar: 'https://labes.inf.ufes.br/wp-content/uploads/sem-foto.jpg' },
      post: { image: 'https://static.todamateria.com.br/upload/pa/is/paisagem-natural-og.jpg' },
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      type: 'follow',
      user: { username: 'lucia_ferreira', avatar: 'https://labes.inf.ufes.br/wp-content/uploads/sem-foto.jpg' },
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 3,
      type: 'comment',
      user: { username: 'rafael_lima', avatar: 'https://labes.inf.ufes.br/wp-content/uploads/sem-foto.jpg' },
      post: { image: 'https://static.todamateria.com.br/upload/pa/is/paisagem-natural-og.jpg' },
      comment: 'Parabéns pelo post!',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const renderActivityItem = (activity) => {
    const getActivityText = () => {
      switch (activity.type) {
        case 'like':
          return activeTab === 'following' 
            ? `curtiu uma publicação`
            : `curtiu sua publicação`;
        case 'follow':
          return activeTab === 'following'
            ? `começou a seguir ${activity.followedUser.username}`
            : `começou a seguir você`;
        case 'comment':
          return activeTab === 'following'
            ? `comentou: "${activity.comment}"`
            : `comentou: "${activity.comment}"`;
        default:
          return '';
      }
    };

    const getActivityIcon = () => {
      switch (activity.type) {
        case 'like':
          return <Ionicons name="heart" size={16} color="#ff3040" />;
        case 'follow':
          return <Ionicons name="person-add" size={16} color="#405de6" />;
        case 'comment':
          return <Ionicons name="chatbubble" size={16} color="#405de6" />;
        default:
          return null;
      }
    };

    return (
      <TouchableOpacity key={activity.id} style={styles.activityItem}>
        <Image 
          source={{ uri: activity.user.avatar }} 
          style={styles.userAvatar} 
        />
        <View style={styles.activityContent}>
          <Text style={styles.activityText}>
            <Text style={styles.username}>{activity.user.username}</Text>
            {' '}
            {getActivityText()}
          </Text>
          <Text style={styles.timestamp}>
            {DateUtils.formatTimestamp(activity.timestamp)}
          </Text>
        </View>
        <View style={styles.activityRight}>
          {activity.post ? (
            <Image 
              source={{ uri: activity.post.image }} 
              style={styles.postThumbnail} 
            />
          ) : (
            <TouchableOpacity style={styles.followButton}>
              <Text style={styles.followButtonText}>Seguir</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.activityIcon}>
          {getActivityIcon()}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="heart-outline" size={60} color="#dbdbdb" />
      <Text style={styles.emptyTitle}>
        {activeTab === 'following' ? 'Atividade de quem você segue' : 'Atividade em suas publicações'}
      </Text>
      <Text style={styles.emptySubtext}>
        {activeTab === 'following' 
          ? 'Quando as pessoas que você segue curtirem e comentarem publicações, você verá aqui.'
          : 'Quando alguém curtir ou comentar uma de suas publicações, você verá aqui.'
        }
      </Text>
    </View>
  );

  const currentActivities = activeTab === 'following' ? followingActivities : yourActivities;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Atividade</Text>
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'following' && styles.activeTab]}
          onPress={() => setActiveTab('following')}
        >
          <Text style={[styles.tabText, activeTab === 'following' && styles.activeTabText]}>
            Seguindo
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'you' && styles.activeTab]}
          onPress={() => setActiveTab('you')}
        >
          <Text style={[styles.tabText, activeTab === 'you' && styles.activeTabText]}>
            Você
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {currentActivities.length > 0 ? (
          <View style={styles.activitiesList}>
            {currentActivities.map(renderActivityItem)}
          </View>
        ) : (
          renderEmptyState()
        )}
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
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#dbdbdb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  tabsContainer: {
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
  tabText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#000',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  activitiesList: {
    padding: 15,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
    marginRight: 10,
  },
  activityText: {
    fontSize: 14,
    color: '#000',
    lineHeight: 18,
    marginBottom: 2,
  },
  username: {
    fontWeight: 'bold',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  activityRight: {
    alignItems: 'center',
  },
  postThumbnail: {
    width: 40,
    height: 40,
    borderRadius: 4,
  },
  followButton: {
    backgroundColor: '#405de6',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 4,
  },
  followButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  activityIcon: {
    position: 'absolute',
    bottom: 8,
    left: 32,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
  },
});


// screens/Admin/AdminProjectDetailScreen.js
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { projectService, taskService } from '../../services/api';

const AdminProjectDetailScreen = ({ route, navigation }) => {
  const { projectId, members: initialMembers } = route.params;
  const [project, setProject] = useState(null);
  const [members, setMembers] = useState(initialMembers || []);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredMembers, setFilteredMembers] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(30))[0];

  useEffect(() => {
    fetchProjectData();
  }, []);

  useEffect(() => {
    if (project) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [project]);

  // Effect untuk filter members
  useEffect(() => {
    if (activeTab === 'members') {
      if (searchQuery.trim() === '') {
        setFilteredMembers(members);
      } else {
        const filtered = members.filter(member =>
          member.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          member.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          member.role?.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredMembers(filtered);
      }
    }
  }, [searchQuery, members, activeTab]);

  // Effect untuk filter tasks
  useEffect(() => {
    if (activeTab === 'tasks') {
      if (searchQuery.trim() === '') {
        setFilteredTasks(tasks);
      } else {
        const filtered = tasks.filter(task =>
          task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          task.assignee?.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          task.status?.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredTasks(filtered);
      }
    }
  }, [searchQuery, tasks, activeTab]);

  // Reset search ketika ganti tab
  useEffect(() => {
    setSearchQuery('');
    setFilteredMembers(members);
    setFilteredTasks(tasks);
  }, [activeTab, members, tasks]);

  const fetchProjectData = async () => {
    try {
      setLoading(true);
      const [projectResponse, tasksResponse] = await Promise.all([
        projectService.getProjectById(projectId),
        taskService.getProjectTasks(projectId)
      ]);

      console.log('🔍 Project Response:', projectResponse);
      console.log('🔍 Tasks Response:', tasksResponse);

      const projectData = projectResponse.Project || projectResponse.project || projectResponse;
      const tasksData = tasksResponse.tasks || tasksResponse.Tasks || tasksResponse.data || tasksResponse;

      setProject(projectData);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
      setFilteredTasks(Array.isArray(tasksData) ? tasksData : []);
      
    } catch (error) {
      console.error('❌ Error fetching project data:', error);
      Alert.alert('Error', 'Failed to load project details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProjectData();
  };

  const handleTaskPress = (task) => {
    navigation.navigate('AdminTaskDetail', { 
      taskId: task.id,
      projectId: projectId
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'todo':
        return 'bg-red-500';
      case 'in-progress':
      case 'in_progress':
        return 'bg-blue-500';
      case 'done':
      case 'completed':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'todo':
        return 'alert-circle-outline';
      case 'in-progress':
      case 'in_progress':
        return 'sync-outline';
      case 'done':
      case 'completed':
        return 'checkmark-done-outline';
      default:
        return 'ellipse-outline';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString || dateString === '0001-01-01T00:00:00Z') {
      return 'Not set';
    }
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getProgressStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(task => 
      task.status?.toLowerCase() === 'done' || 
      task.status?.toLowerCase() === 'completed'
    ).length;
    const inProgress = tasks.filter(task => 
      task.status?.toLowerCase() === 'in-progress' || 
      task.status?.toLowerCase() === 'in_progress'
    ).length;
    const todo = tasks.filter(task => 
      task.status?.toLowerCase() === 'todo'
    ).length;

    return { total, completed, inProgress, todo, progress: total > 0 ? Math.round((completed / total) * 100) : 0 };
  };

  const renderOverview = () => {
    const stats = getProgressStats();
    
    return (
      <ScrollView className="flex-1 p-6" showsVerticalScrollIndicator={false}>
        {/* Project Stats */}
        <View className="flex-row flex-wrap justify-between mb-6">
          <View className="w-[48%] bg-white rounded-3xl p-5 mb-4 shadow-2xl border border-gray-100">
            <View className="w-12 h-12 rounded-2xl bg-purple-100 items-center justify-center mb-3">
              <Ionicons name="list-outline" size={24} color="#8b5cf6" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 mb-1">{stats.total}</Text>
            <Text className="text-sm font-semibold text-gray-600">Total Tasks</Text>
          </View>

          <View className="w-[48%] bg-white rounded-3xl p-5 mb-4 shadow-2xl border border-gray-100">
            <View className="w-12 h-12 rounded-2xl bg-green-100 items-center justify-center mb-3">
              <Ionicons name="checkmark-done-outline" size={24} color="#10b981" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 mb-1">{stats.completed}</Text>
            <Text className="text-sm font-semibold text-gray-600">Completed</Text>
          </View>

          <View className="w-[48%] bg-white rounded-3xl p-5 mb-4 shadow-2xl border border-gray-100">
            <View className="w-12 h-12 rounded-2xl bg-blue-100 items-center justify-center mb-3">
              <Ionicons name="sync-outline" size={24} color="#3b82f6" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 mb-1">{stats.inProgress}</Text>
            <Text className="text-sm font-semibold text-gray-600">In Progress</Text>
          </View>

          <View className="w-[48%] bg-white rounded-3xl p-5 mb-4 shadow-2xl border border-gray-100">
            <View className="w-12 h-12 rounded-2xl bg-red-100 items-center justify-center mb-3">
              <Ionicons name="alert-circle-outline" size={24} color="#ef4444" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 mb-1">{stats.todo}</Text>
            <Text className="text-sm font-semibold text-gray-600">To Do</Text>
          </View>
        </View>

        {/* Progress Section */}
        <View className="bg-white rounded-3xl p-6 mb-6 shadow-2xl border border-gray-100">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-xl font-bold text-gray-800">Project Progress</Text>
            <Text className="text-2xl font-bold text-green-500">{stats.progress}%</Text>
          </View>
          <View className="h-3 bg-gray-200 rounded-full overflow-hidden mb-3">
            <View 
              className={`h-full rounded-full ${getStatusColor('completed')}`}
              style={{ width: `${stats.progress}%` }}
            />
          </View>
          <Text className="text-sm text-gray-600 text-center">
            {stats.completed} of {stats.total} tasks completed
          </Text>
        </View>

        {/* Project Details */}
        <View className="bg-white rounded-3xl p-6 shadow-2xl border border-gray-100">
          <Text className="text-xl font-bold text-gray-800 mb-6">Project Details</Text>
          
          <View className="space-y-5">
            <View className="flex-row items-start">
              <View className="w-10 h-10 rounded-2xl bg-purple-100 items-center justify-center mr-4">
                <Ionicons name="document-text-outline" size={20} color="#8b5cf6" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-gray-500 mb-1">Description</Text>
                <Text className="text-base text-gray-800 leading-6">
                  {project?.deskripsi || 'No description provided'}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-2xl bg-blue-100 items-center justify-center mr-4">
                <Ionicons name="person-outline" size={20} color="#3b82f6" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-gray-500 mb-1">Project Manager</Text>
                <Text className="text-base font-semibold text-gray-800">
                  {project?.manager?.username || 'Not assigned'}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-2xl bg-green-100 items-center justify-center mr-4">
                <Ionicons name="calendar-outline" size={20} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-gray-500 mb-1">Created</Text>
                <Text className="text-base font-semibold text-gray-800">
                  {formatDate(project?.created_at)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderMemberItem = ({ item }) => (
    <View className="bg-white rounded-3xl p-5 mb-4 shadow-2xl border border-gray-100">
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-row items-center flex-1">
          <LinearGradient
            colors={['#8b5cf6', '#ec4899']}
            className="w-12 h-12 rounded-2xl items-center justify-center mr-4"
          >
            <Text className="text-base font-bold text-white">
              {item.username?.charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
          <View className="flex-1">
            <Text className="text-base font-bold text-gray-800 mb-1">
              {item.username}
            </Text>
            <Text className="text-sm text-gray-600">{item.email}</Text>
          </View>
        </View>
        <View className={`px-3 py-2 rounded-full ${
          item.role === 'manager' ? 'bg-blue-500' : 
          item.role === 'admin' ? 'bg-purple-500' : 'bg-green-500'
        }`}>
          <View className="flex-row items-center">
            <Ionicons 
              name={item.role === 'manager' ? 'briefcase' : 
                    item.role === 'admin' ? 'shield-checkmark' : 'person'} 
              size={12} 
              color="#ffffff" 
            />
            <Text className="text-xs font-bold text-white ml-1">
              {item.role?.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
      <View className="border-t border-gray-100 pt-3">
        <Text className="text-xs text-gray-500 font-medium">
          Member since {formatDate(item.created_at)}
        </Text>
      </View>
    </View>
  );

  const renderTaskItem = ({ item }) => (
    <TouchableOpacity
      className="bg-white rounded-3xl p-5 mb-4 shadow-2xl border border-gray-100"
      onPress={() => handleTaskPress(item)}
      activeOpacity={0.8}
    >
      <View className="flex-row items-start justify-between mb-3">
        <View className="flex-row items-start flex-1 mr-3">
          <View className="mt-1 mr-3">
            <Ionicons 
              name={getStatusIcon(item.status)} 
              size={20} 
              color={getStatusColor(item.status).replace('bg-', '#').replace('-500', '')} 
            />
          </View>
          <Text className="text-base font-bold text-gray-800 flex-1 leading-6" numberOfLines={2}>
            {item.title}
          </Text>
        </View>
        <View className={`px-3 py-1 rounded-full ${getStatusColor(item.status)}`}>
          <Text className="text-xs font-bold text-white">
            {item.status?.replace('-', ' ').toUpperCase()}
          </Text>
        </View>
      </View>

      {item.description && (
        <Text className="text-sm text-gray-600 leading-5 mb-4" numberOfLines={2}>
          {item.description}
        </Text>
      )}

      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View className="w-8 h-8 rounded-full bg-purple-500 items-center justify-center mr-3">
            <Text className="text-xs font-bold text-white">
              {item.assignee?.username?.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
          <View>
            <Text className="text-xs font-semibold text-gray-500">Assigned to</Text>
            <Text className="text-sm font-bold text-gray-800">
              {item.assignee?.username || 'Unassigned'}
            </Text>
          </View>
        </View>

        {item.due_date && (
          <View className="flex-row items-center bg-gray-100 px-3 py-2 rounded-full">
            <Ionicons name="calendar-outline" size={14} color="#6b7280" />
            <Text className="text-xs font-semibold text-gray-600 ml-2">
              Due {formatDate(item.due_date)}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gradient-to-br from-purple-50 to-blue-50">
        <ActivityIndicator size="large" color="#8b5cf6" />
        <Text className="mt-4 text-lg font-semibold text-gray-700">Loading Project Details...</Text>
        <Text className="mt-2 text-sm text-gray-500">Please wait while we fetch project information</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <LinearGradient
        colors={['#8b5cf6', '#7c3aed', '#6d28d9']}
        className="pt-16 pb-6 rounded-b-3xl shadow-2xl"
      >
        <View className="px-6">
          <View className="flex-row items-center justify-between mb-4">
            <TouchableOpacity 
              className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={20} color="#ffffff" />
            </TouchableOpacity>
            
            <View className="flex-1 mx-4">
              <Text className="text-2xl font-bold text-white text-center mb-1" numberOfLines={1}>
                {project?.nama}
              </Text>
              <Text className="text-purple-100 text-sm text-center" numberOfLines={2}>
                {project?.deskripsi || 'Project details and management'}
              </Text>
            </View>

            <View className="flex-row items-center bg-white/20 px-3 py-2 rounded-full">
              <Ionicons name="rocket-outline" size={16} color="#ffffff" />
              <Text className="text-white text-xs font-bold ml-1">Active</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <Animated.View 
        className="flex-1"
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }}
      >
        {/* Tab Navigation */}
        <View className="bg-white mx-4 mt-4 rounded-2xl p-1 shadow-2xl border border-gray-100">
          <View className="flex-row">
            {['overview', 'members', 'tasks'].map((tab) => (
              <TouchableOpacity
                key={tab}
                className={`flex-1 flex-row items-center justify-center py-3 rounded-xl ${
                  activeTab === tab ? 'bg-purple-50' : ''
                }`}
                onPress={() => setActiveTab(tab)}
              >
                <Ionicons 
                  name={
                    tab === 'overview' ? 'grid-outline' :
                    tab === 'members' ? 'people-outline' : 'list-outline'
                  } 
                  size={18} 
                  color={activeTab === tab ? '#8b5cf6' : '#6b7280'} 
                />
                <Text className={`text-sm font-semibold ml-2 ${
                  activeTab === tab ? 'text-purple-500' : 'text-gray-500'
                }`}>
                  {tab === 'overview' ? 'Overview' :
                   tab === 'members' ? `Members (${members.length})` :
                   `Tasks (${tasks.length})`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Search Bar for Members/Tasks */}
        {(activeTab === 'members' || activeTab === 'tasks') && (
          <View className="px-4 pt-4 pb-2">
            <View className="bg-white rounded-2xl px-4 py-3 shadow-lg border border-gray-100">
              <View className="flex-row items-center">
                <Ionicons name="search" size={20} color="#8b5cf6" />
                <TextInput
                  className="flex-1 ml-3 text-base text-gray-800"
                  placeholder={
                    activeTab === 'members' 
                      ? 'Search members by name, email, or role...' 
                      : 'Search tasks by title, description, or assignee...'
                  }
                  placeholderTextColor="#9ca3af"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery ? (
                  <TouchableOpacity 
                    onPress={() => setSearchQuery('')}
                    className="p-1"
                  >
                    <Ionicons name="close-circle" size={20} color="#9ca3af" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>
        )}

        {/* Content Area */}
        <View className="flex-1">
          {activeTab === 'overview' && renderOverview()}
          
          {activeTab === 'members' && (
            <FlatList
              data={filteredMembers}
              renderItem={renderMemberItem}
              keyExtractor={(item) => item.id?.toString()}
              contentContainerStyle={{ padding: 16 }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#8b5cf6']}
                  tintColor="#8b5cf6"
                />
              }
              ListEmptyComponent={
                <View className="items-center justify-center py-20 px-8">
                  <View className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-100 to-blue-100 items-center justify-center mb-6 border-2 border-white shadow-lg">
                    <Ionicons 
                      name={searchQuery ? "search-outline" : "people-outline"} 
                      size={64} 
                      color="#8b5cf6" 
                    />
                  </View>
                  <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
                    {searchQuery ? "No Members Found" : "No Team Members"}
                  </Text>
                  <Text className="text-base text-gray-600 text-center leading-6">
                    {searchQuery 
                      ? `No members found matching "${searchQuery}". Try a different search term.`
                      : "This project doesn't have any team members assigned yet."
                    }
                  </Text>
                  {searchQuery && (
                    <TouchableOpacity 
                      className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl px-6 py-3 mt-6 shadow-lg"
                      onPress={() => setSearchQuery('')}
                    >
                      <Text className="text-white text-base font-semibold">Clear Search</Text>
                    </TouchableOpacity>
                  )}
                </View>
              }
              showsVerticalScrollIndicator={false}
            />
          )}

          {activeTab === 'tasks' && (
            <FlatList
              data={filteredTasks}
              renderItem={renderTaskItem}
              keyExtractor={(item) => item.id?.toString()}
              contentContainerStyle={{ padding: 16 }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#8b5cf6']}
                  tintColor="#8b5cf6"
                />
              }
              ListEmptyComponent={
                <View className="items-center justify-center py-20 px-8">
                  <View className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-100 to-blue-100 items-center justify-center mb-6 border-2 border-white shadow-lg">
                    <Ionicons 
                      name={searchQuery ? "search-outline" : "list-outline"} 
                      size={64} 
                      color="#8b5cf6" 
                    />
                  </View>
                  <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
                    {searchQuery ? "No Tasks Found" : "No Tasks Yet"}
                  </Text>
                  <Text className="text-base text-gray-600 text-center leading-6">
                    {searchQuery 
                      ? `No tasks found matching "${searchQuery}". Try a different search term.`
                      : "This project doesn't have any tasks created yet."
                    }
                  </Text>
                  {searchQuery && (
                    <TouchableOpacity 
                      className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl px-6 py-3 mt-6 shadow-lg"
                      onPress={() => setSearchQuery('')}
                    >
                      <Text className="text-white text-base font-semibold">Clear Search</Text>
                    </TouchableOpacity>
                  )}
                </View>
              }
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </Animated.View>
    </View>
  );
};

export default AdminProjectDetailScreen;
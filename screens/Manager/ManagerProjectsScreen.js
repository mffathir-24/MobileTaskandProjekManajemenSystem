// screens/Manager/ManagerProjectsScreen.js
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { projectService, taskService } from '../../services/api';

const ManagerProjectsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (!loading && projects.length > 0) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [loading, projects]);

  // Fungsi untuk menghitung progress berdasarkan task status
  const calculateProjectProgress = (tasks) => {
    if (!tasks || tasks.length === 0) return 0;
    
    const completedTasks = tasks.filter(task => 
      task.status?.toLowerCase() === 'done'
    ).length;
    
    return Math.round((completedTasks / tasks.length) * 100);
  };

  // Fungsi untuk mendapatkan data lengkap setiap project
  const fetchProjectDetails = async (projectId) => {
    try {
      const [tasksResponse, membersResponse] = await Promise.all([
        taskService.getProjectTasks(projectId),
        projectService.getProjectMembers(projectId).catch(() => ({ members: [] })) // Fallback jika error
      ]);

      const tasksData = tasksResponse.tasks || tasksResponse.Tasks || tasksResponse.data || tasksResponse;
      const membersData = membersResponse.members || membersResponse.Members || membersResponse.data || membersResponse;

      return {
        task_count: Array.isArray(tasksData) ? tasksData.length : 0,
        member_count: Array.isArray(membersData) ? membersData.length : 0,
        progress: calculateProjectProgress(Array.isArray(tasksData) ? tasksData : [])
      };
    } catch (error) {
      console.error(`Error fetching details for project ${projectId}:`, error);
      return {
        task_count: 0,
        member_count: 0,
        progress: 0
      };
    }
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const response = await projectService.getAllProjects();
      
      const projectsData = response.Project || response.Projects || response.projects || response.data || response;
      
      if (Array.isArray(projectsData)) {
        // Fetch additional details for each project
        const projectsWithDetails = await Promise.all(
          projectsData.map(async (project) => {
            const details = await fetchProjectDetails(project.id);
            return {
              ...project,
              task_count: details.task_count,
              member_count: details.member_count,
              progress: details.progress
            };
          })
        );
        
        setProjects(projectsWithDetails);
      } else {
        setProjects([]);
      }
      
    } catch (error) {
      console.error('❌ Error fetching projects:', error);
      Alert.alert('Error', 'Failed to fetch projects');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProjects();
  }, []);

  const handleDeleteProject = (projectId, projectName) => {
    Alert.alert(
      'Delete Project',
      `Are you sure you want to delete "${projectName}"? This action cannot be undone.`,
      [
        { 
          text: 'Cancel', 
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await projectService.deleteProject(projectId);
              Alert.alert('Success', 'Project deleted successfully');
              fetchProjects();
            } catch (error) {
              Alert.alert('Error', error.response?.data?.error || 'Failed to delete project');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getProgressColor = (progress) => {
    if (progress >= 80) return '#10b981';
    if (progress >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getSafeValue = (value, fallback = 0) => {
    return value !== undefined ? value : fallback;
  };

  const renderProjectItem = ({ item, index }) => (
    <Animated.View
      className="mb-5"
      style={{
        opacity: fadeAnim,
        transform: [{
          translateY: fadeAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [50, 0],
          }),
        }],
      }}
    >
      <TouchableOpacity
        activeOpacity={0.95}
        onPress={() => navigation.navigate('ManagerProjectDetail', { projectId: item.id })}
        className="bg-white rounded-3xl overflow-hidden shadow-xl"
      >
        {/* Header with Gradient */}
        <LinearGradient
          colors={['#4facfe', '#00f2fe']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="p-5"
        >
          <View className="flex-row items-center mb-4">
            <View className="mr-4">
              <LinearGradient
                colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.15)']}
                className="w-14 h-14 rounded-2xl items-center justify-center border-2 border-white/30"
              >
                <Ionicons name="briefcase" size={26} color="#fff" />
              </LinearGradient>
            </View>
            
            <View className="flex-1">
              <Text className="text-xl font-bold text-white mb-1" numberOfLines={1}>
                {getSafeValue(item.nama, 'Unnamed Project')}
              </Text>
              <Text className="text-sm text-white/80 font-medium">
                Created: {formatDate(item.created_at)}
              </Text>
            </View>

            <TouchableOpacity
              className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
              onPress={() => handleDeleteProject(item.id, item.nama)}
            >
              <Ionicons name="ellipsis-horizontal" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Progress Section */}
          <View>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-sm text-white/90 font-semibold">Project Progress</Text>
              <Text className="text-base text-white font-bold">
                {getSafeValue(item.progress, 0)}%
              </Text>
            </View>
            <View className="h-2 bg-white/30 rounded-full overflow-hidden">
              <View 
                className="h-full rounded-full"
                style={{ 
                  width: `${getSafeValue(item.progress, 0)}%`,
                  backgroundColor: getProgressColor(getSafeValue(item.progress, 0))
                }} 
              />
            </View>
          </View>
        </LinearGradient>

        {/* Body Content */}
        <View className="p-5">
          {/* Description */}
          <Text className="text-sm text-gray-600 leading-6 mb-5" numberOfLines={3}>
            {getSafeValue(item.deskripsi, 'No description provided for this project.')}
          </Text>

          {/* Stats Cards */}
          <View className="flex-row gap-3 mb-5">
            <View className="flex-1 bg-blue-50 rounded-2xl p-4">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-8 h-8 rounded-full bg-blue-100 items-center justify-center">
                  <Ionicons name="people" size={16} color="#4facfe" />
                </View>
                <Text className="text-2xl font-bold text-blue-600">
                  {getSafeValue(item.member_count, 0)}
                </Text>
              </View>
              <Text className="text-xs text-gray-600 font-semibold">Members</Text>
            </View>

            <View className="flex-1 bg-purple-50 rounded-2xl p-4">
              <View className="flex-row items-center justify-between mb-2">
                <View className="w-8 h-8 rounded-full bg-purple-100 items-center justify-center">
                  <Ionicons name="list" size={16} color="#a78bfa" />
                </View>
                <Text className="text-2xl font-bold text-purple-600">
                  {getSafeValue(item.task_count, 0)}
                </Text>
              </View>
              <Text className="text-xs text-gray-600 font-semibold">Tasks</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View className="flex-row gap-2">
            <TouchableOpacity
              className="flex-1 bg-blue-500 py-3.5 rounded-xl flex-row items-center justify-center"
              onPress={() => navigation.navigate('EditProject', { 
                projectId: item.id,
                projectData: item 
              })}
            >
              <Ionicons name="create-outline" size={18} color="#fff" />
              <Text className="text-sm font-bold text-white ml-2">Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-1 bg-purple-500 py-3.5 rounded-xl flex-row items-center justify-center"
              onPress={() => navigation.navigate('ManageMembers', { 
                projectId: item.id,
                projectName: item.nama 
              })}
            >
              <Ionicons name="people-outline" size={18} color="#fff" />
              <Text className="text-sm font-bold text-white ml-2">Members</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-1 bg-green-500 py-3.5 rounded-xl flex-row items-center justify-center"
              onPress={() => navigation.navigate('ManagerProjectDetail', { projectId: item.id })}
            >
              <Ionicons name="eye-outline" size={18} color="#fff" />
              <Text className="text-sm font-bold text-white ml-2">View</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#4facfe" />
        <Text className="mt-4 text-base text-gray-600 font-medium">Loading your projects...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Modern Header with Gradient */}
      <LinearGradient
        colors={['#4facfe', '#00f2fe']}
        className="pt-14 pb-8 px-6"
      >
        <View className="flex-row items-end justify-between">
          <View className="flex-1">
            <Text className="text-4xl font-bold text-white mb-2">My Projects</Text>
            <Text className="text-base text-white/90 font-medium">
              {projects.length} project{projects.length !== 1 ? 's' : ''} • Managed by you
            </Text>
          </View>

          {/* Stats Badge */}
          <View className="bg-white/20 rounded-2xl px-5 py-3 backdrop-blur-sm">
            <Text className="text-3xl font-bold text-white text-center mb-1">
              {projects.length}
            </Text>
            <Text className="text-xs text-white/80 font-semibold">Total</Text>
          </View>
        </View>
      </LinearGradient>

      <FlatList
        data={projects}
        renderItem={renderProjectItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ 
          padding: 20, 
          paddingBottom: 100,
          flexGrow: projects.length === 0 ? 1 : undefined 
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4facfe']}
            tintColor="#4facfe"
          />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-20 px-8">
            <View className="w-32 h-32 rounded-full bg-blue-50 items-center justify-center mb-6">
              <Ionicons name="folder-open-outline" size={64} color="#4facfe" />
            </View>
            
            <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
              No Projects Found
            </Text>
            
            <Text className="text-base text-gray-500 text-center leading-6 mb-8">
              {user ? 
                "You don't have any projects yet. Create your first project to get started!" :
                "Unable to load projects. Please check your authentication."
              }
            </Text>
            
            <TouchableOpacity
              className="bg-blue-500 py-4 px-8 rounded-xl shadow-lg"
              onPress={() => navigation.navigate('CreateProject')}
            >
              <View className="flex-row items-center">
                <Ionicons name="add-circle-outline" size={22} color="#fff" />
                <Text className="text-base font-bold text-white ml-2">Create First Project</Text>
              </View>
            </TouchableOpacity>
            
            {/* Debug Info */}
            <View className="mt-8 bg-gray-100 p-4 rounded-xl self-stretch">
              <Text className="text-xs text-gray-600 font-mono mb-1">Debug Info:</Text>
              <Text className="text-xs text-gray-600 font-mono mb-1">User ID: {user?.id || 'Not found'}</Text>
              <Text className="text-xs text-gray-600 font-mono">User Role: {user?.role || 'Unknown'}</Text>
            </View>
          </View>
        }
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        className="absolute right-6 bottom-6 w-16 h-16 rounded-full shadow-2xl"
        onPress={() => navigation.navigate('CreateProject')}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={['#4facfe', '#00f2fe']}
          className="w-16 h-16 rounded-full items-center justify-center"
        >
          <Ionicons name="add" size={32} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

export default ManagerProjectsScreen;
// screens/Admin/AdminProjectsScreen.js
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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { projectService, taskService } from '../../services/api';

const AdminProjectsScreen = ({ navigation }) => {
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(30))[0];

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (projects.length > 0) {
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
        })
      ]).start();
    }
  }, [projects]);

  useEffect(() => {
    filterProjects();
  }, [searchQuery, projects]);

  // Fungsi untuk menghitung progress berdasarkan task status
  const calculateProjectProgress = (tasks) => {
    if (!tasks || tasks.length === 0) return 0;
    
    const completedTasks = tasks.filter(task => 
      task.status?.toLowerCase() === 'done' || 
      task.status?.toLowerCase() === 'completed'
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

      const tasksData = tasksResponse?.tasks || tasksResponse?.Tasks || tasksResponse?.data || tasksResponse || [];
      const membersData = membersResponse?.members || membersResponse?.Members || membersResponse?.data || membersResponse || [];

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
      
      console.log('🔍 === DEBUG PROJECTS DATA ===');
      console.log('Full response:', response);
      
      const projectsData = response.Project || response.Projects || response.projects || response.data || response;
      
      console.log('Projects data:', projectsData);
      console.log('Is array?', Array.isArray(projectsData));
      console.log('Projects count:', Array.isArray(projectsData) ? projectsData.length : 0);
      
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

  const filterProjects = () => {
    if (!searchQuery) {
      setFilteredProjects(projects);
      return;
    }

    const filtered = projects.filter(project =>
      project.nama?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.deskripsi?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.manager?.username?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredProjects(filtered);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProjects();
  }, []);

  const handleViewProjectDetail = async (projectId) => {
    try {
      const members = await projectService.getProjectMembers(projectId);
      navigation.navigate('AdminProjectDetail', { 
        projectId,
        members: members.members || []
      });
    } catch (error) {
      console.error('Error fetching project members:', error);
      Alert.alert('Error', 'Failed to load project details');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString || dateString === '0001-01-01T00:00:00Z') {
      return 'Not specified';
    }
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getProgressColor = (progress) => {
    if (progress >= 80) return '#10b981';
    if (progress >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getSafeValue = (value, fallback = 0) => {
    return value !== undefined ? value : fallback;
  };

  const ProjectCard = ({ project, index }) => (
    <Animated.View 
      className="bg-white rounded-3xl mb-4 mx-4 shadow-2xl border border-gray-100"
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }]
      }}
    >
      <TouchableOpacity
        className="overflow-hidden"
        onPress={() => handleViewProjectDetail(project.id)}
        activeOpacity={0.8}
      >
        {/* Header dengan Gradient */}
        <LinearGradient
          colors={['#8b5cf6', '#7c3aed', '#6d28d9']}
          className="px-6 py-5"
        >
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center flex-1">
              <View className="w-12 h-12 rounded-2xl bg-white/20 items-center justify-center mr-4">
                <Ionicons name="folder-open" size={24} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-xl font-bold text-white mb-1" numberOfLines={1}>
                  {project.nama || 'Unnamed Project'}
                </Text>
                <Text className="text-purple-100 text-sm">
                  Created: {formatDate(project.created_at)}
                </Text>
              </View>
            </View>
            <View className={`flex-row items-center px-3 py-2 rounded-full ${
              getSafeValue(project.progress, 0) === 100 ? 'bg-green-500/80' : 'bg-white/20'
            }`}>
              <Ionicons 
                name={getSafeValue(project.progress, 0) === 100 ? "checkmark" : "flash"} 
                size={14} 
                color="#ffffff" 
              />
              <Text className="text-white text-xs font-bold ml-1">
                {getSafeValue(project.progress, 0) === 100 ? 'Completed' : 'Active'}
              </Text>
            </View>
          </View>

          {/* Progress Section - REAL PROGRESS */}
          <View className="mt-3">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-sm text-white/90 font-semibold">Project Progress</Text>
              <Text className="text-base text-white font-bold">
                {getSafeValue(project.progress, 0)}%
              </Text>
            </View>
            <View className="h-2 bg-white/30 rounded-full overflow-hidden">
              <View 
                className="h-full rounded-full"
                style={{ 
                  width: `${getSafeValue(project.progress, 0)}%`,
                  backgroundColor: getProgressColor(getSafeValue(project.progress, 0))
                }} 
              />
            </View>
          </View>
        </LinearGradient>

        {/* Body Content */}
        <View className="p-6">
          {/* Description */}
          <Text className="text-base text-gray-600 leading-6 mb-6" numberOfLines={3}>
            {project.deskripsi || 'No description provided for this project.'}
          </Text>

          {/* Stats Row - REAL DATA */}
          <View className="flex-row justify-between mb-6">
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-xl bg-purple-100 items-center justify-center mr-3">
                <Ionicons name="people" size={18} color="#8b5cf6" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-gray-800">Members</Text>
                <Text className="text-xs text-gray-500">{getSafeValue(project.member_count, 0)} people</Text>
              </View>
            </View>

            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-xl bg-blue-100 items-center justify-center mr-3">
                <Ionicons name="checkmark-circle" size={18} color="#3b82f6" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-gray-800">Tasks</Text>
                <Text className="text-xs text-gray-500">{getSafeValue(project.task_count, 0)} total</Text>
              </View>
            </View>

            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-xl bg-green-100 items-center justify-center mr-3">
                <Ionicons name="time" size={18} color="#10b981" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-gray-800">Progress</Text>
                <Text className="text-xs text-gray-500">{getSafeValue(project.progress, 0)}% done</Text>
              </View>
            </View>
          </View>

          {/* Manager Info */}
          <View className="flex-row items-center justify-between bg-gray-50 rounded-2xl p-4 border border-gray-200">
            <View className="flex-row items-center flex-1">
              <View className="w-10 h-10 rounded-full bg-white items-center justify-center mr-3 shadow-sm">
                <Ionicons name="person-circle" size={20} color="#8b5cf6" />
              </View>
              <View>
                <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Project Manager
                </Text>
                <Text className="text-sm font-bold text-gray-800">
                  {project.manager?.username || 'Not assigned'}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center bg-white px-3 py-2 rounded-full border border-purple-200">
              <Text className="text-purple-600 text-sm font-semibold mr-2">View Details</Text>
              <Ionicons name="arrow-forward" size={14} color="#8b5cf6" />
            </View>
          </View>
        </View>

        {/* Footer dengan REAL Progress Info */}
        <View className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-t border-gray-200">
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-xs text-gray-600 font-medium text-center">
                {getSafeValue(project.task_count, 0) === 0 ? (
                  'No tasks yet'
                ) : getSafeValue(project.progress, 0) === 100 ? (
                  '🎉 Project completed! All tasks done'
                ) : (
                  `Project in progress • ${getSafeValue(project.progress, 0)}% complete (${getSafeValue(project.task_count, 0)} tasks)`
                )}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  // Hitung statistik real
  const calculateStats = () => {
    const totalProjects = projects.length;
    const completedProjects = projects.filter(project => getSafeValue(project.progress, 0) === 100).length;
    const activeProjects = totalProjects - completedProjects;
    
    return {
      total: totalProjects,
      active: activeProjects,
      completed: completedProjects
    };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gradient-to-br from-purple-50 to-blue-50">
        <ActivityIndicator size="large" color="#8b5cf6" />
        <Text className="mt-4 text-lg font-semibold text-gray-700">Loading Projects...</Text>
        <Text className="mt-2 text-sm text-gray-500">Please wait while we fetch your projects</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <LinearGradient
        colors={['#8b5cf6', '#7c3aed', '#6d28d9']}
        className="pt-16 pb-8 rounded-b-3xl shadow-2xl"
      >
        <View className="px-6">
          <View className="flex-row items-center justify-between mb-6">
            <View className="flex-1">
              <Text className="text-3xl font-bold text-white mb-2">Project Management</Text>
              <Text className="text-purple-100 text-base">
                Manage all system projects and teams
              </Text>
            </View>
            <View className="bg-white/20 rounded-2xl px-4 py-3">
              <Text className="text-white text-lg font-bold text-center">{stats.total}</Text>
              <Text className="text-purple-100 text-xs">Total Projects</Text>
            </View>
          </View>

          {/* Search Bar */}
          <View className="bg-white rounded-2xl px-4 py-3 shadow-lg border border-white/20">
            <View className="flex-row items-center">
              <Ionicons name="search" size={20} color="#8b5cf6" />
              <TextInput
                className="flex-1 ml-3 text-base text-gray-800"
                placeholder="Search projects by name, description, or manager..."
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
      </LinearGradient>

      {/* Projects List */}
      <FlatList
        data={filteredProjects}
        renderItem={({ item, index }) => <ProjectCard project={item} index={index} />}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={{ paddingVertical: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#8b5cf6']}
            tintColor="#8b5cf6"
          />
        }
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="px-4 mb-4">
            <Text className="text-sm text-gray-600 font-medium">
              {searchQuery ? 
                `Found ${filteredProjects.length} project${filteredProjects.length !== 1 ? 's' : ''} matching "${searchQuery}"` : 
                `Showing all ${filteredProjects.length} project${filteredProjects.length !== 1 ? 's' : ''}`
              }
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-20 px-8">
            <View className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-100 to-blue-100 items-center justify-center mb-6 border-2 border-white shadow-lg">
              <Ionicons name="folder-open-outline" size={64} color="#8b5cf6" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
              {projects.length === 0 ? 'No Projects Found' : 'No Search Results'}
            </Text>
            <Text className="text-base text-gray-600 text-center leading-6 mb-6">
              {projects.length === 0 ? 
                'There are no projects in the system yet. Create your first project to get started.' : 
                `No projects found matching "${searchQuery}". Try a different search term.`
              }
            </Text>
            {projects.length === 0 && (
              <TouchableOpacity 
                className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl px-8 py-4 shadow-lg"
                onPress={fetchProjects}
              >
                <Text className="text-white text-base font-semibold">Refresh Projects</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Quick Stats Bar - REAL DATA */}
      <View className="bg-white mx-4 rounded-2xl p-4 shadow-lg border border-gray-100 mb-4">
        <View className="flex-row justify-between">
          <View className="items-center flex-1">
            <View className="w-12 h-12 rounded-xl bg-purple-100 items-center justify-center mb-2">
              <Ionicons name="folder-open" size={24} color="#8b5cf6" />
            </View>
            <Text className="text-sm font-semibold text-gray-700">Total</Text>
            <Text className="text-lg font-bold text-purple-600">{stats.total}</Text>
          </View>
          
          <View className="items-center flex-1">
            <View className="w-12 h-12 rounded-xl bg-blue-100 items-center justify-center mb-2">
              <Ionicons name="time" size={24} color="#3b82f6" />
            </View>
            <Text className="text-sm font-semibold text-gray-700">Active</Text>
            <Text className="text-lg font-bold text-blue-600">{stats.active}</Text>
          </View>
          
          <View className="items-center flex-1">
            <View className="w-12 h-12 rounded-xl bg-green-100 items-center justify-center mb-2">
              <Ionicons name="checkmark-done" size={24} color="#10b981" />
            </View>
            <Text className="text-sm font-semibold text-gray-700">Completed</Text>
            <Text className="text-lg font-bold text-green-600">{stats.completed}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default AdminProjectsScreen;
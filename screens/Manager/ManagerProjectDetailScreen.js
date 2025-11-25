// screens/Manager/ManagerProjectDetailScreen.js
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
import { projectService, taskService } from '../../services/api';

const ManagerProjectDetailScreen = ({ route, navigation }) => {
  const { projectId } = route.params;
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    fetchProjectData();
  }, [projectId]);

  useEffect(() => {
    if (!loading && tasks.length > 0) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [loading, tasks]);

  const fetchProjectData = async () => {
    try {
      setLoading(true);
      const [projectResponse, tasksResponse] = await Promise.all([
        projectService.getProjectById(projectId),
        taskService.getProjectTasks(projectId)
      ]);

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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProjectData();
  }, [projectId]);

  const handleDeleteTask = (taskId, taskTitle) => {
    Alert.alert(
      'Delete Task',
      `Are you sure you want to delete "${taskTitle}"? This action cannot be undone.`,
      [
        { 
          text: 'Cancel', 
          style: 'cancel' 
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await taskService.deleteTask(projectId, taskId);
              Alert.alert('Success', 'Task deleted successfully');
              fetchProjectData();
            } catch (error) {
              Alert.alert('Error', error.response?.data?.error || 'Failed to delete task');
            }
          },
        },
      ]
    );
  };

  const filterTasks = (filter) => {
    setActiveFilter(filter);
    if (filter === 'all') {
      setFilteredTasks(tasks);
    } else {
      setFilteredTasks(tasks.filter(task => 
        task.status?.toLowerCase() === filter.toLowerCase()
      ));
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'todo':
        return '#ef4444';
      case 'in-progress':
        return '#f59e0b';
      case 'done':
        return '#10b981';
      default:
        return '#6b7280';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'todo':
        return 'time-outline';
      case 'in-progress':
        return 'reload-outline';
      case 'done':
        return 'checkmark-circle-outline';
      default:
        return 'ellipse-outline';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return '#dc2626';
      case 'medium':
        return '#f59e0b';
      case 'low':
        return '#22c55e';
      default:
        return '#6b7280';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getTaskStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(task => task.status?.toLowerCase() === 'done').length;
    const inProgress = tasks.filter(task => task.status?.toLowerCase() === 'in-progress').length;
    const todo = tasks.filter(task => task.status?.toLowerCase() === 'todo').length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return { total, completed, inProgress, todo, progress };
  };

  const renderTask = ({ item, index }) => (
    <Animated.View
      className="mb-4"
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
        onPress={() => navigation.navigate('ManagerTaskDetail', { 
          taskId: item.id,
          projectId: projectId
        })}
        activeOpacity={0.95}
        className="bg-white rounded-2xl overflow-hidden shadow-lg"
      >
        {/* Card Header with Status */}
        <View className="flex-row items-start justify-between p-5 pb-0">
          <View className="flex-1 mr-3">
            <View className="flex-row items-center mb-2">
              <View 
                className="w-2 h-2 rounded-full mr-2"
                style={{ backgroundColor: getStatusColor(item.status) }}
              />
              <Text className="text-lg font-bold text-gray-800 flex-1" numberOfLines={2}>
                {item.title || 'Untitled Task'}
              </Text>
            </View>
            
            {item.priority && (
              <View 
                className="self-start px-3 py-1 rounded-full"
                style={{ backgroundColor: `${getPriorityColor(item.priority)}20` }}
              >
                <Text 
                  className="text-xs font-semibold"
                  style={{ color: getPriorityColor(item.priority) }}
                >
                  {item.priority.toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <View 
            className="px-4 py-2 rounded-xl"
            style={{ backgroundColor: `${getStatusColor(item.status)}15` }}
          >
            <View className="flex-row items-center">
              <Ionicons 
                name={getStatusIcon(item.status)} 
                size={14} 
                color={getStatusColor(item.status)} 
              />
              <Text 
                className="text-xs font-bold ml-1.5"
                style={{ color: getStatusColor(item.status) }}
              >
                {item.status || 'Todo'}
              </Text>
            </View>
          </View>
        </View>

        {/* Description */}
        {item.description ? (
          <View className="px-5 py-3">
            <Text className="text-sm text-gray-600 leading-5" numberOfLines={2}>
              {item.description}
            </Text>
          </View>
        ) : null}

        {/* Meta Info */}
        <View className="flex-row items-center justify-between px-5 py-4 bg-gray-50">
          {item.assignee ? (
            <View className="flex-row items-center flex-1">
              <LinearGradient
                colors={['#4facfe', '#00f2fe']}
                className="w-9 h-9 rounded-full items-center justify-center"
              >
                <Text className="text-sm font-bold text-white">
                  {item.assignee.username?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </LinearGradient>
              <View className="ml-3 flex-1">
                <Text className="text-sm font-semibold text-gray-800" numberOfLines={1}>
                  {item.assignee.username || 'Unassigned'}
                </Text>
                <Text className="text-xs text-gray-500 capitalize">
                  {item.assignee.role || 'Member'}
                </Text>
              </View>
            </View>
          ) : (
            <View className="flex-row items-center flex-1">
              <View className="w-9 h-9 rounded-full bg-gray-200 items-center justify-center">
                <Ionicons name="person-outline" size={18} color="#9ca3af" />
              </View>
              <Text className="text-sm text-gray-400 ml-3 italic">Not assigned</Text>
            </View>
          )}
          
          {item.due_date && (
            <View className="flex-row items-center bg-white px-3 py-2 rounded-lg">
              <Ionicons name="calendar-outline" size={14} color="#4facfe" />
              <Text className="text-xs font-medium text-gray-700 ml-1.5">
                {formatDate(item.due_date)}
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View className="flex-row border-t border-gray-100">
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center py-4 bg-blue-50"
            onPress={() => navigation.navigate('EditTask', { 
              taskId: item.id,
              projectId: projectId,
              taskData: item
            })}
          >
            <Ionicons name="create-outline" size={18} color="#4facfe" />
            <Text className="text-sm font-semibold text-blue-500 ml-2">Edit</Text>
          </TouchableOpacity>

          <View className="w-px bg-gray-100" />

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center py-4 bg-red-50"
            onPress={() => handleDeleteTask(item.id, item.title)}
          >
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
            <Text className="text-sm font-semibold text-red-500 ml-2">Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const taskStats = getTaskStats();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#4facfe" />
        <Text className="mt-4 text-base text-gray-600 font-medium">Loading project details...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header with Gradient */}
      <LinearGradient
        colors={['#4facfe', '#00f2fe']}
        className="pt-14 pb-8 px-6"
      >
        {/* Top Actions */}
        <View className="flex-row items-center justify-between mb-6">
          <TouchableOpacity
            className="w-11 h-11 rounded-full bg-white/20 items-center justify-center"
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity className="w-11 h-11 rounded-full bg-white/20 items-center justify-center">
            <Ionicons name="ellipsis-horizontal" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        {/* Project Info */}
        <View className="mb-6">
          <Text className="text-3xl font-bold text-white mb-2">
            {project?.nama || 'Project Details'}
          </Text>
          <Text className="text-base text-white/90 leading-6" numberOfLines={2}>
            {project?.deskripsi || 'No description provided'}
          </Text>
        </View>

        {/* Stats Cards */}
        <View className="flex-row gap-3">
          <View className="flex-1 bg-white/20 rounded-2xl p-4 backdrop-blur-sm">
            <View className="flex-row items-center justify-between mb-2">
              <Ionicons name="layers-outline" size={20} color="#fff" />
              <Text className="text-2xl font-bold text-white">{taskStats.total}</Text>
            </View>
            <Text className="text-xs text-white/80 font-medium">Total Tasks</Text>
          </View>

          <View className="flex-1 bg-white/20 rounded-2xl p-4 backdrop-blur-sm">
            <View className="flex-row items-center justify-between mb-2">
              <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
              <Text className="text-2xl font-bold text-white">{taskStats.completed}</Text>
            </View>
            <Text className="text-xs text-white/80 font-medium">Completed</Text>
          </View>

          <View className="flex-1 bg-white/20 rounded-2xl p-4 backdrop-blur-sm">
            <View className="flex-row items-center justify-between mb-2">
              <Ionicons name="pie-chart-outline" size={20} color="#fff" />
              <Text className="text-2xl font-bold text-white">{taskStats.progress}%</Text>
            </View>
            <Text className="text-xs text-white/80 font-medium">Progress</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Modern Filter Tabs */}
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex-row gap-2">
          {[
            { key: 'all', label: 'All', icon: 'grid-outline', count: taskStats.total },
            { key: 'todo', label: 'To Do', icon: 'time-outline', count: taskStats.todo },
            { key: 'in-progress', label: 'In Progress', icon: 'reload-outline', count: taskStats.inProgress },
            { key: 'done', label: 'Done', icon: 'checkmark-done-outline', count: taskStats.completed }
          ].map((filter) => (
            <TouchableOpacity
              key={filter.key}
              className={`flex-1 flex-row items-center justify-center py-3 px-2 rounded-xl ${
                activeFilter === filter.key 
                  ? 'bg-blue-500' 
                  : 'bg-gray-100'
              }`}
              onPress={() => filterTasks(filter.key)}
            >
              <Ionicons 
                name={filter.icon} 
                size={16} 
                color={activeFilter === filter.key ? '#fff' : '#6b7280'} 
              />
              <View className="ml-1.5">
                <Text className={`text-xs font-bold ${
                  activeFilter === filter.key ? 'text-white' : 'text-gray-700'
                }`}>
                  {filter.label}
                </Text>
                <Text className={`text-[10px] font-semibold ${
                  activeFilter === filter.key ? 'text-white/80' : 'text-gray-500'
                }`}>
                  {filter.count}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tasks List */}
      <FlatList
        data={filteredTasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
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
          <View className="items-center justify-center py-20 px-8">
            <View className="w-28 h-28 rounded-full bg-gray-100 items-center justify-center mb-6">
              <Ionicons name="folder-open-outline" size={56} color="#d1d5db" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
              {activeFilter === 'all' ? 'No Tasks Yet' : `No ${activeFilter.replace('-', ' ')} Tasks`}
            </Text>
            <Text className="text-base text-gray-500 text-center leading-6 mb-8">
              {activeFilter === 'all' 
                ? "Get started by creating your first task for this project."
                : `No tasks found with status "${activeFilter}".`
              }
            </Text>
            {activeFilter === 'all' && (
              <TouchableOpacity
                className="bg-blue-500 py-4 px-8 rounded-xl shadow-lg"
                onPress={() => navigation.navigate('CreateTask', { projectId })}
              >
                <View className="flex-row items-center">
                  <Ionicons name="add-circle-outline" size={20} color="#fff" />
                  <Text className="text-base font-bold text-white ml-2">Create First Task</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity
        className="absolute right-6 bottom-6 w-16 h-16 rounded-full shadow-2xl"
        onPress={() => navigation.navigate('CreateTask', { projectId })}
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

export default ManagerProjectDetailScreen;
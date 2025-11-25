// screens/Manager/ManagerTaskDetailScreen.js
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import FilePreviewModal from '../../components/FilePreviewModal';
import { useAuth } from '../../context/AuthContext';
import { attachmentService, commentService, taskService } from '../../services/api';

const { width } = Dimensions.get('window');

const ManagerTaskDetailScreen = ({ route, navigation }) => {
  const { taskId, projectId } = route.params;
  const { user } = useAuth(); // Ganti currentUser menjadi user
  
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('details');
  const [newComment, setNewComment] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedAttachment, setSelectedAttachment] = useState(null);
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(30))[0];

  useEffect(() => {
    fetchTaskData();
  }, []);

  useEffect(() => {
    if (task) {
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
  }, [task]);

  const fetchTaskData = async () => {
    try {
      setLoading(true);
      const [taskResponse, commentsResponse, attachmentsResponse] = await Promise.all([
        taskService.getTaskById(projectId, taskId),
        commentService.getTaskComments(taskId),
        attachmentService.getTaskAttachments(taskId)
      ]);

      // Handle response structures berdasarkan struktur data yang Anda berikan
      const taskData = taskResponse?.task || taskResponse;
      const commentsData = commentsResponse?.comments || commentsResponse || [];
      const attachmentsData = attachmentsResponse?.data || attachmentsResponse || [];

      console.log('📊 Task Data:', taskData);
      console.log('💬 Comments Data:', commentsData);
      console.log('📎 Attachments Data:', attachmentsData);

      setTask(taskData);
      setComments(Array.isArray(commentsData) ? commentsData : []);
      setAttachments(Array.isArray(attachmentsData) ? attachmentsData : []);
      
    } catch (error) {
      console.error('❌ Error fetching task data:', error);
      Alert.alert('Error', 'Failed to load task details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTaskData();
  };

  const isCommentOwner = (comment) => {
    console.log('🔍 Checking comment ownership:', {
      commentUserId: comment.user_id,
      currentUserId: user?.id,
      isEqual: comment.user_id === user?.id
    });
    return comment.user_id === user?.id;
  };

  // Comment CRUD Functions
  const handleAddComment = async () => {
    if (!newComment.trim()) {
      Alert.alert('Error', 'Please enter a comment');
      return;
    }

    try {
      setSubmitting(true);
      await commentService.createComment(taskId, newComment.trim());
      
      setNewComment('');
      await fetchTaskData();
      Alert.alert('Success', 'Comment added successfully');
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Error', 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditComment = (comment) => {
    if (!isCommentOwner(comment)) {
      Alert.alert('Error', 'You can only edit your own comments');
      return;
    }

    setEditingComment(comment);
    setEditCommentText(comment.content);
    setShowCommentModal(true);
  };

  const handleUpdateComment = async () => {
    if (!editCommentText.trim()) {
      Alert.alert('Error', 'Please enter a comment');
      return;
    }

    try {
      setSubmitting(true);
      await commentService.updateComment(taskId, editingComment.id, editCommentText.trim());
      
      setEditingComment(null);
      setEditCommentText('');
      setShowCommentModal(false);
      await fetchTaskData();
      Alert.alert('Success', 'Comment updated successfully');
    } catch (error) {
      console.error('Error updating comment:', error);
      Alert.alert('Error', 'Failed to update comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = (comment) => {
    if (!isCommentOwner(comment)) {
      Alert.alert('Error', 'You can only delete your own comments');
      return;
    }

    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await commentService.deleteComment(taskId, comment.id);
              await fetchTaskData();
              Alert.alert('Success', 'Comment deleted successfully');
            } catch (error) {
              console.error('Error deleting comment:', error);
              Alert.alert('Error', 'Failed to delete comment');
            }
          },
        },
      ]
    );
  };

  const handleOpenPreview = (attachment) => {
    setSelectedAttachment(attachment);
    setShowPreviewModal(true);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'todo':
        return '#ef4444';
      case 'in-progress':
      case 'in_progress':
        return '#f59e0b';
      case 'done':
      case 'completed':
        return '#10b981';
      default:
        return '#6b7280';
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
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const getFileIcon = (mimeType, filename) => {
    const ext = filename?.split('.').pop()?.toLowerCase();
    
    if (mimeType?.startsWith('image/')) return 'image-outline';
    if (mimeType?.startsWith('video/')) return 'videocam-outline';
    if (mimeType?.startsWith('audio/')) return 'musical-notes-outline';
    
    switch (ext) {
      case 'pdf':
        return 'document-text-outline';
      case 'doc':
      case 'docx':
        return 'document-outline';
      case 'xls':
      case 'xlsx':
        return 'stats-chart-outline';
      case 'zip':
      case 'rar':
        return 'archive-outline';
      case 'txt':
        return 'document-text-outline';
      default:
        return 'document-outline';
    }
  };

  const renderCommentItem = ({ item, index }) => {
    const isOwner = isCommentOwner(item);
    
    return (
      <Animated.View 
        className="bg-white rounded-3xl p-6 mb-4 mx-4 shadow-lg border border-gray-100"
        style={{
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
          borderLeftWidth: isOwner ? 4 : 0,
          borderLeftColor: isOwner ? '#4facfe' : 'transparent'
        }}
      >
        <View className="flex-row items-start mb-4">
          {/* PERBAIKAN: Ganti dengan LinearGradient */}
          <LinearGradient
            colors={['#4facfe', '#00f2fe']}
            className="w-12 h-12 rounded-2xl items-center justify-center mr-4"
          >
            <Text className="text-base font-bold text-white">
              {item.users?.username?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </LinearGradient>
          
          <View className="flex-1">
            <View className="flex-row items-center flex-wrap mb-1">
              <Text className="text-base font-bold text-gray-800 mr-2">
                {item.users?.username || 'Unknown User'}
              </Text>
              
              <View className={`px-2 py-1 rounded-full ${
                item.users?.role === 'manager' ? 'bg-blue-500' : 
                item.users?.role === 'admin' ? 'bg-purple-500' : 'bg-green-500'
              }`}>
                <Text className="text-xs font-bold text-white">
                  {item.users?.role || 'user'}
                </Text>
              </View>
              
              {isOwner && (
                <View className="flex-row items-center bg-blue-500 px-2 py-1 rounded-full ml-2">
                  <Ionicons name="person" size={10} color="#fff" />
                  <Text className="text-xs font-bold text-white ml-1">You</Text>
                </View>
              )}
            </View>
            
            <Text className="text-sm text-gray-500">
              {formatDate(item.created_at)}
            </Text>
          </View>

          {isOwner && (
            <View className="flex-row gap-2">
              <TouchableOpacity 
                className="w-8 h-8 rounded-lg bg-gray-100 items-center justify-center"
                onPress={() => handleEditComment(item)}
              >
                <Ionicons name="create-outline" size={16} color="#6b7280" />
              </TouchableOpacity>
              <TouchableOpacity 
                className="w-8 h-8 rounded-lg bg-red-50 items-center justify-center"
                onPress={() => handleDeleteComment(item)}
              >
                <Ionicons name="trash-outline" size={16} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        <Text className="text-base text-gray-700 leading-6">
          {item.content}
        </Text>
        
        {item.updated_at !== item.created_at && (
          <Text className="text-xs text-gray-400 mt-2 italic">
            Edited {formatDate(item.updated_at)}
          </Text>
        )}
      </Animated.View>
    );
  };

  const renderAttachmentItem = ({ item, index }) => (
    <Animated.View 
      className="bg-white rounded-3xl mb-4 mx-4 shadow-lg border border-gray-100"
      style={{
        opacity: fadeAnim,
        transform: [{ translateX: slideAnim }]
      }}
    >
      <TouchableOpacity
        className="flex-row items-center p-5"
        onPress={() => handleOpenPreview(item)}
        activeOpacity={0.7}
      >
        <View className="w-14 h-14 rounded-2xl bg-blue-50 items-center justify-center mr-4">
          <Ionicons 
            name={getFileIcon(item.mime_type, item.file_name)} 
            size={28} 
            color="#4facfe" 
          />
        </View>

        <View className="flex-1">
          <Text className="text-base font-semibold text-gray-800 mb-1" numberOfLines={1}>
            {item.file_name || 'Unknown File'}
          </Text>
          <Text className="text-sm text-gray-500 mb-1">
            {formatFileSize(item.file_size)} • {formatDate(item.created_at)}
          </Text>
          <View className="flex-row items-center">
            <Text className="text-xs text-gray-400">Uploaded by </Text>
            <Text className="text-xs text-blue-500 font-semibold">
              {item.uploader?.username || 'Unknown'}
            </Text>
          </View>
        </View>

        <View className="w-10 h-10 rounded-full bg-blue-50 items-center justify-center">
          <Ionicons name="eye-outline" size={20} color="#4facfe" />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderCommentsTab = () => (
    <View className="flex-1">
      {/* Add Comment Section */}
      <View className="bg-white rounded-3xl mx-4 mt-4 p-6 shadow-lg border border-gray-100">
        <Text className="text-xl font-bold text-gray-800 mb-4">Add Comment</Text>
        <View className="border-2 border-gray-200 rounded-2xl mb-4">
          <TextInput
            className="p-4 text-base text-gray-800 min-h-24"
            placeholder="Write your comment..."
            value={newComment}
            onChangeText={setNewComment}
            multiline
            numberOfLines={3}
            placeholderTextColor="#9ca3af"
            textAlignVertical="top"
          />
        </View>
        <TouchableOpacity
          className={`flex-row items-center justify-center py-4 rounded-xl ${
            (!newComment.trim() || submitting) ? 'bg-gray-300' : 'bg-blue-500'
          }`}
          onPress={handleAddComment}
          disabled={!newComment.trim() || submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color="#fff" />
          )}
          <Text className="text-base font-semibold text-white ml-2">
            {submitting ? 'Posting...' : 'Post Comment'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Comments List */}
      <FlatList
        data={comments}
        renderItem={renderCommentItem}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={{ paddingVertical: 16 }}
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
            <View className="w-24 h-24 rounded-full bg-blue-50 items-center justify-center mb-6">
              <Ionicons name="chatbubbles-outline" size={48} color="#4facfe" />
            </View>
            <Text className="text-xl font-bold text-gray-800 text-center mb-2">
              No Comments Yet
            </Text>
            <Text className="text-base text-gray-500 text-center leading-6">
              Be the first to comment on this task.
            </Text>
          </View>
        }
      />
    </View>
  );

  const renderDetailsTab = () => (
    <ScrollView className="flex-1 p-6" showsVerticalScrollIndicator={false}>
      {/* Task Status Card */}
      <View className="bg-white rounded-3xl p-6 mb-4 shadow-lg border border-gray-100">
        <View className="flex-row justify-between items-center">
          <View className="flex-row items-center">
            <Ionicons 
              name={getStatusIcon(task?.status)} 
              size={24} 
              color={getStatusColor(task?.status)} 
            />
            <Text className="text-lg font-semibold text-gray-800 ml-3">Current Status</Text>
          </View>
          <View 
            className="px-4 py-2 rounded-xl"
            style={{ backgroundColor: getStatusColor(task?.status) }}
          >
            <Text className="text-sm font-bold text-white">
              {task?.status?.replace('-', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      {/* Description Card */}
      <View className="bg-white rounded-3xl p-6 mb-4 shadow-lg border border-gray-100">
        <View className="flex-row items-center mb-4">
          <Ionicons name="document-text-outline" size={20} color="#4facfe" />
          <Text className="text-lg font-bold text-gray-800 ml-3">Description</Text>
        </View>
        <Text className="text-base text-gray-600 leading-6">
          {task?.description || 'No description provided for this task.'}
        </Text>
      </View>

      {/* Assignee Card - PERBAIKAN DI SINI */}
      <View className="bg-white rounded-3xl p-6 mb-4 shadow-lg border border-gray-100">
        <View className="flex-row items-center mb-4">
          <Ionicons name="person-outline" size={20} color="#4facfe" />
          <Text className="text-lg font-bold text-gray-800 ml-3">Assigned To</Text>
        </View>
        {task?.assignee ? (
          <View className="flex-row items-center">
            {/* PERBAIKAN: Ganti dengan LinearGradient */}
            <LinearGradient
              colors={['#4facfe', '#00f2fe']}
              className="w-16 h-16 rounded-2xl items-center justify-center mr-4"
            >
              <Text className="text-lg font-bold text-white">
                {task.assignee.username?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </LinearGradient>
            <View className="flex-1">
              <Text className="text-lg font-bold text-gray-800 mb-1">
                {task.assignee.username || 'Unknown User'}
              </Text>
              <Text className="text-sm text-gray-600 mb-2">
                {task.assignee.email || 'No email'}
              </Text>
              <View className={`self-start px-3 py-1 rounded-full ${
                task.assignee.role === 'manager' ? 'bg-blue-500' : 
                task.assignee.role === 'admin' ? 'bg-purple-500' : 'bg-green-500'
              }`}>
                <Text className="text-xs font-bold text-white">
                  {task.assignee.role || 'user'}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View className="items-center justify-center py-8">
            <Ionicons name="person-remove-outline" size={48} color="#9ca3af" />
            <Text className="text-base text-gray-500 mt-4 font-medium">
              Not assigned to anyone
            </Text>
          </View>
        )}
      </View>

      {/* Timeline Card */}
      <View className="bg-white rounded-3xl p-6 mb-4 shadow-lg border border-gray-100">
        <View className="flex-row items-center mb-4">
          <Ionicons name="time-outline" size={20} color="#4facfe" />
          <Text className="text-lg font-bold text-gray-800 ml-3">Timeline</Text>
        </View>
        
        <View className="flex-row items-center mb-4">
          <Ionicons name="calendar-outline" size={18} color="#6b7280" />
          <View className="ml-4 flex-1">
            <Text className="text-sm text-gray-500 font-semibold mb-1">Due Date</Text>
            <Text className="text-base text-gray-800 font-medium">
              {task?.due_date ? formatDate(task.due_date) : 'No due date set'}
            </Text>
          </View>
        </View>
        
        <View className="flex-row items-center mb-4">
          <Ionicons name="create-outline" size={18} color="#6b7280" />
          <View className="ml-4 flex-1">
            <Text className="text-sm text-gray-500 font-semibold mb-1">Created</Text>
            <Text className="text-base text-gray-800 font-medium">
              {formatDate(task?.created_at)}
            </Text>
          </View>
        </View>
        
        <View className="flex-row items-center">
          <Ionicons name="refresh-outline" size={18} color="#6b7280" />
          <View className="ml-4 flex-1">
            <Text className="text-sm text-gray-500 font-semibold mb-1">Last Updated</Text>
            <Text className="text-base text-gray-800 font-medium">
              {formatDate(task?.updated_at)}
            </Text>
          </View>
        </View>
      </View>

      {/* Task ID Card */}
      <View className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100">
        <View className="flex-row items-center mb-4">
          <Ionicons name="key-outline" size={20} color="#4facfe" />
          <Text className="text-lg font-bold text-gray-800 ml-3">Task Information</Text>
        </View>
        <View className="bg-gray-50 rounded-2xl p-4">
          <Text className="text-sm text-gray-500 font-semibold mb-2">Task ID</Text>
          <Text className="text-base text-gray-800 font-mono">{taskId}</Text>
        </View>
      </View>
    </ScrollView>
  );


  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#4facfe" />
        <Text className="mt-4 text-base text-gray-600 font-medium">Loading task details...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <LinearGradient
        colors={['#4facfe', '#00f2fe']}
        className="pt-14 pb-6"
      >
        <View className="px-6">
          <View className="flex-row items-center mb-4">
            <TouchableOpacity
              className="w-10 h-10 rounded-full bg-white/20 items-center justify-center mr-4"
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={20} color="#fff" />
            </TouchableOpacity>
            
            <View className="flex-1">
              <Text className="text-2xl font-bold text-white mb-1" numberOfLines={2}>
                {task?.title}
              </Text>
              <Text className="text-sm text-white/80">
                Task Details • {projectId?.slice(0, 8)}...
              </Text>
            </View>

            <View className="flex-row items-center bg-white/20 px-3 py-2 rounded-full">
              <Ionicons 
                name={getStatusIcon(task?.status)} 
                size={16} 
                color="#fff" 
              />
              <Text className="text-sm font-bold text-white ml-2">
                {task?.status?.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <Animated.View 
        className="flex-1 bg-gray-50"
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }}
      >
        {/* Tab Navigation */}
        <View className="bg-white mx-4 mt-4 rounded-2xl p-1 shadow-lg border border-gray-100">
          <View className="flex-row">
            {[
              { key: 'details', icon: 'information-circle-outline', label: 'Details' },
              { key: 'comments', icon: 'chatbubbles-outline', label: `Comments (${comments.length})` },
              { key: 'attachments', icon: 'attach-outline', label: `Files (${attachments.length})` }
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                className={`flex-1 flex-row items-center justify-center py-3 rounded-xl ${
                  activeTab === tab.key ? 'bg-blue-50' : ''
                }`}
                onPress={() => setActiveTab(tab.key)}
              >
                <Ionicons 
                  name={tab.icon} 
                  size={18} 
                  color={activeTab === tab.key ? '#4facfe' : '#6b7280'} 
                />
                <Text className={`text-sm font-semibold ml-2 ${
                  activeTab === tab.key ? 'text-blue-500' : 'text-gray-500'
                }`}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Content Area */}
        <View className="flex-1">
          {activeTab === 'details' && renderDetailsTab()}
          
          {activeTab === 'comments' && renderCommentsTab()}

          {activeTab === 'attachments' && (
            <FlatList
              data={attachments}
              renderItem={renderAttachmentItem}
              keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
              contentContainerStyle={{ paddingVertical: 16 }}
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
                  <View className="w-24 h-24 rounded-full bg-blue-50 items-center justify-center mb-6">
                    <Ionicons name="attach-outline" size={48} color="#4facfe" />
                  </View>
                  <Text className="text-xl font-bold text-gray-800 text-center mb-2">
                    No Attachments
                  </Text>
                  <Text className="text-base text-gray-500 text-center leading-6">
                    No files have been attached to this task yet.
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </Animated.View>

      {/* Edit Comment Modal */}
      <Modal
        visible={showCommentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setShowCommentModal(false);
          setEditingComment(null);
          setEditCommentText('');
        }}
      >
        <View className="flex-1 bg-white">
          <View className="pt-12 px-6 pb-4 border-b border-gray-200">
            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-gray-800">Edit Comment</Text>
              <TouchableOpacity 
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                onPress={() => {
                  setShowCommentModal(false);
                  setEditingComment(null);
                  setEditCommentText('');
                }}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView className="flex-1 p-6">
            <View className="border-2 border-gray-200 rounded-2xl mb-6">
              <TextInput
                className="p-4 text-base text-gray-800 min-h-32"
                placeholder="Edit your comment..."
                value={editCommentText}
                onChangeText={setEditCommentText}
                multiline
                numberOfLines={4}
                placeholderTextColor="#9ca3af"
                textAlignVertical="top"
                autoFocus
              />
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center py-4 bg-gray-100 rounded-xl border-2 border-gray-200"
                onPress={() => {
                  setShowCommentModal(false);
                  setEditingComment(null);
                  setEditCommentText('');
                }}
              >
                <Text className="text-base font-semibold text-gray-600">Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                className={`flex-1 flex-row items-center justify-center py-4 rounded-xl ${
                  (!editCommentText.trim() || submitting) ? 'bg-gray-300' : 'bg-blue-500'
                }`}
                onPress={handleUpdateComment}
                disabled={!editCommentText.trim() || submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="checkmark" size={20} color="#fff" />
                )}
                <Text className="text-base font-semibold text-white ml-2">
                  {submitting ? 'Updating...' : 'Update'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <FilePreviewModal
        visible={showPreviewModal}
        onClose={() => {
          setShowPreviewModal(false);
          setSelectedAttachment(null);
        }}
        attachment={selectedAttachment}
        apiBaseUrl="https://projekgolang-production.up.railway.app/api"
      />
    </KeyboardAvoidingView>
  );
};

export default ManagerTaskDetailScreen;
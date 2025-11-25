// screens/Admin/AdminUsersScreen.js
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { userService } from '../../services/api';

const AdminUsersScreen = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(30));

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, users]);

  useEffect(() => {
    if (users.length > 0) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic)
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic)
        })
      ]).start();
    }
  }, [users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await userService.getAllUsers();
      
      console.log('🔍 === DEBUG USER DATA ===');
      console.log('Full response:', JSON.stringify(response, null, 2));
      
      // Handle berbagai struktur response
      let usersData = [];
      
      if (Array.isArray(response)) {
        usersData = response;
        console.log('✅ Using direct array response');
      } else if (response?.Users && Array.isArray(response.Users)) {
        usersData = response.Users;
        console.log('✅ Using response.Users');
      } else if (response?.users && Array.isArray(response.users)) {
        usersData = response.users;
        console.log('✅ Using response.users');
      } else if (response?.data && Array.isArray(response.data)) {
        usersData = response.data;
        console.log('✅ Using response.data');
      } else {
        console.log('❌ No valid users data found');
      }
      
      console.log('📊 Final users data:', usersData);
      console.log('Users count:', usersData.length);
      
      setUsers(usersData);
      
    } catch (error) {
      console.error('❌ Error fetching users:', error);
      Alert.alert('Error', 'Failed to fetch users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterUsers = () => {
    if (!searchQuery) {
      setFilteredUsers(users);
      return;
    }

    const filtered = users.filter(user =>
      user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.role?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredUsers(filtered);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchUsers();
  }, []);

  const handleDeleteUser = (userId, username) => {
    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${username}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await userService.deleteUser(userId);
              Alert.alert('Success', 'User deleted successfully');
              fetchUsers();
            } catch (error) {
              Alert.alert('Error', error.response?.data?.error || 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  const getRoleColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'bg-gradient-to-r from-purple-500 to-pink-500';
      case 'manager':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500';
      case 'staff':
        return 'bg-gradient-to-r from-green-500 to-emerald-500';
      default:
        return 'bg-gradient-to-r from-gray-500 to-gray-600';
    }
  };

  const getRoleIcon = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'shield-checkmark';
      case 'manager':
        return 'briefcase';
      case 'staff':
        return 'person';
      default:
        return 'person-outline';
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'bg-purple-100 border-purple-200';
      case 'manager':
        return 'bg-blue-100 border-blue-200';
      case 'staff':
        return 'bg-green-100 border-green-200';
      default:
        return 'bg-gray-100 border-gray-200';
    }
  };

  const getRoleTextColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'text-purple-800';
      case 'manager':
        return 'text-blue-800';
      case 'staff':
        return 'text-green-800';
      default:
        return 'text-gray-800';
    }
  };

  const renderUserItem = ({ item, index }) => {
    if (!item || !item.id) {
      return null;
    }

    return (
      <Animated.View 
        className="bg-white rounded-3xl mb-4 mx-4 shadow-2xl border border-gray-100"
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }}
      >
        <TouchableOpacity
          className="p-6"
          onPress={() => navigation.navigate('UserDetail', { userId: item.id })}
          activeOpacity={0.7}
        >
          <View className="flex-row items-center">
            {/* User Avatar */}
            <LinearGradient
              colors={['#8b5cf6', '#ec4899']}
              className="w-16 h-16 rounded-2xl items-center justify-center mr-4 shadow-lg"
            >
              <Text className="text-2xl font-bold text-white">
                {item.username?.charAt(0)?.toUpperCase() || '?'}
              </Text>
            </LinearGradient>

            {/* User Info */}
            <View className="flex-1">
              <View className="flex-row items-center flex-wrap mb-2">
                <Text className="text-lg font-bold text-gray-800 mr-3">
                  {item.username || 'Unknown'}
                </Text>
                <View className={`px-3 py-1 rounded-full border ${getRoleBadgeColor(item.role)}`}>
                  <View className="flex-row items-center">
                    <Ionicons 
                      name={getRoleIcon(item.role)} 
                      size={14} 
                      color={getRoleTextColor(item.role).replace('text-', '#').replace('-800', '')} 
                    />
                    <Text className={`text-xs font-bold ml-1 ${getRoleTextColor(item.role)}`}>
                      {item.role?.toUpperCase() || 'UNKNOWN'}
                    </Text>
                  </View>
                </View>
              </View>
              
              <View className="flex-row items-center mb-2">
                <Ionicons name="mail-outline" size={14} color="#6b7280" />
                <Text className="text-sm text-gray-600 ml-2 flex-1" numberOfLines={1}>
                  {item.email || 'No email'}
                </Text>
              </View>

              <View className="flex-row items-center">
                <Ionicons name="key-outline" size={14} color="#6b7280" />
                <Text className="text-xs text-gray-500 ml-2">
                  ID: {item.id}
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row gap-2">
              <TouchableOpacity
                className="w-12 h-12 rounded-2xl bg-blue-50 items-center justify-center border border-blue-100"
                onPress={() => navigation.navigate('EditUser', { userId: item.id })}
              >
                <Ionicons name="create-outline" size={20} color="#3b82f6" />
              </TouchableOpacity>
              
              <TouchableOpacity
                className="w-12 h-12 rounded-2xl bg-red-50 items-center justify-center border border-red-100"
                onPress={() => handleDeleteUser(item.id, item.username)}
              >
                <Ionicons name="trash-outline" size={20} color="#ef4444" />
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gradient-to-br from-purple-50 to-blue-50">
        <ActivityIndicator size="large" color="#8b5cf6" />
        <Text className="mt-4 text-lg font-semibold text-gray-700">Loading Users...</Text>
        <Text className="mt-2 text-sm text-gray-500">Please wait while we fetch user data</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <LinearGradient
        colors={['#8b5cf6', '#7c3aed', '#6d28d9']}
        className="pt-16 pb-8 px-6 rounded-b-3xl shadow-2xl"
      >
        <View className="flex-row items-center justify-between mb-6">
          <View>
            <Text className="text-3xl font-bold text-white mb-2">User Management</Text>
            <Text className="text-purple-100 text-base">
              Manage all system users and permissions
            </Text>
          </View>
          <View className="bg-white/20 rounded-2xl px-4 py-3">
            <Text className="text-white text-lg font-bold">{users.length}</Text>
            <Text className="text-purple-100 text-xs">Total Users</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View className="bg-white rounded-2xl px-4 py-3 shadow-lg border border-white/20">
          <View className="flex-row items-center">
            <Ionicons name="search" size={20} color="#8b5cf6" />
            <TextInput
              className="flex-1 ml-3 text-base text-gray-800"
              placeholder="Search users by name, email, or role..."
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
      </LinearGradient>

      {/* User List */}
      <FlatList
        data={filteredUsers}
        renderItem={renderUserItem}
        keyExtractor={(item) => item?.id?.toString() || Math.random().toString()}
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
                `Found ${filteredUsers.length} user${filteredUsers.length !== 1 ? 's' : ''} matching "${searchQuery}"` : 
                `Showing all ${filteredUsers.length} user${filteredUsers.length !== 1 ? 's' : ''}`
              }
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-20 px-8">
            <View className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-100 to-blue-100 items-center justify-center mb-6 border-2 border-white shadow-lg">
              <Ionicons name="people-outline" size={64} color="#8b5cf6" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
              {users.length === 0 ? 'No Users Found' : 'No Search Results'}
            </Text>
            <Text className="text-base text-gray-600 text-center leading-6 mb-6">
              {users.length === 0 ? 
                'There are no users in the system yet.' : 
                `No users found matching "${searchQuery}". Try a different search term.`
              }
            </Text>
            {users.length === 0 && (
              <TouchableOpacity 
                className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl px-8 py-4 shadow-lg"
                onPress={fetchUsers}
              >
                <Text className="text-white text-base font-semibold">Refresh Users</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Floating Add Button */}
      <TouchableOpacity
        className="absolute bottom-6 right-6 w-16 h-16 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 items-center justify-center shadow-2xl border-2 border-white"
        onPress={() => {/* Add navigation to create user screen */}}
        activeOpacity={0.8}
      >
        <Ionicons name="person-add" size={24} color="#ffffff" />
      </TouchableOpacity>

      {/* Quick Stats Bar */}
      <View className="bg-white mx-4 rounded-2xl p-4 shadow-lg border border-gray-100 mb-4">
        <View className="flex-row justify-between">
          <View className="items-center flex-1">
            <View className="w-12 h-12 rounded-xl bg-purple-100 items-center justify-center mb-2">
              <Ionicons name="shield-checkmark" size={24} color="#8b5cf6" />
            </View>
            <Text className="text-sm font-semibold text-gray-700">Admins</Text>
            <Text className="text-lg font-bold text-purple-600">
              {users.filter(u => u.role?.toLowerCase() === 'admin').length}
            </Text>
          </View>
          
          <View className="items-center flex-1">
            <View className="w-12 h-12 rounded-xl bg-blue-100 items-center justify-center mb-2">
              <Ionicons name="briefcase" size={24} color="#3b82f6" />
            </View>
            <Text className="text-sm font-semibold text-gray-700">Managers</Text>
            <Text className="text-lg font-bold text-blue-600">
              {users.filter(u => u.role?.toLowerCase() === 'manager').length}
            </Text>
          </View>
          
          <View className="items-center flex-1">
            <View className="w-12 h-12 rounded-xl bg-green-100 items-center justify-center mb-2">
              <Ionicons name="person" size={24} color="#10b981" />
            </View>
            <Text className="text-sm font-semibold text-gray-700">Staff</Text>
            <Text className="text-lg font-bold text-green-600">
              {users.filter(u => u.role?.toLowerCase() === 'staff').length}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default AdminUsersScreen;
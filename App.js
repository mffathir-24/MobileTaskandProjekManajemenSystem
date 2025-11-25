// App.js (di root project)
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { AuthProvider, useAuth } from './context/AuthContext';
import "./global.css";

// Admin Screens
import AdminProjectDetailScreen from './screens/Admin/AdminProjectDetailScreen';
import AdminProjectsScreen from './screens/Admin/AdminProjectsScreen';
import AdminTaskDetailScreen from './screens/Admin/AdminTaskDetailScreen';
import AdminUsersScreen from './screens/Admin/AdminUsersScreen';
import EditUserScreen from './screens/Admin/EditUserScreen';
import UserDetailScreen from './screens/Admin/UserDetailScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';

// Manager Screens
import CreateProjectScreen from './screens/Manager/CreateProjectScreen';
import CreateTaskScreen from './screens/Manager/CreateTaskScreen';
import EditProjectScreen from './screens/Manager/EditProjectScreen';
import EditTaskScreen from './screens/Manager/EditTaskScreen';
import ManageMembersScreen from './screens/Manager/ManageMembersScreen';
import ManagerProjectDetailScreen from './screens/Manager/ManagerProjectDetailScreen';
import ManagerProjectsScreen from './screens/Manager/ManagerProjectsScreen';
import ManagerTaskDetailScreen from './screens/Manager/ManagerTaskDetailScreen';

// Staff Screens
import StaffTaskDetailScreen from './screens/Staff/StaffTaskDetailScreen';
import StaffTasksScreen from './screens/Staff/StaffTasksScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Dummy component for logout tab (not rendered)
function LogoutPlaceholder() {
  return null;
}

// Staff Tab Navigator with Logout
function StaffTabs() {
  const { logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { 
          text: 'Cancel', 
          style: 'cancel' 
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // Show loading state jika perlu
              await logout();
              // Logout selalu dianggap berhasil meskipun ada error 401
              console.log('User logged out successfully');
            } catch (error) {
              // Ini seharusnya tidak terjadi, tapi jika terjadi, tetap anggap berhasil
              console.log('Logout process completed');
            }
          },
        },
      ]
    );
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#43e97b',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          height: 60,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerShown: false,
      }}
    >
      <Tab.Screen 
        name="MyTasks" 
        component={StaffTasksScreen}
        options={{ 
          title: 'My Tasks',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="checkbox" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen 
        name="Logout" 
        component={LogoutPlaceholder}
        options={{
          title: 'Logout',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="log-out" size={size} color={color} />
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            handleLogout();
          },
        }}
      />
    </Tab.Navigator>
  );
}

// Manager Tab Navigator with Logout
function ManagerTabs() {
  const { logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { 
          text: 'Cancel', 
          style: 'cancel' 
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // Show loading state jika perlu
              await logout();
              // Logout selalu dianggap berhasil meskipun ada error 401
              console.log('User logged out successfully');
            } catch (error) {
              // Ini seharusnya tidak terjadi, tapi jika terjadi, tetap anggap berhasil
              console.log('Logout process completed');
            }
          },
        },
      ]
    );
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#4facfe',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          height: 60,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerShown: false,
      }}
    >
      <Tab.Screen 
        name="MyProjects" 
        component={ManagerProjectsScreen}
        options={{ 
          title: 'My Projects',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen 
        name="Logout" 
        component={LogoutPlaceholder}
        options={{
          title: 'Logout',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="log-out" size={size} color={color} />
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            handleLogout();
          },
        }}
      />
    </Tab.Navigator>
  );
}

// Admin Tab Navigator with Logout
function AdminTabs() {
  const { logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { 
          text: 'Cancel', 
          style: 'cancel' 
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // Show loading state jika perlu
              await logout();
              // Logout selalu dianggap berhasil meskipun ada error 401
              console.log('User logged out successfully');
            } catch (error) {
              // Ini seharusnya tidak terjadi, tapi jika terjadi, tetap anggap berhasil
              console.log('Logout process completed');
            }
          },
        },
      ]
    );
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#667eea',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          height: 60,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerShown: false,
      }}
    >
      <Tab.Screen 
        name="Users" 
        component={AdminUsersScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen 
        name="Projects" 
        component={AdminProjectsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="folder" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen 
        name="Logout" 
        component={LogoutPlaceholder}
        options={{
          title: 'Logout',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="log-out" size={size} color={color} />
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            handleLogout();
          },
        }}
      />
    </Tab.Navigator>
  );
}

// Main Navigation
function AppNavigator() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#667eea" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
         <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : (
        <>
          {user?.role === 'admin' && (
            <>
              <Stack.Screen name="AdminDashboard" component={AdminTabs} />
              <Stack.Screen 
                name="AdminProjectDetail" 
                component={AdminProjectDetailScreen}
              />
              <Stack.Screen 
                name="AdminTaskDetail" 
                component={AdminTaskDetailScreen}
              />
              <Stack.Screen 
                name="UserDetail" 
                component={UserDetailScreen}
              />
              <Stack.Screen 
                name="EditUser" 
                component={EditUserScreen}
              />
            </>
          )}
          
          {user?.role === 'manager' && (
            <>
              <Stack.Screen name="ManagerDashboard" component={ManagerTabs} />
              <Stack.Screen name="CreateProject" component={CreateProjectScreen} />
              <Stack.Screen name="EditProject" component={EditProjectScreen} />
              <Stack.Screen name="ManageMembers" component={ManageMembersScreen} />
              <Stack.Screen name="ManagerProjectDetail" component={ManagerProjectDetailScreen} />
              <Stack.Screen name="CreateTask" component={CreateTaskScreen} />
              <Stack.Screen name="EditTask" component={EditTaskScreen} />
              <Stack.Screen name="ManagerTaskDetail" component={ManagerTaskDetailScreen} />
            </>
          )}
          
          {user?.role === 'staff' && (
            <>
              <Stack.Screen name="StaffDashboard" component={StaffTabs} />
              <Stack.Screen 
                name="StaffTaskDetail" 
                component={StaffTaskDetailScreen}
              />
            </>
          )}
        </>
      )}
    </Stack.Navigator>
  );
}

// Main App Component
export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
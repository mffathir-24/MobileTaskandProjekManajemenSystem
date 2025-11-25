// screens/LoginScreen.js
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Logo from '../assets/logo/logo1.png';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen({ navigation }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  
  const { login } = useAuth();

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic)
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic)
      })
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!identifier || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    const result = await login(identifier, password);
    setLoading(false);

    if (!result.success) {
      Alert.alert('Login Failed', result.message);
    }
  };

  const navigateToRegister = () => {
    navigation.navigate('Register');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <LinearGradient
        colors={['#3b82f6', '#1d4ed8', '#7e22ce']}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 justify-center px-6 py-8">
            {/* Animated Header */}
            <Animated.View 
              className="items-center mb-12"
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }}
            >
              <View className="w-32 h-32 rounded-3xl bg-white/20 items-center justify-center mb-6 border-2 border-white/30 shadow-2xl">
                <Image 
                  source={Logo}
                  className="w-20 h-20"
                  resizeMode="contain"
                />
              </View>
              <Text className="text-4xl font-bold text-white text-center mb-3">
                TaskFlow Pro
              </Text>
              <Text className="text-lg text-white/90 text-center">
                Project & Task Management System
              </Text>
              <Text className="text-sm text-white/90 text-center">
                by Muhammad Fathiir Farhansyah
              </Text>
            </Animated.View>

            {/* Animated Form */}
            <Animated.View 
              className="bg-white rounded-3xl p-8 shadow-2xl border border-white/20"
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }}
            >
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">
                Welcome Back
              </Text>
              <Text className="text-base text-gray-600 text-center mb-8">
                Sign in to continue your work
              </Text>

              {/* Username/Email Input */}
              <View className="mb-6">
                <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-4 border-2 border-gray-200 focus:border-blue-500">
                  <Ionicons name="person-outline" size={22} color="#6b7280" />
                  <TextInput
                    className="flex-1 ml-3 text-base text-gray-800"
                    placeholder="Username or Email"
                    placeholderTextColor="#9ca3af"
                    value={identifier}
                    onChangeText={setIdentifier}
                    autoCapitalize="none"
                    editable={!loading}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View className="mb-6">
                <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-4 border-2 border-gray-200 focus:border-blue-500">
                  <Ionicons name="lock-closed-outline" size={22} color="#6b7280" />
                  <TextInput
                    className="flex-1 ml-3 text-base text-gray-800"
                    placeholder="Password"
                    placeholderTextColor="#9ca3af"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    className="p-2"
                  >
                    <Ionicons
                      name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={22}
                      color="#6b7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Login Button */}
              <TouchableOpacity
                className={`rounded-2xl py-4 mb-6 shadow-lg ${
                  loading ? 'bg-gray-400' : 'bg-blue-500'
                }`}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.8}
              >
                <View className="flex-row items-center justify-center">
                  {loading ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <>
                      <Text className="text-lg font-bold text-white mr-2">
                        Sign In
                      </Text>
                      <Ionicons name="arrow-forward" size={20} color="#ffffff" />
                    </>
                  )}
                </View>
              </TouchableOpacity>

              {/* Divider */}
              <View className="flex-row items-center mb-6">
                <View className="flex-1 h-px bg-gray-300" />
                <Text className="mx-4 text-sm text-gray-500">or</Text>
                <View className="flex-1 h-px bg-gray-300" />
              </View>

              {/* Register Link */}
              <View className="items-center"><Text className="text-gray-600 text-lg mb-2 ">
                  Try this accounts:
                </Text>
                <Text className="text-gray-600 text-sm mb-2 ">
                  Admin = admin_user, AdminPass123!
                </Text>
                <Text className="text-gray-600 mb-2 text-sm">
                  Manager = manager_user, ManagerPass123!
                </Text>
                <Text className="text-gray-600 mb-10 text-sm">
                  Staff = mffathir, password
                </Text>
                <Text className="text-gray-600 text-base mb-2">
                  Don't have an account?
                </Text>
                <TouchableOpacity
                  onPress={navigateToRegister}
                  disabled={loading}
                  className="border-2 border-blue-500 rounded-2xl py-3 px-8"
                >
                  <Text className="text-blue-500 text-base font-semibold text-center">
                    Create Account
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Forgot Password */}
              <TouchableOpacity
                className="mt-6 items-center"
                onPress={() => Alert.alert('Info', 'Please contact your administrator to reset your password')}
                disabled={loading}
              >
                <Text className="text-blue-500 text-sm font-semibold">
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Footer */}
            <Animated.View 
              className="mt-8 items-center"
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }}
            >
              <Text className="text-white/70 text-sm text-center">
                © 2025 TaskFlow Pro by Muhammad Fathiir Farhansyah. All rights reserved.
              </Text>
            </Animated.View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}
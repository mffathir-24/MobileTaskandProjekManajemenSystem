// screens/RegisterScreen.js
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Easing,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  
  const { register } = useAuth();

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

  const handleRegister = async () => {
    // Validation
    if (!username || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return;
    }

    if (!email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setLoading(true);
    const result = await register(username, email, password);
    setLoading(false);

    if (result.success) {
      Alert.alert(
        'Registration Successful',
        'Your account has been created successfully! Please login to continue.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Login')
          }
        ]
      );
    } else {
      Alert.alert('Registration Failed', result.message);
    }
  };

  const navigateToLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <LinearGradient
        colors={['#7e22ce', '#6b21a8', '#3b82f6']}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 justify-center px-6 py-8">
            {/* Header with Back Button */}
            <View className="mb-6">
              <TouchableOpacity
                onPress={navigateToLogin}
                className="flex-row items-center mb-4"
              >
                <Ionicons name="arrow-back" size={24} color="#ffffff" />
                <Text className="text-white text-lg font-semibold ml-2">Back to Login</Text>
              </TouchableOpacity>
            </View>

            {/* Animated Header */}
            <Animated.View 
              className="items-center mb-8"
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }}
            >
              <View className="w-28 h-28 rounded-3xl bg-white/20 items-center justify-center mb-6 border-2 border-white/30 shadow-2xl">
                <Ionicons name="person-add" size={50} color="#ffffff" />
              </View>
              <Text className="text-3xl font-bold text-white text-center mb-2">
                Join TaskFlow Pro
              </Text>
              <Text className="text-base text-white/90 text-center">
                Create your account to get started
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
                Create Account
              </Text>
              <Text className="text-base text-gray-600 text-center mb-8">
                Fill in your details to register
              </Text>

              {/* Username Input */}
              <View className="mb-5">
                <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-4 border-2 border-gray-200">
                  <Ionicons name="person-circle-outline" size={22} color="#6b7280" />
                  <TextInput
                    className="flex-1 ml-3 text-base text-gray-800"
                    placeholder="Username"
                    placeholderTextColor="#9ca3af"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    editable={!loading}
                  />
                </View>
              </View>

              {/* Email Input */}
              <View className="mb-5">
                <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-4 border-2 border-gray-200">
                  <Ionicons name="mail-outline" size={22} color="#6b7280" />
                  <TextInput
                    className="flex-1 ml-3 text-base text-gray-800"
                    placeholder="Email Address"
                    placeholderTextColor="#9ca3af"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!loading}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View className="mb-5">
                <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-4 border-2 border-gray-200">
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
                <Text className="text-xs text-gray-500 mt-2 ml-1">
                  Must be at least 6 characters long
                </Text>
              </View>

              {/* Confirm Password Input */}
              <View className="mb-6">
                <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-4 border-2 border-gray-200">
                  <Ionicons name="lock-closed-outline" size={22} color="#6b7280" />
                  <TextInput
                    className="flex-1 ml-3 text-base text-gray-800"
                    placeholder="Confirm Password"
                    placeholderTextColor="#9ca3af"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="p-2"
                  >
                    <Ionicons
                      name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={22}
                      color="#6b7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Register Button */}
              <TouchableOpacity
                className={`rounded-2xl py-4 mb-6 shadow-lg ${
                  loading ? 'bg-gray-400' : 'bg-purple-500'
                }`}
                onPress={handleRegister}
                disabled={loading}
                activeOpacity={0.8}
              >
                <View className="flex-row items-center justify-center">
                  {loading ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <>
                      <Text className="text-lg font-bold text-white mr-2">
                        Create Account
                      </Text>
                      <Ionicons name="person-add" size={20} color="#ffffff" />
                    </>
                  )}
                </View>
              </TouchableOpacity>

              {/* Login Link */}
              <View className="items-center">
                <Text className="text-gray-600 text-base mb-2">
                  Already have an account?
                </Text>
                <TouchableOpacity
                  onPress={navigateToLogin}
                  disabled={loading}
                  className="border-2 border-purple-500 rounded-2xl py-3 px-8"
                >
                  <Text className="text-purple-500 text-base font-semibold text-center">
                    Sign In Instead
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Footer */}
            <Animated.View 
              className="mt-8 items-center"
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }}
            >
              <Text className="text-white/70 text-sm">
                By registering, you agree to our Terms of Service
              </Text>
            </Animated.View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}
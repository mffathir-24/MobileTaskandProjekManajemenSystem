// components/FilePreviewModal.js
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

const { width, height } = Dimensions.get('window');

const FilePreviewModal = ({ visible, onClose, attachment, apiBaseUrl }) => {
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(null);
  const [previewType, setPreviewType] = useState('direct');
  const [localFileUri, setLocalFileUri] = useState(null);

  useEffect(() => {
    if (visible && attachment) {
      determinePreviewType();
      setError(null);
      setLoading(false);
      setDownloading(false);
    }
    return () => {
      // Cleanup local file
      if (localFileUri) {
        FileSystem.deleteAsync(localFileUri, { idempotent: true }).catch(() => {});
      }
    };
  }, [visible, attachment]);

  // Fungsi untuk mendapatkan directory yang aman
  const getSafeDirectory = () => {
    return FileSystem.documentDirectory || FileSystem.cacheDirectory || 'file:///';
  };

  // Fungsi untuk membuat nama file yang aman
  const getSafeFileName = (fileName) => {
    if (!fileName) return 'download_file';
    return fileName.replace(/[^a-z0-9.\-_]/gi, '_');
  };

  // Fungsi untuk mendapatkan URI file yang aman
  const getSafeFileUri = (fileName) => {
    const directory = getSafeDirectory();
    const safeFileName = getSafeFileName(fileName);
    return `${directory}${safeFileName}`;
  };

  const determinePreviewType = () => {
    const mimeType = attachment?.mime_type || '';
    const fileName = attachment?.file_name || '';
    const ext = fileName.split('.').pop()?.toLowerCase();

    // Format yang bisa di-preview langsung di browser
    const directPreviewTypes = [
      'application/pdf',
      'text/plain',
      'text/html',
      'text/csv',
      'image/',
      'video/',
      'audio/'
    ];

    // Format Office documents
    const officeTypes = [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ];

    if (directPreviewTypes.some(type => mimeType.startsWith(type))) {
      setPreviewType('direct');
    } else if (officeTypes.includes(mimeType) || 
               ['.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'].includes('.' + ext)) {
      setPreviewType('office');
    } else {
      setPreviewType('download');
    }
  };

  // Fungsi download file yang lebih robust
  const downloadFile = async (token) => {
    try {
      const baseUrl = apiBaseUrl || 'https://projekgolang-production.up.railway.app/api';
      const downloadUrl = `${baseUrl}/attachments/${attachment.id}/download`;

      // Dapatkan URI file yang aman
      const fileUri = getSafeFileUri(attachment.file_name);

      console.log('Downloading file:', {
        from: downloadUrl,
        to: fileUri,
        fileName: attachment.file_name
      });

      // Gunakan FileSystem.downloadAsync (metode yang direkomendasikan)
      const downloadResult = await FileSystem.downloadAsync(
        downloadUrl,
        fileUri,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (downloadResult && downloadResult.status === 200) {
        console.log('File downloaded successfully:', downloadResult.uri);
        setLocalFileUri(downloadResult.uri);
        return downloadResult.uri;
      } else {
        throw new Error(`Download failed with status: ${downloadResult?.status}`);
      }
    } catch (error) {
      console.error('Download error:', error);
      throw new Error('Failed to download file: ' + error.message);
    }
  };

  const handlePreview = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('Authentication token not found');
      }

      const baseUrl = apiBaseUrl || 'https://projekgolang-production.up.railway.app/api';
      
      if (previewType === 'direct') {
        // Direct preview untuk PDF, images, dll
        const previewUrl = `${baseUrl}/attachments/${attachment.id}/download?token=${token}`;
        
        console.log('Opening direct preview:', previewUrl);

        await WebBrowser.openBrowserAsync(previewUrl, {
          toolbarColor: '#6366f1',
          secondaryToolbarColor: '#4f46e5',
          controlsColor: '#ffffff',
          dismissButtonStyle: 'close',
          enableBarCollapsing: false,
          showTitle: true,
        });
      } else if (previewType === 'office') {
        // Untuk Office documents, download dulu lalu buka dengan app terinstall
        await downloadAndOpenOfficeFile(token);
      }
      
    } catch (err) {
      console.error('Error opening preview:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadAndOpenOfficeFile = async (token) => {
    try {
      // Download file
      const fileUri = await downloadFile(token);
      
      console.log('File ready to open:', fileUri);

      await openFileWithSharing(fileUri);
      
    } catch (error) {
      console.error('Error downloading office file:', error);
      throw new Error('Failed to open office file: ' + error.message);
    }
  };

  const openFileWithSharing = async (fileUri) => {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: attachment.mime_type,
        dialogTitle: `Open ${attachment.file_name}`,
        UTI: attachment.mime_type, // Untuk iOS
      });
    } else {
      Alert.alert(
        'File Ready',
        `File is ready to be opened. URI: ${fileUri}`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      setError(null);
      
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        Alert.alert('Error', 'Authentication token not found');
        return;
      }

      // Download file
      const baseUrl = apiBaseUrl || 'https://projekgolang-production.up.railway.app/api';
      const downloadUrl = `${baseUrl}/attachments/${attachment.id}/download`;
      
      // Gunakan documentDirectory untuk file permanen
      const fileUri = `${FileSystem.documentDirectory}${getSafeFileName(attachment.file_name)}`;

      console.log('Downloading to:', fileUri);

      const downloadResumable = FileSystem.createDownloadResumable(
        downloadUrl,
        fileUri,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await downloadResumable.downloadAsync();
      
      if (!result || result.status !== 200) {
        throw new Error(`Download failed with status: ${result?.status}`);
      }

      console.log('Download success:', result.uri);
      setLocalFileUri(result.uri);

      // Check apakah sharing tersedia
      const canShare = await Sharing.isAvailableAsync();
      
      Alert.alert(
        'Download Complete', 
        'File downloaded successfully!',
        [
          ...(canShare ? [{
            text: 'Open File',
            onPress: async () => {
              try {
                await Sharing.shareAsync(result.uri, {
                  mimeType: attachment.mime_type || 'application/octet-stream',
                  dialogTitle: 'Open with...',
                });
              } catch (error) {
                console.error('Error opening file:', error);
                Alert.alert('Error', 'Failed to open file');
              }
            }
          }] : []),
          {
            text: 'OK',
            style: 'cancel'
          }
        ]
      );
      
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert(
        'Download Failed', 
        error.message || 'Unknown error occurred'
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenWithApp = async () => {
    try {
      if (!localFileUri) {
        Alert.alert('Info', 'Please download the file first');
        return;
      }

      await openFileWithSharing(localFileUri);
    } catch (error) {
      console.error('Error opening with app:', error);
      Alert.alert('Error', 'No app available to open this file type');
    }
  };

  const getFileIcon = () => {
    const mimeType = attachment?.mime_type || '';
    const fileName = attachment?.file_name || '';
    const ext = fileName.split('.').pop()?.toLowerCase();

    if (mimeType.startsWith('image/')) return 'image-outline';
    if (mimeType.startsWith('video/')) return 'videocam-outline';
    if (mimeType.startsWith('audio/')) return 'musical-notes-outline';
    if (mimeType === 'application/pdf' || ext === 'pdf') return 'document-text-outline';
    if (mimeType.includes('word') || ext === 'doc' || ext === 'docx') return 'document-outline';
    if (mimeType.includes('excel') || ext === 'xls' || ext === 'xlsx') return 'stats-chart-outline';
    if (mimeType.includes('powerpoint') || ext === 'ppt' || ext === 'pptx') return 'tv-outline';
    if (ext === 'zip' || ext === 'rar') return 'archive-outline';
    if (ext === 'txt') return 'document-text-outline';
    return 'document-outline';
  };

  const getFileTypeDescription = () => {
    const mimeType = attachment?.mime_type || '';
    const fileName = attachment?.file_name || '';
    const ext = fileName.split('.').pop()?.toLowerCase();

    if (mimeType.startsWith('image/')) return 'Image File';
    if (mimeType.startsWith('video/')) return 'Video File';
    if (mimeType.startsWith('audio/')) return 'Audio File';
    if (mimeType === 'application/pdf') return 'PDF Document';
    if (mimeType.includes('word') || ext === 'doc' || ext === 'docx') return 'Word Document';
    if (mimeType.includes('excel') || ext === 'xls' || ext === 'xlsx') return 'Excel Spreadsheet';
    if (mimeType.includes('powerpoint') || ext === 'ppt' || ext === 'pptx') return 'PowerPoint Presentation';
    if (ext === 'txt') return 'Text File';
    if (ext === 'zip' || ext === 'rar') return 'Archive File';
    return 'Document';
  };

  const getPreviewDescription = () => {
    switch (previewType) {
      case 'direct':
        return 'This file can be previewed directly in your browser.';
      case 'office':
        return 'This file will be opened with an installed app (Word, Excel, etc.).';
      case 'download':
        return 'Please download this file to view its contents.';
      default:
        return 'Ready to preview this file.';
    }
  };

  const getPreviewIcon = () => {
    switch (previewType) {
      case 'direct':
        return 'eye-outline';
      case 'office':
        return 'document-outline';
      case 'download':
        return 'download-outline';
      default:
        return 'document-outline';
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Unknown';
    }
  };

  const renderPreviewInfo = () => {
    return (
      <View className="bg-white rounded-3xl p-6 mb-6 shadow-lg border border-gray-100">
        <View className="flex-row items-center mb-3">
          <Ionicons name={getPreviewIcon()} size={24} color="#6366f1" />
          <Text className="text-lg font-semibold text-gray-800 ml-3">
            {previewType === 'direct' ? 'Direct Preview' :
             previewType === 'office' ? 'Open with App' :
             'Download Required'}
          </Text>
        </View>
        <Text className="text-base text-gray-600 leading-6 mb-3">
          {getPreviewDescription()}
        </Text>
        
        {previewType === 'office' && (
          <View className="flex-row items-start bg-amber-50 rounded-xl p-4 border-l-4 border-amber-400">
            <Ionicons name="information-circle" size={20} color="#f59e0b" className="mt-0.5" />
            <Text className="text-sm text-amber-800 ml-3 flex-1 leading-5">
              {Platform.OS === 'android' 
                ? 'This will open the file with an installed app (Microsoft Word, Excel, etc.)'
                : 'This will allow you to open the file with available apps on your device'
              }
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-gradient-to-b from-gray-50 to-blue-50">
        {/* Header */}
        <View className="bg-white pt-14 pb-4 px-6 shadow-lg border-b border-gray-200">
          <View className="flex-row items-center justify-between mb-4">
            <TouchableOpacity 
              className="w-10 h-10 rounded-xl bg-gray-100 items-center justify-center"
              onPress={onClose}
            >
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
            
            <View className="flex-1 mx-4">
              <View className="flex-row items-center">
                <View className="w-12 h-12 rounded-2xl bg-indigo-100 items-center justify-center mr-3">
                  <Ionicons name={getFileIcon()} size={24} color="#6366f1" />
                </View>
                <View className="flex-1">
                  <Text className="text-lg font-bold text-gray-800" numberOfLines={1}>
                    {attachment?.file_name}
                  </Text>
                  <Text className="text-sm text-gray-500">
                    {getFileTypeDescription()} • {formatFileSize(attachment?.file_size)}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              className="w-10 h-10 rounded-xl bg-indigo-100 items-center justify-center"
              onPress={handleDownload}
              disabled={downloading}
            >
              {downloading ? (
                <ActivityIndicator size="small" color="#6366f1" />
              ) : (
                <Ionicons name="download-outline" size={20} color="#6366f1" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Content Area - FIXED: Better layout management */}
        <View className="flex-1">
          <ScrollView 
            className="flex-1" 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {loading ? (
              <View className="flex-1 items-center justify-center py-20">
                <ActivityIndicator size="large" color="#6366f1" />
                <Text className="text-lg text-gray-600 mt-4 text-center">
                  {previewType === 'office' ? 
                    'Downloading and opening file...' : 
                    'Opening preview...'}
                </Text>
              </View>
            ) : error ? (
              <View className="flex-1 items-center justify-center py-20 px-6">
                <View className="w-20 h-20 rounded-full bg-red-100 items-center justify-center mb-6">
                  <Ionicons name="alert-circle-outline" size={40} color="#ef4444" />
                </View>
                <Text className="text-xl font-bold text-gray-800 text-center mb-2">
                  Preview Error
                </Text>
                <Text className="text-base text-gray-600 text-center mb-8 leading-6">
                  {error}
                </Text>
                <View className="flex-row gap-3 w-full max-w-sm">
                  <TouchableOpacity 
                    className="flex-1 flex-row items-center justify-center py-4 bg-indigo-500 rounded-xl shadow-lg"
                    onPress={handlePreview}
                  >
                    <Ionicons name="refresh" size={20} color="#fff" />
                    <Text className="text-base font-semibold text-white ml-2">Retry</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    className="flex-1 flex-row items-center justify-center py-4 bg-white rounded-xl border-2 border-indigo-500 shadow-lg"
                    onPress={handleDownload}
                  >
                    <Ionicons name="download" size={20} color="#6366f1" />
                    <Text className="text-base font-semibold text-indigo-600 ml-2">Download</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View className="p-6">
                <View className="items-center mb-8">
                  <View className="w-24 h-24 rounded-3xl bg-indigo-100 items-center justify-center mb-6 shadow-lg">
                    <Ionicons name={getPreviewIcon()} size={48} color="#6366f1" />
                  </View>
                  <Text className="text-2xl font-bold text-gray-800 text-center mb-2">
                    {previewType === 'download' ? 'Download Required' : 'Ready to View'}
                  </Text>
                  <Text className="text-base text-gray-500 text-center">
                    Choose how you want to access this file
                  </Text>
                </View>
                
                {renderPreviewInfo()}

                {/* FIXED: Button Container - Better layout */}
                <View className="gap-4 mb-6">
                  {previewType !== 'download' && (
                    <TouchableOpacity
                      className="flex-row items-center justify-center py-5 bg-indigo-500 rounded-2xl shadow-lg active:bg-indigo-600"
                      onPress={handlePreview}
                      disabled={loading}
                    >
                      <Ionicons name="open-outline" size={22} color="#fff" />
                      <Text className="text-lg font-semibold text-white ml-3">
                        {previewType === 'office' ? 
                          'Open with App' : 
                          'Open Preview'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  
                  <TouchableOpacity
                    className="flex-row items-center justify-center py-5 rounded-2xl shadow-lg"
                    style={{
                      backgroundColor: previewType === 'download' ? '#6366f1' : '#10b981',
                      opacity: downloading ? 0.7 : 1,
                    }}
                    onPress={handleDownload}
                    disabled={downloading}
                  >
                    {downloading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="download" size={22} color="#fff" />
                        <Text className="text-lg font-semibold text-white ml-3">
                          Download File
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  {localFileUri && previewType === 'office' && (
                    <TouchableOpacity
                      className="flex-row items-center justify-center py-5 bg-white rounded-2xl border-2 border-indigo-500 shadow-lg active:bg-gray-50"
                      onPress={handleOpenWithApp}
                    >
                      <Ionicons name="open" size={22} color="#6366f1" />
                      <Text className="text-lg font-semibold text-indigo-600 ml-3">
                        Open Downloaded File
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </ScrollView>
        </View>

        {/* Footer - FIXED: Better styling and layout */}
        <View className="bg-white border-t border-gray-200 p-6">
          <View className="mb-4">
            <Text className="text-sm font-semibold text-gray-800 mb-3">File Information</Text>
            <View className="bg-gray-50 rounded-2xl p-4">
              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-sm text-gray-500">File Type</Text>
                <Text className="text-sm font-medium text-gray-800">
                  {attachment?.mime_type || 'Unknown'}
                </Text>
              </View>
              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-sm text-gray-500">File Size</Text>
                <Text className="text-sm font-medium text-gray-800">
                  {formatFileSize(attachment?.file_size)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-sm text-gray-500">Upload Date</Text>
                <Text className="text-sm font-medium text-gray-800">
                  {formatDate(attachment?.created_at)}
                </Text>
              </View>
            </View>
          </View>
          
          {/* FIXED: Footer Buttons - Better visibility and styling */}
          <View className="flex-row gap-3">
            {previewType !== 'download' && (
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center py-4 bg-white rounded-xl border-2 border-indigo-500 active:bg-gray-50"
                onPress={handlePreview}
                disabled={loading}
              >
                <Ionicons name="eye" size={20} color="#6366f1" />
                <Text className="text-base font-semibold text-indigo-600 ml-2">
                  {previewType === 'office' ? 'Open with App' : 'Preview'}
                </Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              className={`flex-1 flex-row items-center justify-center py-4 rounded-xl ${
                downloading ? 'bg-gray-400' : 'bg-indigo-500 active:bg-indigo-600'
              }`}
              onPress={handleDownload}
              disabled={downloading}
            >
              {downloading ? (
                <>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text className="text-base font-semibold text-white ml-2">Downloading...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="cloud-download" size={20} color="#fff" />
                  <Text className="text-base font-semibold text-white ml-2">Download</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default FilePreviewModal;
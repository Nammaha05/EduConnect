/**
<<<<<<< Updated upstream
 * Upload file to Cloudinary
 * @param {File} file - The file to upload
 * @param {string} uploadPreset - Cloudinary upload preset
 * @param {function} onProgress - Optional progress callback (0-100)
 * @returns {Promise<{url: string, publicId: string, format: string, size: number}>}
 */
export const uploadFile = async (file, uploadPreset = 'edu_connect_chat', onProgress) => {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const xhr = new XMLHttpRequest();

    // Progress tracking
    if (onProgress) {
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const percentComplete = (event.loaded / event.total) * 100;
          onProgress(Math.round(percentComplete));
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve({
            url: data.secure_url,
            publicId: data.public_id,
            format: data.format,
            size: data.bytes
          });
        } catch (error) {
          reject(new Error('Invalid response from Cloudinary'));
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload was cancelled'));
    });

    xhr.open('POST', `https://api.cloudinary.com/v1_1/${process.env.REACT_APP_CLOUDINARY_CLOUD_NAME}/auto/upload`);
    xhr.send(formData);
  });
};

/**
 * Validate file for upload
 * @param {File} file - File to validate
 * @param {Object} options - Validation options
 * @returns {string|null} Error message or null if valid
 */
export const validateFile = (file, options = {}) => {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']
  } = options;

  if (!file) return 'No file selected';

  if (file.size > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    return `File size must be less than ${maxSizeMB}MB`;
  }

  if (!allowedTypes.includes(file.type)) {
    return `File type not supported. Allowed: ${allowedTypes.map(type => type.split('/')[1]).join(', ')}`;
  }

  return null; // Valid
};

/**
 * Get file type category
 * @param {string} mimeType - MIME type
 * @returns {string} 'image' | 'pdf' | 'other'
 */
export const getFileType = (mimeType) => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf') return 'pdf';
  return 'other';
=======
 * Upload a file to Cloudinary using direct API
 * @param {File} file - The file to upload
 * @param {Object} options - Upload options
 * @param {Function} onProgress - Progress callback function
 * @returns {Promise<Object>} Upload result with URL and metadata
 */
export const uploadToCloudinary = async (file, options = {}, onProgress = null) => {
  try {
    // Validate file
    if (!file) {
      throw new Error('No file provided');
    }

    // Check file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error('File size must be less than 10MB');
    }

    const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET || 'edu_connect_profiles';

    if (!cloudName) {
      throw new Error('Cloudinary cloud name not configured');
    }

    // Create FormData for upload
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'educonnect_chat');

    // Note: Transformations are applied when generating URLs, not during upload
    // This keeps the original image and allows dynamic transformations

    // Upload using fetch API
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Upload failed');
    }

    const result = await response.json();

    return {
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      originalFilename: file.name,
    };

  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw new Error(`Upload failed: ${error.message}`);
  }
};

/**
 * Upload multiple files to Cloudinary
 * @param {File[]} files - Array of files to upload
 * @param {Object} options - Upload options
 * @param {Function} onProgress - Progress callback function
 * @returns {Promise<Object[]>} Array of upload results
 */
export const uploadMultipleToCloudinary = async (files, options = {}, onProgress = null) => {
  const results = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    try {
      const result = await uploadToCloudinary(file, options, (progress) => {
        if (onProgress) {
          onProgress({
            fileIndex: i,
            totalFiles: files.length,
            progress: progress,
            currentFile: file.name,
          });
        }
      });

      results.push(result);

      // Call progress for completion of this file
      if (onProgress) {
        onProgress({
          fileIndex: i,
          totalFiles: files.length,
          progress: 100,
          currentFile: file.name,
          completed: true,
        });
      }

    } catch (error) {
      console.error(`Failed to upload ${file.name}:`, error);
      // Continue with other files but log the error
      results.push({
        error: error.message,
        filename: file.name,
      });
    }
  }

  return results;
};

/**
 * Generate optimized image URL with transformations
 * @param {string} publicId - Cloudinary public ID
 * @param {Object} transformations - Transformation options
 * @returns {string} Optimized URL
 */
export const getOptimizedImageUrl = (publicId, transformations = {}) => {
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
  const defaultTransformations = {
    width: 800,
    height: 600,
    crop: 'fill',
    quality: 'auto',
    format: 'auto',
    ...transformations,
  };

  // Build transformation string
  const transformString = Object.entries(defaultTransformations)
    .map(([key, value]) => `${key}_${value}`)
    .join(',');

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformString}/${publicId}`;
};

/**
 * Generate thumbnail URL
 * @param {string} publicId - Cloudinary public ID
 * @param {number} width - Thumbnail width
 * @param {number} height - Thumbnail height
 * @returns {string} Thumbnail URL
 */
export const getThumbnailUrl = (publicId, width = 200, height = 200) => {
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
  return `https://res.cloudinary.com/${cloudName}/image/upload/w_${width},h_${height},c_fill,q_auto,f_auto/${publicId}`;
>>>>>>> Stashed changes
};

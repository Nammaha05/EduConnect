/**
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
};

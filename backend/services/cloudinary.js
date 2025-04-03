import { v2 as cloudinary } from 'cloudinary';

export const uploadToCloudinary = async (file, folder = 'comprovantes') => {
  try {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: folder,
      resource_type: 'auto'
    });
    
    return {
      public_id: result.public_id,
      url: result.secure_url,
      format: result.format
    };
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    throw new Error('Failed to upload file to Cloudinary');
  }
};

export const deleteFromCloudinary = async (publicId) => {
  try {
    if (!publicId) return { success: false, message: 'No public ID provided' };
    
    const result = await cloudinary.uploader.destroy(publicId);
    return { 
      success: result.result === 'ok', 
      message: result.result === 'ok' ? 'File deleted successfully' : 'Failed to delete file' 
    };
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    throw new Error('Failed to delete file from Cloudinary');
  }
};

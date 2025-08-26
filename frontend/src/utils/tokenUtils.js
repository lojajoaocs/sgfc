//import * as jwt_decode from 'jwt-decode';
import { jwtDecode } from "jwt-decode";
/**
 * Checks if the authentication token is valid and not expired
 * @returns {boolean} True if token is valid and not expired, false otherwise
 */
export const isTokenValid = () => {
  const token = localStorage.getItem('token');
  
  //console.log('isTokenValid - checking token:', !!token);
  
  if (!token) {
    //console.log('isTokenValid - no token found');
    return false;
  }
  
  try {
    const decoded = jwtDecode(token);
    const currentTime = Date.now() / 1000;
    
    console.log('isTokenValid - decoded token:', { exp: decoded.exp, currentTime, userId: decoded.id });
    
    // Check if token is expired
    if (decoded.exp < currentTime) {
      // Token expired, clear localStorage
      //console.log('isTokenValid - token expired, clearing');
      localStorage.removeItem('token');
      return false;
    }
    
    // Debug: Calculate and log time left for token
    const timeLeftSeconds = decoded.exp - currentTime;
    const days = Math.floor(timeLeftSeconds / 86400);
    const hours = Math.floor((timeLeftSeconds % 86400) / 3600);
    const minutes = Math.floor((timeLeftSeconds % 3600) / 60);
    const seconds = Math.floor(timeLeftSeconds % 60);
    
    console.log(`Token expires in: ${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds`);
    //console.log('isTokenValid - token is valid');
    
    return true;
  } catch (error) {
    console.error("Error decoding token:", error);
    //console.log('isTokenValid - error decoding, clearing token');
    localStorage.removeItem('token');
    return false;
  }
};

/**
 * Gets the remaining time for token expiration
 * @returns {Object|null} Object with days, hours, minutes, seconds or null if token is invalid
 */
export const getTokenTimeRemaining = () => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    return null;
  }
  
  try {
    const decoded = jwtDecode(token);
    const currentTime = Date.now() / 1000;
    
    if (decoded.exp < currentTime) {
      return null;
    }
    
    const timeLeftSeconds = decoded.exp - currentTime;
    return {
      days: Math.floor(timeLeftSeconds / 86400),
      hours: Math.floor((timeLeftSeconds % 86400) / 3600),
      minutes: Math.floor((timeLeftSeconds % 3600) / 60),
      seconds: Math.floor(timeLeftSeconds % 60),
      totalSeconds: timeLeftSeconds
    };
  } catch (error) {
    return error;
  }
};

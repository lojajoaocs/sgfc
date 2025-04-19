import React from 'react';
import { GiFireworkRocket } from "react-icons/gi";
import { 
  FaHeart, 
  FaGift, 
  FaTree, 
  FaLeaf, 
  FaSun, 
  FaUmbrella, 
  FaGraduationCap, 
  FaChild, 
  FaMale, 
  FaFemale, 
  FaUserTie, 
  FaBaby, 
  FaShoppingBag, 
  FaPercent, 
  FaCalendarAlt, 
  FaStoreAlt,
  FaCarrot,
  FaChurch,
  FaRing,
  FaUserFriends,
  FaBirthdayCake,
  FaFlag,
  FaFootballBall,
  FaGlassCheers,
  FaFireAlt,
  FaBook,
  FaAppleAlt,
  FaSchool,
  FaSnowman,
  FaCandyCane,
  FaGhost,
  FaSkull,
  FaGifts,
  FaHollyBerry,
  FaSnowflake,
  FaUmbrellaBeach,
  FaUserGraduate,
  FaHeartBroken,
  FaHandHoldingHeart,
  FaUsers,
  FaHome,
  FaStore,
  FaShoppingCart,
  FaTags,
  FaTag,
  FaPercentage,
  FaMoneyBillWave,
  FaCalendarDay,
  FaCalendarWeek,
  FaCalendarCheck
} from 'react-icons/fa';

// Function to normalize text (remove accents, lowercase, etc.)
const normalizeText = (text) => {
  if (!text) return '';
  
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^\w\s]/gi, '') // Remove special characters
    .replace(/\s+/g, ''); // Remove spaces
};

// Map of campaign keywords to icons
const campaignIconMap = {
  // Seasonal campaigns
  'natal': { icon: FaHollyBerry, color: 'text-red-600' },
  'natalino': { icon: FaHollyBerry, color: 'text-red-600' },
  'fimdeano': { icon: FaGlassCheers, color: 'text-blue-400' },
  'anonovo': { icon: FaGlassCheers, color: 'text-blue-400' },
  'reveillon': { icon: FaGlassCheers, color: 'text-yellow-500' },
  'pascoa': { icon: FaCarrot, color: 'text-orange-500' },
  'coelho': { icon: FaCarrot, color: 'text-orange-500' },
  'carnaval': { icon: FaGlassCheers, color: 'text-green-500' },
  'halloween': { icon: FaGhost, color: 'text-orange-600' },
  'diadasbruxas': { icon: FaGhost, color: 'text-orange-600' },
  'finados': { icon: FaSkull, color: 'text-gray-700' },
  
  // Special dates
  'diadasmaes': { icon: FaFemale, color: 'text-pink-500' },
  'maes': { icon: FaFemale, color: 'text-pink-500' },
  'mae': { icon: FaFemale, color: 'text-pink-500' },
  'diadospais': { icon: FaMale, color: 'text-blue-600' },
  'pais': { icon: FaMale, color: 'text-blue-600' },
  'pai': { icon: FaMale, color: 'text-blue-600' },
  'diadosnamorados': { icon: FaHeart, color: 'text-red-500' },
  'namorados': { icon: FaHeart, color: 'text-red-500' },
  'valentim': { icon: FaHeart, color: 'text-red-500' },
  'diadascriancas': { icon: FaChild, color: 'text-yellow-500' },
  'criancas': { icon: FaChild, color: 'text-yellow-500' },
  'casamento': { icon: FaRing, color: 'text-yellow-400' },
  'noivos': { icon: FaRing, color: 'text-yellow-400' },
  'aniversario': { icon: FaBirthdayCake, color: 'text-purple-400' },
  'formatura': { icon: FaGraduationCap, color: 'text-blue-800' },
  
  // Seasons
  'verao': { icon: FaSun, color: 'text-yellow-500' },
  'praia': { icon: FaUmbrellaBeach, color: 'text-yellow-600' },
  'inverno': { icon: FaSnowflake, color: 'text-blue-300' },
  'outono': { icon: FaLeaf, color: 'text-orange-500' },
  'primavera': { icon: FaLeaf, color: 'text-green-500' },
  'flores': { icon: FaLeaf, color: 'text-pink-400' },
  
  // Sales and promotions
  'promocao': { icon: FaPercentage, color: 'text-green-600' },
  'desconto': { icon: FaPercent, color: 'text-green-600' },
  'liquidacao': { icon: FaTags, color: 'text-red-500' },
  'blackfriday': { icon: FaShoppingBag, color: 'text-gray-800' },
  'saldao': { icon: FaTags, color: 'text-red-500' },
  'oferta': { icon: FaTag, color: 'text-red-500' },
  
  // Back to school
  'voltaasaulas': { icon: FaBook, color: 'text-blue-600' },
  'escolar': { icon: FaSchool, color: 'text-blue-600' },
  'material': { icon: FaAppleAlt, color: 'text-red-500' },
  
  // Other common campaigns
  'aniversariodaloja': { icon: FaStore, color: 'text-purple-500' },
  'inauguracao': { icon: FaStoreAlt, color: 'text-blue-500' },
  'copa': { icon: FaFootballBall, color: 'text-green-600' },
  'mundial': { icon: FaFootballBall, color: 'text-green-600' },
  'olimpiadas': { icon: FaFlag, color: 'text-blue-500' },
  'ferias': { icon: FaUmbrella, color: 'text-teal-500' },
  'junina': { icon: GiFireworkRocket, color: 'text-orange-500' },
  'julina': { icon: GiFireworkRocket, color: 'text-orange-500' },
  'saojoao': { icon: GiFireworkRocket, color: 'text-orange-500' },
  'familia': { icon: FaUsers, color: 'text-blue-500' },
  
  // Default
  'default': { icon: FaCalendarAlt, color: 'text-gray-500' }
};

/**
 * Get an icon component for a campaign based on its name
 * @param {string} campaignName - The name of the campaign
 * @param {number} size - The size of the icon (default: 16)
 * @returns {Object} - An object with the icon component and color class
 */
export const getCampaignIcon = (campaignName, size = 16) => {
  if (!campaignName) return { 
    icon: React.createElement(FaCalendarAlt, { size, className: "text-gray-500" }),
    colorClass: 'text-gray-500'
  };
  
  const normalizedName = normalizeText(campaignName);
  
  // Check for keywords in the campaign name
  for (const [keyword, iconData] of Object.entries(campaignIconMap)) {
    if (normalizedName.includes(keyword)) {
      const IconComponent = iconData.icon;
      return {
        icon: React.createElement(IconComponent, { size, className: iconData.color }),
        colorClass: iconData.color
      };
    }
  }
  
  // Default icon if no match is found
  return { 
    icon: React.createElement(FaCalendarAlt, { size, className: "text-gray-500" }),
    colorClass: 'text-gray-500'
  };
};

/**
 * Get just the icon component for a campaign (for simpler usage)
 * @param {string} campaignName - The name of the campaign
 * @param {number} size - The size of the icon (default: 16)
 * @returns {JSX.Element} - The icon component
 */
export const getCampaignIconComponent = (campaignName, size = 16) => {
  return getCampaignIcon(campaignName, size).icon;
};

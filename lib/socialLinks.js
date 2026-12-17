/**
 * Official Social Media Channel Links for TheVillaCamp
 */
export const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/thevillacamp/",
  youtube: "https://www.youtube.com/@Thevillacamp",
  facebook: "https://www.facebook.com/profile.php?id=61594403481188",
  twitter: "https://x.com/Thevillacamp",
  x: "https://x.com/Thevillacamp",
};

export const GUEST_APP_PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.thevillacamp.app";

export const HOST_APP_PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.thevillacamp.host";

export const RAZORPAY_LOGO_URL =
  "https://thevillacamp.in/Productasset/Logoicon.png";

export const WHATSAPP_BUSINESS_NUMBER = "917588166017";
export const WHATSAPP_BUSINESS_DISPLAY = "+91 75881 66017";
export const SUPPORT_PHONE_PRIMARY = "+918669186483";
export const SUPPORT_PHONE_PRIMARY_DISPLAY = "+91 86691 86483";
export const SUPPORT_PHONE_SECONDARY = "+917588166017";
export const SUPPORT_PHONE_SECONDARY_DISPLAY = "+91 75881 66017";

export function buildWhatsAppUrl(message) {
  return `https://wa.me/${WHATSAPP_BUSINESS_NUMBER}?text=${encodeURIComponent(
    message
  )}`;
}



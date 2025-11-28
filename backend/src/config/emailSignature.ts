/**
 * EMAIL SIGNATURE CONFIGURATION
 * ⚠️ WARNING: این فایل فقط برنامه‌نویس قادر به تغییر آن است
 * Admin نمی‌تواند این فایل را از طریق UI تغییر دهد
 * 
 * این فایل کدی است و نمی‌تواند از API یا UI تغییر یافته شود
 */

export const EMAIL_SIGNATURE_CONFIG = {
  // اطلاعات شرکت
  companyName: 'Smart Meeting Room Manager',
  companyWebsite: 'https://smartmeetingroom.ir',
  
  // اطلاعات توسعه‌دهنده
  developerName: 'مصطفی حیدری',
  phoneNumber: '۰۹۳۹۳۷۱۴۴۹۳',
  linkedinProfile: 'https://linkedin.com/in/mostafa-heidari',
  
  // رنگ‌ها برای HTML
  colors: {
    primary: '#2563eb',
    accent: '#1e40af',
    text: '#374151',
    lightBg: '#f9fafb'
  }
};

/**
 * تابع تولید امضا HTML
 * این تابع تنها راه تغییر فرمت امضا است
 */
export const generateEmailSignature = (): string => {
  const { companyName, developerName, phoneNumber, linkedinProfile, colors } = EMAIL_SIGNATURE_CONFIG;
  
  return `
    <div style="
      margin-top: 30px;
      padding-top: 20px;
      border-top: 2px solid ${colors.primary};
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    ">
      <!-- Header -->
      <div style="
        background: linear-gradient(135deg, ${colors.primary}, ${colors.accent});
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        margin-bottom: 15px;
        text-align: center;
      ">
        <p style="
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          letter-spacing: 0.5px;
        ">${companyName}</p>
      </div>

      <!-- Developer Info -->
      <div style="
        background-color: ${colors.lightBg};
        padding: 15px 20px;
        border-radius: 8px;
        border-left: 4px solid ${colors.primary};
      ">
        <p style="
          margin: 0 0 8px 0;
          color: ${colors.text};
          font-size: 13px;
          font-weight: 500;
        ">📧 توسعه‌دهنده</p>
        
        <p style="
          margin: 0 0 8px 0;
          color: ${colors.text};
          font-size: 13px;
        "><strong>${developerName}</strong></p>
        
        <p style="
          margin: 0 0 8px 0;
          color: ${colors.text};
          font-size: 13px;
        ">📱 <a href="tel:${phoneNumber.replace(/\D/g, '')}" style="color: ${colors.primary}; text-decoration: none;">${phoneNumber}</a></p>
        
        <p style="
          margin: 0;
          color: ${colors.text};
          font-size: 13px;
        ">🔗 <a href="${linkedinProfile}" target="_blank" style="color: ${colors.primary}; text-decoration: none;">LinkedIn Profile</a></p>
      </div>

      <!-- Footer Note -->
      <div style="
        margin-top: 12px;
        color: ${colors.text};
        font-size: 11px;
        text-align: center;
        opacity: 0.7;
        font-style: italic;
      ">
        <p style="margin: 0;">تمام حقوق محفوظ است © Smart Meeting Room Manager</p>
      </div>
    </div>
  `;
};

/**
 * نسخه متنی امضا (برای ایمیل‌های Plain Text)
 */
export const generateEmailSignaturePlainText = (): string => {
  const { companyName, developerName, phoneNumber, linkedinProfile } = EMAIL_SIGNATURE_CONFIG;
  
  return `
---
${companyName}

توسعه‌دهنده: ${developerName}
تلفن: ${phoneNumber}
LinkedIn: ${linkedinProfile}

تمام حقوق محفوظ است ©
  `.trim();
};

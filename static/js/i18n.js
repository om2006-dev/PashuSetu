/* Language switch: English, Hindi, Kannada.
   One dictionary, keyed by the English text. Elements can also carry data-i18n="exact English text".
   Backend data (names, notes, AI text) is never translated here. Missing keys fall back to English. */
(function () {
    'use strict';

    var STORAGE_KEY = 'kbnLanguage';
    var LANGS = ['en', 'hi', 'kn'];

    var D = {
        /* Navigation and shell */
        'Home': { hi: 'मुखपृष्ठ', kn: 'ಮುಖಪುಟ' },
        'About': { hi: 'हमारे बारे में', kn: 'ನಮ್ಮ ಬಗ್ಗೆ' },
        'Login': { hi: 'लॉगिन', kn: 'ಲಾಗಿನ್' },
        'Sign Up': { hi: 'साइन अप', kn: 'ಸೈನ್ ಅಪ್' },
        'Dashboard': { hi: 'डैशबोर्ड', kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' },
        'Logout': { hi: 'लॉग आउट', kn: 'ನಿರ್ಗಮನ' },
        'Language': { hi: 'भाषा', kn: 'ಭಾಷೆ' },
        'Karnataka Biosecurity Network': { hi: 'कर्नाटक जैव सुरक्षा नेटवर्क', kn: 'ಕರ್ನಾಟಕ ಜೈವಿಕ ಭದ್ರತಾ ಜಾಲ' },
        'Department of Animal Husbandry & Veterinary Services, Government of Karnataka': { hi: 'पशुपालन एवं पशु चिकित्सा सेवा विभाग, कर्नाटक सरकार', kn: 'ಪಶುಪಾಲನೆ ಮತ್ತು ಪಶುವೈದ್ಯಕೀಯ ಸೇವಾ ಇಲಾಖೆ, ಕರ್ನಾಟಕ ಸರ್ಕಾರ' },
        'Emergency Helpline: 1800-425-0012 | 24/7 Disease Surveillance Desk': { hi: 'आपातकालीन हेल्पलाइन: 1800-425-0012 | 24/7 रोग निगरानी डेस्क', kn: 'ತುರ್ತು ಸಹಾಯವಾಣಿ: 1800-425-0012 | 24/7 ರೋಗ ಕಣ್ಗಾವಲು ಕೇಂದ್ರ' },
        'Emergency Helpline': { hi: 'आपातकालीन हेल्पलाइन', kn: 'ತುರ್ತು ಸಹಾಯವಾಣಿ' },
        'Skip to content': { hi: 'मुख्य सामग्री पर जाएँ', kn: 'ವಿಷಯಕ್ಕೆ ತೆರಳಿ' },
        'Menu': { hi: 'मेनू', kn: 'ಮೆನು' },

        /* Home */
        'Field response network': { hi: 'क्षेत्र प्रतिक्रिया नेटवर्क', kn: 'ಕ್ಷೇತ್ರ ಪ್ರತಿಕ್ರಿಯಾ ಜಾಲ' },
        "Protecting Karnataka's Livestock": { hi: 'कर्नाटक के पशुधन की रक्षा', kn: 'ಕರ್ನಾಟಕದ ಜಾನುವಾರುಗಳ ರಕ್ಷಣೆ' },
        'Community-driven biosecurity network connecting farmers, veterinarians, and officials for rapid disease response': { hi: 'किसानों, पशु चिकित्सकों और अधिकारियों को जोड़ने वाला समुदाय-संचालित जैव सुरक्षा नेटवर्क, ताकि रोगों पर तुरंत कार्रवाई हो सके', kn: 'ರೋಗ ತಡೆಗಟ್ಟುವಿಕೆಗಾಗಿ ರೈತರು, ಪಶುವೈದ್ಯರು ಮತ್ತು ಅಧಿಕಾರಿಗಳನ್ನು ಸಂಪರ್ಕಿಸುವ ಸಮುದಾಯ ಚಾಲಿತ ಜೈವಿಕ ಭದ್ರತಾ ಜಾಲ' },
        'Join Network': { hi: 'नेटवर्क से जुड़ें', kn: 'ಜಾಲಕ್ಕೆ ಸೇರಿ' },
        'Learn More': { hi: 'और जानें', kn: 'ಇನ್ನಷ್ಟು ತಿಳಿಯಿರಿ' },
        'Get Started': { hi: 'शुरू करें', kn: 'ಪ್ರಾರಂಭಿಸಿ' },
        'Karnataka': { hi: 'कर्नाटक', kn: 'ಕರ್ನಾಟಕ' },
        'Registered Farms': { hi: 'पंजीकृत फार्म', kn: 'ನೊಂದಾಯಿತ ಫಾರ್ಮ್‌ಗಳು' },
        'Active Cases': { hi: 'सक्रिय मामले', kn: 'ಸಕ್ರಿಯ ಪ್ರಕರಣಗಳು' },
        'Cases Resolved': { hi: 'सुलझे मामले', kn: 'ಪರಿಹರಿಸಲಾದ ಪ್ರಕರಣಗಳು' },
        'Veterinarians': { hi: 'पशु चिकित्सक', kn: 'ಪಶುವೈದ್ಯರು' },
        'Districts Covered': { hi: 'शामिल जिले', kn: 'ಒಳಗೊಂಡ ಜಿಲ್ಲೆಗಳು' },
        'Workflow': { hi: 'कार्यप्रणाली', kn: 'ಕಾರ್ಯವೈಖರಿ' },
        'How It Works': { hi: 'यह कैसे काम करता है', kn: 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ' },
        'Farmer Reports Issue': { hi: 'किसान समस्या दर्ज करता है', kn: 'ರೈತರು ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡುತ್ತಾರೆ' },
        'Farmers report emergencies via simple dashboard with images and symptoms in Kannada or English.': { hi: 'किसान सरल डैशबोर्ड से फ़ोटो और लक्षणों के साथ आपात स्थिति दर्ज करते हैं।', kn: 'ರೈತರು ಸರಳ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮೂಲಕ ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಚಿತ್ರಗಳು ಮತ್ತು ಲಕ್ಷಣಗಳೊಂದಿಗೆ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯನ್ನು ವರದಿ ಮಾಡುತ್ತಾರೆ.' },
        'AI Temporary Solution': { hi: 'AI की अस्थायी सलाह', kn: 'AI ತಾತ್ಕಾಲಿಕ ಪರಿಹಾರ' },
        'Gemini AI provides immediate temporary measures while the veterinarian travels to the farm.': { hi: 'पशु चिकित्सक के फार्म पहुँचने तक AI तुरंत अस्थायी उपाय बताता है।', kn: 'ಪಶುವೈದ್ಯರು ಫಾರ್ಮ್‌ಗೆ ಪ್ರಯಾಣಿಸುವ ಸಮಯದಲ್ಲಿ AI ತಕ್ಷಣದ ತಾತ್ಕಾಲಿಕ ಕ್ರಮಗಳನ್ನು ಒದಗಿಸುತ್ತದೆ.' },
        'Vet Responds Quickly': { hi: 'पशु चिकित्सक जल्दी जवाब देता है', kn: 'ಪಶುವೈದ್ಯರು ತ್ವರಿತವಾಗಿ ಸ್ಪಂದಿಸುತ್ತಾರೆ' },
        'Nearby veterinarians receive alerts, schedule visits, and resolve cases efficiently.': { hi: 'नज़दीकी पशु चिकित्सकों को अलर्ट मिलता है, वे दौरे तय करते हैं और मामले सुलझाते हैं।', kn: 'ಸಮೀಪದ ಪಶುವೈದ್ಯರು ಎಚ್ಚರಿಕೆಗಳನ್ನು ಸ್ವೀಕರಿಸುತ್ತಾರೆ, ಭೇಟಿಗಳನ್ನು ನಿಗದಿಪಡಿಸುತ್ತಾರೆ ಮತ್ತು ಪ್ರಕರಣಗಳನ್ನು ಪರಿಣಾಮಕಾರಿಯಾಗಿ ಪರಿಹರಿಸುತ್ತಾರೆ.' },
        'District Monitoring': { hi: 'जिला निगरानी', kn: 'ಜಿಲ್ಲಾ ಉಸ್ತುವಾರಿ' },
        'District heads track active cases, vaccination coverage, and send targeted alerts.': { hi: 'जिला प्रमुख सक्रिय मामलों और टीकाकरण कवरेज पर नज़र रखते हैं और लक्षित अलर्ट भेजते हैं।', kn: 'ಜಿಲ್ಲಾ ಮುಖ್ಯಸ್ಥರು ಸಕ್ರಿಯ ಪ್ರಕರಣಗಳು, ಲಸಿಕಾ ವ್ಯಾಪ್ತಿಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡುತ್ತಾರೆ ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳನ್ನು ಕಳುಹಿಸುತ್ತಾರೆ.' },
        'State Risk Mapping': { hi: 'राज्य जोखिम मानचित्र', kn: 'ರಾಜ್ಯ ಅಪಾಯದ ನಕ್ಷೆ' },
        'Real-time risk zone mapping with red/yellow/green indicators across all districts.': { hi: 'सभी जिलों में लाल/पीले/हरे संकेतों के साथ जोखिम क्षेत्र का नक्शा।', kn: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳಲ್ಲಿ ಕೆಂಪು/ಹಳದಿ/ಹಸಿರು ಸೂಚಕಗಳೊಂದಿಗೆ ಅಪಾಯ ವಲಯ ನಕ್ಷೆ.' },
        'Community Network': { hi: 'समुदाय नेटवर्क', kn: 'ಸಮುದಾಯ ಜಾಲ' },
        'Direct messaging between all stakeholders ensures no information gap.': { hi: 'सभी पक्षों के बीच सीधे संदेश से जानकारी में कोई कमी नहीं रहती।', kn: 'ಎಲ್ಲಾ ಭಾಗಿದಾರರ ನಡುವಿನ ನೇರ ಸಂದೇಶ ಕಳುಹಿಸುವಿಕೆಯು ಮಾಹಿತಿಯ ಕೊರತೆಯಿಲ್ಲದಿರುವುದನ್ನು ಖಚಿತಪಡಿಸುತ್ತದೆ.' },
        'Current Alerts': { hi: 'वर्तमान अलर्ट', kn: 'ಇತ್ತೀಚಿನ ಎಚ್ಚರಿಕೆಗಳು' },
        'High alert for Avian Influenza in Belagavi and Kalaburagi districts. Strict biosecurity measures advised.': { hi: 'बेलगावी और कलबुर्गी जिलों में एवियन इन्फ्लूएंज़ा के लिए उच्च अलर्ट। कड़े जैव सुरक्षा उपाय अपनाएँ।', kn: 'ಬೆಳಗಾವಿ ಮತ್ತು ಕಲಬುರಗಿ ಜಿಲ್ಲೆಗಳಲ್ಲಿ ಏವಿಯನ್ ಇನ್ಫ್ಲುಯೆಂಜಾ ಕುರಿತು ಹೆಚ್ಚಿನ ಎಚ್ಚರಿಕೆ. ಕಟ್ಟುನಿಟ್ಟಿನ ಜೈವಿಕ ಭದ್ರತಾ ಕ್ರಮಗಳನ್ನು ಅನುಸರಿಸಿ.' },
        'Ready to Secure Your Farm?': { hi: 'अपने फार्म को सुरक्षित करने के लिए तैयार?', kn: 'ನಿಮ್ಮ ಫಾರ್ಮ್ ಅನ್ನು ಸುರಕ್ಷಿತಗೊಳಿಸಲು ಸಿದ್ಧರೇ?' },
        'Join thousands of Karnataka farmers in building a disease-resilient livestock sector': { hi: 'रोग-सहिष्णु पशुपालन क्षेत्र बनाने में कर्नाटक के हज़ारों किसानों के साथ जुड़ें', kn: 'ರೋಗ-ನಿರೋಧಕ ಜಾನುವಾರು ಕ್ಷೇತ್ರ ಕಟ್ಟಲು ಕರ್ನಾಟಕದ ಸಾವಿರಾರು ರೈತರೊಂದಿಗೆ ಸೇರಿ' },
        'Register Now': { hi: 'अभी पंजीकरण करें', kn: 'ಈಗಲೇ ನೋಂದಾಯಿಸಿ' },

        /* Login and signup */
        'Secure access': { hi: 'सुरक्षित प्रवेश', kn: 'ಸುರಕ್ಷಿತ ಪ್ರವೇಶ' },
        'Username': { hi: 'उपयोगकर्ता नाम', kn: 'ಬಳಕೆದಾರ ಹೆಸರು' },
        'Password': { hi: 'पासवर्ड', kn: 'ಪಾಸ್‌ವರ್ಡ್' },
        "Don't have an account?": { hi: 'खाता नहीं है?', kn: 'ಖಾತೆ ಇಲ್ಲವೇ?' },
        'Already have an account?': { hi: 'पहले से खाता है?', kn: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?' },
        'Quick 1-Click Demo Login:': { hi: 'त्वरित 1-क्लिक डेमो लॉगिन:', kn: 'ತ್ವರಿತ 1-ಕ್ಲಿಕ್ ಡೆಮೊ ಲಾಗಿನ್:' },
        'Farmer': { hi: 'किसान', kn: 'ರೈತ' },
        'Veterinarian': { hi: 'पशु चिकित्सक', kn: 'ಪಶುವೈದ್ಯ' },
        'Join the field network': { hi: 'क्षेत्र नेटवर्क से जुड़ें', kn: 'ಕ್ಷೇತ್ರ ಜಾಲಕ್ಕೆ ಸೇರಿ' },
        'Create Account': { hi: 'खाता बनाएँ', kn: 'ಖಾತೆ ರಚಿಸಿ' },
        'Username *': { hi: 'उपयोगकर्ता नाम *', kn: 'ಬಳಕೆದಾರ ಹೆಸರು *' },
        'Email *': { hi: 'ईमेल *', kn: 'ಇಮೇಲ್ *' },
        'Password *': { hi: 'पासवर्ड *', kn: 'ಪಾಸ್‌ವರ್ಡ್ *' },
        'Phone Number': { hi: 'फ़ोन नंबर', kn: 'ಫೋನ್ ಸಂಖ್ಯೆ' },
        'Role *': { hi: 'भूमिका *', kn: 'ಪಾತ್ರ *' },
        'Select Role': { hi: 'भूमिका चुनें', kn: 'ಪಾತ್ರ ಆರಿಸಿ' },
        'Farm Details': { hi: 'फार्म का विवरण', kn: 'ಫಾರ್ಮ್ ವಿವರಗಳು' },
        'Farm Name': { hi: 'फार्म का नाम', kn: 'ಫಾರ್ಮ್ ಹೆಸರು' },
        'District *': { hi: 'जिला *', kn: 'ಜಿಲ್ಲೆ *' },
        'Village': { hi: 'गाँव', kn: 'ಗ್ರಾಮ' },
        'Taluka': { hi: 'तालुका', kn: 'ತಾಲೂಕು' },
        'Farm Size (acres)': { hi: 'फार्म का आकार (एकड़)', kn: 'ಫಾರ್ಮ್ ಗಾತ್ರ (ಎಕರೆ)' },
        'Livestock Type': { hi: 'पशुधन का प्रकार', kn: 'ಜಾನುವಾರು ಪ್ರಕಾರ' },
        'Animal Count': { hi: 'पशुओं की संख्या', kn: 'ಪ್ರಾಣಿಗಳ ಸಂಖ್ಯೆ' },
        'Latitude': { hi: 'अक्षांश', kn: 'ಅಕ್ಷಾಂಶ' },
        'Longitude': { hi: 'देशांतर', kn: 'ರೇಖಾಂಶ' },
        'Use My Current Location for Farm GPS': { hi: 'फार्म GPS के लिए मेरा वर्तमान स्थान उपयोग करें', kn: 'ಫಾರ್ಮ್ GPS ಗಾಗಿ ನನ್ನ ಪ್ರಸ್ತುತ ಸ್ಥಳ ಬಳಸಿ' },
        'Veterinary Details': { hi: 'पशु चिकित्सा विवरण', kn: 'ಪಶುವೈದ್ಯಕೀಯ ವಿವರಗಳು' },
        'Registration Number *': { hi: 'पंजीकरण संख्या *', kn: 'ನೋಂದಣಿ ಸಂಖ್ಯೆ *' },
        'Qualification': { hi: 'योग्यता', kn: 'ವಿದ್ಯಾರ್ಹತೆ' },
        'Specialization': { hi: 'विशेषज्ञता', kn: 'ವಿಶೇಷತೆ' },
        'Mixed': { hi: 'मिश्रित', kn: 'ಮಿಶ್ರ' },
        'Mixed Practice': { hi: 'मिश्रित प्रैक्टिस', kn: 'ಮಿಶ್ರ ಅಭ್ಯಾಸ' },
        'Swine': { hi: 'सूअर पालन', kn: 'ಹಂದಿ ಸಾಕಣೆ' },
        'English': { hi: 'अंग्रेज़ी', kn: 'ಇಂಗ್ಲಿಷ್' },
        'Hindi': { hi: 'हिन्दी', kn: 'ಹಿಂದಿ' },
        'Kannada': { hi: 'कन्नड़', kn: 'ಕನ್ನಡ' },

        /* Farmer dashboard */
        'Farmer Panel': { hi: 'किसान पैनल', kn: 'ರೈತರ ಫಲಕ' },
        'Farm workspace': { hi: 'फार्म कार्यक्षेत्र', kn: 'ಫಾರ್ಮ್ ಕಾರ್ಯಸ್ಥಳ' },
        'Welcome,': { hi: 'स्वागत है,', kn: 'ಸ್ವಾಗತ,' },
        'Report Emergency': { hi: 'आपात स्थिति दर्ज करें', kn: 'ತುರ್ತು ಪರಿಸ್ಥಿತಿ ವರದಿ ಮಾಡಿ' },
        'My Incidents': { hi: 'मेरे मामले', kn: 'ನನ್ನ ಪ್ರಕರಣಗಳು' },
        'Pending': { hi: 'लंबित', kn: 'ಬಾಕಿ ಇದೆ' },
        'Resolved': { hi: 'सुलझा', kn: 'ಪರಿಹರಿಸಲಾಗಿದೆ' },
        'Animals': { hi: 'पशु', kn: 'ಪ್ರಾಣಿಗಳು' },
        'Recent Incidents': { hi: 'हाल के मामले', kn: 'ಇತ್ತೀಚಿನ ಪ್ರಕರಣಗಳು' },
        '+ New': { hi: '+ नया', kn: '+ ಹೊಸದು' },
        'View': { hi: 'देखें', kn: 'ನೋಡಿ' },
        'No incidents reported. Great job maintaining biosecurity!': { hi: 'कोई मामला दर्ज नहीं। जैव सुरक्षा बनाए रखने के लिए धन्यवाद!', kn: 'ಯಾವುದೇ ಪ್ರಕರಣಗಳು ವರದಿಯಾಗಿಲ್ಲ. ಜೈವಿಕ ಭದ್ರತೆಯನ್ನು ಕಾಯ್ದುಕೊಂಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು!' },
        'Alerts & Messages': { hi: 'अलर्ट और संदेश', kn: 'ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಸಂದೇಶಗಳು' },
        'Messages': { hi: 'संदेश', kn: 'ಸಂದೇಶಗಳು' },
        'No new messages': { hi: 'कोई नया संदेश नहीं', kn: 'ಯಾವುದೇ ಹೊಸ ಸಂದೇಶಗಳಿಲ್ಲ' },
        'Biosecurity Tips': { hi: 'जैव सुरक्षा सुझाव', kn: 'ಜೈವಿಕ ಭದ್ರತಾ ಸಲಹೆಗಳು' },
        'Biosecurity Awareness': { hi: 'जैव सुरक्षा जागरूकता', kn: 'ಜೈವಿಕ ಭದ್ರತಾ ಅರಿವು' },
        'Vaccination Records': { hi: 'टीकाकरण रिकॉर्ड', kn: 'ಲಸಿಕಾ ದಾಖಲೆಗಳು' },
        'Vaccine': { hi: 'टीका', kn: 'ಲಸಿಕೆ' },
        'Animal Type': { hi: 'पशु का प्रकार', kn: 'ಪ್ರಾಣಿ ಪ್ರಕಾರ' },
        'Date Given': { hi: 'टीका लगने की तिथि', kn: 'ನೀಡಿದ ದಿನಾಂಕ' },
        'Next Due': { hi: 'अगली तिथि', kn: 'ಮುಂದಿನ ಲಸಿಕಾ ದಿನಾಂಕ' },
        'Status': { hi: 'स्थिति', kn: 'ಸ್ಥಿತಿ' },
        'No vaccination records found. Contact your veterinarian for vaccination schedule.': { hi: 'कोई टीकाकरण रिकॉर्ड नहीं मिला। टीकाकरण कार्यक्रम के लिए अपने पशु चिकित्सक से संपर्क करें।', kn: 'ಯಾವುದೇ ಲಸಿಕಾ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಲಸಿಕಾ ವೇಳಾಪಟ್ಟಿಗಾಗಿ ನಿಮ್ಮ ಪಶುವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.' },

        /* Report emergency */
        'Report Livestock Emergency': { hi: 'पशुधन आपात स्थिति दर्ज करें', kn: 'ಪಶು ತುರ್ತು ಪರಿಸ್ಥಿತಿ ವರದಿ ಮಾಡಿ' },
        'Report Animal Health Emergency': { hi: 'पशु स्वास्थ्य आपात स्थिति दर्ज करें', kn: 'ಪಶು ಆರೋಗ್ಯ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯನ್ನು ವರದಿ ಮಾಡಿ' },
        '1. Upload Image (AI Auto-Fill Enabled)': { hi: '1. फ़ोटो अपलोड करें (AI स्वतः भरना चालू)', kn: '೧. ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ (AI ಆಟೋ-ಫಿಲ್ ಸಕ್ರಿಯ)' },
        'Upload Image (AI Auto-Fill Enabled)': { hi: 'फ़ोटो अपलोड करें (AI स्वतः भरना चालू)', kn: 'ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ (AI ಆಟೋ-ಫಿಲ್ ಸಕ್ರಿಯ)' },
        'Smart Feature: Uploading photos will cause AI Vision to detect animal type, symptoms & auto-fill the questions below.': { hi: 'स्मार्ट सुविधा: फ़ोटो अपलोड करने पर AI पशु का प्रकार और लक्षण पहचानकर नीचे के प्रश्न अपने आप भर देता है।', kn: 'ಸ್ಮಾರ್ಟ್ ವೈಶಿಷ್ಟ್ಯ: ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿದರೆ AI ವಿಷನ್ ಪ್ರಾಣಿಯ ಪ್ರಕಾರ, ಲಕ್ಷಣಗಳನ್ನು ಪತ್ತೆಹಚ್ಚಿ ಕೆಳಗಿನ ಪ್ರಶ್ನೆಗಳನ್ನು ಭರ್ತಿ ಮಾಡುತ್ತದೆ.' },
        '2. Emergency Incident Details': { hi: '2. आपात घटना का विवरण', kn: '೨. ತುರ್ತು ಘಟನೆಯ ವಿವರಗಳು' },
        'Emergency Incident Details': { hi: 'आपात घटना का विवरण', kn: 'ತುರ್ತು ಘಟನೆಯ ವಿವರಗಳು' },
        'Issue Title *': { hi: 'समस्या का शीर्षक *', kn: 'ಸಮಸ್ಯೆಯ ಶೀರ್ಷಿಕೆ *' },
        'Animal Type *': { hi: 'पशु का प्रकार *', kn: 'ಪ್ರಾಣಿಯ ಪ್ರಕಾರ *' },
        'Affected Count *': { hi: 'प्रभावित पशुओं की संख्या *', kn: 'ಸಂತ್ರಸ್ತ ಪ್ರಾಣಿಗಳ ಸಂಖ್ಯೆ *' },
        'Severity *': { hi: 'गंभीरता *', kn: 'ತೀವ್ರತೆ *' },
        'Severity': { hi: 'गंभीरता', kn: 'ತೀವ್ರತೆ' },
        'Symptoms Observed *': { hi: 'देखे गए लक्षण *', kn: 'ಕಂಡುಬಂದ ಲಕ್ಷಣಗಳು *' },
        'Symptoms': { hi: 'लक्षण', kn: 'ಲಕ್ಷಣಗಳು' },
        'Description *': { hi: 'विवरण *', kn: 'ವಿವರಣೆ *' },
        'Description': { hi: 'विवरण', kn: 'ವಿವರಣೆ' },
        'AI Assistance: After submission, the app will generate immediate temporary treatment and isolation guidelines while a veterinarian is assigned.': { hi: 'AI सहायता: सबमिट करने के बाद, पशु चिकित्सक नियुक्त होने तक ऐप तुरंत अस्थायी उपचार और अलगाव के निर्देश देगा।', kn: 'AI ನೆರವು: ಸಲ್ಲಿಕೆಯ ನಂತರ, ಪಶುವೈದ್ಯರನ್ನು ನಿಯೋಜಿಸುವ ಸಮಯದಲ್ಲಿ ತಕ್ಷಣದ ತಾತ್ಕಾಲಿಕ ಚಿಕಿತ್ಸೆ ಮತ್ತು ಪ್ರತ್ಯೇಕತೆಯ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ನೀಡಲಾಗುತ್ತದೆ.' },
        'Submit Emergency Report': { hi: 'आपात रिपोर्ट जमा करें', kn: 'ತುರ್ತು ವರದಿಯನ್ನು ಸಲ್ಲಿಸಿ' },
        'Low': { hi: 'कम', kn: 'ಕಡಿಮೆ' },
        'Medium': { hi: 'मध्यम', kn: 'ಮಧ್ಯಮ' },
        'High': { hi: 'अधिक', kn: 'ಹೆಚ್ಚು' },
        'Critical': { hi: 'गंभीर', kn: 'ಸಂದಿಗ್ಧ' },
        'Poultry': { hi: 'मुर्गी पालन', kn: 'ಕೋಳಿ' },
        'Pig': { hi: 'सूअर', kn: 'ಹಂದಿ' },
        'Cattle': { hi: 'गोपशु', kn: 'ದನ' },
        'Goat': { hi: 'बकरी', kn: 'ಮೇಕೆ' },

        /* Incident view and vet */
        'Farmer Dashboard': { hi: 'किसान डैशबोर्ड', kn: 'ರೈತರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' },
        'Veterinarian Dashboard': { hi: 'पशु चिकित्सक डैशबोर्ड', kn: 'ಪಶುವೈದ್ಯರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' },
        'District Dashboard': { hi: 'जिला डैशबोर्ड', kn: 'ಜಿಲ್ಲಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' },
        'State Dashboard': { hi: 'राज्य डैशबोर्ड', kn: 'ರಾಜ್ಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' },
        'Location': { hi: 'स्थान', kn: 'ಸ್ಥಳ' },
        'District': { hi: 'जिला', kn: 'ಜಿಲ್ಲೆ' },
        'Time Reported': { hi: 'दर्ज करने का समय', kn: 'ವರದಿಯಾದ ಸಮಯ' },
        'Status: Pending Verification': { hi: 'स्थिति: सत्यापन लंबित', kn: 'ಸ್ಥಿತಿ: ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇದೆ' },
        'Pending Verification': { hi: 'सत्यापन लंबित', kn: 'ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇದೆ' },
        'View Report': { hi: 'रिपोर्ट देखें', kn: 'ವರದಿಯನ್ನು ನೋಡಿ' },
        'SECTION 1: Farmer Report': { hi: 'भाग 1: किसान की रिपोर्ट', kn: 'ಭಾಗ ೧: ರೈತರ ವರದಿ' },
        'SECTION 2: Gemma Visual Analysis': { hi: 'भाग 2: Gemma दृश्य विश्लेषण', kn: 'ಭಾಗ ೨: ಗೆಮ್ಮಾ ದೃಶ್ಯ ವಿಶ್ಲೇಷಣೆ' },
        'SECTION 3: Agentic RAG Findings': { hi: 'भाग 3: एजेंटिक RAG निष्कर्ष', kn: 'ಭಾಗ ೩: ಏಜೆಂಟಿಕ್ RAG ಸಂಶೋಧನೆಗಳು' },
        'SECTION 4: AI Recommendation': { hi: 'भाग 4: AI सिफ़ारिश', kn: 'ಭಾಗ ೪: AI ಶಿಫಾರಸು' },
        'SECTION 5: Veterinarian Verification': { hi: 'भाग 5: पशु चिकित्सक सत्यापन', kn: 'ಭಾಗ ೫: ಪಶುವೈದ್ಯರ ಪರಿಶೀಲನೆ' },
        'SECTION 6: Final Decision': { hi: 'भाग 6: अंतिम निर्णय', kn: 'ಭಾಗ ೬: ಅಂತಿಮ ನಿರ್ಧಾರ' },
        'Verify Report': { hi: 'रिपोर्ट सत्यापित करें', kn: 'ವರದಿಯನ್ನು ದೃಢೀಕರಿಸಿ' },
        'Reject Report': { hi: 'रिपोर्ट अस्वीकार करें', kn: 'ವರದಿಯನ್ನು ತಿರಸ್ಕರಿಸಿ' },
        'Save Changes': { hi: 'बदलाव सहेजें', kn: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ' },
        'Uploaded Image': { hi: 'अपलोड की गई फ़ोटो', kn: 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಚಿತ್ರ' },
        'Incident Information': { hi: 'घटना की जानकारी', kn: 'ಘಟನೆಯ ಮಾಹಿತಿ' },
        'Structured Vision Output': { hi: 'संरचित विज़न आउटपुट', kn: 'ರಚನಾತ್ಮಕ ವಿಷನ್ ಔಟ್‌ಪುಟ್' },
        'Semantic Knowledge Synthesis': { hi: 'ज्ञान आधारित संश्लेषण', kn: 'ಅರ್ಥಪೂರ್ಣ ಜ್ಞಾನ ಸಂಶ್ಲೇಷಣೆ' },
        'Possible Concern': { hi: 'संभावित चिंता', kn: 'ಸಂಭಾವ್ಯ ಕಳವಳ' },
        'Immediate Precautions': { hi: 'तत्काल सावधानियाँ', kn: 'ತಕ್ಷಣದ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು' },
        'Isolation Recommendations': { hi: 'अलगाव की सिफ़ारिशें', kn: 'ಪ್ರತ್ಯೇಕತೆಯ ಶಿಫಾರಸುಗಳು' },
        'Farmer Advisory': { hi: 'किसान सलाह', kn: 'ರೈತರ ಸಲಹೆ' },
        'Veterinary Advisory': { hi: 'पशु चिकित्सा सलाह', kn: 'ಪಶುವೈದ್ಯಕೀಯ ಸಲಹೆ' },
        'Recommended Action:': { hi: 'अनुशंसित कार्रवाई:', kn: 'ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ:' },
        'Interactive Review Panel': { hi: 'इंटरैक्टिव समीक्षा पैनल', kn: 'ಸಂವಾದಾತ್ಮಕ ಪರಿಶೀಲನಾ ಸಮಿತಿ' },
        'AI Assessment Accuracy Check': { hi: 'AI आकलन की सटीकता जाँच', kn: 'AI ಮೌಲ್ಯಮಾಪನ ನಿಖರತೆ ಪರೀಕ್ಷೆ' },
        'Is the AI assessment correct?': { hi: 'क्या AI का आकलन सही है?', kn: 'AI ಮೌಲ್ಯಮಾಪನವು ಸರಿಯಾಗಿದೆಯೇ?' },
        'Yes, AI assessment is correct': { hi: 'हाँ, AI आकलन सही है', kn: 'ಹೌದು, AI ಮೌಲ್ಯಮಾಪನ ಸರಿಯಾಗಿದೆ' },
        'Partially correct': { hi: 'आंशिक रूप से सही', kn: 'ಭಾಗಶಃ ಸರಿಯಾಗಿದೆ' },
        'Incorrect': { hi: 'गलत', kn: 'ತಪ್ಪಾಗಿದೆ' },
        'Editable Fields for Veterinarian Corrections': { hi: 'पशु चिकित्सक के सुधार के लिए संपादन योग्य फ़ील्ड', kn: 'ಪಶುವೈದ್ಯರ ತಿದ್ದುಪಡಿಗಳಿಗಾಗಿ ಸಂಪಾದಿಸಬಹುದಾದ ಕ್ಷೇತ್ರಗಳು' },
        'Diagnosis (Optional / Clinical Finding)': { hi: 'निदान (वैकल्पिक / नैदानिक निष्कर्ष)', kn: 'ರೋಗನಿರ್ಣಯ (ಐಚ್ಛಿಕ / ಕ್ಲಿನಿಕಲ್ ಸಂಶೋಧನೆ)' },
        'Recommended Action for Farmer': { hi: 'किसान के लिए अनुशंसित कार्रवाई', kn: 'ರೈತರಿಗೆ ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ' },
        'Veterinary Notes & Inspection Comments': { hi: 'पशु चिकित्सा नोट्स और निरीक्षण टिप्पणियाँ', kn: 'ಪಶುವೈದ್ಯಕೀಯ ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ತಪಾಸಣಾ ಕಾಮೆಂಟ್‌ಗಳು' },
        'Veterinarian Authorization': { hi: 'पशु चिकित्सक प्राधिकरण', kn: 'ಪಶುವೈದ್ಯರ ಅಧಿಕಾರ' },
        'Cattle / Cow / Buffalo': { hi: 'गोपशु / गाय / भैंस', kn: 'ದನ / ಹಸು / ಎಮ್ಮೆ' },
        'Sheep / Goat': { hi: 'भेड़ / बकरी', kn: 'ಕುರಿ / ಮೇಕೆ' },
        'Assigned': { hi: 'सौंपा गया', kn: 'ನಿಯೋಜಿಸಲಾಗಿದೆ' },
        'In Progress': { hi: 'प्रगति पर', kn: 'ಪ್ರಗತಿಯಲ್ಲಿದೆ' },
        'Verified': { hi: 'सत्यापित', kn: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ' },
        'Rejected': { hi: 'अस्वीकृत', kn: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ' },
        'Notes': { hi: 'टिप्पणियाँ', kn: 'ಟಿಪ್ಪಣಿಗಳು' },
        'Title': { hi: 'शीर्षक', kn: 'ಶೀರ್ಷಿಕೆ' },
        'Send': { hi: 'भेजें', kn: 'ಕಳುಹಿಸಿ' },
        'Cancel': { hi: 'रद्द करें', kn: 'ರದ್ದುಮಾಡಿ' },
        'Close': { hi: 'बंद करें', kn: 'ಮುಚ್ಚಿ' },
        'Submit': { hi: 'जमा करें', kn: 'ಸಲ್ಲಿಸಿ' },
        'Save': { hi: 'सहेजें', kn: 'ಉಳಿಸಿ' },
        'Edit': { hi: 'संपादित करें', kn: 'ತಿದ್ದಿ' },
        'Loading…': { hi: 'लोड हो रहा है…', kn: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…' },
        'Nothing here yet.': { hi: 'अभी यहाँ कुछ नहीं है।', kn: 'ಇಲ್ಲಿ ಇನ್ನೂ ಏನೂ ಇಲ್ಲ.' },
        'Something went wrong. Please try again.': { hi: 'कुछ गलत हुआ। कृपया फिर कोशिश करें।', kn: 'ಏನೋ ತಪ್ಪಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' },

        /* About */
        'About the network': { hi: 'नेटवर्क के बारे में', kn: 'ಜಾಲದ ಬಗ್ಗೆ' },
        'About Karnataka Biosecurity Network': { hi: 'कर्नाटक जैव सुरक्षा नेटवर्क के बारे में', kn: 'ಕರ್ನಾಟಕ ಜೈವಿಕ ಭದ್ರತಾ ಜಾಲದ ಬಗ್ಗೆ' },
        'Our Mission': { hi: 'हमारा मिशन', kn: 'ನಮ್ಮ ಧ್ಯೇಯ' },
        'To build a resilient, community-driven biosecurity network across Karnataka that enables rapid disease detection, response, and prevention, protecting the livelihoods of millions of livestock farmers.': { hi: 'पूरे कर्नाटक में एक मज़बूत, समुदाय-संचालित जैव सुरक्षा नेटवर्क बनाना, जो रोगों की तेज़ पहचान, प्रतिक्रिया और रोकथाम करे और लाखों पशुपालकों की आजीविका बचाए।', kn: 'ಕರ್ನಾಟಕದಾದ್ಯಂತ ರೋಗಗಳ ತ್ವರಿತ ಪತ್ತೆ, ಪ್ರತಿಕ್ರಿಯೆ ಮತ್ತು ತಡೆಗಟ್ಟುವಿಕೆಗೆ ಸಹಕರಿಸುವ, ಲಕ್ಷಾಂತರ ಜಾನುವಾರು ರೈತರ ಜೀವನೋಪಾಯವನ್ನು ರಕ್ಷಿಸುವ ಸಮುದಾಯ ಚಾಲಿತ ಜೈವಿಕ ಭದ್ರತಾ ಜಾಲ ನಿರ್ಮಿಸುವುದು.' },
        'The Problem': { hi: 'समस्या', kn: 'ಸಮಸ್ಯೆ' },
        'Many farmers do not follow proper biosecurity protocols': { hi: 'कई किसान सही जैव सुरक्षा नियमों का पालन नहीं करते', kn: 'ಅನೇಕ ರೈತರು ಸರಿಯಾದ ಜೈವಿಕ ಭದ್ರತಾ ನಿಯಮಗಳನ್ನು ಪಾಲಿಸುವುದಿಲ್ಲ' },
        'Lack of knowledge about disease transmission pathways': { hi: 'रोग फैलने के रास्तों की जानकारी का अभाव', kn: 'ರೋಗ ಹರಡುವ ಮಾರ್ಗಗಳ ಬಗ್ಗೆ ಜ್ಞಾನದ ಕೊರತೆ' },
        'Backyard farming practices increase outbreak risks': { hi: 'घरेलू पशुपालन के तरीके प्रकोप का जोखिम बढ़ाते हैं', kn: 'ಹಿತ್ತಲ ಸಾಕಣೆ ವಿಧಾನಗಳು ಸೋಂಕು ಹರಡುವ ಅಪಾಯ ಹೆಚ್ಚಿಸುತ್ತವೆ' },
        'Diseases cause economic disasters for smallholders': { hi: 'रोग छोटे किसानों के लिए आर्थिक संकट बनते हैं', kn: 'ರೋಗಗಳು ಸಣ್ಣ ರೈತರಿಗೆ ಆರ್ಥಿಕ ಸಂಕಷ್ಟ ತರುತ್ತವೆ' },
        'No real-time monitoring or early warning systems': { hi: 'रियल-टाइम निगरानी या पूर्व चेतावनी प्रणाली नहीं', kn: 'ನೈಜ-ಸಮಯದ ಮೇಲ್ವಿಚಾರಣೆ ಅಥವಾ ಮುನ್ನೆಚ್ಚರಿಕೆ ವ್ಯವಸ್ಥೆ ಇಲ್ಲ' },
        'Weak veterinary infrastructure in rural areas': { hi: 'ग्रामीण क्षेत्रों में कमज़ोर पशु चिकित्सा ढाँचा', kn: 'ಗ್ರಾಮೀಣ ಪ್ರದೇಶಗಳಲ್ಲಿ ದುರ್ಬಲ ಪಶುವೈದ್ಯಕೀಯ ಮೂಲಸೌಕರ್ಯ' },
        'Low literacy limits access to technical information': { hi: 'कम साक्षरता तकनीकी जानकारी तक पहुँच सीमित करती है', kn: 'ಕಡಿಮೆ ಸಾಕ್ಷರತೆ ತಾಂತ್ರಿಕ ಮಾಹಿತಿಯ ಲಭ್ಯತೆಯನ್ನು ಮಿತಿಗೊಳಿಸುತ್ತದೆ' },
        'No personalized guidance for individual farms': { hi: 'हर फार्म के लिए अलग मार्गदर्शन नहीं', kn: 'ಪ್ರತಿ ಫಾರ್ಮ್‌ಗೆ ವೈಯಕ್ತಿಕ ಮಾರ್ಗದರ್ಶನ ಇಲ್ಲ' },
        'Our Solution': { hi: 'हमारा समाधान', kn: 'ನಮ್ಮ ಪರಿಹಾರ' },
        'We have built a four-tier community network connecting:': { hi: 'हमने चार स्तरों वाला समुदाय नेटवर्क बनाया है, जो जोड़ता है:', kn: 'ನಾವು ನಾಲ್ಕು ಹಂತದ ಸಮುದಾಯ ಜಾಲವನ್ನು ನಿರ್ಮಿಸಿದ್ದೇವೆ, ಇದು ಸಂಪರ್ಕಿಸುತ್ತದೆ:' },
        'Farmers': { hi: 'किसान', kn: 'ರೈತರು' },
        'District Heads': { hi: 'जिला प्रमुख', kn: 'ಜಿಲ್ಲಾ ಮುಖ್ಯಸ್ಥರು' },
        'State Heads': { hi: 'राज्य प्रमुख', kn: 'ರಾಜ್ಯ ಮುಖ್ಯಸ್ಥರು' },
        'Real Karnataka Data': { hi: 'कर्नाटक का वास्तविक डेटा', kn: 'ನೈಜ ಕರ್ನಾಟಕ ದತ್ತಾಂಶ' },
        'Our platform uses authentic data from the Animal Husbandry & Veterinary Services Department, Karnataka:': { hi: 'हमारा प्लेटफ़ॉर्म कर्नाटक के पशुपालन एवं पशु चिकित्सा सेवा विभाग के प्रामाणिक डेटा का उपयोग करता है:', kn: 'ನಮ್ಮ ವೇದಿಕೆ ಕರ್ನಾಟಕ ಪಶುಪಾಲನೆ ಮತ್ತು ಪಶುವೈದ್ಯಕೀಯ ಸೇವಾ ಇಲಾಖೆಯ ಅಧಿಕೃತ ದತ್ತಾಂಶ ಬಳಸುತ್ತದೆ:' },
        '15 districts with real livestock census data (2024-2025)': { hi: '15 जिले, वास्तविक पशुधन जनगणना डेटा के साथ (2024-2025)', kn: '15 ಜಿಲ್ಲೆಗಳು, ನೈಜ ಜಾನುವಾರು ಗಣತಿ ದತ್ತಾಂಶದೊಂದಿಗೆ (2024-2025)' },
        'Actual village and taluka-level information': { hi: 'गाँव और तालुका स्तर की वास्तविक जानकारी', kn: 'ನಿಜವಾದ ಗ್ರಾಮ ಮತ್ತು ತಾಲೂಕು ಮಟ್ಟದ ಮಾಹಿತಿ' },
        'Priority diseases: FMD, PPR, Hemorrhagic Septicemia, Avian Influenza': { hi: 'प्राथमिक रोग: FMD, PPR, हेमरेजिक सेप्टिसीमिया, एवियन इन्फ्लूएंज़ा', kn: 'ಆದ್ಯತೆಯ ರೋಗಗಳು: FMD, PPR, ಹೆಮರೇಜಿಕ್ ಸೆಪ್ಟಿಸೀಮಿಯಾ, ಏವಿಯನ್ ಇನ್ಫ್ಲುಯೆಂಜಾ' },
        'Vaccination coverage statistics by district': { hi: 'जिलेवार टीकाकरण कवरेज के आँकड़े', kn: 'ಜಿಲ್ಲಾವಾರು ಲಸಿಕಾ ವ್ಯಾಪ್ತಿಯ ಅಂಕಿಅಂಶಗಳು' },
        'Risk zones based on historical outbreak patterns': { hi: 'पिछले प्रकोप के पैटर्न पर आधारित जोखिम क्षेत्र', kn: 'ಹಿಂದಿನ ಸೋಂಕು ಮಾದರಿಗಳ ಆಧಾರದ ಅಪಾಯ ವಲಯಗಳು' }
    };

    var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
    var origText = new WeakMap();
    var origAttr = new WeakMap();
    var keys = Object.keys(D).filter(function (k) { return k.length >= 8; }).sort(function (a, b) { return b.length - a.length; });

    function lookup(text, lang) {
        if (lang === 'en') return text;
        var trimmed = text.trim();
        if (!trimmed) return text;
        var hit = D[trimmed];
        if (hit && hit[lang]) return text.replace(trimmed, hit[lang]);
        var out = text;
        for (var i = 0; i < keys.length; i++) {
            if (out.indexOf(keys[i]) !== -1 && D[keys[i]][lang]) out = out.split(keys[i]).join(D[keys[i]][lang]);
        }
        return out;
    }

    function walk(node, lang) {
        if (node.nodeType === 3) {
            var o = origText.has(node) ? origText.get(node) : node.textContent;
            origText.set(node, o);
            var t = lookup(o, lang);
            if (node.textContent !== t) node.textContent = t;
            return;
        }
        if (node.nodeType !== 1) return;
        var tag = node.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'PRE' || tag === 'CODE' || tag === 'TITLE') return;
        if (node.hasAttribute && node.hasAttribute('data-no-i18n')) return;
        ATTRS.forEach(function (a) {
            if (!node.hasAttribute(a)) return;
            var store = origAttr.get(node) || {};
            if (!(a in store)) store[a] = node.getAttribute(a);
            origAttr.set(node, store);
            node.setAttribute(a, lookup(store[a], lang));
        });
        if (tag === 'OPTION' && node.dataset && node.dataset.i18nSkip) return;
        for (var c = node.firstChild; c; c = c.nextSibling) walk(c, lang);
    }

    function current() {
        var l = null;
        try { l = localStorage.getItem(STORAGE_KEY); } catch (e) { /* storage blocked */ }
        return LANGS.indexOf(l) === -1 ? 'en' : l;
    }

    function setLanguage(lang, persist) {
        if (LANGS.indexOf(lang) === -1) lang = 'en';
        document.documentElement.lang = lang;
        if (persist !== false) { try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ } }
        walk(document.body, lang);
        var t = document.querySelector('title');
        if (t) { if (!t.dataset.en) t.dataset.en = t.textContent; t.textContent = lookup(t.dataset.en, lang); }
        document.querySelectorAll('.lang-switch button').forEach(function (b) {
            b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false');
        });
        if (typeof window.onLanguageChanged === 'function') window.onLanguageChanged(lang);
    }

    window.kbnI18n = { set: setLanguage, get: current, translate: function (root) { walk(root || document.body, current()); }, dict: D };

    // Set <html lang> before first paint so the right font stack loads.
    document.documentElement.lang = current();

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('.lang-switch button').forEach(function (b) {
            b.addEventListener('click', function () { setLanguage(b.dataset.lang); });
        });
        setLanguage(current(), false);
    });
})();

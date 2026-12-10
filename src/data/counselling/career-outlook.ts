import type { CareerStreamOption } from './career-roadmap-data';

type Translation = readonly [english: string, hindi: string];
type Income = {
  range: Translation;
  scope: Translation;
  sourceUrl: string;
  asOf: string;
};

export const CAREER_INCOME: Partial<Record<string, Income>> = {};

export const CAREER_OUTLOOK: Record<string, { prospects: Translation; growth: Translation }> = Object.fromEntries(
  [
    ['inter-mpc', 'Explore engineering, computing or physical sciences after a relevant degree.', 'Build a maths or coding project, then explore internships in your chosen branch.', 'संबंधित डिग्री के बाद इंजीनियरिंग, कंप्यूटिंग या भौतिक विज्ञान के विकल्प देखें।', 'गणित या कोडिंग की परियोजना बनाएँ और चुनी हुई शाखा में इंटर्नशिप खोजें।'],
    ['inter-bipc', 'Compare clinical careers with life sciences, pharmacy and allied health.', 'Check course recognition and clinical placement requirements before applying.', 'चिकित्सा के साथ जीवन विज्ञान, फार्मेसी और संबद्ध स्वास्थ्य के विकल्प देखें।', 'आवेदन से पहले पाठ्यक्रम की मान्यता और क्लिनिकल प्रशिक्षण जाँचें।'],
    ['inter-pcmb', 'Explore engineering and life sciences, including biomedical engineering.', 'Try a project combining biology and data before choosing an entrance track.', 'बायोमेडिकल इंजीनियरिंग सहित तकनीकी और जीवन विज्ञान के विकल्प देखें।', 'प्रवेश परीक्षा चुनने से पहले जीव विज्ञान और डेटा की संयुक्त परियोजना करें।'],
    ['inter-mec', 'Explore accounting, economics, banking operations and financial analytics.', 'Practise spreadsheets, statistics and reporting. Consider a relevant degree or professional qualification.', 'लेखांकन, अर्थशास्त्र, बैंकिंग और वित्तीय विश्लेषण के विकल्प देखें।', 'स्प्रेडशीट, सांख्यिकी और रिपोर्टिंग का अभ्यास करें तथा संबंधित डिग्री या योग्यता चुनें।'],
    ['inter-cec', 'Explore sales, business operations, accounting support and entrepreneurship.', 'Build skills in bookkeeping and customer research. Try a supervised business project.', 'बिक्री, व्यवसाय संचालन, लेखांकन सहायता और उद्यमिता के विकल्प देखें।', 'बहीखाता और ग्राहक शोध सीखें। मार्गदर्शन में एक व्यावसायिक परियोजना करें।'],
    ['inter-hec', 'Explore public policy, law, education, social research and communications.', 'Learn research and writing through a local issue. Check degree and recruitment rules for your goal.', 'लोक नीति, कानून, शिक्षा, सामाजिक शोध और संचार के विकल्प देखें।', 'स्थानीय मुद्दे पर शोध और लेखन करें। लक्ष्य के लिए डिग्री और भर्ती के नियम जाँचें।'],
    ['poly-mechanical', 'Explore industrial maintenance, production and quality control.', 'Build CAD and measurement skills before moving into automation or supervision.', 'औद्योगिक रखरखाव, उत्पादन और गुणवत्ता नियंत्रण के विकल्प देखें।', 'ऑटोमेशन या पर्यवेक्षण से पहले CAD और माप कौशल विकसित करें।'],
    ['poly-civil', 'Explore surveying, construction site work and drafting.', 'Develop estimating and digital modelling skills for site coordination or infrastructure projects.', 'सर्वेक्षण, निर्माण स्थल और ड्राफ्टिंग के विकल्प देखें।', 'स्थल समन्वय या आधारभूत ढाँचे के लिए लागत आकलन और डिजिटल मॉडलिंग सीखें।'],
    ['poly-electrical-electronics', 'Explore electrical maintenance, electronics testing and control systems.', 'Build supervised experience with controls, solar installation or electronics diagnostics.', 'विद्युत रखरखाव, इलेक्ट्रॉनिक्स परीक्षण और नियंत्रण प्रणालियों के विकल्प देखें।', 'मार्गदर्शन में नियंत्रण प्रणाली, सौर स्थापना या इलेक्ट्रॉनिक्स जाँच का अनुभव लें।'],
    ['poly-computer-it', 'Explore technical support, software testing and junior development.', 'Build a portfolio and specialise in accessibility, cloud operations or data tools.', 'तकनीकी सहायता, सॉफ्टवेयर परीक्षण और शुरुआती डेवलपमेंट के विकल्प देखें।', 'पोर्टफोलियो बनाएँ और एक्सेसिबिलिटी, क्लाउड संचालन या डेटा टूल में विशेषज्ञता लें।'],
    ['poly-specialized', 'Roles depend on the branch, from process operations to tooling.', 'Check local employers and placements for each branch. Start with lab or shop-floor practice.', 'शाखा के अनुसार प्रोसेस संचालन से लेकर टूलिंग तक भूमिकाएँ बदलती हैं।', 'शाखा के स्थानीय नियोक्ता और प्लेसमेंट देखें। लैब या कार्यशाला में अभ्यास करें।'],
    ['iti-electrician', 'Explore installation, maintenance and supervised electrical work.', 'Check local licensing requirements before independent work. Consider solar or industrial controls.', 'स्थापना, रखरखाव और निगरानी में विद्युत कार्य के विकल्प देखें।', 'स्वतंत्र कार्य से पहले स्थानीय लाइसेंस नियम जाँचें। सौर ऊर्जा या औद्योगिक नियंत्रण सीखें।'],
    ['iti-fitter-machinist', 'Explore workshop assembly, machining and production support.', 'Practise precision measurement and move toward CNC setup, inspection or maintenance.', 'वर्कशॉप असेंबली, मशीनिंग और उत्पादन सहायता के विकल्प देखें।', 'सटीक माप का अभ्यास करें और CNC सेटअप, निरीक्षण या रखरखाव सीखें।'],
    ['iti-motor-diesel', 'Explore vehicle servicing and workshop operations.', 'Build diagnostics skills. For EV work, complete supervised high-voltage safety training.', 'वाहन सर्विसिंग और वर्कशॉप संचालन के विकल्प देखें।', 'वाहन जाँच सीखें। ईवी कार्य के लिए निगरानी में उच्च-वोल्टेज सुरक्षा प्रशिक्षण लें।'],
    ['iti-draughtsman', 'Explore drafting roles with contractors, workshops and design offices.', 'Build a drawing portfolio and learn digital modelling for your trade.', 'ठेकेदारों, वर्कशॉप और डिज़ाइन कार्यालयों में ड्राफ्टिंग के विकल्प देखें।', 'ड्रॉइंग पोर्टफोलियो बनाएँ और अपने ट्रेड की डिजिटल मॉडलिंग सीखें।'],
    ['iti-non-engineering', 'Explore office support, digital services or customer-facing trades.', 'Build a practical portfolio and check which certification local employers request.', 'कार्यालय सहायता, डिजिटल सेवाओं या ग्राहक-केंद्रित ट्रेड के विकल्प देखें।', 'व्यावहारिक काम का पोर्टफोलियो बनाएँ और स्थानीय नियोक्ताओं की योग्यता आवश्यकताएँ देखें।'],
    ['iti-specialized-trades', 'Explore trade-specific work in fabrication, maintenance or utilities.', 'Develop safety and inspection skills. Check employer certification before specialising.', 'निर्माण, रखरखाव या यूटिलिटी में ट्रेड आधारित विकल्प देखें।', 'सुरक्षा और निरीक्षण कौशल विकसित करें। विशेषज्ञता से पहले नियोक्ता की प्रमाणन शर्तें जाँचें।'],
    ['paramedical-diagnostics', 'Explore laboratory workflow and sample-processing roles in recognised facilities.', 'Learn quality control and documentation, then check eligibility for advanced laboratory study.', 'मान्यता प्राप्त संस्थानों में लैब संचालन और नमूना प्रसंस्करण के विकल्प देखें।', 'गुणवत्ता नियंत्रण व दस्तावेज़ीकरण सीखें और उन्नत लैब अध्ययन की पात्रता जाँचें।'],
    ['paramedical-imaging', 'Explore imaging support roles in hospitals and diagnostic centres.', 'Prioritise supervised clinical practice and radiation safety. Check requirements for each modality.', 'अस्पतालों और जाँच केंद्रों में इमेजिंग सहायता के विकल्प देखें।', 'निगरानी में क्लिनिकल अभ्यास और विकिरण सुरक्षा सीखें। हर तकनीक की योग्यता जाँचें।'],
    ['paramedical-surgery-cardiac', 'Explore supervised support roles in theatres and cardiac units.', 'Develop equipment checks and patient safety routines through recognised clinical training.', 'ऑपरेशन थिएटर और हृदय इकाइयों में निगरानी वाले सहायक पद देखें।', 'मान्यता प्राप्त क्लिनिकल प्रशिक्षण में उपकरण जाँच और रोगी सुरक्षा सीखें।'],
    ['paramedical-therapy-care', 'Explore support roles in rehabilitation, vision care and dialysis services.', 'Check the role’s scope of practice and build experience through recognised placements.', 'पुनर्वास, नेत्र देखभाल और डायलिसिस में सहायक पद देखें।', 'भूमिका के कार्यक्षेत्र की पुष्टि करें और मान्यता प्राप्त प्रशिक्षण में अनुभव लें।'],
    ['voc-health-mpwh', 'Explore community health and outreach roles where your course is accepted.', 'Learn record-keeping and health communication. Verify local recruitment rules.', 'जहाँ आपका पाठ्यक्रम स्वीकार हो, वहाँ सामुदायिक स्वास्थ्य और जागरूकता के पद देखें।', 'अभिलेख और स्वास्थ्य संचार सीखें। स्थानीय भर्ती नियम जाँचें।'],
    ['voc-business-retail', 'Explore customer service, inventory, sales and fulfilment roles.', 'Build spreadsheet and stock-management skills for store or operations supervision.', 'ग्राहक सेवा, स्टॉक, बिक्री और ऑर्डर पूर्ति के विकल्प देखें।', 'स्टोर या संचालन पर्यवेक्षण के लिए स्प्रेडशीट और स्टॉक प्रबंधन सीखें।'],
    ['defense-post-10th', 'Explore eligible entry roles listed in current recruitment notices.', 'Prepare for the listed exams and physical standards. Compare service terms and civilian training options.', 'वर्तमान भर्ती सूचनाओं में अपनी पात्रता वाले पद देखें।', 'दी गई परीक्षा और शारीरिक मानकों की तैयारी करें। सेवा शर्तें और नागरिक प्रशिक्षण विकल्प भी देखें।'],
    ['defense-post-12th', 'Explore officer or technical entry routes listed in official notices.', 'Check age, subjects, medical standards and selection stages for each entry.', 'आधिकारिक सूचनाओं में अधिकारी और तकनीकी प्रवेश मार्ग देखें।', 'हर प्रवेश के लिए आयु, विषय, स्वास्थ्य मानक और चयन चरण जाँचें।'],
    ['agri-diplomas', 'Explore farm operations, horticulture, production support and agri-services.', 'Build field experience with irrigation, crop records or farm equipment before specialising.', 'खेती संचालन, बागवानी, उत्पादन सहायता और कृषि सेवाओं के विकल्प देखें।', 'विशेषज्ञता से पहले सिंचाई, फसल रिकॉर्ड या कृषि उपकरण का व्यावहारिक अनुभव लें।'],
    ['design-media-pathways', 'Explore visual design, user experience, animation and media production.', 'Build a portfolio showing your process. Practise accessibility, critique and client communication.', 'दृश्य डिज़ाइन, उपयोगकर्ता अनुभव, एनीमेशन और मीडिया उत्पादन के विकल्प देखें।', 'अपनी कार्यप्रक्रिया वाला पोर्टफोलियो बनाएँ। एक्सेसिबिलिटी और ग्राहक संचार का अभ्यास करें।'],
  ].map(([id, prospects, growth, prospectsHi, growthHi]) => [id, { prospects: [prospects, prospectsHi], growth: [growth, growthHi] }])
);

const digitalSkills = 'https://www.cdac.gov.in/index.aspx?id=product_details&productId=FutureSkillsPRIME';
const solarSkills = 'https://nimi.gov.in/web/pmsuryaghar.html';

export const CAREER_RESEARCH_URL = 'https://ncs.gov.in/about-us';

export const FUTURE_PATHS: {
  id: string;
  name: Translation;
  summary: Translation;
  starts: CareerStreamOption['id'][];
  sourceUrl?: string;
}[] = [
  { id: 'ai-data', name: ['AI & data', 'एआई और डेटा'], summary: ['Start with statistics and programming. Try analysing a public dataset and explaining your findings.', 'सांख्यिकी और प्रोग्रामिंग से शुरू करें। सार्वजनिक डेटा का विश्लेषण करके अपने निष्कर्ष समझाएँ।'], starts: ['inter-mpc', 'poly-computer-it'], sourceUrl: digitalSkills },
  { id: 'cloud-security', name: ['Cloud & digital security', 'क्लाउड और डिजिटल सुरक्षा'], summary: ['Learn how networks and operating systems work. Practise backups, access control and monitoring in a training environment.', 'नेटवर्क और ऑपरेटिंग सिस्टम समझें। प्रशिक्षण वातावरण में बैकअप, पहुँच नियंत्रण और निगरानी का अभ्यास करें।'], starts: ['poly-computer-it', 'inter-mpc'], sourceUrl: digitalSkills },
  { id: 'solar-energy', name: ['Solar installation & service', 'सौर स्थापना और सेवा'], summary: ['Build electrical fundamentals and look for supervised training in rooftop installation, inspection and maintenance.', 'विद्युत की बुनियाद मजबूत करें और छत पर सौर उपकरण लगाने, जाँचने और रखरखाव का प्रशिक्षण खोजें।'], starts: ['iti-electrician', 'poly-electrical-electronics'], sourceUrl: solarSkills },
  { id: 'ev-service', name: ['Electric vehicle service', 'इलेक्ट्रिक वाहन सेवा'], summary: ['Explore vehicle diagnostics and electrical systems. Advanced battery work needs specialised safety training.', 'वाहन जाँच और विद्युत प्रणालियाँ सीखें। बैटरी पर उन्नत कार्य के लिए विशेष सुरक्षा प्रशिक्षण लें।'], starts: ['iti-motor-diesel', 'poly-mechanical'] },
  { id: 'digital-health', name: ['Digital health operations', 'डिजिटल स्वास्थ्य संचालन'], summary: ['Combine health workflow knowledge with documentation, scheduling and responsible handling of patient records.', 'स्वास्थ्य कार्यप्रवाह के साथ दस्तावेज़, समय निर्धारण और रोगी रिकॉर्ड का सुरक्षित प्रबंधन सीखें।'], starts: ['paramedical-diagnostics', 'voc-health-mpwh'] },
  { id: 'agri-tech', name: ['Precision agriculture', 'सटीक कृषि तकनीक'], summary: ['Explore soil and water monitoring, farm records and efficient irrigation through a small field project.', 'छोटी खेत परियोजना से मिट्टी और पानी की निगरानी, खेत रिकॉर्ड और कुशल सिंचाई सीखें।'], starts: ['agri-diplomas', 'poly-electrical-electronics'] },
];

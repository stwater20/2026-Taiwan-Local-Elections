/* 2026 九合一選舉 縣市長開票結果（非官方整理）
 * 來源：中央廣播電臺 RTI 選舉專頁、中央社 CNA、瘋先生 mrmad（2026-11-29 整理）
 * 正式結果以中央選舉委員會 2026-12-04 公告為準。
 */
window.PARTIES = {
  KMT: { name: '中國國民黨', short: '國民黨', color: '#4c70d4' },
  DPP: { name: '民主進步黨', short: '民進黨', color: '#2f9a66' },
  TPP: { name: '台灣民眾黨', short: '民眾黨', color: '#3ea8ae' },
  IND: { name: '無黨籍', short: '無黨籍', color: '#a39d92' }
};

// id 對應地圖 COUNTYID
window.RESULTS = [
  { id: 'C', name: '基隆市', en: 'Keelung City', type: '市', region: '北', turnout: 63.38,
    c: [['謝國樑', 'Hsieh Kuo-liang', 'KMT', 99915, 51.26], ['童子瑋', 'Tung Tzu-wei', 'DPP', 92790, 47.61]] },
  { id: 'A', name: '台北市', en: 'Taipei City', type: '直轄市', region: '北', turnout: 72.14,
    c: [['蔣萬安', 'Chiang Wan-an', 'KMT', 781312, 53.72], ['沈伯洋', 'Puma Shen', 'DPP', 664586, 45.69]] },
  { id: 'F', name: '新北市', en: 'New Taipei City', type: '直轄市', region: '北', turnout: 64.31,
    c: [['李四川', 'Hammer Lee', 'KMT', 1120555, 51.21], ['蘇巧慧', 'Su Chiao-hui', 'DPP', 1055630, 48.25]] },
  { id: 'H', name: '桃園市', en: 'Taoyuan City', type: '直轄市', region: '北', turnout: 60.43,
    c: [['張善政', 'Chang San-cheng', 'KMT', 647498, 55.68], ['黃世杰', 'Huang Shih-chieh', 'DPP', 515453, 44.32]] },
  { id: 'O', name: '新竹市', en: 'Hsinchu City', type: '市', region: '北', turnout: 62.51,
    c: [['高虹安', 'Kao Hung-an', 'IND', 129159, 57.44], ['莊競程', 'Chuang Ching-cheng', 'DPP', 89261, 39.70]] },
  { id: 'J', name: '新竹縣', en: 'Hsinchu County', type: '縣', region: '北', turnout: 64.69,
    c: [['鄭朝方', 'Cheng Chao-fang', 'DPP', 174384, 57.35], ['徐欣瑩', 'Hsu Hsin-ying', 'KMT', 122785, 40.38]] },
  { id: 'K', name: '苗栗縣', en: 'Miaoli County', type: '縣', region: '中', turnout: 65.02,
    c: [['鍾東錦', 'Chung Tung-chin', 'KMT', 176917, 62.21], ['陳品安', 'Chen Pin-an', 'DPP', 107461, 37.79]] },
  { id: 'B', name: '台中市', en: 'Taichung City', type: '直轄市', region: '中', turnout: 65.05,
    c: [['何欣純', 'Ho Hsin-chun', 'DPP', 776310, 50.68], ['江啟臣', 'Johnny Chiang', 'KMT', 741231, 48.39]] },
  { id: 'N', name: '彰化縣', en: 'Changhua County', type: '縣', region: '中', turnout: 65.89,
    c: [['陳素月', 'Chen Su-yueh', 'DPP', 300929, 46.24], ['魏平政', 'Wei Ping-cheng', 'KMT', 265486, 40.79]] },
  { id: 'M', name: '南投縣', en: 'Nantou County', type: '縣', region: '中', turnout: 69.14,
    c: [['許淑華', 'Hsu Shu-hua', 'KMT', 169905, 62.50], ['温世政', 'Wen Shih-cheng', 'DPP', 101958, 37.50]] },
  { id: 'P', name: '雲林縣', en: 'Yunlin County', type: '縣', region: '中', turnout: 67.31, pending: true,
    note: '差距 173 票，已聲請全面驗票，法院已封存票匭。',
    c: [['劉建國', 'Liu Chien-kuo', 'DPP', 178357, 49.21], ['張嘉郡', 'Chang Chia-chun', 'KMT', 178184, 49.16]] },
  { id: 'I', name: '嘉義市', en: 'Chiayi City', type: '市', region: '南', turnout: 61.41,
    c: [['王美惠', 'Wang Mei-hui', 'DPP', 69815, 53.28], ['張啓楷', 'Chang Chi-kai', 'TPP', 55364, 42.25]] },
  { id: 'Q', name: '嘉義縣', en: 'Chiayi County', type: '縣', region: '南', turnout: 66.58,
    c: [['蔡易餘', 'Tsai Yi-yu', 'DPP', 149040, 55.87], ['吳品叡', 'Wu Pin-jui', 'IND', 117743, 44.13]] },
  { id: 'D', name: '台南市', en: 'Tainan City', type: '直轄市', region: '南', turnout: 64.20,
    c: [['陳亭妃', 'Chen Ting-fei', 'DPP', 521419, 52.49], ['謝龍介', 'Hsieh Lung-chieh', 'KMT', 444098, 44.70]] },
  { id: 'E', name: '高雄市', en: 'Kaohsiung City', type: '直轄市', region: '南', turnout: 64.33,
    c: [['賴瑞隆', 'Lai Jui-lung', 'DPP', 774882, 52.90], ['柯志恩', 'Ko Chih-en', 'KMT', 670728, 45.79]] },
  { id: 'T', name: '屏東縣', en: 'Pingtung County', type: '縣', region: '南', turnout: 67.44,
    c: [['周春米', 'Chou Chun-mi', 'DPP', 271019, 61.46], ['蘇清泉', 'Su Ching-chuan', 'KMT', 169953, 38.54]] },
  { id: 'G', name: '宜蘭縣', en: 'Yilan County', type: '縣', region: '東', turnout: 65.67,
    c: [['林國漳', 'Lin Kuo-chang', 'DPP', 131828, 53.74], ['吳宗憲', 'Wu Tsung-hsien', 'KMT', 108735, 44.33]] },
  { id: 'U', name: '花蓮縣', en: 'Hualien County', type: '縣', region: '東', turnout: 64.26, pending: true,
    note: '差距 357 票，次高票候選人表示將聲請驗票。',
    c: [['游淑貞', 'Yu Shu-chen', 'KMT', 63013, 37.66], ['張峻', 'Chang Chun', 'IND', 62656, 37.45], ['魏嘉賢', 'Wei Chia-hsien', 'IND', 41013, 24.51]] },
  { id: 'V', name: '台東縣', en: 'Taitung County', type: '縣', region: '東', turnout: 65.05,
    c: [['吳秀華', 'Wu Hsiu-hua', 'KMT', 68845, 61.35], ['陳瑩', 'Chen Ying', 'DPP', 40832, 36.39]] },
  { id: 'X', name: '澎湖縣', en: 'Penghu County', type: '縣', region: '離島', turnout: 57.08,
    c: [['陳振中', 'Chen Chen-chung', 'KMT', 21832, 42.24], ['吳淑瑾', 'Wu Shu-chin', 'DPP', 16198, 31.34]] },
  { id: 'W', name: '金門縣', en: 'Kinmen County', type: '縣', region: '離島', turnout: 38.60,
    c: [['陳玉珍', 'Chen Yu-jen', 'KMT', 28750, 63.50], ['李文良', 'Li Wen-liang', 'IND', 13253, 29.27]] },
  { id: 'Z', name: '連江縣', en: 'Lienchiang County', type: '縣', region: '離島', turnout: 67.87,
    c: [['王忠銘', 'Wang Chung-ming', 'KMT', 4494, 58.33], ['曹爾元', 'Tsao Erh-yuan', 'IND', 3211, 41.67]] }
];

window.SUMMARY = {
  seats2026: { KMT: 11, DPP: 10, IND: 1, TPP: 0 },
  seats2022: { KMT: 14, DPP: 5, IND: 2, TPP: 1 },
  // 縣市長總得票（瘋先生整理，與 Bloomberg 報導一致：民進黨約 48%、國民黨約 47%）
  popular: [['DPP', 6032152, 48.04], ['KMT', 5884236, 46.86], ['IND', 549701, 4.38], ['TPP', 55364, 0.44]],
  popularOther: [35503, 0.28],
  popularTotal: 12556956,
  // 縣市議員席次：依 RTI 各縣市資料加總（其他 = 無黨籍＋其他政黨）
  council: { KMT: 344, DPP: 304, OTHER: 271, total: 919 },
  updated: '2026-11-29',
  official: '2026-12-04'
};

// Chữ của giao diện (menu, nút bấm, nhãn). Nội dung sản phẩm nằm trong src/content/.

export const languages = {
  vi: 'Tiếng Việt',
  en: 'English',
} as const;

export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'vi';

export const site = {
  name: 'ZizoLab',
  email: 'zizolabsp@gmail.com',
};

export const ui = {
  vi: {
    'nav.products': 'Sản phẩm',
    'nav.docs': 'Tài liệu',
    'nav.support': 'Hỗ trợ',
    'nav.privacy': 'Quyền riêng tư',
    'nav.switchLabel': 'Switch to English',
    'nav.switchShort': 'EN',
    'nav.menu': 'Menu chính',
    'skip': 'Bỏ qua, tới nội dung chính',

    'home.title': 'ZizoLab — Sản phẩm',
    'home.description':
      'ZizoLab xây dựng phần mềm, công cụ và giải pháp thông minh: ứng dụng di động, máy tính và IoT.',
    'home.tagline': 'ZizoLab — Ứng dụng & Công cụ số',
    'home.lead': 'Xây dựng phần mềm, công cụ và giải pháp thông minh cho một tương lai số tốt đẹp hơn.',
    'home.productsHeading': 'Sản phẩm',

    'status.planned': 'Ý tưởng',
    'status.in-development': 'Đang phát triển',
    'status.beta': 'Beta',
    'status.released': 'Đã phát hành',

    'category.app': 'Ứng dụng',
    'category.game': 'Game',
    'category.tool': 'Công cụ',
    'category.iot': 'IoT',
    'product.category': 'Loại',
    'product.planned.note': 'Đây mới là ý tưởng cho tương lai, chưa được phát triển. Nội dung có thể thay đổi.',

    'product.platforms': 'Nền tảng',
    'product.planned': 'Dự kiến sau',
    'product.status': 'Trạng thái',
    'product.details': 'Xem chi tiết',
    'product.docs': 'Tài liệu',
    'product.support': 'Hỗ trợ',
    'product.privacy': 'Chính sách quyền riêng tư',
    'product.back': '← Tất cả sản phẩm',
    'product.iconAlt': 'Biểu tượng của {name}',

    'docs.title': 'Tài liệu',
    'docs.description': 'Tài liệu hướng dẫn sử dụng các sản phẩm của ZizoLab.',
    'docs.intro': 'Chọn sản phẩm để xem tài liệu hướng dẫn.',
    'docs.comingSoon': 'Đang soạn',
    'docs.back': '← Mục lục tài liệu',

    'support.title': 'Hỗ trợ',
    'support.description': 'Liên hệ ZizoLab và các câu hỏi thường gặp.',
    'support.contactHeading': 'Liên hệ',
    'support.contactText': 'Có câu hỏi, góp ý hoặc cần hỗ trợ? Hãy gửi email cho chúng tôi:',
    'support.faqHeading': 'Câu hỏi thường gặp',

    'privacy.title': 'Quyền riêng tư',
    'privacy.description': 'Chính sách quyền riêng tư của website ZizoLab và từng ứng dụng.',
    'privacy.appsHeading': 'Chính sách riêng của từng ứng dụng',
    'privacy.updated': 'Cập nhật',
    'privacy.draft': 'Bản nháp — chính sách sẽ được hoàn thiện trước khi ứng dụng phát hành.',
    'privacy.back': '← Quyền riêng tư',

    'footer.rights': 'Bảo lưu mọi quyền.',

    '404.title': 'Không tìm thấy trang',
    '404.text': 'Trang bạn tìm không tồn tại hoặc đã được chuyển đi.',
    '404.home': 'Về trang chủ',
  },
  en: {
    'nav.products': 'Products',
    'nav.docs': 'Documentation',
    'nav.support': 'Support',
    'nav.privacy': 'Privacy',
    'nav.switchLabel': 'Chuyển sang tiếng Việt',
    'nav.switchShort': 'VI',
    'nav.menu': 'Main menu',
    'skip': 'Skip to main content',

    'home.title': 'ZizoLab — Products',
    'home.description':
      'ZizoLab builds software, tools and intelligent solutions: mobile, desktop and IoT apps.',
    'home.tagline': 'ZizoLab — Digital Apps & Tools',
    'home.lead': 'Building software, tools and intelligent solutions for a better digital future.',
    'home.productsHeading': 'Products',

    'status.planned': 'Concept',
    'status.in-development': 'In development',
    'status.beta': 'Beta',
    'status.released': 'Released',

    'category.app': 'App',
    'category.game': 'Game',
    'category.tool': 'Tool',
    'category.iot': 'IoT',
    'product.category': 'Type',
    'product.planned.note': 'This is a concept for the future and has not been developed yet. Details may change.',

    'product.platforms': 'Platforms',
    'product.planned': 'Planned',
    'product.status': 'Status',
    'product.details': 'View details',
    'product.docs': 'Documentation',
    'product.support': 'Support',
    'product.privacy': 'Privacy policy',
    'product.back': '← All products',
    'product.iconAlt': '{name} icon',

    'docs.title': 'Documentation',
    'docs.description': 'User guides for ZizoLab products.',
    'docs.intro': 'Choose a product to read its documentation.',
    'docs.comingSoon': 'Coming soon',
    'docs.back': '← Documentation index',

    'support.title': 'Support',
    'support.description': 'Contact ZizoLab and frequently asked questions.',
    'support.contactHeading': 'Contact',
    'support.contactText': 'Questions, feedback or need help? Send us an email:',
    'support.faqHeading': 'Frequently asked questions',

    'privacy.title': 'Privacy',
    'privacy.description': 'Privacy policy for the ZizoLab website and each app.',
    'privacy.appsHeading': 'App-specific policies',
    'privacy.updated': 'Updated',
    'privacy.draft': 'Draft — this policy will be finalised before the app is released.',
    'privacy.back': '← Privacy',

    'footer.rights': 'All rights reserved.',

    '404.title': 'Page not found',
    '404.text': 'The page you are looking for does not exist or has moved.',
    '404.home': 'Back to home',
  },
} as const;

export type UIKey = keyof (typeof ui)['vi'];

// FAQ chung cho trang Hỗ trợ
export const faq: Record<Lang, { q: string; a: string }[]> = {
  vi: [
    {
      q: 'Khi nào các ứng dụng được phát hành?',
      a: 'Tất cả sản phẩm hiện đang trong quá trình phát triển. Ngày phát hành sẽ được cập nhật trên trang của từng sản phẩm.',
    },
    {
      q: 'Ứng dụng chạy trên những nền tảng nào?',
      a: 'Mỗi sản phẩm có danh sách nền tảng riêng, xem trên trang chi tiết sản phẩm. Phần lớn sẽ có trên Android và Windows trước, iOS và macOS sau.',
    },
    {
      q: 'Tôi muốn báo lỗi hoặc góp ý thì làm thế nào?',
      a: 'Hãy gửi email theo địa chỉ ở trên, ghi rõ tên sản phẩm, thiết bị bạn dùng và mô tả vấn đề.',
    },
    {
      q: 'Website này có thu thập dữ liệu của tôi không?',
      a: 'Không. Website không dùng cookie, không dùng công cụ theo dõi hay thống kê. Xem chi tiết ở trang Quyền riêng tư.',
    },
  ],
  en: [
    {
      q: 'When will the apps be released?',
      a: 'All products are currently in development. Release dates will be announced on each product page.',
    },
    {
      q: 'Which platforms are supported?',
      a: 'Each product lists its platforms on its detail page. Most will come to Android and Windows first, then iOS and macOS.',
    },
    {
      q: 'How do I report a bug or send feedback?',
      a: 'Email us at the address above, including the product name, your device and a description of the issue.',
    },
    {
      q: 'Does this website collect my data?',
      a: 'No. The website uses no cookies and no tracking or analytics tools. See the Privacy page for details.',
    },
  ],
};

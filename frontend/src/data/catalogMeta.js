export const CATEGORIES = [
  {
    num: '01',
    slug: 'graphic-apparel',
    filterValue: 'Apparel',
    name: 'Graphic Apparel',
    shortName: 'Apparel',
    desc: 'Heavyweight 240 GSM tees & 420 GSM hoodies printed to order.',
    img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
    spanClass: 'md:col-span-2 md:row-span-2 min-h-[340px] md:min-h-[460px]',
  },
  {
    num: '02',
    slug: 'custom-drinkware',
    filterValue: 'Drinkware',
    name: 'Custom Drinkware',
    shortName: 'Drinkware',
    desc: 'Matte ceramic mugs & insulated steel tumblers.',
    img: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=85',
    spanClass: 'min-h-[218px]',
  },
  {
    num: '03',
    slug: 'art-prints',
    filterValue: 'Wall Art',
    name: 'Art Prints & Posters',
    shortName: 'Wall Art',
    desc: '230 GSM archival giclée posters & oak frames.',
    img: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=800&q=85',
    spanClass: 'min-h-[218px]',
  },
  {
    num: '04',
    slug: 'tote-bags',
    filterValue: 'tote-bags',
    name: 'Tote Bags',
    shortName: 'Totes',
    desc: 'Structured 12 oz unbleached raw canvas carryalls.',
    img: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=85',
    spanClass: 'min-h-[218px]',
  },
  {
    num: '05',
    slug: 'phone-cases',
    filterValue: 'phone-cases',
    name: 'Phone Cases',
    shortName: 'Cases',
    desc: 'Dual-layer UV matte shells with raised bumpers.',
    img: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=85',
    spanClass: 'min-h-[218px]',
  },
  {
    num: '06',
    slug: 'home-living',
    filterValue: 'Home & Living',
    name: 'Home & Living',
    shortName: 'Home & Living',
    desc: 'Slub linen cushions & tactile studio decor pieces.',
    img: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=85',
    spanClass: 'md:col-span-2 min-h-[220px]',
  },
  {
    num: '07',
    slug: 'personalised-gifts',
    filterValue: 'Gifts',
    name: 'Personalised Gifts',
    shortName: 'Gifts',
    desc: 'Monogrammed sketchbooks, coaster boxes & gift sets.',
    img: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=85',
    spanClass: 'md:col-span-2 min-h-[220px]',
  },
];

export const SHOP_FILTER_CATEGORIES = [
  'Apparel',
  'Drinkware',
  'Wall Art',
  'Accessories',
  'Home & Living',
  'Gifts',
];

export const SHOP_PRICE_RANGES = [
  { value: 'all', label: 'All Prices' },
  { value: 'under-800', label: 'Under ₹800' },
  { value: '800-1499', label: '₹800 - ₹1,499' },
  { value: '1500-2499', label: '₹1,500 - ₹2,499' },
  { value: '2500-plus', label: '₹2,500 & above' },
];

export const SHOP_PRODUCT_TYPES = [
  'Oversized Tee',
  'Hoodie',
  'Ceramic Mug',
  'Travel Tumbler',
  'Art Poster',
  'Framed Print',
  'Canvas Tote',
  'Phone Case',
  'Linen Cushion',
  'Gift Set',
];

export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
};

export const FREE_SHIPPING_THRESHOLD = 1499;
export const FLAT_SHIPPING_FEE = 99;
export const CUSTOM_TEXT_PRICE = 149;
export const CUSTOM_ART_PRICE = 249;
export const CUSTOM_BUNDLE_PRICE = 349;

export const FALLBACK_IMG_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23EAE5DA'/%3E%3Crect x='24' y='24' width='552' height='552' fill='none' stroke='%230B1F3A' stroke-width='4'/%3E%3Ctext x='50%25' y='48%25' dominant-baseline='middle' text-anchor='middle' font-family='monospace' font-size='28' font-weight='700' fill='%230B1F3A'%3ELE VOID%3C/text%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='monospace' font-size='14' fill='%23157A74'%3EPRINT STUDIO%3C/text%3E%3C/svg%3E";

export const SAMPLE_ARTWORK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260' viewBox='0 0 260 260'%3E%3Crect width='260' height='260' fill='%230B1F3A' stroke='%23FFD23F' stroke-width='10'/%3E%3Ccircle cx='130' cy='112' r='54' fill='%23157A74'/%3E%3Cpath d='M48 182 L212 182' stroke='%23F7F4EE' stroke-width='8'/%3E%3Ctext x='130' y='220' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='24' letter-spacing='4' fill='%23FFD23F'%3ESTUDIO%2001%3C/text%3E%3C/svg%3E";

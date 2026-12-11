export type ProductCategory =
  | 'Mobiles & Tablets'
  | 'Electronics'
  | 'Fashion'
  | 'Accessories'
  | 'Audio & Wearables'
  | 'Home & Furniture'
  | 'Kitchen'
  | 'Beauty & Grooming'
  | 'Sports & Fitness'
  | 'Books & Stationery'
  | 'Grocery & Gourmet';

export type DepartmentFilter = 'All' | 'Deals' | 'Express' | 'Saved' | ProductCategory;

export type SortOption =
  | 'featured'
  | 'rating-desc'
  | 'price-asc'
  | 'price-desc'
  | 'discount-desc';

export type ViewMode = 'grid' | 'list';

export interface ProductVariant {
  id: string;
  name: string;
  swatchHex: string;
  materialNote: string;
  inStock: boolean;
}

export interface ProductSpecs {
  dimensions: string;
  weight: string;
  origin: string;
  warranty: string;
  care: string;
}

export interface ProductReview {
  id: string;
  author: string;
  location: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verified: boolean;
}

export interface Product {
  id: string;
  sku: string;
  brand: string;
  name: string;
  category: ProductCategory;
  accessoryType?: string;
  materialSummary: string;
  price: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  ratingDistribution: [number, number, number, number, number];
  expressEligible: boolean;
  deliveryDays: number;
  sellerName: string;
  sellerRating: number;
  statusTag?: string;
  imageUrl?: string;
  svgVisualKey?:
    | 'helios-pendant'
    | 'plinth-table'
    | 'mechanical-keyboard'
    | 'precision-kettle'
    | 'books-stationery';
  description: string;
  highlights: string[];
  compatibleAccessoryIds?: string[];
  variants: ProductVariant[];
  specs: ProductSpecs;
  reviews: ProductReview[];
  featuredRank: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface DeliveryLocation {
  city: string;
  pincode: string;
  expressAvailable: boolean;
}

export type DeliveryMethod = 'express' | 'standard' | 'white-glove';
export type PaymentMethod = 'card' | 'upi' | 'cod';
export type OrderStage = 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered';

export interface OrderCustomer {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  sku: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  stage: OrderStage;
  customer: OrderCustomer;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode?: string;
}

export type ApiRef = { _id: string; name: string; slug?: string; image?: string };
export type Product = {
  _id: string; title: string; slug?: string; description?: string; price: number;
  priceAfterDiscount?: number; imageCover?: string; images?: string[]; ratingsAverage?: number;
  ratingsQuantity?: number; quantity?: number; sold?: number; category?: ApiRef; brand?: ApiRef;
};
export type Category = ApiRef & { image?: string; [key: string]: unknown };
export type Brand = ApiRef & { [key: string]: unknown };
export type CartLine = { _id?: string; count: number; price: number; product: Product };
export type CartData = { _id: string; totalCartPrice: number; products: CartLine[] };
export type User = { name?: string; email: string; phone?: string; _id?: string; role?: string };
export type Order = { _id: string; createdAt?: string; totalOrderPrice?: number; paymentMethodType?: string; isPaid?: boolean; isDelivered?: boolean; cartItems?: CartLine[]; shippingAddress?: Record<string, string> };

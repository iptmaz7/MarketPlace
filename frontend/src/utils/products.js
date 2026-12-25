import { getCategory } from './categories';

export function getProductPresentation(product) {
  const text = `${product.name} ${product.description}`.toLowerCase();
  const presentations = [
    ['headphone', 'headphones', '#e8ddff'],
    ['phone', 'phone', '#dae9ff'],
    ['shoe', 'sneakers', '#ffe6d9'],
    ['sneaker', 'sneakers', '#ffe6d9'],
    ['watch', 'watch', '#dff4e9'],
    ['speaker', 'speaker', '#fff0bd'],
    ['coffee', 'coffee', '#e5e0db'],
    ['backpack', 'backpack', '#dde6f0'],
    ['lamp', 'lamp', '#f1e1ff'],
  ];
  const match = presentations.find(([term]) => text.includes(term));
  const category = getCategory(product.category);

  return {
    ...product,
    category: category.name,
    categoryValue: category.value,
    image: match?.[1] ?? 'bag',
    color: match?.[2] ?? category.color,
    oldPrice: null,
    badge: null,
    reviews: product.reviewCount ?? 0,
    rating: product.averageRating ?? 0,
  };
}

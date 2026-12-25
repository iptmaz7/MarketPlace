export const ALL_PRODUCTS = 'All Products';

export const productCategories = [
  { value: 1, name: 'Electronics', icon: '⌁', color: '#dae9ff' },
  { value: 2, name: 'Clothing', icon: '♧', color: '#ffe6d9' },
  { value: 3, name: 'Home', icon: '⌂', color: '#e5e0db' },
  { value: 4, name: 'Beauty', icon: '✧', color: '#f1e1ff' },
  { value: 5, name: 'Accessories', icon: '◇', color: '#dde6f0' },
  { value: 0, name: 'Other', icon: '✦', color: '#e9eef5' },
];

export function getCategory(value) {
  return (
    productCategories.find((category) => category.value === Number(value)) ??
    productCategories[productCategories.length - 1]
  );
}

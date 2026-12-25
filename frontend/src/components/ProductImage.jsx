const icons = {
  headphones: '🎧',
  phone: '📱',
  sneakers: '👟',
  watch: '⌚',
  speaker: '🔊',
  coffee: '☕',
  backpack: '🎒',
  lamp: '💡',
  bag: '🛍️',
};

export default function ProductImage({ product }) {
  return product?.imageUrl
    ? <img src={product.imageUrl} alt="" />
    : icons[product?.image] ?? icons.bag;
}

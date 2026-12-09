import { ItemGridScreen } from '@/components/feature/ItemGridScreen';
import { BAGS_SHOES_CHIPS } from '@/lib/wardrobe-items';

export default function BagsShoesScreen() {
  return (
    <ItemGridScreen
      title="Bags & Shoes"
      group="bags_shoes"
      chips={BAGS_SHOES_CHIPS}
      addCategoryHint="bag"
    />
  );
}

import { ItemGridScreen } from '@/components/feature/ItemGridScreen';
import { JEWELLERY_CHIPS } from '@/lib/wardrobe-items';

export default function JewelleryScreen() {
  return (
    <ItemGridScreen
      title="Jewellery"
      group="jewellery"
      chips={JEWELLERY_CHIPS}
      addCategoryHint="jewellery"
    />
  );
}

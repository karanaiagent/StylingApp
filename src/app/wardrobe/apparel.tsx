import { ItemGridScreen } from '@/components/feature/ItemGridScreen';
import { APPAREL_CHIPS } from '@/lib/wardrobe-items';

export default function ApparelScreen() {
  return (
    <ItemGridScreen
      title="Apparel"
      group="apparel"
      chips={APPAREL_CHIPS}
      addCategoryHint="top"
    />
  );
}

import { StyleSheet, Text, View } from 'react-native';

import { UploadProgressRing } from '@/components/upload/UploadProgressRing';
import { Button } from '@/components/ui/Button';
import { FIRST_UPLOAD_TARGET, REMIX_LOOK_COUNT } from '@/lib/constants';
import { colors, radii, spacing, typography } from '@/theme/tokens';

type WardrobeBuildCardProps = {
  uploaded: number;
  onAddPhoto: () => void;
};

export function WardrobeBuildCard({ uploaded, onAddPhoto }: WardrobeBuildCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>BUILD YOUR WARDROBE</Text>
      <Text style={styles.title}>Upload {FIRST_UPLOAD_TARGET} clothing items</Text>
      <Text style={styles.body}>
        Upload {FIRST_UPLOAD_TARGET} individual clothing items to unlock {REMIX_LOOK_COUNT} new looks.
        Each look is one complete outfit worn by a model.
      </Text>
      <View style={styles.ringWrap}>
        <UploadProgressRing uploaded={uploaded} size={140} />
      </View>
      <Button label="Add Clothing Item" icon="camera-outline" onPress={onAddPhoto} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cream,
    borderRadius: radii.photo,
    padding: spacing.xxl,
    gap: spacing.md,
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    ...typography.title,
  },
  body: {
    ...typography.body,
  },
  ringWrap: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
});

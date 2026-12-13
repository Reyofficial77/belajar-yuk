import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme/tokens';
import type { PresetAvatarId } from '../types';

export const PRESET_AVATARS: Array<{ id: PresetAvatarId; label: string; gender: 'male' | 'female' }> = [
  { id: 'male_1', label: 'Pelajar Laki-laki 1', gender: 'male' },
  { id: 'male_2', label: 'Pelajar Laki-laki 2', gender: 'male' },
  { id: 'male_3', label: 'Pelajar Laki-laki 3', gender: 'male' },
  { id: 'female_1', label: 'Pelajar Perempuan 1', gender: 'female' },
  { id: 'female_2', label: 'Pelajar Perempuan 2', gender: 'female' },
  { id: 'female_3', label: 'Pelajar Perempuan 3', gender: 'female' },
];

interface AvatarProps {
  type: 'preset' | 'gallery';
  uri: string;
  size?: number;
  selected?: boolean;
}

const PresetSvg: React.FC<{ id: string; size: number }> = ({ id, size }) => {
  const {
    backdrop,
    skin,
    hair,
    shirtPrimary,
    shirtAlt,
    hijab,
    hijabStroke,
    mouth,
  } = colors.avatar;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="50" fill={backdrop} />

      {/* Baju / Bahu */}
      <Path
        d="M18 96 C20 74 34 68 50 68 C66 68 80 74 82 96 Z"
        fill={id.includes('2') ? shirtAlt : shirtPrimary}
      />
      <Rect x="43" y="58" width="14" height="14" rx="5" fill={skin} />

      {/* Hijab untuk female_2 */}
      {id === 'female_2' ? (
        <>
          <Path
            d="M22 86 C22 50 26 22 50 22 C74 22 78 50 78 86 Z"
            fill={hijab}
            stroke={hijabStroke}
            strokeWidth="2"
          />
          <Circle cx="50" cy="46" r="18" fill={skin} />
        </>
      ) : (
        <>
          {/* Rambut belakang untuk female_1 & female_3 */}
          {id === 'female_1' && (
            <Path d="M28 40 C26 62 30 72 34 74 L66 74 C70 72 74 62 72 40 Z" fill={hair} />
          )}
          {id === 'female_3' && (
            <Path d="M24 44 C22 68 28 76 34 76 L66 76 C72 76 78 68 76 44 Z" fill={hair} />
          )}

          {/* Kepala */}
          <Circle cx="50" cy="45" r="19" fill={skin} />

          {/* Gaya rambut depan */}
          {id === 'male_1' && (
            <Path
              d="M31 42 C31 24 69 24 69 42 C64 33 56 32 50 34 C43 32 36 34 31 42 Z"
              fill={hair}
            />
          )}
          {id === 'male_2' && (
            <Path
              d="M30 42 C28 24 44 20 53 23 C62 20 72 28 70 42 C64 33 54 31 46 34 C38 33 34 36 30 42 Z"
              fill={hair}
            />
          )}
          {id === 'male_3' && (
            <Path d="M31 41 C31 23 69 23 69 41 C62 32 42 32 31 41 Z" fill={hair} />
          )}
          {id === 'female_1' && (
            <Path d="M31 43 C31 24 69 24 69 43 C61 33 49 34 31 43 Z" fill={hair} />
          )}
          {id === 'female_3' && (
            <>
              <Path d="M30 44 C30 23 70 23 70 44 C61 32 45 34 30 44 Z" fill={hair} />
              <Rect x="58" y="31" width="8" height="3" rx="1.5" fill={colors.accent.primary} />
            </>
          )}
        </>
      )}

      {/* Mata */}
      <Circle cx="43" cy="46" r="2.2" fill={hair} />
      <Circle cx="57" cy="46" r="2.2" fill={hair} />

      {/* Kacamata untuk male_3 */}
      {id === 'male_3' && (
        <>
          <Circle cx="43" cy="46" r="6" fill="none" stroke={hair} strokeWidth="1.8" />
          <Circle cx="57" cy="46" r="6" fill="none" stroke={hair} strokeWidth="1.8" />
          <Path d="M49 46 L51 46" stroke={hair} strokeWidth="1.8" />
        </>
      )}

      {/* Senyum */}
      <Path
        d="M44 54 Q50 59 56 54"
        fill="none"
        stroke={mouth}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
};

export const Avatar: React.FC<AvatarProps> = ({
  type,
  uri,
  size = 56,
  selected = false,
}) => {
  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: selected ? colors.accent.primary : colors.border.default,
          borderWidth: 2,
        },
      ]}
    >
      {type === 'gallery' && uri ? (
        <Image
          source={{ uri }}
          style={{ width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }}
          resizeMode="cover"
        />
      ) : (
        <PresetSvg id={uri || 'male_1'} size={size - 4} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.surface,
  },
});

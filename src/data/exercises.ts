import type { ExerciseDefinition } from '@/types/anatomy'

export const EXERCISES = {
  // Chest
  bench_press: {
    id: 'bench_press',
    name: { en: 'Barbell Bench Press', pl: 'Wyciskanie sztangi na ławce płaskiej' },
    category: 'barbell',
    iconFile: 'bench-press.webp',
  },
  incline_dumbbell_press: {
    id: 'incline_dumbbell_press',
    name: { en: 'Incline Dumbbell Press', pl: 'Wyciskanie hantli na skosie dodatnim' },
    category: 'dumbbell',
    iconFile: 'incline-dumbbell-press.webp',
  },
  cable_fly: {
    id: 'cable_fly',
    name: { en: 'Cable Chest Fly', pl: 'Rozpiętki na wyciągu (brama)' },
    category: 'cable',
    iconFile: 'cable-fly.webp',
  },
  dips: {
    id: 'dips',
    name: { en: 'Parallel Bar Dips', pl: 'Pompki na poręczach (dipy)' },
    category: 'bodyweight',
    iconFile: 'dips.webp',
  },
  push_up: {
    id: 'push_up',
    name: { en: 'Push-Up', pl: 'Pompki klasyczne' },
    category: 'bodyweight',
    iconFile: 'push-up.webp',
  },
  scapular_push_up: {
    id: 'scapular_push_up',
    name: { en: 'Scapular Push-Up', pl: 'Pompki łopatkowe' },
    category: 'bodyweight',
    iconFile: 'scapular-push-up.webp',
  },
  dumbbell_pullover: {
    id: 'dumbbell_pullover',
    name: { en: 'Dumbbell Pullover', pl: 'Przenoszenie hantla za głowę' },
    category: 'dumbbell',
    iconFile: 'dumbbell-pullover.webp',
  },

  // Back
  pull_up: {
    id: 'pull_up',
    name: { en: 'Pull-Up', pl: 'Podciąganie na drążku nachwytem' },
    category: 'bodyweight',
    iconFile: 'pull-up.webp',
  },
  chin_up: {
    id: 'chin_up',
    name: { en: 'Chin-Up', pl: 'Podciąganie na drążku podchwytem' },
    category: 'bodyweight',
    iconFile: 'chin-up.webp',
  },
  lat_pulldown: {
    id: 'lat_pulldown',
    name: { en: 'Lat Pulldown', pl: 'Ściąganie drążka wyciągu górnego' },
    category: 'cable',
    iconFile: 'lat-pulldown.webp',
  },
  barbell_row: {
    id: 'barbell_row',
    name: { en: 'Barbell Row', pl: 'Wiosłowanie sztangą w opadzie' },
    category: 'barbell',
    iconFile: 'barbell-row.webp',
  },
  seated_cable_row: {
    id: 'seated_cable_row',
    name: { en: 'Seated Cable Row', pl: 'Wiosłowanie na wyciągu dolnym' },
    category: 'cable',
    iconFile: 'seated-cable-row.webp',
  },
  straight_arm_pulldown: {
    id: 'straight_arm_pulldown',
    name: { en: 'Straight-Arm Pulldown', pl: 'Ściąganie drążka prostymi rękami' },
    category: 'cable',
    iconFile: 'straight-arm-pulldown.webp',
  },
  deadlift: {
    id: 'deadlift',
    name: { en: 'Deadlift', pl: 'Martwy ciąg' },
    category: 'barbell',
    iconFile: 'deadlift.webp',
  },
  back_extension: {
    id: 'back_extension',
    name: { en: 'Back Extension', pl: 'Wyprosty tułowia na ławce rzymskiej' },
    category: 'bodyweight',
    iconFile: 'back-extension.webp',
  },
  shrug: {
    id: 'shrug',
    name: { en: 'Dumbbell / Barbell Shrug', pl: 'Szrugsy (unoszenie barków)' },
    category: 'dumbbell',
    iconFile: 'shrug.webp',
  },
  prone_y_raise: {
    id: 'prone_y_raise',
    name: { en: 'Prone Y-Raise', pl: 'Unoszenie ramion w literę Y' },
    category: 'dumbbell',
    iconFile: 'prone-y-raise.webp',
  },

  // Shoulders
  overhead_press: {
    id: 'overhead_press',
    name: { en: 'Overhead Press', pl: 'Wyciskanie sztangi nad głowę (OHP)' },
    category: 'barbell',
    iconFile: 'overhead-press.webp',
  },
  lateral_raise: {
    id: 'lateral_raise',
    name: { en: 'Lateral Raise', pl: 'Unoszenie hantli bokiem' },
    category: 'dumbbell',
    iconFile: 'lateral-raise.webp',
  },
  front_raise: {
    id: 'front_raise',
    name: { en: 'Front Raise', pl: 'Unoszenie hantli przodem' },
    category: 'dumbbell',
    iconFile: 'front-raise.webp',
  },
  face_pull: {
    id: 'face_pull',
    name: { en: 'Face Pull', pl: 'Przyciąganie linki do twarzy (face pull)' },
    category: 'cable',
    iconFile: 'face-pull.webp',
  },
  reverse_pec_deck: {
    id: 'reverse_pec_deck',
    name: { en: 'Reverse Pec Deck', pl: 'Odwrotne rozpiętki na maszynie' },
    category: 'machine',
    iconFile: 'reverse-pec-deck.webp',
  },
  cable_external_rotation: {
    id: 'cable_external_rotation',
    name: { en: 'Cable External Rotation', pl: 'Rotacja zewnętrzna na wyciągu' },
    category: 'cable',
    iconFile: 'cable-external-rotation.webp',
  },
  cable_internal_rotation: {
    id: 'cable_internal_rotation',
    name: { en: 'Cable Internal Rotation', pl: 'Rotacja wewnętrzna na wyciągu' },
    category: 'cable',
    iconFile: 'cable-internal-rotation.webp',
  },

  // Arms & Forearms
  barbell_curl: {
    id: 'barbell_curl',
    name: { en: 'Barbell Bicep Curl', pl: 'Uginanie ramion ze sztangą' },
    category: 'barbell',
    iconFile: 'barbell-curl.webp',
  },
  incline_curl: {
    id: 'incline_curl',
    name: { en: 'Incline Dumbbell Curl', pl: 'Uginanie ramion na ławce skośnej' },
    category: 'dumbbell',
    iconFile: 'incline-curl.webp',
  },
  hammer_curl: {
    id: 'hammer_curl',
    name: { en: 'Hammer Curl', pl: 'Uginanie ramion chwytem młotkowym' },
    category: 'dumbbell',
    iconFile: 'hammer-curl.webp',
  },
  reverse_curl: {
    id: 'reverse_curl',
    name: { en: 'Reverse Barbell Curl', pl: 'Uginanie ramion ze sztangą nachwytem' },
    category: 'barbell',
    iconFile: 'reverse-curl.webp',
  },
  triceps_pushdown: {
    id: 'triceps_pushdown',
    name: { en: 'Triceps Cable Pushdown', pl: 'Prostowanie ramion na wyciągu górnym' },
    category: 'cable',
    iconFile: 'triceps-pushdown.webp',
  },
  overhead_triceps_extension: {
    id: 'overhead_triceps_extension',
    name: {
      en: 'Overhead Cable Triceps Extension',
      pl: 'Prostowanie ramion nad głową na wyciągu',
    },
    category: 'cable',
    iconFile: 'overhead-triceps-extension.webp',
  },
  wrist_curl: {
    id: 'wrist_curl',
    name: { en: 'Wrist Curl', pl: 'Uginanie nadgarstków podchwytem' },
    category: 'dumbbell',
    iconFile: 'wrist-curl.webp',
  },
  reverse_wrist_curl: {
    id: 'reverse_wrist_curl',
    name: { en: 'Reverse Wrist Curl', pl: 'Prostowanie nadgarstków nachwytem' },
    category: 'dumbbell',
    iconFile: 'reverse-wrist-curl.webp',
  },
  farmers_walk: {
    id: 'farmers_walk',
    name: { en: "Farmer's Walk", pl: 'Spacer farmera' },
    category: 'dumbbell',
    iconFile: 'farmers-walk.webp',
  },

  // Core
  cable_crunch: {
    id: 'cable_crunch',
    name: { en: 'Cable Crunch', pl: 'Spięcia brzucha na wyciągu górnym' },
    category: 'cable',
    iconFile: 'cable-crunch.webp',
  },
  hanging_leg_raise: {
    id: 'hanging_leg_raise',
    name: { en: 'Hanging Leg Raise', pl: 'Unoszenie nóg w zwisie' },
    category: 'bodyweight',
    iconFile: 'hanging-leg-raise.webp',
  },
  cable_hip_flexion: {
    id: 'cable_hip_flexion',
    name: { en: 'Cable Hip Flexion', pl: 'Zginanie biodra na wyciągu' },
    category: 'cable',
    iconFile: 'cable-hip-flexion.webp',
  },
  ab_wheel: {
    id: 'ab_wheel',
    name: { en: 'Ab Wheel Rollout', pl: 'Rolowanie na kółku (ab wheel)' },
    category: 'bodyweight',
    iconFile: 'ab-wheel.webp',
  },
  plank: {
    id: 'plank',
    name: { en: 'Plank', pl: 'Deska (plank)' },
    category: 'bodyweight',
    iconFile: 'plank.webp',
  },
  side_plank: {
    id: 'side_plank',
    name: { en: 'Side Plank', pl: 'Deska bokiem' },
    category: 'bodyweight',
    iconFile: 'side-plank.webp',
  },
  cable_woodchop: {
    id: 'cable_woodchop',
    name: { en: 'Cable Woodchop', pl: 'Drwal na wyciągu (woodchop)' },
    category: 'cable',
    iconFile: 'cable-woodchop.webp',
  },
  pallof_press: {
    id: 'pallof_press',
    name: { en: 'Pallof Press', pl: 'Pallof press (antyrotacja)' },
    category: 'cable',
    iconFile: 'pallof-press.webp',
  },

  // Legs, Glutes & Calves
  squat: {
    id: 'squat',
    name: { en: 'Barbell Back Squat', pl: 'Przysiad ze sztangą' },
    category: 'barbell',
    iconFile: 'squat.webp',
  },
  leg_press: {
    id: 'leg_press',
    name: { en: 'Leg Press', pl: 'Wypychanie nogami na suwnicy' },
    category: 'machine',
    iconFile: 'leg-press.webp',
  },
  leg_extension: {
    id: 'leg_extension',
    name: { en: 'Leg Extension', pl: 'Prostowanie nóg na maszynie' },
    category: 'machine',
    iconFile: 'leg-extension.webp',
  },
  bulgarian_split_squat: {
    id: 'bulgarian_split_squat',
    name: { en: 'Bulgarian Split Squat', pl: 'Przysiad bułgarski' },
    category: 'dumbbell',
    iconFile: 'bulgarian-split-squat.webp',
  },
  romanian_deadlift: {
    id: 'romanian_deadlift',
    name: { en: 'Romanian Deadlift (RDL)', pl: 'Martwy ciąg rumuński (RDL)' },
    category: 'barbell',
    iconFile: 'romanian-deadlift.webp',
  },
  leg_curl: {
    id: 'leg_curl',
    name: { en: 'Seated / Lying Leg Curl', pl: 'Uginanie nóg na maszynie' },
    category: 'machine',
    iconFile: 'leg-curl.webp',
  },
  hip_thrust: {
    id: 'hip_thrust',
    name: { en: 'Barbell Hip Thrust', pl: 'Hip thrust ze sztangą' },
    category: 'barbell',
    iconFile: 'hip-thrust.webp',
  },
  hip_abduction: {
    id: 'hip_abduction',
    name: { en: 'Hip Abduction Machine', pl: 'Odwodzenie nóg na maszynie' },
    category: 'machine',
    iconFile: 'hip-abduction.webp',
  },
  hip_adduction: {
    id: 'hip_adduction',
    name: { en: 'Hip Adduction Machine', pl: 'Przywodzenie nóg na maszynie' },
    category: 'machine',
    iconFile: 'hip-adduction.webp',
  },
  standing_calf_raise: {
    id: 'standing_calf_raise',
    name: { en: 'Standing Calf Raise', pl: 'Wspięcia na palce stojąc' },
    category: 'machine',
    iconFile: 'standing-calf-raise.webp',
  },
  leg_press_calf_raise: {
    id: 'leg_press_calf_raise',
    name: { en: 'Leg Press Calf Raise', pl: 'Wspięcia na palce na suwnicy' },
    category: 'machine',
    iconFile: 'leg-press-calf-raise.webp',
  },
  seated_calf_raise: {
    id: 'seated_calf_raise',
    name: { en: 'Seated Calf Raise', pl: 'Wspięcia na palce siedząc' },
    category: 'machine',
    iconFile: 'seated-calf-raise.webp',
  },
  tibialis_raise: {
    id: 'tibialis_raise',
    name: { en: 'Tibialis Raise', pl: 'Unoszenie stóp (tibialis raise)' },
    category: 'bodyweight',
    iconFile: 'tibialis-raise.webp',
  },
  banded_ankle_eversion: {
    id: 'banded_ankle_eversion',
    name: { en: 'Banded Ankle Eversion', pl: 'Ewersja stopy z gumą' },
    category: 'cable',
    iconFile: 'banded-ankle-eversion.webp',
  },

  // Neck
  neck_flexion: {
    id: 'neck_flexion',
    name: { en: 'Weighted Neck Flexion', pl: 'Zginanie szyi z obciążeniem' },
    category: 'dumbbell',
    iconFile: 'neck-flexion.webp',
  },
  lateral_neck_flexion: {
    id: 'lateral_neck_flexion',
    name: { en: 'Lateral Neck Flexion', pl: 'Zginanie boczne szyi' },
    category: 'dumbbell',
    iconFile: 'lateral-neck-flexion.webp',
  },
  neck_extension: {
    id: 'neck_extension',
    name: { en: 'Weighted Neck Extension', pl: 'Prostowanie szyi z obciążeniem' },
    category: 'dumbbell',
    iconFile: 'neck-extension.webp',
  },
} as const satisfies Record<string, ExerciseDefinition>

export type ExerciseId = keyof typeof EXERCISES

export const EXERCISE_LIST: ExerciseDefinition[] = Object.values(EXERCISES)

export function getExercise(id: string): ExerciseDefinition | undefined {
  return (EXERCISES as Record<string, ExerciseDefinition>)[id]
}

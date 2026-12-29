// Both the static episode page and all five indexes must agree on which
// recordings have a transcript. Episode numbers are resolved from feed GUIDs.
const files = import.meta.glob<string>('../data/transcripts/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const TOFT_TRANSCRIPTS: Record<number, string> = {
  1: '2026-02-04_Speediance_2S_V31_Review_New_Safety_Start_Firmware_Changes_RealWorld_Lifting.txt',
  2: '2026-01-27_Speediance_V3_Software_Is_Here_But_Is_It_Good.txt',
  3: '2026-01-14_Build_Your_Best_Training_Split_Arnold_Blueprint_PPL_Full_Body_or_Bro_Split.txt',
  4: '2025-11-21_Speediance_2S_1RM_EXPOSED_How_to_Actually_Unlock_260lbs_on_the_2S.txt',
  5: '2025-11-13_Is_Mike_Israetel_Really_a_Legit_BJJ_Black_Belt_My_Experience_Why_the_Internet_Is.txt',
  6: '2025-11-07_Speediance_2S_vs_Original_Real_User_Review_Tips_Upgrades_After_600000_lbs_Lifted.txt',
  7: '2025-10-07_Extreme_Weight_Loss_The_Honest_Truth_About_My_Transformation_Prescription_Meds_a.txt',
  8: '2025-09-23_Family_Fitness_Fun_Speediance_Workout_With_Dad_Daughter_Safe_Lifting_for_Kids.txt',
  9: '2025-09-20_Speediance_Spotter_Modes_Explained_How_to_Safely_Do_Drop_Sets_Avoid_Injury.txt',
  10: '2025-09-13_Speediance_2s_Modes_Explained.txt',
  11: '2025-09-06_Speediance_2s_Max_Lat_Pulldown_260lbs_-Does_it_break_the_machine.txt',
  12: '2025-09-01_Speediance_first_thing_to_do_Immediately_change_this_setting.txt',
  13: '2025-08-28_Speediance_2s_first_look_and_demo.txt',
  14: '2025-08-26_Is_Tonal_a_scam.txt',
};

export function getFitnessTranscript(episodeNumber: number | undefined): string {
  if (episodeNumber === undefined) return '';
  const filename = TOFT_TRANSCRIPTS[episodeNumber];
  const text = filename && files[`../data/transcripts/${filename}`];
  return text?.trim() ? text : '';
}

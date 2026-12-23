// FFmpeg loudnorm input_i/input_tp on the decoded public MP3s (the importer
// pads utterances shorter than 0.5 s). Median of 108 takes: -17.46 LUFS.
// 1.2x adds 1.584 dB. Below -18.25 LUFS this brings the voice closer to
// that median. The content hash prevents retakes inheriting an old trim.
const quiet = new Set([
  'v-1b13a0fd215e7405-5d56d106887b004e.mp3', // B02  -18.36 LUFS   -2.40 dBTP
  'v-7985d1687b11401e-cb48517a4b7b1f29.mp3', // B06  -19.48 LUFS   -2.19 dBTP
  'v-f54f43cf48a7c6c0-3c8ae794eb5c2d1a.mp3', // C01  -18.26 LUFS   -2.00 dBTP
  'v-71902bec817ea276-574a295a6d8560b3.mp3', // D01  -19.12 LUFS   -2.14 dBTP
  'v-cce55915475f4482-2937ffcf242d73d2.mp3', // F01  -19.58 LUFS   -2.32 dBTP
  'v-7ce9f44bb76e3ef9-05247f099c6dc5f6.mp3', // F02  -18.55 LUFS   -2.31 dBTP
  'v-39f876ade4927385-a6de34604ce6d062.mp3', // F03  -19.51 LUFS   -2.40 dBTP
  'v-a28eb5152080b952-8e332d41fe499fbe.mp3', // F03  -18.42 LUFS   -2.20 dBTP
  'v-11e5c27dc1bedfba-8060fbf2c857e7ad.mp3', // F03  -18.81 LUFS   -2.36 dBTP
  'v-986994966e169c9d-d3c87f1e41f139bf.mp3', // F03  -18.34 LUFS   -2.37 dBTP
  'v-d879216963cdd12e-0f1ff56c5757a5f1.mp3', // H01  -19.36 LUFS   -2.04 dBTP
  'v-7c6dada776061078-d0cb5529ca961a44.mp3', // H03  -18.30 LUFS   -2.36 dBTP
  'v-34f3ec34fbed937c-2272e18d4855c54e.mp3', // I06  -19.79 LUFS   -2.05 dBTP
  'v-b97f824dff3f4d92-01e9f7608b7f1038.mp3', // I06  -18.39 LUFS   -2.20 dBTP
  'v-ac78b50c2a24c4a8-e0f031152f0ab739.mp3', // I07  -19.01 LUFS   -2.21 dBTP
  'v-6d3749128aaa44fb-060dd7ba7184dfce.mp3', // I07  -18.94 LUFS   -2.12 dBTP
  'v-5fe48eed4326ccb3-b09b0f43631df395.mp3', // I07  -18.87 LUFS   -2.71 dBTP
  'v-bbd912071171dbbe-033be022a9caaac2.mp3', // J01  -20.67 LUFS   -1.48 dBTP
  'v-bd51efb76cbe855d-812d64d3f320036e.mp3', // K01  -19.09 LUFS   -2.23 dBTP
  'v-260d5f76bb2d6cc1-b0742656e96d719d.mp3', // K03  -18.40 LUFS   -3.18 dBTP
  'v-a390cf4136f6be75-a5373246cf98c6de.mp3', // K05  -19.32 LUFS   -2.17 dBTP
  'v-1b54b131f16463ae-adbf16ea4c08ce46.mp3', // K07  -18.71 LUFS   -2.20 dBTP
  'v-032af9c9b710b881-1f910790e480f24c.mp3', // K08  -18.26 LUFS   -2.43 dBTP
  'v-fa5840ff6a890946-9c5b45cd3343b25f.mp3', // L03  -18.84 LUFS   -2.91 dBTP
  'v-64c833599c04acf0-5b53a739747d24d6.mp3', // L09  -19.37 LUFS   -3.00 dBTP
]);

export function voiceGain(file: string | undefined, distanceGain: number) {
  if (!file || !quiet.has(file)) return distanceGain;
  // Nearest listener gain is 0.93. Keep the same headroom even if a future
  // distance curve is louder. The hottest corrected take peaks at -0.52 dBTP.
  return Math.min(distanceGain, .93) * 1.2;
}
